"use client";

import { useId, type ComponentProps } from "react";
import { useProbe } from "@/hooks/sillage/use-probe";
import { bandOf, feetOf, heightOf, INKED, lineOf, percentIn, scaleOf, writerIn, type PlotPoint } from "@/lib/sillage/plot";

export interface ForecastPoint {
  label: string;
  value: number;
  /** Bornes probables. Présentes, elles font de ce point une prévision. */
  low?: number;
  high?: number;
}

export interface ForecastChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** Le mesuré, puis le prévu. */
  data: readonly ForecastPoint[];
  /** Un seuil qui compte : une capacité à ne pas dépasser, un stock à ne pas vider. */
  target?: { value: number; label: string };
  /**
   * Chance, en pour cent, que la vraie valeur tombe dans les bornes. Elle est écrite dans la légende.
   * @default 80
   */
  confidence?: number;
  /** Écrit les valeurs et les graduations. Par défaut, le nombre comme la langue l'écrit. */
  format?: (value: number) => string;
  /** @default 240 */
  height?: number;
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  browse: (title: string) => `Parcourir les mesures\u00a0: ${title}`,
  today: "aujourd’hui",
  measured: (label: string, value: string) => `${label}\u00a0: ${value}, mesuré`,
  expected: (label: string, low: string, high: string, value: string) => `${label}\u00a0: entre ${low} et ${high}, plutôt ${value}`,
  bounds: (chance: string) => `Bornes à ${chance} de chances.`,
  sure: (target: string, first: string, sure: string) => (first === sure ? `${target} presque sûr dès ${sure}.` : `${target} possible dès ${first}, presque sûr en ${sure}.`),
  maybe: (target: string, first: string) => `${target} possible dès ${first}, sans certitude sur la période.`,
  never: (target: string) => `${target}\u00a0: hors d’atteinte sur la période.`,
  empty: "Aucune mesure sur cette période.",
};

const guessed = (d: ForecastPoint) => d.low !== undefined || d.high !== undefined;

/**
 * Le premier point où le seuil est possible, puis celui où il est presque sûr, dans le sens où l'on s'en approche :
 * une trésorerie monte vers un achat, un stock descend vers sa limite.
 */
export function reachOf(ahead: readonly ForecastPoint[], target: number): { first?: ForecastPoint; sure?: ForecastPoint } {
  const start = ahead[0];
  if (!start) return {};
  const falling = start.value > target;
  const [near, far] = [(d: ForecastPoint) => (falling ? (d.low ?? d.value) <= target : (d.high ?? d.value) >= target), (d: ForecastPoint) => (falling ? (d.high ?? d.value) <= target : (d.low ?? d.value) >= target)];
  return { first: ahead.find(near), sure: ahead.find(far) };
}

/** Ce qui est mesuré, puis ce qui est probable. L'éventail s'ouvre à mesure que l'on sait moins. */
export function ForecastChart({ title, data, target, confidence = 80, format, height = 240, note, labels, locale = "fr-FR", className = "", ...rest }: ForecastChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const write = format ?? writerIn(locale);
  const last = data.length - 1;
  const measured = data.findLastIndex((d) => !guessed(d));
  const now = Math.max(0, measured);
  const { low, high, marks, gutter } = scaleOf([...data.flatMap((d) => [d.value, d.low ?? d.value, d.high ?? d.value]), ...(target ? [target.value] : [])], locale, format);
  const x = (i: number) => (last > 0 ? (i / last) * 100 : 50);
  const y = (v: number) => heightOf(v, low, high);
  const place = (i: number, v: number): PlotPoint => [x(i), y(v)];
  const say = (i: number) => {
    const d = data[i];
    if (!d) return "";
    return guessed(d) ? words.expected(d.label, write(d.low ?? d.value), write(d.high ?? d.value), write(d.value)) : words.measured(d.label, write(d.value));
  };
  const { at, bind } = useProbe({ count: data.length, label: words.browse(title), read: say });
  const ahead = data.slice(now);
  const summary = () => {
    if (!target) return words.bounds(percentIn(locale)(confidence / 100));
    const { first, sure } = reachOf(ahead, target.value);
    return first ? (sure ? words.sure(target.label, first.label, sure.label) : words.maybe(target.label, first.label)) : words.never(target.label);
  };
  const spot = at === null ? undefined : data[at];
  // La date du jour s'écrit sous l'axe si elle ne touche ni la première ni la dernière.
  const feet = feetOf(last, now).filter((i) => i === 0 || i === last || (x(i) > 14 && x(i) < 86));
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      {data.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <>
          <p className="mt-1 min-h-6 text-(--sr-ink-2)">{at === null ? summary() : say(at)}</p>
          <div dir="ltr" className={`mt-5 ${target ? "pe-20" : ""}`} style={{ paddingInlineStart: gutter }}>
            <div {...bind} className="relative touch-pan-y rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2" style={{ height }}>
              {marks.map((t) => (
                <span key={t.at} aria-hidden="true" className="absolute inset-x-0 border-t border-(--sr-rule)" style={{ top: `${y(t.at)}%` }}>
                  <span className="absolute end-full -translate-y-1/2 pe-3 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-3) tabular-nums">{t.text}</span>
                </span>
              ))}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)]" fill="none">
                <path d={bandOf(ahead.map((d, i) => place(now + i, d.high ?? d.value)), ahead.map((d, i) => place(now + i, d.low ?? d.value)))} fill="var(--sr-series-1)" opacity="0.18" />
                {measured >= 0 && <path d={lineOf(data.slice(0, now + 1).map((d, i) => place(i, d.value)))} stroke="var(--sr-series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
                {ahead.length > 1 && <path d={lineOf(ahead.map((d, i) => place(now + i, d.value)))} stroke="var(--sr-series-1)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
              </svg>
              {target && (
                <span aria-hidden="true" className="absolute inset-x-0 border-t border-dashed border-(--sr-ink-2)" style={{ top: `${y(target.value)}%` }}>
                  <span className="absolute start-full -translate-y-1/2 ps-2 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2)">{target.label}</span>
                </span>
              )}
              {measured >= 0 && measured < last && (
                <span aria-hidden="true" className="absolute inset-y-0 border-s border-(--sr-edge)" style={{ left: `${x(now)}%` }}><span className={`absolute top-0.5 px-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2) ${x(now) > 65 ? "end-0" : ""}`}>{words.today}</span></span>
              )}
              {spot && at !== null && (
                <>
                  <span aria-hidden="true" className="absolute w-px bg-(--sr-ink-2)" style={{ left: `${x(at)}%`, top: `${y(spot.high ?? spot.value)}%`, height: `${y(spot.low ?? spot.value) - y(spot.high ?? spot.value)}%` }} />
                  <span aria-hidden="true" className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--sr-series-1) outline-2 outline-(--sr-paper) ${INKED}`} style={{ left: `${x(at)}%`, top: `${y(spot.value)}%` }} />
                </>
              )}
            </div>
            <p aria-hidden="true" className="relative mt-2 h-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{feet.map((i) => <span key={i} className="absolute whitespace-nowrap" style={{ left: `${x(i)}%`, translate: `${-x(i)}%` }}>{data[i]?.label}</span>)}</p>
          </div>
        </>
      )}
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
