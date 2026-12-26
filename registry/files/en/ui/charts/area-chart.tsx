"use client";

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { bandOf, feetOf, heightOf, INKED, lineOf, scaleOf, writerIn, type PlotPoint } from "@/lib/sillage/plot";

export interface AreaDatum {
  label: string;
  value: number;
}

export interface AreaChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** From oldest to newest, at regular intervals. */
  data: readonly AreaDatum[];
  /** Writes the values and the ticks. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /**
   * What is calculated over the chosen period.
   * @default "sum"
   */
  measure?: "sum" | "mean";
  /** Period chosen at the start, in ranks. */
  defaultRange?: readonly [number, number];
  /** @default 220 */
  height?: number;
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Browse the values: ${title}. Shift and the arrow keys select a range.`,
  sum: "in total",
  mean: "on average",
  whole: "over the whole period",
  between: (from: string, to: string) => `${from} to ${to}`,
  reset: "Show the whole period",
  empty: "No data for this period.",
};

/** A trend, and a question you ask by dragging: how much, between here and there? */
export function AreaChart({ title, data, format, measure = "sum", defaultRange, height = 220, note, labels, locale = "en-US", className = "", ...rest }: AreaChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const [range, setRange] = useState<readonly [number, number] | null>(defaultRange ?? null);
  const anchor = useRef<number | null>(null);
  const write = format ?? writerIn(locale, 1);
  const last = data.length - 1;
  // The area reads from zero, above as well as below.
  const { low, high, marks, gutter } = scaleOf([0, ...data.map((d) => d.value)], locale, format);
  const x = (i: number) => (last > 0 ? (i / last) * 100 : 50);
  const zero = heightOf(0, low, high);
  const line = data.map((d, i): PlotPoint => [x(i), heightOf(d.value, low, high)]);
  const ground = data.map((_, i): PlotPoint => [x(i), zero]);
  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const [from, to] = range ? [clamp(Math.min(...range)), clamp(Math.max(...range))] : [0, last];
  const inside = data.slice(from, to + 1);
  const total = inside.reduce((sum, d) => sum + d.value, 0);
  const result = measure === "sum" ? total : inside.length ? total / inside.length : 0;

  const indexOf = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return clamp(Math.round(((e.clientX - box.left) / box.width) * last));
  };
  const keys = (e: KeyboardEvent) => {
    const here = at ?? last;
    if (e.key === "Escape") {
      setRange(null);
      return setAt(null);
    }
    const next = { ArrowLeft: here - 1, ArrowRight: here + 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const to = clamp(next);
    if (e.shiftKey) {
      anchor.current ??= here;
      setRange([anchor.current, to]);
    } else anchor.current = null;
    setAt(to);
  };
  const spot = at === null ? null : line[at];
  if (data.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(--sr-ink-2)">{title}</figcaption>
        <p className="mt-3 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(--sr-ink-2)">{title}</figcaption>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3" aria-live="polite">
        <bdi className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">{write(result)}</bdi>
        <span className="text-(--sr-ink-2)">
          <bdi>{`${words[measure]}, ${range ? words.between(data[from]?.label ?? "", data[to]?.label ?? "") : words.whole}`}</bdi>
          {range && (
            <button
              type="button"
              onClick={() => {
                setRange(null);
                plot.current?.focus();
              }}
              className="ms-3 py-1 underline underline-offset-4 outline-(--sr-mark) hover:text-(--sr-ink) focus-visible:outline-2"
            >
              {words.reset}
            </button>
          )}
        </span>
      </p>
      <div dir="ltr" className="mt-6" style={{ paddingInlineStart: gutter }}>
        <div
          ref={plot}
          role="slider"
          tabIndex={0}
          aria-label={words.browse(title)}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={at ?? last}
          aria-valuetext={`${data[at ?? last]?.label ?? ""}: ${write(data[at ?? last]?.value ?? 0)}`}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            anchor.current = indexOf(e);
          }}
          onPointerMove={(e) => {
            const i = indexOf(e);
            setAt(i);
            if (anchor.current !== null && e.buttons && i !== anchor.current) setRange([anchor.current, i]);
          }}
          onPointerUp={(e) => {
            // A simple click clears the selection: no need to aim at a button.
            if (anchor.current === indexOf(e)) setRange(null);
            anchor.current = null;
          }}
          onPointerCancel={() => {
            anchor.current = null;
            setAt(null);
          }}
          onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={keys}
          className="relative cursor-crosshair touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 select-none focus-visible:outline-2"
          style={{ height }}
        >
          {marks.map((t) => (
            <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === 0 ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ top: `${heightOf(t.at, low, high)}%` }}>
              <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
            </span>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)]" fill="none">
            <path d={bandOf(line, ground)} fill="var(--sr-series-1)" opacity={range ? 0.05 : 0.14} />
            <path d={lineOf(line)} stroke="var(--sr-series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={range ? 0.4 : 1} />
            {range && (
              <>
                <path d={bandOf(line.slice(from, to + 1), ground.slice(from, to + 1))} fill="var(--sr-series-1)" opacity="0.26" />
                <path d={lineOf(line.slice(from, to + 1))} stroke="var(--sr-series-1)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </>
            )}
          </svg>
          {range && [from, to].map((i) => <span key={i} aria-hidden="true" className="absolute inset-y-0 w-px bg-(--sr-ink-2)" style={{ left: `${x(i)}%` }} />)}
          {spot && at !== null && (
            <>
              <span aria-hidden="true" className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--sr-series-1) outline-2 outline-(--sr-paper) ${INKED}`} style={{ left: `${spot[0]}%`, top: `${spot[1]}%` }} />
              <span className="pointer-events-none absolute z-10 rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-card) px-2.5 py-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap" style={{ left: `${spot[0]}%`, top: `${spot[1]}%`, translate: `${spot[0] > 70 ? "calc(-100% - 12px)" : "12px"} -50%` }}>
                <span className="font-medium tabular-nums">{write(data[at]?.value ?? 0)}</span> <span className="text-(--sr-ink-2)">{data[at]?.label}</span>
              </span>
            </>
          )}
        </div>
        <p aria-hidden="true" className="relative mt-2 h-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{feetOf(last).map((i) => <span key={i} className="absolute whitespace-nowrap" style={{ left: `${x(i)}%`, translate: `${-x(i)}%` }}>{data[i]?.label}</span>)}</p>
      </div>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
