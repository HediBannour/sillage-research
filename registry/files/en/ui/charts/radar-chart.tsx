"use client";

import { useId, useState, type ComponentProps } from "react";
import { lineOf, writerIn, type PlotPoint } from "@/lib/sillage/plot";

export interface RadarDatum {
  /** The criterion. */
  label: string;
  /** One value per profile, in order. */
  values: readonly number[];
}

export interface RadarChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** Name of one or two profiles. With three, the shapes cover each other: only the first two are drawn. */
  series: readonly string[];
  /** Four to eight criteria, all on the same scale. */
  data: readonly RadarDatum[];
  /**
   * Top of the scale, common to all criteria. A value beyond it stops at the edge, and the table tells the real one.
   * @default 10
   */
  max?: number;
  format?: (value: number) => string;
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = { criterion: "Criterion", empty: "At least three criteria are needed." };
const RADAR_PAINTS = ["var(--sr-series-1)", "var(--sr-series-2)"];

/** Two profiles on the same criteria. The shape tells the character, the table beside it gives the figures. */
export function RadarChart({ title, series, data, max = 10, format, note, labels, locale = "en-US", className = "", ...rest }: RadarChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  const [only, setOnly] = useState<number | null>(null);
  const write = format ?? writerIn(locale, 1);
  const count = data.length;
  const spot = (i: number, share: number): PlotPoint => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const reach = Math.max(0, Math.min(1, share)) * 36;
    return [50 + Math.cos(angle) * reach, 50 + Math.sin(angle) * reach];
  };
  /** Around the frame, where the names are written. */
  const rim = (i: number): PlotPoint => {
    const [x, y] = spot(i, 1);
    return [50 + (x - 50) * 1.14, 50 + (y - 50) * 1.14];
  };
  const ring = (share: number) => `${lineOf(data.map((_, i) => spot(i, share)))}Z`;
  const pair = series.slice(0, 2);
  if (count < 3) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      <div className="mt-4 grid items-center gap-x-10 gap-y-6 @lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="relative aspect-square">
          <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full" fill="none">
            {[0.25, 0.5, 0.75, 1].map((r) => <path key={r} d={ring(r)} stroke="var(--sr-rule)" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            {data.map((a, i) => {
              const [x, y] = spot(i, 1);
              return <path key={a.label} d={`M50 50L${x} ${y}`} stroke={at === i ? "var(--sr-ink-2)" : "var(--sr-rule)"} strokeWidth="1" vectorEffect="non-scaling-stroke" />;
            })}
            {pair.map((name, p) => (
              <path
                key={name}
                d={`${lineOf(data.map((a, i) => spot(i, (a.values[p] ?? 0) / (max || 1))))}Z`}
                stroke={RADAR_PAINTS[p]}
                strokeWidth="2"
                strokeDasharray={p === 1 ? "5 3" : undefined}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                fill={RADAR_PAINTS[p]}
                fillOpacity={only === p ? 0.24 : 0.1}
                className="origin-center [transition:opacity_var(--sr-dur-base),scale_var(--sr-dur-slow)_var(--sr-ease-enter)] starting:scale-0"
                opacity={only !== null && only !== p ? 0.18 : 1}
              />
            ))}
            {at !== null && pair.map((name, p) => {
              const [x, y] = spot(at, (data[at]?.values[p] ?? 0) / (max || 1));
              return <circle key={name} cx={x} cy={y} r="1.6" fill={RADAR_PAINTS[p]} stroke="var(--sr-paper)" strokeWidth="0.7" />;
            })}
          </svg>
          {data.map((a, i) => {
            const [x, y] = rim(i);
            return (
              <span key={a.label} aria-hidden="true" onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} className={`absolute max-w-24 -translate-y-1/2 text-(length:--sr-text-xs)/[1.4] leading-tight text-balance ${at === i ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`} style={{ left: `${x}%`, top: `${y}%`, translate: `${x > 52 ? "0" : x < 48 ? "-100%" : "-50%"}`, textAlign: x > 52 ? "left" : x < 48 ? "right" : "center" }}>
                {a.label}
              </span>
            );
          })}
        </div>
        <table className="w-full">
          <thead>
            <tr>
              <th scope="col" className="sr-only">{words.criterion}</th>
              {pair.map((name, p) => (
                <th key={name} scope="col" className="pb-2 text-end font-normal">
                  <button type="button" aria-pressed={only === p} onClick={() => setOnly(only === p ? null : p)} className="inline-flex min-h-8 items-center gap-2 rounded-(--sr-radius-control) px-2 -me-2 font-medium outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2">
                    <svg viewBox="0 0 16 4" className="w-4" aria-hidden="true"><path d="M0 2h16" stroke={RADAR_PAINTS[p]} strokeWidth="2.5" strokeDasharray={p === 1 ? "5 3" : undefined} /></svg>
                    {name}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((a, i) => (
              <tr key={a.label} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} className={`border-t border-(--sr-rule) ${at === i ? "bg-(--sr-lift)" : ""}`}>
                <th scope="row" className="py-2 text-start font-normal text-(--sr-ink-2)">{a.label}</th>
                {pair.map((name, p) => {
                  const best = pair.length === 2 && (a.values[p] ?? 0) > (a.values[1 - p] ?? 0);
                  return <td key={name} className={`text-end tabular-nums ${best ? "font-medium" : "text-(--sr-ink-2)"}`}>{write(a.values[p] ?? 0)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
