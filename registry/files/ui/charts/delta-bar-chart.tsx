"use client";

import { useMemo, type ComponentProps } from "react";
import { INKED, percentIn, writerIn } from "@/lib/sillage/plot";

export interface DeltaDatum {
  label: string;
  before: number;
  after: number;
}

export interface DeltaBarChartProps extends Omit<ComponentProps<"figure">, "children" | "title"> {
  /** Ce qui est comparé, avec l'unité : « Latence au 95e centile, en ms ». */
  title: string;
  /** Une ligne par élément : valeur avant, valeur après. */
  data: readonly DeltaDatum[];
  /** Le sens du progrès. « lower » pour un coût ou un délai. */
  betterWhen: "higher" | "lower";
  /**
   * Écart en valeur ou en pourcentage de l'avant.
   * @default "absolute"
   */
  mode?: "absolute" | "percent";
  /** Écart en dessous duquel une ligne est considérée stable, dans l'unité affichée. */
  noise?: number;
  /** Mise en forme des valeurs. */
  format?: (value: number) => string;
  /** Période ou origine des données. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  better: "Mieux",
  worse: "Moins bien",
  steady: "stable",
  fresh: "parti de zéro",
  span: (before: string, after: string) => `${before} puis ${after}`,
  empty: "Aucune ligne à comparer. Il faut au moins une valeur avant et après.",
};

export interface DeltaRow extends DeltaDatum {
  /** Écart affiché. `null` pour un pourcentage depuis zéro, qui n'existe pas. */
  delta: number | null;
  steady: boolean;
  good: boolean;
}

/** Les écarts, du plus grand au plus petit. Une ligne partie de zéro passe devant : aucun pourcentage ne dirait son ampleur. */
export function deltasOf(data: readonly DeltaDatum[], betterWhen: "higher" | "lower", mode: "absolute" | "percent", noise: number): DeltaRow[] {
  const size = (row: DeltaRow) => (row.delta === null ? Infinity : Math.abs(row.delta));
  return data
    .map((d) => {
      const change = d.after - d.before;
      const delta = mode === "absolute" || change === 0 ? change : d.before === 0 ? null : (change / Math.abs(d.before)) * 100;
      return { ...d, delta, steady: delta !== null && Math.abs(delta) <= noise, good: change > 0 === (betterWhen === "higher") };
    })
    .sort((a, b) => (size(a) === size(b) ? 0 : size(b) - size(a)));
}

/** Ce qui a changé, dans quel sens, et si c'est une bonne nouvelle. */
export function DeltaBarChart({ title, data, betterWhen, mode = "absolute", noise = 0, format, note, labels, locale = "fr-FR", className = "", ...rest }: DeltaBarChartProps) {
  const text = { ...LABELS, ...labels };
  const rows = useMemo(() => deltasOf(data, betterWhen, mode, noise), [data, betterWhen, mode, noise]);
  const write = format ?? writerIn(locale, 1);
  const percent = percentIn(locale, 1);

  const low = Math.min(0, ...rows.map((r) => r.delta ?? 0));
  const high = Math.max(0, ...rows.map((r) => r.delta ?? 0));
  const span = high - low || 1;
  const at = (v: number) => ((v - low) / span) * 100;
  const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${mode === "percent" ? percent(Math.abs(v) / 100) : write(Math.abs(v))}`;

  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</span>
        <span className="flex gap-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
          <Key className="bg-(--sr-good)" label={text.better} />
          <Key className="bg-(--sr-bad)" label={text.worse} />
        </span>
      </figcaption>
      {rows.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{text.empty}</p>
      ) : (
        <ul className="mt-3">
          {rows.map((r) => {
            const value = r.delta ?? 0;
            const start = at(Math.min(0, value));
            const end = at(Math.max(0, value));
            return (
              <li key={r.label} className="grid grid-cols-1 items-center border-t border-(--sr-rule) py-2 transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) @md:grid-cols-[minmax(9rem,30%)_1fr]">
                <span className="min-w-0 pe-4">
                  <bdi className="block truncate rtl:text-right">{r.label}</bdi>
                  <span className="text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums"><bdi>{text.span(write(r.before), write(r.after))}</bdi></span>
                </span>
                {/* Marges fixes : les étiquettes se posent au bout des barres sans jamais être coupées. */}
                <span className="relative mx-20 block h-8">
                  <span aria-hidden="true" className="absolute inset-y-0 border-s border-(--sr-edge)" style={{ insetInlineStart: `${at(0)}%` }} />
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2 transition-[clip-path] duration-(--sr-dur-slow) ease-(--sr-ease-move) rtl:-scale-x-100 ${INKED} ${
                      r.steady ? "bg-(--sr-series-0)" : r.good ? "bg-(--sr-good)" : "bg-(--sr-bad)"
                    }`}
                    style={{
                      clipPath: `inset(0 ${100 - end}% 0 ${start}% round ${value >= 0 ? "0 4px 4px 0" : "4px 0 0 4px"})`,
                    }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 px-2 font-medium whitespace-nowrap tabular-nums"
                    style={value >= 0 ? { insetInlineStart: `${end}%` } : { insetInlineEnd: `${100 - start}%` }}
                  >
                    <bdi>{r.delta === null ? write(r.after) : signed(value)}</bdi>
                    {(r.steady || r.delta === null) && <span className="ms-1.5 font-normal text-(--sr-ink-3)">{r.steady ? text.steady : text.fresh}</span>}
                    {!r.steady && <span className="sr-only"> ({r.good ? text.better : text.worse})</span>}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {note && <p className="mt-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{note}</p>}
    </figure>
  );
}

function Key({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-2.5 rounded-[2px] ${INKED} ${className}`} />
      {label}
    </span>
  );
}
