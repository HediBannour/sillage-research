"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d, type Rgba } from "@/lib/sillage/canvas-surface";
import { inertZone } from "@/lib/sillage/inert-zone";

export interface WaveTransitionProps extends Omit<ComponentProps<"div">, "children" | "onBlur" | "onFocus"> {
  /** Name of the view shown. When it changes, the new view covers the old one. */
  view: string;
  children: ReactNode;
  /**
   * Starting point, from 0 to 1 in each direction. By default, the place of the last click, otherwise the center.
   */
  origin?: readonly [number, number];
  /**
   * Duration of the passage, in milliseconds.
   * @default 950
   */
  duration?: number;
  /** Called when the old view has disappeared. */
  onSettled?: (view: string) => void;
  className?: string;
}

const SIDES = 96;
/** Thickness of the front, in pixels, from the first to the last band. */
const BANDS = [10, 26, 50, 86, 140];

// Sharp start, gentle arrival: the answer to the click is immediate, the end does not slam.
const ease = (t: number) => 1 - (1 - t) ** 2.6;
const css = ([r, g, b]: Rgba, alpha: number) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${alpha.toFixed(3)})`;

/** Last press in the page, and in each inert zone: the wave starts from the button pressed, even outside the frame. */
const presses = new WeakMap<Node, { x: number; y: number; at: number }>();
const remember = (e: PointerEvent) => void presses.set(inertZone(e.target) ?? document, { x: e.clientX, y: e.clientY, at: performance.now() });

interface Shown {
  view: string;
  node: ReactNode;
  leaving: { view: string; node: ReactNode } | null;
}

/** One view covers another, like a tide: a winding front starts from the click and leaves the new view behind it. */
export function WaveTransition({ view, children, origin, duration = 950, onSettled, className = "", ref, ...rest }: WaveTransitionProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const top = useRef<HTMLDivElement>(null);
  const settled = useRef(onSettled);
  const reduced = useReducedMotion(host);
  const [shown, setShown] = useState<Shown>({ view, node: children, leaving: null });
  if (shown.view !== view) setShown({ view, node: children, leaving: reduced ? null : { view: shown.view, node: shown.node } });
  else if (shown.node !== children) setShown({ ...shown, node: children });
  const from = shown.leaving?.view;
  const [ox, oy] = origin ?? [undefined, undefined];

  /** True as long as the focus is in the view, including when the view that held it has just disappeared. */
  const held = useRef(false);
  const before = useRef(view);

  useLayoutEffect(() => {
    if (before.current === view) return;
    before.current = view;
    // The pressed button leaves with the old view: focus moves to the new one, unless it has already taken it.
    if (held.current && !top.current?.contains(document.activeElement)) top.current?.focus({ preventScroll: true });
  }, [view]);
  const release = (e: FocusEvent<HTMLElement>) => {
    const old = e.target;
    queueMicrotask(() => {
      if (old.isConnected && !old.closest("[inert]")) held.current = host.current?.contains(document.activeElement) ?? false;
    });
  };

  useEffect(() => {
    settled.current = onSettled;
  }, [onSettled]);
  useEffect(() => {
    window.addEventListener("pointerdown", remember, true);
    return () => window.removeEventListener("pointerdown", remember, true);
  }, []);

  // Without motion, there is no wave to wait for: the view is set at once.
  const posed = useRef(view);
  useEffect(() => {
    if (posed.current === view) return;
    posed.current = view;
    if (from === undefined) settled.current?.(view);
  }, [view, from]);

  // Before display: the new view must not show whole, even for one frame, while waiting for the wave.
  useLayoutEffect(() => {
    const box = host.current;
    const next = top.current;
    if (from === undefined || !box || !next) return;
    const end = () => {
      next.style.clipPath = "";
      setShown((s) => ({ ...s, leaving: null }));
      settled.current?.(view);
    };
    const area = box.getBoundingClientRect();
    const last = presses.get(inertZone(box) ?? document);
    const press = last && performance.now() - last.at < 1200 ? last : null;
    const x = ox !== undefined ? ox * area.width : press ? press.x - area.left : area.width / 2;
    const y = oy !== undefined ? oy * area.height : press ? press.y - area.top : area.height / 2;
    const reach = Math.hypot(Math.max(x, area.width - x), Math.max(y, area.height - y)) + (BANDS.at(-1) ?? 0) + 40;
    const phase = ((x * 13 + y * 7) % 628) / 100;

    /** Outline of the front, `back` offset included, in CSS pixels. */
    const edge = (grown: number, back: number) => {
      const swell = Math.min(34, grown * 0.12);
      return Array.from({ length: SIDES }, (_, i) => {
        const a = (i / SIDES) * Math.PI * 2;
        const wave = Math.sin(a * 3 + phase + grown * 0.006) * 0.55 + Math.sin(a * 5 - phase - grown * 0.009) * 0.3 + Math.sin(a * 9 + grown * 0.013) * 0.15;
        const r = Math.max(0, grown - back + wave * swell * (1 + back / 220));
        return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
      });
    };
    // Real time and not a number of frames: on a slow machine, the wave jumps but finishes on time.
    let began = 0;
    let stop: (() => void) | undefined;
    const surface = mountCanvas2d(box, {
      colors: ["--sr-day", "--sr-amber", "--sr-ember", "--sr-paper"],
      draw: (context, { dpr, colors }) => {
        began ||= performance.now();
        const t = Math.min(1, (performance.now() - began) / duration);
        const grown = reach * ease(t);
        const [mark, near, far, ink] = colors;
        next.style.clipPath = `polygon(${edge(grown, 0).map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(",")})`;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        const trace = (points: ReturnType<typeof edge>) => {
          points.forEach(([a, b], i) => (i ? context.lineTo(a, b) : context.moveTo(a, b)));
          context.closePath();
        };
        // The wave: bands of depth, dense at the front, which dissolve over the new view.
        if (near && far && ink && mark) {
          const calm = 1 - Math.max(0, (t - 0.7) / 0.3);
          [0, ...BANDS].slice(0, -1).forEach((back, i) => {
            const share = i / (BANDS.length - 1);
            context.beginPath();
            trace(edge(grown, back));
            trace(edge(grown, BANDS[i] ?? back));
            const tint = near.map((c, k) => c + ((far[k] ?? c) - c) * share) as Rgba;
            context.fillStyle = css(tint, (0.92 - share * 0.72) * calm);
            context.fill("evenodd");
          });
          BANDS.forEach((back, i) => {
            context.beginPath();
            trace(edge(grown, back));
            context.lineWidth = 1;
            context.strokeStyle = css(ink, (0.5 - i * 0.08) * calm);
            context.stroke();
          });
          context.beginPath();
          trace(edge(grown, 0));
          context.lineWidth = 2;
          context.strokeStyle = css(mark, 1);
          context.stroke();
        }
        if (t < 1) return true;
        stop?.();
        return false;
      },
    });
    if (!surface) {
      end();
      return;
    }
    next.style.clipPath = "circle(0)";
    stop = end;
    // Off screen, nothing is drawn: the new view still settles on time.
    const late = setTimeout(() => stop?.(), duration + 600);
    return () => {
      clearTimeout(late);
      stop = undefined;
      next.style.clipPath = "";
      surface.destroy();
    };
  }, [from, view, duration, ox, oy]);

  return (
    <div {...rest} ref={host} onFocus={() => (held.current = true)} onBlur={release} className={`[:where(&)]:relative grid overflow-hidden *:[grid-area:1/1] ${className}`}>
      {shown.leaving && (
        <div key={shown.leaving.view} inert className="min-w-0">
          {shown.leaving.node}
        </div>
      )}
      <div key={shown.view} ref={top} tabIndex={-1} className="min-w-0 outline-none">
        {shown.node}
      </div>
    </div>
  );
}
