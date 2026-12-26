"use client";

import { useId, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { acrossOf, INKED, logScaleOf, percentIn, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface SpreadChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** What is measured, written as a sentence. */
  title: string;
  /** Every measurement, one by one, in any order. */
  data: readonly number[];
  /** What is counted, in the plural: “calls”, “orders”. */
  noun?: string;
  /** The accepted limit. The person moves it to see how many measurements exceed it. */
  limit?: number;
  /** Called while the limit is moving. */
  onLimitChange?: (limit: number) => void;
  /** Limit at the start, if the component remembers it on its own. */
  defaultLimit?: number;
  /**
   * Marks set on the measurements: 0.5 is the median, 0.95 the value that 95 measurements out of 100 do not exceed.
   * @default [0.5, 0.95, 0.99]
   */
  marks?: readonly number[];
  /**
   * Each step of the axis multiplies instead of adding. For measurements that vary a hundredfold.
   * @default false
   */
  log?: boolean;
  /** Writes the measurements and the ticks. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /**
   * Height of the plotted area, in pixels.
   * @default 180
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
  noun: "readings",
  browse: (title: string) => `Browse the distribution: ${title}`,
  worst: (value: string) => `One in a hundred is over ${value}`,
  most: (share: string, value: string) => `${share} under ${value}`,
  between: (low: string, high: string) => `${low} to ${high}`,
  beyond: (low: string) => `${low} and over`,
  count: (count: string, noun: string, share: string) => `${count} ${noun}, ${share}`,
  limit: "Limit",
  passed: (share: string, limit: string) => `${share} stay under ${limit}`,
  over: (count: string, noun: string) => `${count} ${noun} over it`,
  none: "none over it",
  empty: "No data for this period.",
};

/** The smallest measurement that `share` of the measurements do not exceed. `sorted` goes from smallest to largest. */
export function quantileOf(sorted: readonly number[], share: number): number {
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(share * sorted.length - 1e-9) - 1))] ?? 0;
}

/** How many measurements do not exceed `limit`. */
export function countUnder(sorted: readonly number[], limit: number): number {
  let [low, high] = [0, sorted.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((sorted[middle] ?? 0) <= limit) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** A step made by hand: two digits are enough for a limit, “1.2 s” and not “1.2043 s”. */
export function roundLimit(value: number): number {
  if (value <= 0) return 0;
  const power = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Number((Math.round(value / power) * power).toPrecision(6));
}

const COLUMNS = 64;

/** An average hides the worst waits. Here every measurement can be seen, and you set by hand the one you accept. */
export function SpreadChart({ title, data, noun, limit, onLimitChange, defaultLimit, marks = [0.5, 0.95, 0.99], log = false, format, height = 180, note, labels, locale = "en-US", className = "", ...rest }: SpreadChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [inner, setInner] = useState(defaultLimit);
  const line = limit ?? inner;
  const write = format ?? writerIn(locale);
  const count = writerIn(locale, 0);
  const share = percentIn(locale, 1);
  const sorted = data.filter((v) => Number.isFinite(v) && (!log || v > 0)).sort((a, b) => a - b);
  const total = sorted.length;
  const things = noun ?? words.noun;

  // A few giant measurements would crush all the others against the edge: past a point, they share the last column.
  const most = sorted.at(-1) ?? 1;
  const wide = quantileOf(sorted, 0.99);
  const cut = !log && most > wide * 1.6;
  const scale = log ? logScaleOf([...sorted, ...(line ? [line] : [])], locale, format) : scaleOf([Math.min(0, sorted[0] ?? 0), cut ? wide * 1.15 : most, ...(line ? [line] : [])], locale, format);
  const { low, high } = scale;
  const unit = (v: number) => (log ? Math.log10(Math.max(v, 1e-12)) : v);
  const value = (x: number) => (log ? 10 ** (low + (x / 100) * (high - low)) : low + (x / 100) * (high - low));
  const x = (v: number) => Math.max(0, Math.min(100, acrossOf(unit(v), low, high)));
  const bins = Array.from({ length: COLUMNS }, () => 0);
  for (const v of sorted) {
    const at = Math.min(COLUMNS - 1, Math.floor((x(v) / 100) * COLUMNS));
    bins[at] = (bins[at] ?? 0) + 1;
  }
  const tall = Math.max(1, ...bins);
  const edge = (i: number) => value((i / COLUMNS) * 100);
  const spans = cut && most > value(100);
  const nameOf = (i: number) => (spans && i === COLUMNS - 1 ? words.beyond(write(edge(i))) : words.between(write(edge(i)), write(edge(i + 1))));
  const amount = (i: number) => words.count(count(bins[i] ?? 0), things, share((bins[i] ?? 0) / (total || 1)));
  const { at, bind } = useProbe({ count: COLUMNS, bands: true, label: words.browse(title), read: (i) => `${nameOf(i)}: ${amount(i)}` });

  const under = line === undefined ? total : countUnder(sorted, line);
  const move = (next: number) => {
    const kept = Math.max(value(0), Math.min(value(100), roundLimit(next)));
    setInner(kept);
    onLimitChange?.(kept);
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.parentElement?.getBoundingClientRect();
    if (box?.width) move(value(((event.clientX - box.left) / box.width) * 100));
  };
  const press = (event: KeyboardEvent) => {
    if (line === undefined) return;
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[event.key];
    const to = event.key === "Home" ? 0 : event.key === "End" ? 100 : by === undefined ? undefined : x(line) + (by * 100) / 96;
    if (to === undefined) return;
    event.preventDefault();
    move(value(to));
  };
  const said = line === undefined ? "" : words.passed(share(under / (total || 1)), write(line));

  if (total === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  const bars = (tone: string) =>
    bins.map((n, i) => (
      <span key={i} className="flex h-full flex-1 items-end">
        {n > 0 && <span className={`mx-[max(0.5px,8%)] w-full origin-bottom rounded-t-[1.5px] transition-[scale] duration-(--sr-dur-slow) ease-(--sr-ease-enter) starting:scale-y-0 ${tone} ${INKED} ${at === null || at === i ? "" : "opacity-45"}`} style={{ height: `max(2px, ${(n / tall) * 100}%)` }} />}
      </span>
    ));
  const split = line === undefined ? 100 : x(line);
  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
      <p aria-hidden="true" className="mt-1 min-h-6 text-(--sr-ink-2)">
        <bdi>{at === null ? words.worst(write(quantileOf(sorted, 0.99))) : nameOf(at)}</bdi>
        {at !== null && <bdi className="ps-3 text-(--sr-ink) tabular-nums">{amount(at)}</bdi>}
      </p>
      <div dir="ltr" className="mt-3">
        {/* Band of the marks and the handle, above the columns. */}
        <div className="relative">
          <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
            <div aria-hidden="true" className="absolute inset-0 top-9 flex" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>{bars("bg-(--sr-series-1)")}</div>
            <div aria-hidden="true" className="absolute inset-0 top-9 flex" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>{bars("bg-(--sr-bad)")}</div>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 border-b border-(--sr-edge)" />
            {marks.map((m, i) => {
              const v = quantileOf(sorted, m);
              const near = i > 0 && x(v) - x(quantileOf(sorted, marks[i - 1] ?? 0)) < 9 && i % 2 === 1;
              return (
                <span key={m} aria-hidden="true" className={`absolute bottom-0 border-s border-(--sr-ink-3) ${near ? "top-9" : "top-5"}`} style={{ left: `${x(v)}%` }}>
                  <span className="absolute bottom-full -translate-x-1/2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2) tabular-nums">{share(m)}</span>
                </span>
              );
            })}
          </div>
          {line !== undefined && (
            <span
              role="slider"
              tabIndex={0}
              aria-label={words.limit}
              aria-valuemin={value(0)}
              aria-valuemax={value(100)}
              aria-valuenow={line}
              aria-valuetext={`${write(line)}. ${said}`}
              onPointerDown={(e) => {
                if (e.button !== 0 || !e.isPrimary) return;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && drag(e)}
              onKeyDown={press}
              className="group absolute inset-y-0 z-10 w-8 -translate-x-1/2 cursor-ew-resize touch-none outline-none"
              style={{ left: `${split}%` }}
            >
              <span className={`absolute top-9 bottom-0 start-1/2 w-0.5 -translate-x-1/2 bg-(--sr-mark) ${INKED}`} />
              <span className="absolute start-1/2 bottom-0 grid h-7 w-4 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full bg-(--sr-mark) outline-2 outline-(--sr-paper) group-focus-visible:outline-(--sr-mark) group-focus-visible:outline-offset-2">
                <span className="h-2.5 w-1 border-x border-(--sr-on-mark)" />
              </span>
            </span>
          )}
        </div>
        <div aria-hidden="true" className="relative mt-5 h-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums">
          {scale.marks.map((t, i) => (
            <span key={t.at} className="absolute whitespace-nowrap @max-sm:nth-[even]:hidden" style={{ left: `${acrossOf(t.at, low, high)}%`, translate: i === 0 ? "0" : i === scale.marks.length - 1 ? "-100%" : "-50%" }}>{t.text}</span>
          ))}
        </div>
      </div>
      {line !== undefined && (
        <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <output className="font-medium tabular-nums"><bdi>{said}</bdi></output>
          <span className={`tabular-nums ${under === total ? "text-(--sr-ink-2)" : "text-(--sr-bad)"}`}><bdi>{under === total ? words.none : words.over(count(total - under), things)}</bdi></span>
        </p>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-(--sr-rule) pt-3 text-(--sr-ink-2) tabular-nums">
        {marks.map((m) => <li key={m}><bdi>{words.most(share(m), write(quantileOf(sorted, m)))}</bdi></li>)}
      </ul>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
