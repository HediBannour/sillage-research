"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, type ComponentProps, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d, type Rgba, type Surface } from "@/lib/sillage/canvas-surface";
import { landDots, onSphere, sunAt } from "@/lib/sillage/land";

export interface GlobePlace {
  id: string;
  label: string;
  lat: number;
  lon: number;
  value: number;
}
export interface GlobePulse {
  /** A new identifier sets off a wave. */
  id: string;
  lat: number;
  lon: number;
}

export interface LiveGlobeProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onPointerCancel" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "role"> {
  /** What the globe shows. */
  label: string;
  /** Places and their weight. The area of the point follows the value. */
  data: readonly GlobePlace[];
  /** Last event received. Changing the `id` is enough to set off a wave. */
  pulse?: GlobePulse | null;
  /** Singular and plural, for the list read by screen readers. */
  unit?: readonly [string, string];
  /**
   * Rotation, in degrees per second. 0 for a still globe.
   * @default 3
   */
  spin?: number;
  /**
   * Time at which to light the Earth. By default, now.
   */
  at?: Date;
  /**
   * Language of the numbers read by screen readers.
   * @default "en-US"
   */
  locale?: string;
  /**
   * Longitude facing you at the start.
   * @default 10
   */
  facing?: number;
  className?: string;
}

const LIFE = 2.2;
/** Steps of light: one path per step instead of one setting per point, so six paths for thousands of points. */
const LEVELS = 6;
const TILT = 0.32;
const ink = ([r, g, b]: Rgba, a: number) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${a.toFixed(3)})`;

/** The Earth in points, lit as it is right now. A wave starts at every event. */
export function LiveGlobe({ label, data, pulse, unit = ["", ""], spin = 3, at, facing = 10, locale = "en-US", className = "", ref, ...rest }: LiveGlobeProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const surface = useRef<Surface | null>(null);
  const reduced = useReducedMotion(host);
  const dots = useMemo(() => landDots(), []);
  const spots = useMemo(() => {
    const top = Math.max(1, ...data.map((p) => p.value));
    return data.map((p) => ({ at: onSphere(p.lat, p.lon), size: 1.3 + 2.6 * Math.sqrt(Math.max(0, p.value) / top) }));
  }, [data]);
  const scene = useRef({ yaw: (facing * Math.PI) / 180, push: 0, held: null as number | null, waves: [] as { at: [number, number, number]; age: number }[] });
  const settings = useRef({ dots, spots, spin, reduced, hour: at });

  useEffect(() => {
    settings.current = { dots, spots, spin, reduced, hour: at };
    surface.current?.invalidate();
  }, [dots, spots, spin, reduced, at]);

  useEffect(() => {
    if (!pulse) return;
    scene.current.waves = [...scene.current.waves.slice(-11), { at: onSphere(pulse.lat, pulse.lon), age: 0 }];
    surface.current?.invalidate();
    // The identifier is what counts: the same place can beat twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulse?.id]);

  useEffect(() => {
    if (!host.current) return;
    const handle = mountCanvas2d(host.current, {
      colors: ["--sr-ink", "--sr-edge"],
      draw: (context, { width, height, dpr, delta, colors }) => {
        const s = scene.current;
        const set = settings.current;
        const [bright = [1, 1, 1, 1], edge = [0.4, 0.4, 0.4, 1]] = colors as Rgba[];
        const turning = set.spin !== 0 && !set.reduced && s.held === null;
        s.push *= Math.exp(-delta * 2.4);
        if (s.held === null) s.yaw += s.push * delta;
        if (turning) s.yaw -= (set.spin * Math.PI * delta) / 180;
        const radius = Math.min(width, height) * 0.47;
        const [cx, cy] = [width / 2, height / 2];
        const [cosY, sinY, cosT, sinT] = [Math.cos(s.yaw), Math.sin(s.yaw), Math.cos(TILT), Math.sin(TILT)];
        const project = (x: number, y: number, z: number): [number, number, number] => {
          const [x1, z1] = [x * cosY - z * sinY, z * cosY + x * sinY];
          return [cx + x1 * radius, cy - (y * cosT - z1 * sinT) * radius, z1 * cosT + y * sinT];
        };
        const sun = sunAt(set.hour ?? new Date());
        // Light ink: day shines. Dark ink, hence a light background: night is what darkens.
        const darkInk = bright[0] + bright[1] + bright[2] < 1.5;
        const lit = (x: number, y: number, z: number) => {
          const day = Math.min(1, Math.max(0, (x * sun[0] + y * sun[1] + z * sun[2] + 0.12) / 0.3));
          return darkInk ? 1 - day : day;
        };

        context.lineWidth = dpr;
        context.strokeStyle = ink(edge, 0.55);
        context.beginPath();
        context.arc(cx, cy, radius + dpr * 3, 0, Math.PI * 2);
        context.stroke();

        const paths = Array.from({ length: LEVELS }, () => new Path2D());
        const side = Math.max(dpr, radius * 0.0125);
        for (let i = 0; i < set.dots.length; i += 3) {
          const [x, y, z] = [set.dots[i] ?? 0, set.dots[i + 1] ?? 0, set.dots[i + 2] ?? 0];
          const [px, py, depth] = project(x, y, z);
          if (depth < 0.03) continue;
          // Paler toward the edge, and three times fainter on the other side of dusk.
          const light = (0.35 + 0.65 * depth) * (0.28 + 0.72 * lit(x, y, z));
          const half = side * (0.62 + 0.38 * depth);
          paths[Math.min(LEVELS - 1, Math.floor(light * LEVELS))]?.rect(px - half / 2, py - half / 2, half, half);
        }
        paths.forEach((path, level) => {
          context.fillStyle = ink(bright, 0.13 + (level / (LEVELS - 1)) * 0.6);
          context.fill(path);
        });

        for (const spot of set.spots) {
          const [px, py, depth] = project(...spot.at);
          if (depth < 0.05) continue;
          context.fillStyle = ink(bright, 0.45 + 0.55 * depth);
          context.beginPath();
          context.arc(px, py, spot.size * dpr, 0, Math.PI * 2);
          context.fill();
        }

        s.waves = s.waves.filter((w) => (w.age += delta) < LIFE);
        for (const wave of s.waves) {
          const [px, py, depth] = project(...wave.at);
          if (depth < 0.05) continue;
          // Without motion: a fixed circle, long enough to be seen. Otherwise, two waves that die out.
          for (const lag of set.reduced ? [0] : [0, 0.45]) {
            const life = set.reduced ? 0.4 : (wave.age - lag) / (LIFE - lag);
            if (life <= 0) continue;
            context.strokeStyle = ink(bright, (1 - life) * 0.9 * depth);
            context.beginPath();
            context.arc(px, py, (3 + 20 * (1 - (1 - life) ** 3)) * dpr, 0, Math.PI * 2);
            context.stroke();
          }
          context.fillStyle = ink(bright, depth);
          context.beginPath();
          context.arc(px, py, 2.4 * dpr, 0, Math.PI * 2);
          context.fill();
        }
        return turning || s.waves.length > 0 || Math.abs(s.push) > 0.01;
      },
    });
    surface.current = handle;
    return () => {
      handle?.destroy();
      surface.current = null;
    };
  }, []);

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const s = scene.current;
    if (s.held === null) return;
    const by = (e.clientX - s.held) / (Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight) * 0.47);
    s.held = e.clientX;
    s.yaw -= by;
    s.push = s.push * 0.6 - by * 24;
    surface.current?.invalidate();
  };
  const release = () => {
    if (scene.current.held === null) return;
    scene.current.held = null;
    if (reduced) scene.current.push = 0;
    surface.current?.invalidate();
  };
  const write = new Intl.NumberFormat(locale);
  const plural = new Intl.PluralRules(locale);
  return (
    <div
      {...rest}
      ref={host}
      role="group"
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        scene.current.held = e.clientX;
        scene.current.push = 0;
      }}
      onPointerMove={drag}
      onPointerUp={release}
      onPointerCancel={release}
      className={`[:where(&)]:relative cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}
    >
      <ul className="sr-only">
        {data.map((p) => (
          <li key={p.id}>{`${p.label}: ${write.format(p.value)} ${plural.select(p.value) === "one" ? unit[0] : unit[1]}`.trim()}</li>
        ))}
      </ul>
    </div>
  );
}
