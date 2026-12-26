"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { acrossOf, heightOf, INKED, logScaleOf, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface ScatterDatum {
  label: string;
  x: number;
  y: number;
}

export interface ScatterAxis {
  /** What the axis measures. */
  label: string;
  /** Writes the values and the ticks. */
  format?: (value: number) => string;
  /** Each step multiplies instead of adding. */
  log?: boolean;
  /** The good side. Given on both axes, it lets the chart show what nothing beats. */
  betterWhen?: "lower" | "higher";
}

export interface ScatterChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "onChange" | "title"> {
  /** What the chart shows, written as a sentence. */
  title: string;
  /** One point per thing compared. */
  data: readonly ScatterDatum[];
  /** The horizontal axis: its name, its unit, and the good side. */
  x: ScatterAxis;
  /** The vertical axis: its name, its unit, and the good side. */
  y: ScatterAxis;
  /** Isolates the points no other beats on both axes. Without it, the component remembers it on its own. */
  frontier?: boolean;
  /** Called when the person shows or hides the frontier. */
  onFrontierChange?: (on: boolean) => void;
  /**
   * Frontier shown at the start, when the component holds this state itself.
   * @default false
   */
  defaultFrontier?: boolean;
  /** Points always named. */
  named?: readonly string[];
  /** Point chosen, by its name. */
  value?: string;
  /** Makes the points clickable, for example to open a detail view. */
  onChange?: (label: string) => void;
  /**
   * Height of the plotted area, in pixels.
   * @default 300
   */
  height?: number;
  /** Origin of the data. */
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Browse the points: ${title}`,
  frontier: "Nothing beats these",
  kept: (count: number, total: number) => `${count} of ${total} are worth a look`,
  beaten: (name: string) => `${name} does better on both`,
  lower: "lower is better",
  higher: "higher is better",
  empty: "No points to place.",
};

type Better = "lower" | "higher";
const wins = (a: number, b: number, better: Better) => (better === "lower" ? a < b : a > b);

/** Ranks of the points no other beats on both axes, from the best x to the least good. */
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
 * On which side of its point to write each name, without touching another name, another point or the edge. `sides` goes from the preferred side to the last.
 * First come, first served, in the order of the list. `null`: no room, the name will be read by aiming at the point.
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

/** Two measures per point. It can tell which ones no other beats, and for each of the others, who does better. */
export function ScatterChart({ title, data, x, y, frontier, onFrontierChange, defaultFrontier = false, named = [], value, onChange, height = 300, note, labels, locale = "en-US", className = "", ...rest }: ScatterChartProps) {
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
  // A letter of this size is six and a half pixels wide on average: accurate enough to decide on a place without measuring the text.
  // On the side where nothing does better, there is neither a point nor a staircase: names go there first.
  const open: NameSide[] = [betterX === "lower" ? "start" : "end", betterY === "lower" ? "bottom" : "top"];
  const sides = sideOf(spots.map(([a, b]) => [(a / 100) * width, (b / 100) * height] as const), shown.map((i) => ({ at: i, width: (data[i]?.label.length ?? 0) * 6.5 + 4 })), width, height, on ? [...new Set([...open, ...SIDES])] : SIDES);
  const sideFor = (i: number) => sides[shown.indexOf(i)] ?? null;

  /** Who beats this point on both sides: the closest of those nothing beats. */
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
    // Left and right follow the bottom axis, up and down follow the other.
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
    return d ? `${d.label}: ${x.label} ${writeX(d.x)}, ${y.label} ${writeY(d.y)}${by === null ? "" : `. ${words.beaten(data[by]?.label ?? "")}`}` : "";
  };

  if (data.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  // A staircase, not a curve: between two points, nothing proves that an intermediate one exists.
  const [sideX, sideY] = [betterX === "lower" ? 100 : 0, betterY === "lower" ? 0 : 100];
  const stairs = on ? `M${spots[best[0] ?? 0]?.[0]} ${sideY}${best.map((i) => `H${spots[i]?.[0]}V${spots[i]?.[1]}`).join("")}H${sideX}` : "";
  // Too tight, one tick in two.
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
