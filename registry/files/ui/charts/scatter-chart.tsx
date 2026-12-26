"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { acrossOf, heightOf, INKED, logScaleOf, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface ScatterDatum {
  label: string;
  x: number;
  y: number;
}

export interface ScatterAxis {
  /** Ce que mesure l'axe. */
  label: string;
  /** Écrit les valeurs et les graduations. */
  format?: (value: number) => string;
  /** Chaque pas multiplie au lieu d'ajouter. */
  log?: boolean;
  /** Le bon côté. Donné sur les deux axes, il permet de montrer ce que rien ne bat. */
  betterWhen?: "lower" | "higher";
}

export interface ScatterChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "onChange" | "title"> {
  /** Ce que montre le graphique, écrit comme une phrase. */
  title: string;
  /** Un point par chose comparée. */
  data: readonly ScatterDatum[];
  /** L'axe horizontal : son nom, son unité, et le bon côté. */
  x: ScatterAxis;
  /** L'axe vertical : son nom, son unité, et le bon côté. */
  y: ScatterAxis;
  /** Isole les points qu'aucun autre ne bat sur les deux axes. Sans lui, le composant s'en souvient seul. */
  frontier?: boolean;
  /** Appelé quand la personne montre ou cache la limite. */
  onFrontierChange?: (on: boolean) => void;
  /**
   * Limite montrée au départ, quand le composant tient lui-même cet état.
   * @default false
   */
  defaultFrontier?: boolean;
  /** Points toujours nommés. */
  named?: readonly string[];
  /** Point choisi, par son nom. */
  value?: string;
  /** Rend les points cliquables, par exemple pour ouvrir une fiche. */
  onChange?: (label: string) => void;
  /**
   * Hauteur de la zone tracée, en pixels.
   * @default 300
   */
  height?: number;
  /** Origine des données. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Parcourir les points\u00a0: ${title}`,
  frontier: "Ce que rien ne bat",
  kept: (count: number, total: number) => `${count} sur ${total} valent la peine d’être regardés`,
  beaten: (name: string) => `${name} fait mieux des deux côtés`,
  lower: "mieux quand c’est bas",
  higher: "mieux quand c’est haut",
  empty: "Aucun point à placer.",
};

type Better = "lower" | "higher";
const wins = (a: number, b: number, better: Better) => (better === "lower" ? a < b : a > b);

/** Rangs des points qu'aucun autre ne bat sur les deux axes, du meilleur x au moins bon. */
export function frontierOf(points: readonly Pick<ScatterDatum, "x" | "y">[], betterX: Better, betterY: Better): number[] {
  const order = points.map((_, i) => i).sort((i, j) => {
    const [a, b] = [points[i], points[j]];
    if (!a || !b) return 0;
    if (a.x !== b.x) return wins(a.x, b.x, betterX) ? -1 : 1;
    return a.y === b.y ? 0 : wins(a.y, b.y, betterY) ? -1 : 1;
  });
  let best: number | undefined;
  return order.filter((i) => {
    const y = points[i]?.y ?? 0;
    if (best !== undefined && !wins(y, best, betterY)) return false;
    best = y;
    return true;
  });
}

export type NameSide = "end" | "start" | "top" | "bottom";
const SIDES: readonly NameSide[] = ["end", "start", "top", "bottom"];
const DOT = 5;
const LINE = 16;

/**
 * De quel côté de son point écrire chaque nom, sans toucher un autre nom, un autre point ni le bord. `sides` va du côté préféré au dernier.
 * Les premiers servis sont les premiers de la liste. `null` : aucune place, le nom se lira en visant le point.
 */
export function sideOf(points: readonly (readonly [number, number])[], names: readonly { at: number; width: number }[], width: number, height: number, sides = SIDES): (NameSide | null)[] {
  const taken: [number, number, number, number][] = [];
  const free = ([a, b, c, d]: [number, number, number, number], own: number) =>
    a >= 0 && c <= width && b >= -LINE / 2 && d <= height + LINE / 2 && taken.every(([e, f, g, h]) => c < e || a > g || d < f || b > h) && points.every(([x, y], i) => i === own || x + DOT < a || x - DOT > c || y + DOT < b || y - DOT > d);
  return names.map(({ at, width: long }) => {
    const [x, y] = points[at] ?? [0, 0];
    const gap = DOT + 5;
    for (const side of sides) {
      const [a, b] = side === "end" ? [x + gap, y - LINE / 2] : side === "start" ? [x - gap - long, y - LINE / 2] : [x - long / 2, side === "top" ? y - gap - LINE + 2 : y + gap - 2];
      const box: [number, number, number, number] = [a, b, a + long, b + LINE];
      if (!free(box, at)) continue;
      taken.push(box);
      return side;
    }
    return null;
  });
}

const PLACE: Record<NameSide, string> = { end: "start-full top-1/2 ms-1.5 -translate-y-1/2", start: "end-full top-1/2 me-1.5 -translate-y-1/2", top: "bottom-full start-1/2 mb-0.5 -translate-x-1/2", bottom: "top-full start-1/2 mt-0.5 -translate-x-1/2" };

/** Deux mesures par point. Il sait dire lesquels aucun autre ne bat, et pour chacun des autres, qui fait mieux que lui. */
export function ScatterChart({ title, data, x, y, frontier, onFrontierChange, defaultFrontier = false, named = [], value, onChange, height = 300, note, labels, locale = "fr-FR", className = "", ...rest }: ScatterChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [inner, setInner] = useState(defaultFrontier);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = plot.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [across, up] = [x.log ? logScaleOf(data.map((d) => d.x), locale, x.format) : scaleOf(data.map((d) => d.x), locale, x.format), y.log ? logScaleOf(data.map((d) => d.y), locale, y.format) : scaleOf(data.map((d) => d.y), locale, y.format)];
  const spots = data.map((d) => [acrossOf(x.log ? Math.log10(d.x) : d.x, across.low, across.high), heightOf(y.log ? Math.log10(d.y) : d.y, up.low, up.high)] as const);
  const [writeX, writeY] = [x.format ?? writerIn(locale), y.format ?? writerIn(locale)];
  const [betterX, betterY] = [x.betterWhen, y.betterWhen];
  const best = useMemo(() => (betterX && betterY ? frontierOf(data, betterX, betterY) : []), [data, betterX, betterY]);
  const on = best.length > 0 && (frontier ?? inner);

  const shown = [...new Set([...data.flatMap((d, i) => (d.label === value || named.includes(d.label) ? [i] : [])), ...(on ? best : [])])];
  // Une lettre de cette taille fait six pixels et demi en moyenne : assez juste pour décider d'une place sans mesurer le texte.
  // Du côté où rien ne fait mieux, il n'y a ni point ni escalier : c'est là que les noms vont d'abord.
  const open: NameSide[] = [betterX === "lower" ? "start" : "end", betterY === "lower" ? "bottom" : "top"];
  const sides = sideOf(spots.map(([a, b]) => [(a / 100) * width, (b / 100) * height] as const), shown.map((i) => ({ at: i, width: (data[i]?.label.length ?? 0) * 6.5 + 4 })), width, height, on ? [...new Set([...open, ...SIDES])] : SIDES);
  const sideFor = (i: number) => sides[shown.indexOf(i)] ?? null;

  /** Qui bat ce point des deux côtés : le plus proche de ceux que rien ne bat. */
  const rival = (i: number) => {
    const d = data[i];
    if (!on || !d || best.includes(i) || !betterX || !betterY) return null;
    const far = (j: number) => Math.hypot((spots[j]?.[0] ?? 0) - (spots[i]?.[0] ?? 0), (spots[j]?.[1] ?? 0) - (spots[i]?.[1] ?? 0));
    return best.filter((j) => { const b = data[j]; return b && !wins(d.x, b.x, betterX) && !wins(d.y, b.y, betterY); }).sort((a, b) => far(a) - far(b))[0] ?? null;
  };
  const over = at === null ? null : rival(at);

  const aim = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [px, py] = [event.clientX - box.left, event.clientY - box.top];
    let [near, gap] = [-1, 44];
    spots.forEach(([a, b], i) => {
      const d = Math.hypot((a / 100) * box.width - px, (b / 100) * box.height - py);
      if (d < gap) [near, gap] = [i, d];
    });
    setAt(near < 0 ? null : near);
    return near;
  };
  const order = data.map((_, i) => i).sort((a, b) => (spots[a]?.[0] ?? 0) - (spots[b]?.[0] ?? 0));
  const tall = data.map((_, i) => i).sort((a, b) => (spots[b]?.[1] ?? 0) - (spots[a]?.[1] ?? 0));
  const rank = at === null ? order.length - 1 : order.indexOf(at);
  const press = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setAt(null);
    if ((event.key === "Enter" || event.key === " ") && at !== null && onChange) {
      event.preventDefault();
      return onChange(data[at]?.label ?? "");
    }
    // Gauche et droite suivent l'axe du bas, haut et bas suivent l'autre.
    const flat = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const rise = { ArrowDown: -1, ArrowUp: 1 }[event.key];
    const list = rise === undefined ? order : tall;
    const from = at === null ? list.length - 1 : list.indexOf(at);
    const next = event.key === "Home" ? 0 : event.key === "End" ? list.length - 1 : flat === undefined && rise === undefined ? undefined : at === null ? from : from + (flat ?? rise ?? 0);
    if (next === undefined) return;
    event.preventDefault();
    setAt(list[Math.max(0, Math.min(list.length - 1, next))] ?? null);
  };
  const tell = (i: number) => {
    const d = data[i];
    const by = rival(i);
    return d ? `${d.label}\u00a0: ${x.label} ${writeX(d.x)}, ${y.label} ${writeY(d.y)}${by === null ? "" : `. ${words.beaten(data[by]?.label ?? "")}`}` : "";
  };

  if (data.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  // Un escalier, pas une courbe : entre deux points, rien ne prouve qu'un intermédiaire existe.
  const [sideX, sideY] = [betterX === "lower" ? 100 : 0, betterY === "lower" ? 0 : 100];
  const stairs = on ? `M${spots[best[0] ?? 0]?.[0]} ${sideY}${best.map((i) => `H${spots[i]?.[0]}V${spots[i]?.[1]}`).join("")}H${sideX}` : "";
  // Trop serrées, une graduation sur deux.
  const every = Math.ceil((Math.max(...across.marks.map((t) => t.text.length)) * 7 + 22) / (width / Math.max(1, across.marks.length - 1)));
  const here = at === null ? null : { datum: data[at], spot: spots[at] };
  const axis = (a: ScatterAxis) => (
    <>
      {a.label}
      {a.betterWhen && <span className="text-(--sr-ink-3)">, {words[a.betterWhen]}</span>}
    </>
  );
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
        {best.length > 0 && (
          <label className="flex min-h-8 cursor-pointer items-center gap-2 text-(--sr-ink-2) hover:text-(--sr-ink) has-checked:text-(--sr-ink)">
            <input type="checkbox" checked={on} onChange={(e) => { setInner(e.target.checked); onFrontierChange?.(e.target.checked); }} className="size-4 accent-(--sr-mark)" />
            {words.frontier}
          </label>
        )}
      </div>
      <p aria-hidden="true" className="mt-1 min-h-6 text-(--sr-ink-2)">
        {here?.datum ? (
          <>
            <bdi className="font-medium text-(--sr-ink)">{here.datum.label}</bdi>
            <bdi className="ps-3 tabular-nums">{writeX(here.datum.x)}</bdi>
            <bdi className="ps-3 tabular-nums">{writeY(here.datum.y)}</bdi>
            {over !== null && <bdi className="ps-3 text-(--sr-ink)">{words.beaten(data[over]?.label ?? "")}</bdi>}
          </>
        ) : on ? <bdi>{words.kept(best.length, data.length)}</bdi> : null}
      </p>
      <div dir="ltr" className="mt-3 pe-2" style={{ paddingInlineStart: up.gutter }}>
        <p aria-hidden="true" className="pb-3 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)" style={{ marginInlineStart: `calc(${up.gutter} * -1)` }}>{axis(y)}</p>
        <div
          ref={plot}
          role="slider"
          tabIndex={0}
          aria-label={words.browse(title)}
          aria-valuemin={0}
          aria-valuemax={data.length - 1}
          aria-valuenow={rank}
          aria-valuetext={tell(order[rank] ?? 0)}
          onPointerMove={aim}
          onPointerDown={aim}
          onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
          onPointerCancel={() => setAt(null)}
          onBlur={() => setAt(null)}
          onClick={(e) => { if (at !== null && onChange && e.detail > 0) onChange(data[at]?.label ?? ""); }}
          onKeyDown={press}
          className={`relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-8 focus-visible:outline-2 ${onChange && at !== null ? "cursor-pointer" : ""}`}
          style={{ height }}
        >
          {up.marks.map((t) => (
            <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === up.low ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ top: `${heightOf(t.at, up.low, up.high)}%` }}>
              <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
            </span>
          ))}
          {on && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible transition-opacity duration-(--sr-dur-slow) starting:opacity-0" fill="none">
              <path d={stairs} stroke="var(--sr-edge)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {here?.spot && (
            <>
              <span aria-hidden="true" className="absolute start-0 border-t border-(--sr-ink-3)" style={{ top: `${here.spot[1]}%`, width: `${here.spot[0]}%` }} />
              <span aria-hidden="true" className="absolute bottom-0 border-s border-(--sr-ink-3)" style={{ left: `${here.spot[0]}%`, top: `${here.spot[1]}%` }} />
            </>
          )}
          {data.map((d, i) => {
            const spot = spots[i];
            const side = sideFor(i);
            const top = !on || best.includes(i);
            const lit = at === i || over === i || d.label === value;
            return (
              <span key={d.label} aria-hidden="true" className={`absolute ${lit ? "z-10" : ""}`} style={{ left: `${spot?.[0]}%`, top: `${spot?.[1]}%` }}>
                <span className={`absolute size-2.5 -translate-1/2 rounded-full outline-2 transition-[background-color,scale] duration-(--sr-dur-base) starting:scale-0 ${top ? "bg-(--sr-series-1)" : "bg-(--sr-series-0)"} ${lit ? "scale-140 outline-(--sr-ink) outline-offset-1" : "outline-(--sr-paper)"} ${INKED}`} />
                {side && <span className="absolute size-2.5 -translate-1/2"><span className={`absolute text-(length:--sr-text-xs)/[1.4] whitespace-nowrap ${PLACE[side]} ${lit ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>{d.label}</span></span>}
              </span>
            );
          })}
        </div>
        <div aria-hidden="true" className="relative mt-2 h-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums">
          {across.marks.filter((_, i) => i % every === 0).map((t, i, all) => (
            <span key={t.at} className="absolute whitespace-nowrap" style={{ left: `${acrossOf(t.at, across.low, across.high)}%`, translate: i === 0 ? "0" : i === all.length - 1 && t.at === across.high ? "-100%" : "-50%" }}>{t.text}</span>
          ))}
        </div>
        <p aria-hidden="true" className="mt-2 text-end text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{axis(x)}</p>
      </div>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
