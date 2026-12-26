"use client";

import { useEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { spring } from "@/lib/sillage/spring";

export interface BeforeAfterProps extends Omit<ComponentProps<"div">, "children"> {
  /** L'état d'avant. */
  before: ReactNode;
  /** L'état d'après, à la même taille. */
  after: ReactNode;
  /** Ce que montre chaque côté : « Sans skill », « Avec skill ». */
  sides: readonly [string, string];
  /**
   * Position de départ de la limite, en pourcentage.
   * @default 50
   */
  start?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  shown: "Version montrée",
  both: "Les deux",
  limit: (before: string, after: string) => `Limite entre ${before} et ${after}`,
  share: (before: string, percent: number) => `${before} sur ${percent} %`,
};

const clampShare = (v: number) => Math.max(0, Math.min(100, v));
/** 0 : tout au début, une version est cachée. 1 : presque. 2 : les deux se voient. 3 et 4 : l'autre bout. */
const zoneOf = (at: number) => [1, 8, 92, 99].filter((edge) => at >= edge).length;

/** Deux versions superposées et une limite que l'on déplace. Un bouton par côté montre chacune en entier. */
export function BeforeAfter({ before, after, sides, start = 50, labels, className = "", ...rest }: BeforeAfterProps) {
  const words = { ...LABELS, ...labels };
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(stage);
  const limit = useRef<HTMLDivElement>(null);
  /** La limite suit le doigt sans repasser par React, qui n'apprend que l'arrivée et le passage d'un bout. */
  const at = useRef(start);
  const [told, setTold] = useState(start);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);
  /** Écart entre le doigt et la limite au moment de la prise : elle ne saute pas sous lui. */
  const grip = useRef<number | null>(null);

  const put = (to: number, arrived = false) => {
    const was = zoneOf(at.current);
    at.current = clampShare(to);
    const whole = Math.round(at.current);
    stage.current?.style.setProperty("--at", `${at.current}%`);
    limit.current?.setAttribute("aria-valuenow", `${whole}`);
    limit.current?.setAttribute("aria-valuetext", words.share(sides[0], whole));
    if (arrived || was !== zoneOf(at.current)) setTold(at.current);
  };
  const glide = (to: number) => {
    stop.current();
    if (reduced) return put(to, true);
    stop.current = spring({ from: at.current * 10, to: to * 10, stiffness: 170, damping: 0.92, onFrame: (v) => put(v / 10), onRest: () => put(to, true) });
  };
  const rtl = () => stage.current !== null && getComputedStyle(stage.current).direction === "rtl";
  const shareAt = (x: number) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return at.current;
    return ((rtl() ? box.right - x : x - box.left) / box.width) * 100;
  };
  const keys = (e: KeyboardEvent) => {
    const step = rtl() ? -5 : 5;
    const to = { ArrowLeft: at.current - step, ArrowRight: at.current + step, Home: 0, End: 100 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    stop.current();
    put(to, true);
  };
  /** Tab mène à un bouton caché derrière l'autre version : la limite s'écarte pour le montrer. */
  const reveal = (e: FocusEvent, first: boolean) => {
    const box = e.target.getBoundingClientRect();
    const [a, b] = [shareAt(box.left), shareAt(box.right)];
    if (first ? Math.max(a, b) > at.current : Math.min(a, b) < at.current) glide(first ? 100 : 0);
  };
  const free = () => {
    if (grip.current === null) return;
    grip.current = null;
    setTold(at.current);
  };
  const zone = zoneOf(told);
  const side = zone < 2 ? 1 : zone > 2 ? 0 : null;
  const choice = "min-h-9 rounded-(--sr-radius-control) px-3 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:text-(--sr-ink) focus-visible:outline-2 aria-pressed:bg-(--sr-lift) aria-pressed:text-(--sr-ink) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]";
  return (
    <div {...rest} className={className}>
      <div role="group" aria-label={words.shown} className="mb-3 flex flex-wrap gap-1">
        {sides.map((name, i) => (
          <button key={name} type="button" aria-pressed={side === i} onClick={() => glide(i === 0 ? 100 : 0)} className={choice}>
            {name}
          </button>
        ))}
        <button type="button" aria-pressed={side === null} onClick={() => glide(50)} className={choice}>{words.both}</button>
      </div>
      <div ref={stage} className="relative isolate grid overflow-clip rounded-(--sr-radius-panel) border border-(--sr-rule)" style={{ ["--at" as string]: `${start}%` }}>
        {/* Chaque version est coupée à la limite : ce qui se voit se clique et se sélectionne, le reste ne gêne pas. */}
        <div role="group" aria-label={sides[1]} inert={zone === 4} onFocus={(e) => reveal(e, false)} className="col-start-1 row-start-1 min-w-0 [clip-path:inset(0_0_0_var(--at))] rtl:[clip-path:inset(0_var(--at)_0_0)]">{after}</div>
        <div role="group" aria-label={sides[0]} inert={zone === 0} onFocus={(e) => reveal(e, true)} className="col-start-1 row-start-1 min-w-0 [clip-path:inset(0_calc(100%-var(--at))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--at)))]">{before}</div>
        {/* Un cadre de la largeur de la scène, décalé d'autant de pour cent : la poignée se déplace sans rien remettre en page. */}
        <div className="pointer-events-none absolute inset-0 z-10 translate-x-(--at) rtl:-translate-x-(--at)">
          <div
            ref={limit}
            role="slider"
            aria-label={words.limit(...sides)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(told)}
            aria-valuetext={words.share(sides[0], Math.round(told))}
            tabIndex={0}
            onKeyDown={keys}
            onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
              if (e.button !== 0 || !e.isPrimary) return;
              stop.current();
              grip.current = shareAt(e.clientX) - at.current;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => grip.current !== null && put(shareAt(e.clientX) - grip.current)}
            onPointerUp={free}
            onPointerCancel={free}
            className="group pointer-events-auto absolute inset-y-0 start-0 w-11 -translate-x-1/2 cursor-ew-resize touch-pan-y outline-none select-none rtl:translate-x-1/2"
          >
            <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-(--sr-mark) forced-colors:bg-[ButtonText]" />
            <span className="absolute top-1/2 left-1/2 grid size-10 -translate-1/2 place-items-center rounded-full bg-(--sr-mark) text-(--sr-on-mark) group-focus-visible:outline-2 group-focus-visible:outline-offset-3 group-focus-visible:outline-(--sr-mark) forced-colors:border">
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" /></svg>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
