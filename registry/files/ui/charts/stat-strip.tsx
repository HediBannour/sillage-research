"use client";

import type { ComponentProps } from "react";
import { percentIn, writerIn } from "@/lib/sillage/plot";

export interface StatCell {
  id: string;
  label: string;
  value: number;
  /** Même mesure, période d'avant. Sans elle, pas d'écart. */
  previous?: number;
  /**
   * Le sens du progrès.
   * @default "higher"
   */
  betterWhen?: "higher" | "lower";
  format?: (value: number) => string;
  /** Dernières valeurs, pour la petite courbe. */
  trend?: readonly number[];
}

export interface StatStripProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "onChange"> {
  /** Trois à six mesures. */
  data: readonly StatCell[];
  /** Ce que couvre la bande : « Mars 2026, comparé à février ». */
  period: string;
  /**
   * Écart, en pour cent, en deçà duquel on écrit « stable ».
   * @default 1
   */
  noise?: number;
  /** Mesure ouverte plus bas dans la page. */
  value?: string;
  /** Rend chaque mesure cliquable. */
  onChange?: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  steady: "stable",
  before: (value: string) => `${value} avant`,
};

/** Les quelques chiffres qui comptent, sur une ligne. Un écart trop petit pour vouloir dire quelque chose s'écrit « stable ». */
export function StatStrip({ data, period, noise = 1, value, onChange, labels, locale = "fr-FR", className = "", ...rest }: StatStripProps) {
  const words = { ...LABELS, ...labels };
  const plain = writerIn(locale, 1);
  const percent = percentIn(locale, 1);
  return (
    <section {...rest} aria-label={period} className={`@container text-(--sr-ink) ${className}`}>
      <p className="pb-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{period}</p>
      <ul className="grid border-t border-(--sr-rule) @md:grid-cols-2 @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:grid-cols-none">
        {data.map((s) => {
          const change = s.previous ? ((s.value - s.previous) / Math.abs(s.previous)) * 100 : null;
          const still = change !== null && Math.abs(change) < noise;
          const good = change !== null && change > 0 === (s.betterWhen !== "lower");
          const write = s.format ?? plain;
          const body = (
            <>
              <span className="block text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{s.label}</span>
              <span className="mt-1.5 flex items-end justify-between gap-4">
                <span className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight whitespace-nowrap tabular-nums"><bdi>{write(s.value)}</bdi></span>
                {s.trend && <Spark values={s.trend} />}
              </span>
              {s.previous !== undefined && (
                <span className={`mt-1.5 block text-(length:--sr-text-sm)/[1.45] tabular-nums ${still || change === null ? "text-(--sr-ink-2)" : good ? "text-(--sr-good)" : "text-(--sr-bad)"}`}>
                  {/* Parti de zéro, un pourcentage n'existe pas : reste la valeur d'avant. */}
                  {change !== null && (still ? words.steady : <bdi dir="ltr"><span aria-hidden="true">{change > 0 ? "↑" : "↓"}</span>{` ${change > 0 ? "+" : "−"}${percent(Math.abs(change) / 100)}`}</bdi>)}
                  <span className="text-(--sr-ink-3)"> <bdi>{words.before(write(s.previous))}</bdi></span>
                </span>
              )}
            </>
          );
          const place = "relative border-b border-(--sr-rule) py-5 @md:odd:pe-6 @md:even:border-s @md:even:ps-6 @3xl:border-b-0 @3xl:px-6 @3xl:first:ps-0 @3xl:last:pe-0 @3xl:not-first:border-s";
          return (
            <li key={s.id} className={place}>
              {onChange ? (
                <button type="button" aria-pressed={value === s.id} onClick={() => onChange(s.id)} className="group/stat block w-full rounded-(--sr-radius-control) text-start outline-(--sr-mark) outline-offset-4 focus-visible:outline-2">
                  {body}
                  <span aria-hidden="true" className="absolute inset-x-0 -top-px h-px scale-x-0 bg-(--sr-mark) transition-[scale] duration-(--sr-dur-base) ease-(--sr-ease-enter) group-hover/stat:scale-x-100 group-aria-pressed/stat:scale-x-100" />
                </button>
              ) : body}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Spark({ values }: { values: readonly number[] }) {
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const points = values.map((v, i) => `${((i / Math.max(1, values.length - 1)) * 72).toFixed(1)} ${(26 - ((v - low) / (high - low || 1)) * 24).toFixed(1)}`);
  return (
    <svg viewBox="-3 -3 81 34" className="mb-1 h-8 w-20 min-w-0 shrink transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)]" fill="none" aria-hidden="true">
      <path d={`M${points.join("L")}`} stroke="var(--sr-edge)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="72" cy={points.at(-1)?.split(" ")[1]} r="2.6" fill="var(--sr-ink)" />
    </svg>
  );
}
