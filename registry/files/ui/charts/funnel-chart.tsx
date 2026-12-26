"use client";

import { useId, useState, type ComponentProps } from "react";
import { INKED, percentIn, writerIn } from "@/lib/sillage/plot";

export interface FunnelStep {
  /** Ce que la personne a fait : « Ajoute au panier ». */
  label: string;
  value: number;
}

export interface FunnelChartProps extends Omit<ComponentProps<"figure">, "children" | "title"> {
  /** Le parcours mesuré, et la période. */
  title: string;
  /** Étapes dans l'ordre. Chaque valeur compte des personnes, pas des évènements. */
  data: readonly FunnelStep[];
  /**
   * Base des pourcentages au premier affichage : l'étape d'avant, ou le départ.
   * @default "previous"
   */
  defaultBase?: "previous" | "start";
  /** Mise en forme des effectifs. */
  format?: (value: number) => string;
  /** Origine des données. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  base: "Pourcentages calculés depuis",
  previous: "l’étape d’avant",
  start: "le départ",
  lost: "partent ici",
  worst: "la plus forte chute",
  largest: "la plus grosse perte",
  empty: "Aucune étape mesurée.",
};

export interface FunnelStage extends FunnelStep {
  /** Part de l'étape d'avant et part du départ, de 0 à 1. */
  fromPrevious: number;
  fromStart: number;
  lost: number;
  /** L'étape à regarder d'abord : celle qui garde la plus petite part, ou celle qui perd le plus de monde. */
  worst: boolean;
}

/**
 * Taux et pertes d'un parcours. Une étape plus fréquentée que la précédente ne crée pas de perte négative.
 * Depuis l'étape d'avant, la pire est la plus forte chute ; depuis le départ, c'est la plus grosse perte en nombre.
 */
export function stages(steps: readonly FunnelStep[], base: "previous" | "start" = "previous"): FunnelStage[] {
  const start = steps[0]?.value ?? 0;
  const list = steps.map((step, i) => {
    const before = i === 0 ? step.value : (steps[i - 1]?.value ?? 0);
    return {
      ...step,
      fromPrevious: before > 0 ? step.value / before : 0,
      fromStart: start > 0 ? step.value / start : 0,
      lost: Math.max(0, before - step.value),
      worst: false,
    };
  });
  const weight = (s: FunnelStage) => (s.lost <= 0 ? 0 : base === "previous" ? 1 - s.fromPrevious : s.lost);
  const top = Math.max(0, ...list.slice(1).map(weight));
  const at = top > 0 ? list.findIndex((s, i) => i > 0 && weight(s) === top) : -1;
  return list.map((s, i) => ({ ...s, worst: i === at }));
}

/** Où l'on perd les gens : chaque barre garde en hachures ce qu'elle vient de perdre. */
export function FunnelChart({ title, data, defaultBase = "previous", format, note, labels, locale = "fr-FR", className = "", ...rest }: FunnelChartProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const [base, setBase] = useState(defaultBase);
  const rows = stages(data, base);
  const top = Math.max(...data.map((s) => s.value), 1);
  const write = format ?? writerIn(locale, 0);
  const [round, fine] = [percentIn(locale), percentIn(locale, 1)];
  const percent = (share: number) => (share < 0.1 ? fine : round)(share);

  return (
    <figure {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <figcaption className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      {rows.length === 0 ? (
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{text.empty}</p>
      ) : (
        <>
          <fieldset className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-(--sr-ink-2)">
            <legend className="float-left me-4">{text.base}</legend>
            {(["previous", "start"] as const).map((key) => (
              <label key={key} className="flex min-h-8 cursor-pointer items-center underline decoration-transparent underline-offset-4 outline-(--sr-mark) hover:text-(--sr-ink) has-checked:text-(--sr-ink) has-checked:decoration-current has-focus-visible:outline-2">
                <input type="radio" name={id} checked={base === key} onChange={() => setBase(key)} className="sr-only" />
                {text[key]}
              </label>
            ))}
          </fieldset>
          <ol className="mt-4 flex flex-col gap-1">
            {rows.map((row, i) => {
              const width = (row.value / top) * 100;
              const before = i === 0 ? width : ((rows[i - 1]?.value ?? 0) / top) * 100;
              const share = base === "previous" ? row.fromPrevious : row.fromStart;
              return (
                <li key={row.label} className="group/step">
                  <div className="flex items-baseline justify-between gap-4 pt-2 pb-1.5">
                    <span className="min-w-0 truncate font-medium">{row.label}</span>
                    <span className="flex shrink-0 items-baseline gap-3 tabular-nums">
                      <bdi className="text-(--sr-ink-2)">{write(row.value)}</bdi>
                      <span className="w-14 text-end font-medium">{i > 0 && <bdi>{percent(share)}</bdi>}</span>
                    </span>
                  </div>
                  <div className="relative h-9" aria-hidden="true">
                    {/* La perte : hachurée, de la fin de cette barre à la fin de la précédente. */}
                    {i > 0 && before > width && (
                      <span
                        className={`absolute inset-y-0 rounded-e-(--sr-radius-inner) ${INKED} transition-[inset-inline-start,width] duration-(--sr-dur-slow) ease-(--sr-ease-move) ${row.worst ? "text-(--sr-series-2)" : "text-(--sr-series-0)"}`}
                        style={{
                          insetInlineStart: `${width}%`,
                          width: `${before - width}%`,
                          background: "repeating-linear-gradient(115deg, currentColor 0 1px, transparent 1px 6px)",
                          opacity: row.worst ? 0.95 : 0.55,
                        }}
                      />
                    )}
                    <span
                      className={`absolute inset-y-0 start-0 min-w-0.5 rounded-e-(--sr-radius-inner) bg-(--sr-series-1) ${INKED} transition-[width] duration-(--sr-dur-scene) ease-(--sr-ease-move) starting:w-0!`}
                      style={{ width: `${width}%`, transitionDelay: `${i * 60}ms` }}
                    />
                  </div>
                  {i > 0 && row.lost > 0 && (
                    <p className={`pt-1.5 tabular-nums ${row.worst ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>
                      <bdi>
                        {`${write(row.lost)} ${text.lost}${row.worst ? ", " : ""}`}
                        {row.worst && <span className="font-medium text-(--sr-series-2)">{base === "previous" ? text.worst : text.largest}</span>}
                      </bdi>
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
