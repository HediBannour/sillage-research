"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface InteractiveCardProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onPointerCancel" | "onPointerDown" | "onPointerLeave" | "onPointerMove" | "onPointerUp" | "role"> {
  /** Name of the card, read by screen readers. */
  label: string;
  /** Front. */
  front: ReactNode;
  /** Back. Without it, the card tilts but does not flip. */
  back?: ReactNode;
  /**
   * Thickness in pixels. The edge shows as soon as the card tilts.
   * @default 6
   */
  thickness?: number;
  /**
   * Maximum tilt under the pointer, in degrees.
   * @default 9
   */
  tilt?: number;
  /**
   * Strength of the reflection that sweeps the surface, from 0 to 1.
   * @default 0.5
   */
  sheen?: number;
  /** Visible side, if you control it. */
  flipped?: boolean;
  /** Called when the card flips. */
  onFlip?: (flipped: boolean) => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** Size of the card. */
  className?: string;
}

const LABELS = { flip: "Flip the card" };
const DRAG = 6;

/** Writes the position in the style. The reflection is a fixed band in the room: the card is what passes under it. */
function pose(el: HTMLElement | null, x: number, y: number) {
  if (!el) return;
  const away = ((((y + 90) % 180) + 180) % 180) - 90;
  el.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
  el.style.setProperty("--sheen-at", `${(50 + away * 2.6 + x * 1.6).toFixed(1)}%`);
}

/** A card that has a thickness: it tilts under the pointer, can be turned by hand and shows its back. */
export function InteractiveCard({ label, front, back, thickness = 6, tilt = 9, sheen = 0.5, flipped, onFlip, labels, className = "", ref, ...rest }: InteractiveCardProps) {
  const words = { ...LABELS, ...labels };
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(host);
  const [own, setOwn] = useState(false);
  const turned = flipped ?? own;
  // Current angles, speeds and targets: no React render per frame.
  const now = useRef({ x: 0, y: turned ? 180 : 0, vx: 0, vy: 0, tx: 0, ty: 0, base: turned ? 180 : 0, frame: 0, last: 0 });
  const drag = useRef<{ x: number; from: number; moved: boolean; time: number; speed: number } | null>(null);

  const run = useCallback(() => {
    const s = now.current;
    if (s.frame) return;
    s.last = 0;
    const step = (time: number) => {
      const delta = s.last ? Math.min(0.032, (time - s.last) / 1000) : 1 / 60;
      s.last = time;
      const held = drag.current?.moved ?? false;
      const goalY = held ? s.ty : s.base + s.ty;
      s.vx += ((s.tx - s.x) * 130 - s.vx * 17) * delta;
      s.vy += ((goalY - s.y) * (held ? 420 : 95) - s.vy * (held ? 40 : 15)) * delta;
      s.x += s.vx * delta;
      s.y += s.vy * delta;
      const still = Math.abs(s.tx - s.x) + Math.abs(goalY - s.y) < 0.02 && Math.abs(s.vx) + Math.abs(s.vy) < 0.05;
      if (still) Object.assign(s, { x: s.tx, y: goalY, vx: 0, vy: 0 });
      pose(body.current, s.x, s.y);
      s.frame = still ? 0 : requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
  }, []);

  /** A half-turn starts from the nearest side: the card never retraces its steps. */
  useEffect(() => {
    const s = now.current;
    const side = ((Math.round(s.base / 180) % 2) + 2) % 2 === 1;
    if (side !== turned) s.base += 180;
    if (reduced) {
      cancelAnimationFrame(s.frame);
      Object.assign(s, { x: 0, y: s.base, vx: 0, vy: 0, tx: 0, ty: 0, frame: 0 });
      pose(body.current, 0, s.base);
    } else run();
  }, [turned, reduced, run]);
  useEffect(() => {
    const s = now.current;
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, []);

  const flip = (next = !turned) => {
    if (!back) return;
    setOwn(next);
    if (next !== turned) onFlip?.(next);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const s = now.current;
    // Button released elsewhere: the card is no longer held.
    if (event.buttons === 0) drag.current = null;
    const d = drag.current;
    if (d && back && (d.moved || Math.abs(event.clientX - d.x) > DRAG)) {
      if (!d.moved) {
        d.moved = true;
        d.from = s.y;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const goal = d.from + (event.clientX - d.x) * 0.55;
      d.speed = (goal - s.ty) / Math.max(1, event.timeStamp - d.time);
      d.time = event.timeStamp;
      s.ty = goal;
      s.tx = 0;
    } else if (event.pointerType === "mouse") {
      const box = event.currentTarget.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - 0.5;
      const py = (event.clientY - box.top) / box.height - 0.5;
      s.ty = px * 2 * tilt;
      s.tx = -py * 2 * tilt;
    }
    run();
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    const s = now.current;
    if (!d?.moved) return;
    s.ty = 0;
    // Gesture taken back by the system: the card returns to its face. Let go with momentum, it finishes its turn; otherwise it falls back to the nearest side.
    if (event.type === "pointercancel") return run();
    const speed = event.timeStamp - d.time > 80 ? 0 : d.speed;
    s.base = Math.round((s.y + Math.max(-1, Math.min(1, speed)) * 90) / 180) * 180;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    flip(((s.base / 180) % 2 + 2) % 2 === 1);
    run();
  };
  const leave = () => {
    if (drag.current?.moved) return;
    now.current.tx = 0;
    now.current.ty = 0;
    run();
  };

  const slices = Math.max(0, Math.min(16, Math.round(thickness)));
  const face = "absolute inset-0 overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) backface-hidden";
  const light = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ opacity: sheen, background: "linear-gradient(105deg, transparent calc(var(--sheen-at, 50%) - 26%), color-mix(in oklab, var(--sr-ink) 20%, transparent) var(--sheen-at, 50%), transparent calc(var(--sheen-at, 50%) + 14%))" }}
    />
  );
  return (
    <div {...rest}
      ref={host}
      role="group"
      aria-label={label}
      onPointerDown={(e) => {
        if (e.button === 0 && e.isPrimary && !(e.target as Element).closest("a, button, input")) drag.current = { x: e.clientX, from: 0, moved: false, time: e.timeStamp, speed: 0 };
      }}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={leave}
      className={`[:where(&)]:relative touch-pan-y select-none [perspective:1100px] ${back ? "mb-14 cursor-grab active:cursor-grabbing" : ""} ${className}`}
    >
      <div ref={body} className="relative size-full transform-3d">
        {/* The edge: sheets one pixel thick, lighter at the rim to catch the light. */}
        {Array.from({ length: slices }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute inset-0 rounded-(--sr-radius-panel) border border-(--sr-edge) bg-(--sr-lift)"
            style={{ transform: `translateZ(${i + 0.5 - slices / 2}px)`, borderColor: i === 0 || i === slices - 1 ? "var(--sr-ink-3)" : undefined }}
          />
        ))}
        <div className={face} inert={turned} style={{ transform: `translateZ(${slices / 2 + 0.5}px)` }}>
          {front}
          {light}
        </div>
        {back && (
          <div className={face} inert={!turned} style={{ transform: `rotateY(180deg) translateZ(${slices / 2 + 0.5}px)` }}>
            {back}
            {light}
          </div>
        )}
      </div>
      {back && (
        <button
          type="button"
          aria-pressed={turned}
          onClick={() => flip()}
          className="absolute -bottom-14 left-1/2 min-h-10 -translate-x-1/2 rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2"
        >
          {words.flip}
        </button>
      )}
    </div>
  );
}
