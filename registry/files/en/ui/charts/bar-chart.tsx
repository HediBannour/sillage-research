"use client";

import { useId, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { heightOf, INKED, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface BarDatum {
  label: string;
  value: number;
}

export interface BarChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** What the chart shows, written as a sentence. */
  title: string;
  /** One value per column, in display order. */
  data: readonly BarDatum[];
  /** Reference line: a goal, an average. */
  target?: { value: number; label: string };
  /** Column highlighted at rest, by its name. By default, none is. */
  highlight?: string;
  /** Writes the values and the ticks. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /**
   * Height of the plotted area, in pixels.
   * @default 220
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
  browse: (title: string) => `Browse the columns: ${title}`,
  empty: "No data for this period.",
};

/** Columns standing on zero. The one you point at writes its value above itself, the others fade. */
export function BarChart({ title, data, target, highlight, format, height = 220, note, labels, locale = "en-US", className = "", ...rest }: BarChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const write = format ?? writerIn(locale);
  const { at, bind } = useProbe({ count: data.length, bands: true, label: words.browse(title), read: (i) => `${data[i]?.label ?? ""}: ${write(data[i]?.value ?? 0)}` });
  // The axis always starts from zero: a column is read by its length.
  const { low, high, marks, gutter } = scaleOf([0, ...data.map((d) => d.value), ...(target ? [target.value] : [])], locale, format);
  const y = (v: number) => heightOf(v, low, high);
  const pinned = data.findIndex((d) => d.label === highlight);
  const lit = at ?? (pinned < 0 ? null : pinned);
  // Beyond a dozen, one name in two, in three… but always the first.
  const every = Math.ceil(data.length / 12);
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
      {data.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <div dir="ltr" className={`mt-8 ${target ? "pe-16" : ""}`} style={{ paddingInlineStart: gutter }}>
          <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
            {marks.map((t) => (
              <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === 0 ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ top: `${y(t.at)}%` }}>
                <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
              </span>
            ))}
            <div className="absolute inset-0 flex">
              {data.map((d, i) => {
                const [top, bottom] = d.value >= 0 ? [y(d.value), y(0)] : [y(0), y(d.value)];
                return (
                  <span key={i} className="relative flex-1">
                    <span
                      className={`absolute inset-x-[max(1px,14%)] transition-[opacity,scale] duration-(--sr-dur-slow) ease-(--sr-ease-enter) starting:scale-y-0 ${d.value >= 0 ? "origin-bottom rounded-t-(--sr-radius-inner)" : "origin-top rounded-b-(--sr-radius-inner)"} bg-(--sr-series-1) ${INKED} ${lit === null || lit === i ? "" : "opacity-35"}`}
                      style={{ top: `${top}%`, height: `${bottom - top}%` }}
                    />
                    {lit === i && <span className="absolute inset-x-0 z-10 flex justify-center" style={{ top: `${top}%` }}><span className="absolute bottom-1.5 rounded-(--sr-radius-inner) bg-(--sr-paper) px-1.5 font-medium whitespace-nowrap tabular-nums">{write(d.value)}</span></span>}
                  </span>
                );
              })}
            </div>
            {target && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-dashed border-(--sr-ink-2)" style={{ top: `${y(target.value)}%` }}>
                <span className="absolute start-full -translate-y-1/2 ps-2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2)">{target.label}</span>
              </span>
            )}
          </div>
          <div aria-hidden="true" className="mt-2 flex text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
            {data.map((d, i) => <span key={i} className={`flex-1 text-center whitespace-nowrap ${lit === i ? "text-(--sr-ink)" : ""}`}>{i % every === 0 ? <span className="inline-block -mx-4">{d.label}</span> : ""}</span>)}
          </div>
        </div>
      )}
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
