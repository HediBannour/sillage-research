"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d, type Rgba } from "@/lib/sillage/canvas-surface";
import { inertZone } from "@/lib/sillage/inert-zone";

export interface WaveTransitionProps extends Omit<ComponentProps<"div">, "children" | "onBlur" | "onFocus"> {
  /** Nom de la vue montrée. Quand il change, la nouvelle vue recouvre l'ancienne. */
  view: string;
  children: ReactNode;
  /**
   * Point de départ, de 0 à 1 dans chaque sens. Par défaut, l'endroit du dernier clic, sinon le centre.
   */
  origin?: readonly [number, number];
  /**
   * Durée du passage, en millisecondes.
   * @default 950
   */
  duration?: number;
  /** Appelé quand l'ancienne vue a disparu. */
  onSettled?: (view: string) => void;
  className?: string;
}

const SIDES = 96;
/** Épaisseur du front, en pixels, de la première à la dernière bande. */
const BANDS = [10, 26, 50, 86, 140];

// Départ franc, arrivée douce : la réponse au clic est immédiate, la fin ne claque pas.
const ease = (t: number) => 1 - (1 - t) ** 2.6;
const css = ([r, g, b]: Rgba, alpha: number) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${alpha.toFixed(3)})`;

/** Dernier appui dans la page, et dans chaque zone inerte : la vague part du bouton pressé, même s'il est hors du cadre. */
const presses = new WeakMap<Node, { x: number; y: number; at: number }>();
const remember = (e: PointerEvent) => void presses.set(inertZone(e.target) ?? document, { x: e.clientX, y: e.clientY, at: performance.now() });

interface Shown {
  view: string;
  node: ReactNode;
  leaving: { view: string; node: ReactNode } | null;
}

/** Une vue en recouvre une autre, comme une marée : un front sinueux part du clic et laisse la nouvelle vue derrière lui. */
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

  /** Vrai tant que le focus est dans la vue, y compris quand la vue qui le portait vient de disparaître. */
  const held = useRef(false);
  const before = useRef(view);

  useLayoutEffect(() => {
    if (before.current === view) return;
    before.current = view;
    // Le bouton pressé s'en va avec l'ancienne vue : le focus passe à la nouvelle, sauf si elle l'a déjà pris.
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

  // Sans mouvement, il n'y a pas de vague à attendre : la vue est posée tout de suite.
  const posed = useRef(view);
  useEffect(() => {
    if (posed.current === view) return;
    posed.current = view;
    if (from === undefined) settled.current?.(view);
  }, [view, from]);

  // Avant l'affichage : la nouvelle vue ne doit pas se montrer entière, même une image, en attendant la vague.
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

    /** Contour du front, retrait `back` compris, en pixels CSS. */
    const edge = (grown: number, back: number) => {
      const swell = Math.min(34, grown * 0.12);
      return Array.from({ length: SIDES }, (_, i) => {
        const a = (i / SIDES) * Math.PI * 2;
        const wave = Math.sin(a * 3 + phase + grown * 0.006) * 0.55 + Math.sin(a * 5 - phase - grown * 0.009) * 0.3 + Math.sin(a * 9 + grown * 0.013) * 0.15;
        const r = Math.max(0, grown - back + wave * swell * (1 + back / 220));
        return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
      });
    };
    // Temps réel et non nombre d'images : sur une machine lente, la vague saute mais finit à l'heure.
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
        // La vague : des bandes de profondeur, denses au front, qui se dissipent sur la nouvelle vue.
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
    // Hors de l'écran, rien n'est dessiné : la nouvelle vue se pose quand même à l'heure.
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
