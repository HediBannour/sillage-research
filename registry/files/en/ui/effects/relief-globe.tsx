"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

export interface GlobePoint {
  id: string;
  label: string;
  /** Latitude in degrees, from -90 to 90. */
  lat: number;
  /** Longitude in degrees, from -180 to 180. */
  lon: number;
  /** A line shown on hover and on focus. */
  hint?: string;
  /** Address opened on click. Without it, the point is a button. */
  href?: string;
}

export interface ReliefGlobeProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onPointerCancel" | "onPointerDown" | "onPointerEnter" | "onPointerMove" | "onPointerUp" | "onSelect" | "role"> {
  /** The places to show. Each one opens on click, on touch or with Enter. */
  points: readonly GlobePoint[];
  /** What the globe shows, read by screen readers. */
  label: string;
  /** Called on click. With `href`, `event.preventDefault()` hands over to your router. */
  onSelect?: (point: GlobePoint, event: MouseEvent<HTMLElement>) => void;
  /** Called on hover and on focus, then with `null` on leaving. */
  onPoint?: (point: GlobePoint | null) => void;
  /**
   * Rotation at rest, in degrees per second. 0 for a still globe.
   * @default 4
   */
  spin?: number;
  /**
   * Different relief, same style: any number.
   * @default 7
   */
  seed?: number;
  className?: string;
}

/** Share of the half-width taken by the sphere. The rest holds the graduated ring. */
const FILL = 0.9;
/** Without a gesture for that long, the globe stops: a forgotten tab costs nothing any more. */
const REST_AFTER = 60;
const RAD = Math.PI / 180;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes, uTurn;
uniform float uDpr, uSeed, uFill;
uniform vec4 uDeep, uShoal, uLand, uInk;
out vec4 color;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
// Value noise and its exact slope: (value, derivative in x, y, z).
vec4 noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = hash(i), b = hash(i + vec3(1, 0, 0)), c = hash(i + vec3(0, 1, 0)), d = hash(i + vec3(1, 1, 0));
  float e = hash(i + vec3(0, 0, 1)), g = hash(i + vec3(1, 0, 1)), h = hash(i + vec3(0, 1, 1)), k = hash(i + vec3(1, 1, 1));
  float x = b - a, y = c - a, z = e - a, xy = a - b - c + d, yz = a - c - e + h, zx = a - b - e + g, xyz = b + c + e + k - a - d - g - h;
  return vec4(
    a + x * u.x + y * u.y + z * u.z + xy * u.x * u.y + yz * u.y * u.z + zx * u.z * u.x + xyz * u.x * u.y * u.z,
    du * vec3(x + xy * u.y + zx * u.z + xyz * u.y * u.z, y + yz * u.z + xy * u.x + xyz * u.z * u.x, z + zx * u.x + yz * u.y + xyz * u.x * u.y));
}

// From a point of the disc to a point of the sphere, once the rotation is undone.
vec3 unturn(vec2 q) {
  vec3 n = vec3(q, sqrt(max(1.0 - dot(q, q), 0.0)));
  float cp = cos(uTurn.y), sp = sin(uTurn.y), cy = cos(uTurn.x), sy = sin(uTurn.x);
  n = vec3(n.x, cp * n.y + sp * n.z, cp * n.z - sp * n.y);
  return vec3(cy * n.x + sy * n.z, n.y, cy * n.z - sy * n.x);
}
// Altitude and slope in a single calculation: evaluating the relief at neighboring pixels would cost three times as much.
vec4 relief(vec3 n) {
  vec3 p = n * 1.7 + uSeed;
  vec4 wx = noise(p + 4.1), wy = noise(p + 17.3), wz = noise(p + 31.7);
  vec3 bent = p + 0.55 * vec3(wx.x, wy.x, wz.x);
  vec4 h = noise(bent) * 0.56 + noise(bent * 2.1 + 9.0) * vec4(0.27, vec3(0.27 * 2.1)) + noise(bent * 4.3 + 21.0) * vec4(0.12, vec3(0.12 * 4.3)) + noise(bent * 8.9) * vec4(0.05, vec3(0.05 * 8.9));
  return vec4(h.x, 1.7 * (h.yzw + 0.55 * (h.y * wx.yzw + h.z * wy.yzw + h.w * wz.yzw)));
}
// Distance, in pixels, to the nearest line of a quantity that is a whole number on the lines.
float near(float v, float dx, float dy) {
  float slope = max(length(vec2(dx, dy)), 1e-5);
  return abs(fract(v - 0.5) - 0.5) / slope;
}
float wrap(float d, float turn) { return d - turn * floor(d / turn + 0.5); }

const float SEA = 0.545;
const float STEPS = 26.0;

void main() {
  float radius = 0.5 * min(uRes.x, uRes.y) * uFill;
  float px = 1.0 / radius;
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) * px;
  float r = length(q);

  // Graduated ring, like the edge of a map: it follows the rotation.
  if (r > 1.0) {
    float angle = degrees(atan(q.x, q.y)) + degrees(uTurn.x);
    float inside = smoothstep(1.0, 1.0 + px, r);
    float arc = degrees(px / r);
    float five = abs(fract(angle / 5.0 - 0.5) - 0.5) * 5.0 / arc;
    float thirty = abs(fract(angle / 30.0 - 0.5) - 0.5) * 30.0 / arc;
    float start = 1.035;
    float tick = (1.0 - smoothstep(0.5 * uDpr - 0.5, 0.5 * uDpr + 0.5, five)) * step(start, r) * (1.0 - step(start + 0.018, r)) * 0.55;
    tick = max(tick, (1.0 - smoothstep(0.7 * uDpr - 0.5, 0.7 * uDpr + 0.5, thirty)) * step(start, r) * (1.0 - step(start + 0.036, r)));
    float ring = 1.0 - smoothstep(0.5 * uDpr - 0.5, 0.5 * uDpr + 0.6, abs(r - start) / px);
    float a = max(tick, ring * 0.45) * inside * 0.8;
    color = vec4(uInk.rgb * a, a);
    return;
  }

  vec3 n = unturn(q);
  vec3 nx = unturn(q + vec2(px, 0.0)), ny = unturn(q + vec2(0.0, px));
  vec4 ground = relief(n);
  float h = ground.x, hx = dot(ground.yzw, nx - n), hy = dot(ground.yzw, ny - n);
  float z = sqrt(max(1.0 - r * r, 0.0));

  // Hues in steps. By day, the water darkens with depth; at night, it brightens toward the coast.
  bool land = h > SEA;
  float day = step(0.5, uDeep.g);
  float depth = clamp((SEA - h) / 0.32, 0.0, 1.0);
  float level = floor(depth * 6.0) / 5.0;
  vec3 sea = mix(uShoal.rgb, uDeep.rgb, mix(pow(clamp(level, 0.0, 1.0), 0.55), 1.0 - 0.85 * clamp(level, 0.0, 1.0), day));
  float height = clamp((h - SEA) / 0.2, 0.0, 1.0);
  vec3 base = land ? mix(uLand.rgb, uInk.rgb, 0.07 * floor(height * 4.0) * (1.0 - 0.6 * day)) : sea;

  // Grazing light from the top left: it makes the relief, without a halo.
  // The slope is brought back to that of the ground: without this, the edge of the globe would turn black.
  vec3 normal = normalize(vec3(-vec2(hx, hy) / px * z * (land ? 0.7 : 0.32), 1.0));
  float shade = dot(normal, normalize(vec3(-0.55, 0.62, 0.62))) / 0.62;
  base *= mix(1.0, shade, (land ? 0.72 : 0.45) * (1.0 - 0.55 * day));
  base *= mix(0.5 + 0.36 * day, 1.0, smoothstep(0.0, 0.75, z));

  // Contour lines, one main line in four. Stronger coastline.
  float v = (h - SEA) * STEPS;
  float dist = near(v, hx * STEPS, hy * STEPS);
  float index = 1.0 - step(0.5, mod(floor(v + 0.5), 4.0));
  float w = mix(0.45, 0.65, index) * uDpr;
  float line = (1.0 - smoothstep(w - 0.5, w + 0.6, dist)) * mix(0.2, 0.42, index);
  line *= 1.0 - smoothstep(0.25, 0.6, length(vec2(hx, hy)) * STEPS);
  float coast = 1.0 - smoothstep(0.8 * uDpr - 0.5, 0.8 * uDpr + 0.6, abs(h - SEA) / max(length(vec2(hx, hy)), 1e-5));

  // Meridians and parallels, every 15 degrees.
  float lat = degrees(asin(clamp(n.y, -1.0, 1.0))) / 15.0, lon = degrees(atan(n.x, n.z)) / 15.0;
  float latD = near(lat, degrees(asin(clamp(nx.y, -1.0, 1.0))) / 15.0 - lat, degrees(asin(clamp(ny.y, -1.0, 1.0))) / 15.0 - lat);
  float lonD = near(lon, wrap(degrees(atan(nx.x, nx.z)) / 15.0 - lon, 24.0), wrap(degrees(atan(ny.x, ny.z)) / 15.0 - lon, 24.0));
  float grid = (1.0 - smoothstep(0.4 * uDpr - 0.5, 0.4 * uDpr + 0.6, min(latD, abs(n.y) > 0.985 ? 1e3 : lonD))) * 0.16;

  float ink = max(max(line, coast * 0.75), grid) * smoothstep(0.02, 0.4, z);
  vec3 c = mix(base, uInk.rgb, ink);
  float rim = 1.0 - smoothstep(0.6 * uDpr, 0.6 * uDpr + 1.0, (1.0 - r) / px);
  c = mix(c, uInk.rgb, rim * 0.5);
  float alpha = 1.0 - smoothstep(1.0 - px, 1.0, r);
  color = vec4(c * alpha, alpha);
}`;

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** The shortest way from one angle to another. */
const shortest = (from: number, to: number) => {
  const gap = (to - from) % (2 * Math.PI);
  return gap > Math.PI ? gap - 2 * Math.PI : gap < -Math.PI ? gap + 2 * Math.PI : gap;
};

/** A globe in relief that you spin, and whose every point opens. Calculated relief, no image. */
export function ReliefGlobe({ points, label, onSelect, onPoint, spin = 4, seed = 7, className = "", ref, ...rest }: ReliefGlobeProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const list = useRef<HTMLUListElement>(null);
  const surface = useRef<Surface | null>(null);
  const [live, setLive] = useState(true);
  const reduced = useReducedMotion(host);
  const state = useRef({ yaw: 0.4, pitch: 0.3, vx: 0, vy: 0, goal: null as { yaw: number; pitch: number } | null, held: null as { x: number; y: number; moved: number } | null, over: false, idle: 0 });

  const places = useMemo(
    () => points.map(({ lat, lon }) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)] as const),
    [points],
  );
  const settings = useRef({ places, spin: reduced ? 0 : spin, seed, reduced });
  /** Width of each name, measured once: reading it again on every frame would cost a layout. */
  const widths = useRef<number[]>([]);

  /** Places the points by hand: no React render during the rotation. */
  const place = () => {
    const box = host.current;
    const items = list.current?.children;
    if (!box || !items) return;
    const { yaw, pitch } = state.current;
    const radius = (Math.min(box.clientWidth, box.clientHeight) / 2) * FILL;
    const [cx, cy] = [box.clientWidth / 2, box.clientHeight / 2];
    settings.current.places.forEach(([x, y, z], i) => {
      const el = items[i];
      if (!(el instanceof HTMLElement)) return;
      const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
      const z1 = z * Math.cos(yaw) + x * Math.sin(yaw);
      const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      const z2 = z1 * Math.cos(pitch) + y * Math.sin(pitch);
      el.style.transform = `translate(${(cx + x1 * radius).toFixed(1)}px, ${(cy - y2 * radius).toFixed(1)}px)`;
      el.style.setProperty("--dot", smooth(-0.02, 0.2, z2).toFixed(3));
      // A name that would touch the right edge fades out before it: it would only be half read, and would widen the page.
      const wide = (widths.current[i] ??= el.firstElementChild instanceof HTMLElement ? el.firstElementChild.offsetWidth : 0);
      const room = box.clientWidth - cx - x1 * radius - wide;
      el.style.setProperty("--name", (smooth(0.35, 0.62, z2) * smooth(-16, 8, room)).toFixed(3));
      el.style.zIndex = String(Math.round(z2 * 100) + 100);
      el.toggleAttribute("data-behind", z2 < 0.1);
    });
  };

  useEffect(() => {
    settings.current = { places, spin: reduced ? 0 : spin, seed, reduced };
    widths.current = [];
    state.current.idle = 0;
    place();
    surface.current?.invalidate();
  }, [places, spin, seed, reduced]);

  useEffect(() => {
    if (!host.current) return;
    const handle = mountGlSurface(host.current, {
      fragment: FRAGMENT,
      colors: ["--globe-deep", "--globe-shoal", "--globe-land", "--sr-ink"],
      onLive: setLive,
      draw: ({ gl, width, height, dpr, delta, colors, uniform }) => {
        const s = state.current;
        const set = settings.current;
        let moving = false;
        if (s.goal) {
          const ease = set.reduced ? 1 : 1 - Math.exp(-delta * 6);
          const [dy, dp] = [shortest(s.yaw, s.goal.yaw), s.goal.pitch - s.pitch];
          s.yaw += dy * ease;
          s.pitch += dp * ease;
          if (Math.abs(dy) + Math.abs(dp) < 0.002) s.goal = null;
          moving = true;
        } else if (!s.held) {
          // The momentum of the gesture dies out, the rotation at rest takes over.
          const drag = Math.exp(-delta * 2.6);
          s.vx *= drag;
          s.vy *= drag;
          s.yaw += s.vx * delta;
          s.pitch = Math.min(1.1, Math.max(-1.1, s.pitch + s.vy * delta));
          moving = Math.abs(s.vx) + Math.abs(s.vy) > 0.004;
          s.idle += delta;
          if (set.spin !== 0 && !s.over && s.idle < REST_AFTER) {
            // It slows down over the last five seconds instead of freezing.
            s.yaw -= set.spin * RAD * delta * smooth(0, 5, REST_AFTER - s.idle);
            moving = true;
          }
        }
        place();
        const [deep, shoal, land, ink] = colors;
        const none = [0, 0, 0, 1];
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform2f(uniform("uTurn"), s.yaw, s.pitch);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform1f(uniform("uSeed"), set.seed);
        gl.uniform1f(uniform("uFill"), FILL);
        gl.uniform4fv(uniform("uDeep"), deep ?? none);
        gl.uniform4fv(uniform("uShoal"), shoal ?? none);
        gl.uniform4fv(uniform("uLand"), land ?? none);
        gl.uniform4fv(uniform("uInk"), ink ?? none);
        return moving;
      },
    });
    surface.current = handle;
    if (!handle) setLive(false);
    const resize = new ResizeObserver(place);
    resize.observe(host.current);
    return () => {
      resize.disconnect();
      handle?.destroy();
      surface.current = null;
    };
  }, []);

  const wake = () => {
    const s = state.current;
    s.idle = 0;
    if (surface.current) return surface.current.invalidate();
    // Without WebGL, nothing animates the globe: it settles at once on the point aimed at.
    if (s.goal) [s.yaw, s.pitch, s.goal] = [s.goal.yaw, s.goal.pitch, null];
    place();
  };
  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    state.current.held = { x: e.clientX, y: e.clientY, moved: 0 };
    state.current.goal = null;
    state.current.vx = state.current.vy = 0;
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    if (!s.held) return;
    const radius = (Math.min(e.currentTarget.clientWidth, e.currentTarget.clientHeight) / 2) * FILL;
    const [dx, dy] = [(e.clientX - s.held.x) / radius, (e.clientY - s.held.y) / radius];
    const moved = s.held.moved + Math.hypot(e.clientX - s.held.x, e.clientY - s.held.y);
    // Capture waits for a real drag: a simple click stays on the point aimed at.
    if (moved > 5 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    s.held = { x: e.clientX, y: e.clientY, moved };
    s.yaw -= dx;
    s.pitch = Math.min(1.1, Math.max(-1.1, s.pitch + dy));
    s.vx = s.vx * 0.6 - dx * 60 * 0.4;
    s.vy = s.vy * 0.6 + dy * 60 * 0.4;
    wake();
  };
  const release = () => {
    const s = state.current;
    if (!s.held) return;
    if (settings.current.reduced) s.vx = s.vy = 0;
    // The click that follows a drag opens nothing.
    const dragged = s.held.moved > 5;
    s.held = null;
    if (dragged) host.current?.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true, signal: AbortSignal.timeout(60) });
    wake();
  };
  const face = (i: number) => {
    const point = points[i];
    if (!point) return;
    state.current.goal = { yaw: point.lon * RAD, pitch: point.lat * RAD * 0.7 };
    // The momentum of a throw stops there, or it would carry the point away once it faces you.
    state.current.vx = state.current.vy = 0;
    wake();
  };

  return (
    <div
      {...rest}
      ref={host}
      role="group"
      aria-label={label}
      onPointerDown={grab}
      onPointerMove={pull}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerEnter={wake}
      className={`@container [:where(&)]:relative cursor-grab touch-pan-y select-none active:cursor-grabbing [--globe-deep:var(--sr-paper)] [--globe-land:var(--sr-lift)] [--globe-shoal:var(--sr-depth-1)] ${className}`}
    >
      {!live && <span aria-hidden="true" className="absolute top-1/2 left-1/2 aspect-square h-[min(90%,90cqw)] -translate-1/2 rounded-full border border-(--sr-edge) bg-(--sr-card)" />}
      <ul ref={list} className="absolute inset-0 overflow-clip">
        {points.map((point, i) => {
          const Tag = point.href ? "a" : "button";
          return (
            <li key={point.id} className="group absolute top-0 left-0 data-behind:pointer-events-none">
              <Tag
                {...(point.href ? { href: point.href, draggable: false } : { type: "button" as const })}
                onClick={(e: MouseEvent<HTMLElement>) => onSelect?.(point, e)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) {
                    state.current.over = true;
                    face(i);
                  }
                  onPoint?.(point);
                }}
                onBlur={() => {
                  state.current.over = false;
                  onPoint?.(null);
                  wake();
                }}
                onPointerEnter={() => {
                  state.current.over = true;
                  onPoint?.(point);
                }}
                onPointerLeave={() => {
                  state.current.over = false;
                  onPoint?.(null);
                  wake();
                }}
                className="absolute -top-4 -left-4 flex min-h-8 items-center gap-1 rounded-(--sr-radius-control) pe-2 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap text-(--sr-ink) outline-(--sr-mark) focus-visible:outline-2"
              >
                <span className="grid size-8 shrink-0 place-items-center opacity-(--dot) group-focus-within:opacity-100">
                  <span className="size-2.5 rounded-full border-2 border-(--sr-mark) bg-(--sr-paper) transition-[scale,background-color] duration-(--sr-dur-quick) group-focus-within:scale-150 group-focus-within:bg-(--sr-mark) group-hover:scale-150 group-hover:bg-(--sr-mark)" />
                </span>
                <span className="opacity-(--name) transition-none group-focus-within:opacity-100 group-hover:opacity-100 @max-md:sr-only">
                  <span className="rounded-(--sr-radius-inner) bg-(--sr-paper)/75 px-1.5 py-0.5 group-focus-within:bg-(--sr-paper) group-hover:bg-(--sr-paper)">{point.label}</span>
                </span>
              </Tag>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
