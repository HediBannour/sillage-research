"use client";

import { useId, useState, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { INKED, percentIn, scaleOf, writerIn } from "@/lib/sillage/plot";

export interface StackDatum {
  label: string;
  /** One value per series, in order. Never negative: a part cannot be taken away from a total. */
  values: readonly number[];
}

export interface StackedBarChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** Name of the series. Beyond four, the fourth and the next ones go together under “Others”. */
  series: readonly string[];
  /** One column per row. */
  data: readonly StackDatum[];
  /**
   * Quantities, or share of each column.
   * @default "amount"
   */
  defaultMode?: "amount" | "share";
  /** Series isolated at the start. */
  defaultFocus?: string;
  /** Writes the values and the ticks. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /** @default 240 */
  height?: number;
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Browse the columns: ${title}`,
  unit: "Unit",
  amount: "Amounts",
  share: "Shares",
  others: "Other",
  total: (value: string) => `total ${value}`,
  empty: "No data for this period.",
};

/** The order is fixed: a series keeps its color, even when another is isolated. */
const PAINTS = ["bg-(--sr-series-1)", "bg-(--sr-series-2)", "bg-(--sr-series-3)", "bg-(--sr-series-0)"];

/** A total and what it is made of. Isolating a series sets it on the baseline, where it can finally be compared. */
export function StackedBarChart({ title, series, data, defaultMode = "amount", defaultFocus, format, height = 240, note, labels, locale = "en-US", className = "", ...rest }: StackedBarChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [mode, setMode] = useState(defaultMode);
  // Four colors can be told apart, not five: the rest goes together rather than sharing a gray.
  const folded = series.length > PAINTS.length;
  const names = folded ? [...series.slice(0, PAINTS.length - 1), words.others] : series;
  const columns = data.map((d) => {
    const values = series.map((_, s) => Math.max(0, d.values[s] ?? 0));
    const kept = folded ? [...values.slice(0, PAINTS.length - 1), values.slice(PAINTS.length - 1).reduce((a, b) => a + b, 0)] : values;
    return { label: d.label, values: kept, total: kept.reduce((a, b) => a + b, 0) };
  });
  const [focus, setFocus] = useState<number | null>(() => {
    const rank = defaultFocus ? names.indexOf(defaultFocus) : -1;
    return rank < 0 ? null : rank;
  });
  const share = mode === "share";
  // Beyond eight, one name in two, in three…: a whole name is better than eight cut ones.
  const every = Math.ceil(columns.length / 8);
  const percent = percentIn(locale);
  const plain = format ?? writerIn(locale);
  const { high: top, marks, gutter } = share
    ? scaleOf([0, 100], locale, (v) => percent(v / 100))
    : scaleOf([0, ...columns.map((c) => (focus === null ? c.total : (c.values[focus] ?? 0)))], locale, format);
  const write = (v: number) => (share ? percent(v / 100) : plain(v));
  const part = (r: number, s: number) => {
    const v = columns[r]?.values[s] ?? 0;
    return share ? (v / (columns[r]?.total || 1)) * 100 : v;
  };
  const { at, bind } = useProbe({
    count: columns.length,
    bands: true,
    label: words.browse(title),
    read: (i) => `${columns[i]?.label ?? ""}: ${names.map((name, s) => `${name} ${write(part(i, s))}`).join(", ")}, ${words.total(plain(columns[i]?.total ?? 0))}`,
  });
  if (columns.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <fieldset className="flex gap-4 text-(--sr-ink-2)">
          <legend className="sr-only">{words.unit}</legend>
          {(["amount", "share"] as const).map((key) => (
            <label key={key} className="flex min-h-8 cursor-pointer items-center underline decoration-transparent underline-offset-4 hover:text-(--sr-ink) has-checked:text-(--sr-ink) has-checked:decoration-current has-focus-visible:outline-2 has-focus-visible:outline-(--sr-mark)">
              <input type="radio" name={id} checked={mode === key} onChange={() => setMode(key)} className="sr-only" />
              {words[key]}
            </label>
          ))}
        </fieldset>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-1 gap-y-1">
        {names.map((name, s) => (
          <li key={name}>
            <button type="button" aria-pressed={focus === s} onClick={() => setFocus(focus === s ? null : s)} className={`-ms-2 flex min-h-8 items-center gap-2 rounded-(--sr-radius-control) px-2 outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 ${focus === null || focus === s ? "" : "text-(--sr-ink-3)"}`}>
              <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${INKED} ${PAINTS[s] ?? "bg-(--sr-series-0)"} ${focus === null || focus === s ? "" : "opacity-30"}`} />
              {name}
              {at !== null && <span className="text-(--sr-ink-2) tabular-nums">{write(part(at, s))}</span>}
            </button>
          </li>
        ))}
      </ul>
      <div dir="ltr" className="mt-5" style={{ paddingInlineStart: gutter }}>
        <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
          {marks.map((t) => (
            <span key={t.at} aria-hidden="true" className={`absolute inset-x-0 border-t ${t.at === 0 ? "border-(--sr-edge)" : "border-(--sr-rule)"}`} style={{ bottom: `${(t.at / top) * 100}%` }}>
              <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
            </span>
          ))}
          <div className="absolute inset-0 flex">
            {columns.map((_, r) => {
              let base = 0;
              const bottoms = names.map((_, s) => {
                if (focus !== null) return s === focus ? 0 : null;
                const from = base;
                base += part(r, s);
                return from;
              });
              return (
                <span key={r} className={`relative flex-1 transition-opacity duration-(--sr-dur-quick) ${at === null || at === r ? "" : "opacity-45"}`}>
                  {names.map((name, s) => {
                    const from = bottoms[s];
                    const last = focus === s || (focus === null && s === names.length - 1);
                    return (
                      <span
                        key={name}
                        aria-hidden="true"
                        className={`absolute inset-x-[max(1px,16%)] border-(--sr-paper) transition-[bottom,height,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-move) starting:bottom-0! starting:h-0! ${INKED} ${PAINTS[s] ?? "bg-(--sr-series-0)"} ${last ? "rounded-t-(--sr-radius-inner)" : "border-t-2"}`}
                        style={{ bottom: `${((from ?? 0) / top) * 100}%`, height: `${from === null ? 0 : (part(r, s) / top) * 100}%`, opacity: from === null ? 0 : 1 }}
                      />
                    );
                  })}
                </span>
              );
            })}
          </div>
        </div>
        <div aria-hidden="true" className="mt-2 flex text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{columns.map((c, i) => <span key={i} className={`flex min-w-0 flex-1 justify-center whitespace-nowrap ${at === i ? "text-(--sr-ink)" : ""}`}>{i % every === 0 && <span>{c.label}</span>}</span>)}</div>
      </div>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
