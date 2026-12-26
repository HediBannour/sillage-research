"use client";

import { useId, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { INKED, percentIn, writerIn } from "@/lib/sillage/plot";

export interface MetricPoint {
  /** Le jour, la semaine, l'heure : « 12 décembre ». */
  label: string;
  value: number;
}

export interface SparklineMetricProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** Ce qui est mesuré. */
  title: string;
  /** Du plus ancien au plus récent. */
  data: readonly MetricPoint[];
  /** La période d'avant : tracée en pointillé, et base de l'écart. Plus longue que `data`, elle se compare à la même date. */
  previous?: readonly number[];
  /**
   * Valeur mise en avant : le dernier point, la somme ou la moyenne de la période.
   * @default "last"
   */
  summary?: "last" | "sum" | "mean";
  /**
   * Le sens du progrès. « lower » pour un coût ou un délai.
   * @default "higher"
   */
  betterWhen?: "higher" | "lower";
  /** Mise en forme des valeurs. */
  format?: (value: number) => string;
  /**
   * Remplit l'aire sous la courbe. L'axe part alors de zéro : une surface coupée exagérerait les écarts.
   * Sans l'aire, l'axe se resserre sur les valeurs, pour lire une variation de 99,2 à 99,9 %.
   * @default true
   */
  area?: boolean;
  /** Ce à quoi l'écart se compare : « sur les 30 jours d'avant ». */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  steady: "stable",
  empty: "Pas encore de mesure.",
  browse: (title: string) => `Parcourir les mesures\u00a0: ${title}`,
};

/** Résumé d'une période. La moyenne d'une période vide est 0, jamais NaN. */
export function summarize(values: readonly number[], how: "last" | "sum" | "mean"): number {
  if (how === "last") return values.at(-1) ?? 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return how === "sum" ? sum : values.length ? sum / values.length : 0;
}

/**
 * Points de la courbe dans un carré de 100, l'axe calé sur les valeurs avec une marge de 8 %.
 * `count` est le nombre de places : une période en cours s'arrête à sa date au lieu de s'étirer. Une série plate passe au milieu.
 */
export function trace(values: readonly number[], low: number, high: number, count = values.length): [number, number][] {
  return values.map((v, i) => [count > 1 ? (i / (count - 1)) * 100 : 50, high === low ? 50 : 92 - ((v - low) / (high - low)) * 84]);
}

/** Un chiffre et d'où il vient : la valeur, l'écart, la courbe. Survoler ou parcourir au clavier relit chaque point. */
export function SparklineMetric({
  title,
  data,
  previous,
  summary = "last",
  betterWhen = "higher",
  format,
  area = true,
  note,
  labels,
  locale = "fr-FR",
  className = "",
  ...rest
}: SparklineMetricProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  const values = data.map((d) => d.value);
  if (values.length === 0) {
    return (
      <figure {...rest} className={`text-(--sr-ink) ${className}`}>
        <figcaption className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{title}</figcaption>
        <p className="mt-3 border-t border-(--sr-rule) pt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{text.empty}</p>
      </figure>
    );
  }

  const write = format ?? writerIn(locale, 1);
  const percent = percentIn(locale, 1);
  const count = Math.max(values.length, previous?.length ?? 0);
  const all = [...values, ...(previous ?? []), ...(area ? [0] : [])];
  const [low, high] = [Math.min(...all), Math.max(...all)];
  const line = trace(values, low, high, count);
  const old = previous && previous.length > 1 ? trace(previous, low, high, count) : null;
  const ground = trace([0], low, high)[0]?.[1] ?? 100;
  const path = (points: readonly [number, number][]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`;

  const point = at === null ? undefined : data[at];
  const shown = point ? point.value : summarize(values, summary);
  const base = at === null ? (previous ? summarize(previous.slice(0, values.length), summary) : undefined) : previous?.[at];
  const change = base === undefined || base === 0 ? null : ((shown - base) / Math.abs(base)) * 100;
  const flat = change === null || Math.abs(change) < 0.5;
  const good = change !== null && change > 0 === (betterWhen === "higher");
  const spot = line[at ?? line.length - 1] ?? [100, 50];

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    setAt(Math.min(values.length - 1, Math.round(share * (count - 1))));
  };
  const keys = (event: KeyboardEvent) => {
    const here = at ?? values.length - 1;
    const next = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, Home: 0, End: values.length - 1 }[event.key];
    if (event.key === "Escape") setAt(null);
    if (next === undefined) return;
    event.preventDefault();
    setAt(Math.max(0, Math.min(values.length - 1, next)));
  };

  return (
    <figure {...rest} className={`text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="flex items-baseline justify-between gap-4 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
        <span>{title}</span>
        <bdi className="truncate tabular-nums">{point?.label ?? data.at(-1)?.label}</bdi>
      </figcaption>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <bdi className={`text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight ${at === null ? "" : "tabular-nums"}`}>{write(shown)}</bdi>
        {change !== null && (
          <span className={`text-(length:--sr-text-sm)/[1.45] font-medium tabular-nums ${flat ? "text-(--sr-ink-2)" : good ? "text-(--sr-good)" : "text-(--sr-bad)"}`}>
            <span aria-hidden="true">{flat ? "" : change > 0 ? "↑ " : "↓ "}</span>
            <bdi>{flat ? text.steady : `${change > 0 ? "+" : "−"}${percent(Math.abs(change) / 100)}`}</bdi>
          </span>
        )}
      </p>
      <div
        role="slider"
        tabIndex={0}
        aria-label={text.browse(title)}
        aria-valuemin={0}
        aria-valuemax={values.length - 1}
        aria-valuenow={at ?? values.length - 1}
        aria-valuetext={`${data[at ?? values.length - 1]?.label ?? ""}\u00a0: ${write(values[at ?? values.length - 1] ?? 0)}`}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={(event) => event.pointerType !== "touch" && setAt(null)}
        onPointerCancel={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={keys}
        className="relative mt-4 h-20 touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)] motion-reduce:transition-none"
          fill="none"
        >
          {area && line.length > 1 && <path d={`${path(line)}L${line.at(-1)?.[0].toFixed(2)} ${ground.toFixed(2)}L0 ${ground.toFixed(2)}Z`} fill="var(--sr-series-1)" opacity="0.1" />}
          {old && <path d={path(old)} stroke="var(--sr-series-0)" strokeWidth="1.25" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />}
          <path d={path(line)} stroke="var(--sr-series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {at !== null && <span aria-hidden="true" className="absolute inset-y-0 w-px bg-(--sr-rule-strong)" style={{ left: `${spot[0]}%` }} />}
        <span
          aria-hidden="true"
          className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--sr-series-1) outline-2 outline-(--sr-paper) ${INKED}`}
          style={{ left: `${spot[0]}%`, top: `${spot[1]}%` }}
        />
      </div>
      {note && <p className="mt-3 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
