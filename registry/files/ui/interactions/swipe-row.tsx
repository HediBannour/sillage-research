"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { spring } from "@/lib/sillage/spring";

export interface SwipeAction {
  label: string;
  /** @default "plain" */
  tone?: "plain" | "good" | "bad";
  onAct: () => void;
}

export interface SwipeRowProps extends Omit<ComponentProps<"div">, "children"> {
  children: ReactNode;
  /** Glisser vers la fin de la ligne : l'action la plus fréquente. */
  forward?: SwipeAction;
  /** Glisser vers le début de la ligne. */
  back?: SwipeAction;
  /**
   * Part de la ligne à franchir pour agir au relâchement.
   * @default 0.4
   */
  reach?: number;
  className?: string;
}

/** Une ligne que l'on pousse pour agir. L'action se nomme avant de partir, et rien ne part avant que le doigt se lève. */
export function SwipeRow({ children, forward, back, reach = 0.4, className = "", ref, ...rest }: SwipeRowProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const sheet = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(root);
  const grip = useRef<{ x: number; y: number; axis: "x" | "y" | null; last: number; time: number; speed: number } | null>(null);
  const slid = useRef(false);
  const at = useRef(0);
  const stop = useRef(() => {});
  /** L'action choisie, le temps que la ligne finisse de sortir. */
  const owed = useRef<SwipeAction | null>(null);
  useEffect(() => {
    const settle = () => {
      owed.current?.onAct();
      owed.current = null;
    };
    return () => {
      stop.current();
      settle();
    };
  }, []);

  const paint = (x: number) => {
    at.current = x;
    const el = root.current;
    if (!el || !sheet.current) return;
    const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const armed = Math.abs(x) > el.clientWidth * reach;
    sheet.current.style.transform = x ? `translateX(${x.toFixed(1)}px)` : "";
    // Le passage du seuil se sent : l'étiquette grossit, et le téléphone vibre une fois.
    if (armed && el.dataset.armed !== "true" && grip.current) navigator.vibrate?.(8);
    el.dataset.armed = String(armed);
    el.dataset.side = x * way > 0 ? "forward" : x ? "back" : "";
  };
  const actionAt = (x: number) => {
    const way = root.current && getComputedStyle(root.current).direction === "rtl" ? -1 : 1;
    return x * way > 0 ? forward : back;
  };
  const go = (to: number, velocity: number, done?: () => void) => {
    stop.current();
    if (reduced) {
      paint(to);
      return done?.();
    }
    stop.current = spring({ from: at.current, to, velocity, stiffness: to ? 220 : 380, damping: to ? 1 : 0.82, onFrame: paint, onRest: done });
  };

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    // Un champ ou un curseur garde son propre geste. Un lien ou un bouton se pousse avec la ligne.
    if (e.button !== 0 || !e.isPrimary || owed.current || (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable], [role=slider]"))) return;
    stop.current();
    slid.current = false;
    grip.current = { x: e.clientX - at.current, y: e.clientY, axis: null, last: at.current, time: e.timeStamp, speed: 0 };
  };
  const pull = (e: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g) return;
    // Relâché hors de la ligne, avant d'être retenu : le geste est fini.
    if (e.buttons === 0) return drop();
    const dx = e.clientX - g.x;
    if (!g.axis) {
      const moved = dx - at.current;
      if (Math.hypot(moved, e.clientY - g.y) < 6) return;
      g.axis = Math.abs(moved) > Math.abs(e.clientY - g.y) ? "x" : "y";
      if (g.axis === "x") {
        slid.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (g.axis === "y") return;
    // Sans action de ce côté, la ligne résiste.
    const x = actionAt(dx) ? dx : dx * 0.16;
    // Une main qui s'arrête perd son élan.
    const gap = Math.max(1, e.timeStamp - g.time);
    g.speed = (gap > 80 ? 0 : g.speed * 0.4) + ((x - g.last) / gap) * 600;
    g.last = x;
    g.time = e.timeStamp;
    paint(x);
  };
  /** `lifted` : l'instant où le doigt s'est levé de lui-même. Un geste repris par le système ne lance rien. */
  const drop = (lifted?: number) => {
    const g = grip.current;
    grip.current = null;
    const el = root.current;
    if (!g || !el) return;
    const action = actionAt(at.current);
    const speed = lifted !== undefined && lifted - g.time > 80 ? 0 : g.speed;
    const passed = Math.abs(at.current + speed * 0.12) > el.clientWidth * reach && Math.sign(speed || at.current) === Math.sign(at.current);
    if (g.axis !== "x" || lifted === undefined || !action || !passed) {
      if (at.current) go(0, g.axis === "x" ? speed : 0);
      return;
    }
    owed.current = action;
    go(Math.sign(at.current) * (el.clientWidth + 24), speed, () => {
      owed.current = null;
      action.onAct();
      paint(0);
    });
  };

  const label = (action: SwipeAction | undefined, side: "forward" | "back") =>
    action && (
      <span
        aria-hidden="true"
        className={`absolute inset-0 hidden items-center px-5 text-(length:--sr-text-sm)/[1.45] font-medium transition-colors duration-(--sr-dur-quick) ${side === "back" ? "justify-end" : ""} ${side === "forward" ? "group-data-[side=forward]/swipe:flex" : "group-data-[side=back]/swipe:flex"} bg-(--sr-lift) text-(--sr-ink-2) ${action.tone === "bad" ? "group-data-[armed=true]/swipe:bg-(--sr-bad)" : action.tone === "good" ? "group-data-[armed=true]/swipe:bg-(--sr-good)" : "group-data-[armed=true]/swipe:bg-(--sr-mark)"} group-data-[armed=true]/swipe:text-(--sr-on-mark) forced-colors:group-data-[armed=true]/swipe:bg-[Highlight] forced-colors:group-data-[armed=true]/swipe:text-[HighlightText]`}
      >
        <span className="origin-center transition-[scale] duration-(--sr-dur-base) ease-(--sr-ease-settle) group-data-[armed=true]/swipe:scale-110">{action.label}</span>
      </span>
    );
  return (
    <div {...rest} ref={root} className={`group/swipe [:where(&)]:relative overflow-hidden ${className}`}>
      {label(forward, "forward")}
      {label(back, "back")}
      <div
        ref={sheet}
        onPointerDown={grab}
        onPointerMove={pull}
        onPointerUp={(e) => drop(e.timeStamp)}
        onPointerCancel={() => drop()}
        // Un lien poussé ne s'ouvre pas, et le navigateur ne le glisse pas à notre place.
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          // Un clic au clavier (detail 0) n'a rien à voir avec le geste d'avant.
          if (!slid.current || e.detail === 0) return;
          slid.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className="relative flex touch-pan-y items-center gap-4 bg-(--sr-surface) select-none"
      >
        <div className="min-w-0 flex-1">{children}</div>
        {/* Les mêmes actions, en boutons : au clavier, à la souris, et pour qui ne glisse pas. */}
        <div className="flex shrink-0 gap-1 pe-3 opacity-0 transition-opacity duration-(--sr-dur-quick) group-focus-within/swipe:opacity-100 group-hover/swipe:opacity-100 pointer-coarse:sr-only">
          {[forward, back].map((action) => action && (
            <button key={action.label} type="button" onClick={action.onAct} className={`min-h-8 rounded-(--sr-radius-control) px-2.5 text-(length:--sr-text-sm)/[1.45] font-medium outline-(--sr-mark) focus-visible:outline-2 ${action.tone === "bad" ? "text-(--sr-bad) hover:bg-(--sr-bad-wash)" : "text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)"}`}>{action.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
