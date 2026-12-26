"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface DepthLayer {
  id: string;
  /** Distance: 0 is stuck to the screen, 1 is on the horizon. The farthest moves the least. */
  far: number;
  /** The scenery of this layer. It overflows on each side, so that its edge never shows. */
  scene: ReactNode;
}

export interface DepthHeroProps extends ComponentProps<"section"> {
  /** Three to six layers, from the farthest to the nearest. */
  layers: readonly DepthLayer[];
  /**
   * The text slips in front of this many layers, and behind the others.
   * @default 2
   */
  behind?: number;
  /**
   * Travel of the nearest layer, in pixels. Beyond 60, the scenery makes people seasick.
   * @default 40
   */
  travel?: number;
  /** The title and its action. */
  children: ReactNode;
  className?: string;
}

/** A first screen in several layers. The title passes behind the front one, and everything parts a little when you move. */
export function DepthHero({ layers, behind = 2, travel = 40, children, className = "", style, ref, ...rest }: DepthHeroProps) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  // Scrolling parts the layers vertically…
  usePassage(root, ({ cross }, el) => el.style.setProperty("--sink", reduced ? "0" : String(Math.max(0, cross - 0.5) * 2)));
  // …and the pointer, barely, sideways.
  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const at = { x: 0, y: 0, goalX: 0, goalY: 0 };
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const ease = 1 - Math.exp(-(last ? Math.min(now - last, 50) : 16) / 180);
      last = now;
      at.x += (at.goalX - at.x) * ease;
      at.y += (at.goalY - at.y) * ease;
      el.style.setProperty("--lean-x", at.x.toFixed(4));
      el.style.setProperty("--lean-y", at.y.toFixed(4));
      frame = Math.abs(at.goalX - at.x) + Math.abs(at.goalY - at.y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const go = (x: number, y: number) => {
      [at.goalX, at.goalY] = [x, y];
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(step);
    };
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = el.getBoundingClientRect();
      go(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
    };
    const leave = () => go(0, 0);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);
  const plane = (layer: DepthLayer) => (
    <div
      key={layer.id}
      aria-hidden="true"
      className="pointer-events-none absolute -inset-[calc(var(--reach)*1px)] will-change-transform [transform:translate3d(calc(var(--lean-x,0)*var(--near)*var(--reach)*-0.6px),calc((var(--lean-y,0)*-0.25_-_var(--sink,0))*var(--near)*var(--reach)*1px),0)]"
      style={{ "--near": 1 - layer.far } as CSSProperties}
    >
      {layer.scene}
    </div>
  );
  return (
    <section {...rest} ref={root} className={`[:where(&)]:relative [:where(&)]:w-full isolate overflow-hidden text-(--sr-ink) [:where(&)]:min-h-[min(46rem,92svh)] ${className}`} style={{ "--reach": travel, ...style } as CSSProperties}>
      {layers.slice(0, behind).map(plane)}
      {/* The text steps back more slowly than the layers around it: it stays readable to the end. */}
      <div className="relative [translate:0_calc(var(--sink,0)*var(--reach)*0.9px)]">{children}</div>
      {layers.slice(behind).map(plane)}
    </section>
  );
}
