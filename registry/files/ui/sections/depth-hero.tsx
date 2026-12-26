"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface DepthLayer {
  id: string;
  /** Éloignement : 0 est collé à l'écran, 1 à l'horizon. Le plus loin bouge le moins. */
  far: number;
  /** Le décor de ce plan. Il déborde de chaque côté, pour ne jamais montrer son bord. */
  scene: ReactNode;
}

export interface DepthHeroProps extends ComponentProps<"section"> {
  /** Trois à six plans, du plus lointain au plus proche. */
  layers: readonly DepthLayer[];
  /**
   * Le texte se glisse devant ce nombre de plans, et derrière les autres.
   * @default 2
   */
  behind?: number;
  /**
   * Course du plan le plus proche, en pixels. Au-delà de 60, le décor donne le mal de mer.
   * @default 40
   */
  travel?: number;
  /** Le titre et son action. */
  children: ReactNode;
  className?: string;
}

/** Un premier écran en plusieurs plans. Le titre passe derrière le premier, et tout s'écarte un peu quand on bouge. */
export function DepthHero({ layers, behind = 2, travel = 40, children, className = "", style, ref, ...rest }: DepthHeroProps) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  // Le défilement écarte les plans à la verticale…
  usePassage(root, ({ cross }, el) => el.style.setProperty("--sink", reduced ? "0" : String(Math.max(0, cross - 0.5) * 2)));
  // …et le pointeur, à peine, de côté.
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
      {/* Le texte recule moins vite que les plans qui l'entourent : il reste lisible jusqu'au bout. */}
      <div className="relative [translate:0_calc(var(--sink,0)*var(--reach)*0.9px)]">{children}</div>
      {layers.slice(behind).map(plane)}
    </section>
  );
}
