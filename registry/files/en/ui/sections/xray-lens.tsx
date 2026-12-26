"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface XrayLensProps extends Omit<ComponentProps<"figure">, "children"> {
  /** What everyone sees. */
  outside: ReactNode;
  /** What lies behind, framed exactly the same way. */
  inside: ReactNode;
  /** What the two views show, in one sentence, for a screen reader. */
  alt: string;
  /**
   * Diameter of the lens, in pixels.
   * @default 220
   */
  size?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { reveal: "See inside", cover: "Close it up" };

/** A lens that follows the hand and shows the inside of what it passes over. A button opens everything. */
export function XrayLens({ outside, inside, alt, size = 220, labels, className = "", ref, ...rest }: XrayLensProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(root);
  const [open, setOpen] = useState(false);
  /** Where the lens is going, and where it is: it follows the hand with a slight delay, like an object that has weight. */
  const lens = useRef({ x: 0, y: 0, r: 0, goalX: 0, goalY: 0, goalR: 0, frame: 0, last: 0 });

  const paint = () => {
    const { x, y, r } = lens.current;
    const el = stage.current;
    if (!el) return;
    el.style.setProperty("--x", `${x.toFixed(1)}px`);
    el.style.setProperty("--y", `${y.toFixed(1)}px`);
    el.style.setProperty("--r", `${r.toFixed(1)}px`);
    el.style.setProperty("--seen", r > 1 ? "1" : "0");
  };
  const run = () => {
    const at = lens.current;
    if (at.frame) return;
    at.last = 0;
    const step = (now: number) => {
      const ease = reduced ? 1 : 1 - Math.exp(-(at.last ? Math.min(now - at.last, 50) : 16) / 70);
      at.last = now;
      at.x += (at.goalX - at.x) * ease;
      at.y += (at.goalY - at.y) * ease;
      at.r += (at.goalR - at.r) * ease;
      const still = Math.abs(at.goalX - at.x) + Math.abs(at.goalY - at.y) + Math.abs(at.goalR - at.r) < 0.4;
      if (still) [at.x, at.y, at.r] = [at.goalX, at.goalY, at.goalR];
      paint();
      at.frame = still ? 0 : requestAnimationFrame(step);
    };
    at.frame = requestAnimationFrame(step);
  };
  useEffect(() => {
    const at = lens.current;
    return () => {
      cancelAnimationFrame(at.frame);
      at.frame = 0;
    };
  }, []);

  const aim = (event: PointerEvent) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box || open) return;
    const at = lens.current;
    [at.goalX, at.goalY] = [event.clientX - box.left, event.clientY - box.top];
    // It opens where you arrive, instead of crossing the image from its corner.
    if (at.r < 1) [at.x, at.y] = [at.goalX, at.goalY];
    at.goalR = size / 2;
    run();
  };
  const leave = () => {
    if (open) return;
    lens.current.goalR = 0;
    run();
  };
  const toggle = () => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const at = lens.current;
    if (at.r < 1) [at.x, at.y] = [box.width / 2, box.height / 2];
    [at.goalX, at.goalY] = [box.width / 2, box.height / 2];
    at.goalR = open ? 0 : Math.hypot(box.width, box.height) / 2 + 2;
    setOpen(!open);
    run();
  };
  return (
    <figure {...rest} ref={root} className={`[:where(&)]:relative overflow-hidden text-(--sr-ink) ${className}`}>
      <div
        ref={stage}
        role="img"
        aria-label={alt}
        onPointerMove={aim}
        onPointerDown={aim}
        onPointerLeave={leave}
        onPointerCancel={leave}
        className={`relative size-full touch-pan-y select-none ${open ? "" : "pointer-fine:cursor-none"}`}
        style={{ "--r": "0px", "--x": "50%", "--y": "50%" } as CSSProperties}
      >
        {outside}
        <div className="absolute inset-0 [clip-path:circle(var(--r)_at_var(--x)_var(--y))]">{inside}</div>
        <span aria-hidden="true" className={`pointer-events-none absolute top-0 left-0 size-[calc(var(--r)*2)] rounded-full border border-(--sr-ink) shadow-(--sr-float) transition-opacity duration-(--sr-dur-base) [translate:calc(var(--x)_-_50%)_calc(var(--y)_-_50%)] ${open ? "opacity-0" : "opacity-(--seen,0)"}`} />
      </div>
      <button type="button" aria-pressed={open} onClick={toggle} className="absolute end-4 bottom-4 min-h-11 rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-paper) px-4 text-(length:--sr-text-sm)/[1.45] font-medium outline-(--sr-mark) outline-offset-2 hover:border-(--sr-edge) focus-visible:outline-2">
        {open ? words.cover : words.reveal}
      </button>
    </figure>
  );
}
