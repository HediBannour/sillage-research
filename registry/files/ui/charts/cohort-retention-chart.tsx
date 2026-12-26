"use client";

import { useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { INKED, percentIn, writerIn } from "@/lib/sillage/plot";

export interface Cohort {
  /** Période d'arrivée : « Mars ». */
  label: string;
  /** Nombre de clients au départ. */
  size: number;
  /** Clients encore actifs à chaque période, la première comprise. */
  active: readonly number[];
}

export interface CohortRetentionChartProps extends Omit<ComponentProps<"figure">, "children" | "title"> {
  title: string;
  /** Une ligne par cohorte, de la plus ancienne à la plus récente. */
  data: readonly Cohort[];
  /**
   * La dernière mesure de chaque cohorte porte sur une période inachevée : elle est hachurée et sort de la moyenne.
   * @default true
   */
  lastIsPartial?: boolean;
  /** Période ou origine des données. */
  note?: string;
  /** Textes de l'interface. `period` nomme l'unité de temps des colonnes. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  cohort: "Arrivée",
  size: "Clients",
  period: "mois",
  mean: "Moyenne pondérée",
  meanOf: (cohorts: number, clients: string) => `${cohorts} cohorte${cohorts > 1 ? "s" : ""}, ${clients} clients`,
  read: (cohort: string, period: string, rate: string, active: string, size: string) => `${cohort}, ${period}\u00a0: ${rate}, soit ${active} sur ${size}`,
  partial: "Période en cours, hors moyenne",
  hint: "Survoler ou parcourir au clavier pour lire une case.",
  empty: "Aucune cohorte. Il faut au moins une période complète d’historique.",
};

const STEPS = 6;

export interface MeanPoint {
  rate: number;
  /** Cohortes et clients qui entrent dans ce calcul. */
  cohorts: number;
  base: number;
}

/**
 * Moyenne par période, pondérée par la taille des cohortes. Une mesure inachevée en est exclue,
 * numérateur et dénominateur : sinon la fin de courbe plonge sans raison. Une cohorte vide ne compte pas.
 */
export function weightedMean(cohorts: readonly Cohort[], lastIsPartial: boolean): MeanPoint[] {
  const width = Math.max(0, ...cohorts.map((c) => c.active.length));
  return Array.from({ length: width }, (_, period) => {
    const known = cohorts.filter((c) => c.size > 0 && period < c.active.length - (lastIsPartial && period > 0 ? 1 : 0));
    const base = known.reduce((sum, c) => sum + c.size, 0);
    const active = known.reduce((sum, c) => sum + (c.active[period] ?? 0), 0);
    return { rate: base > 0 ? active / base : 0, cohorts: known.length, base };
  }).filter((m) => m.cohorts > 0);
}

/** Combien restent, combien de temps : une grille lisible, sans le faux plongeon des périodes inachevées. */
export function CohortRetentionChart({ title, data, lastIsPartial = true, note, labels, locale = "fr-FR", className = "", ...rest }: CohortRetentionChartProps) {
  const text = { ...LABELS, ...labels };
  const [cell, setCell] = useState<[number, number] | null>(null);
  const [cursor, setCursor] = useState<[number, number]>([0, 0]);
  const grid = useRef<HTMLTableSectionElement>(null);
  const mean = useMemo(() => weightedMean(data, lastIsPartial), [data, lastIsPartial]);
  const width = Math.max(0, ...data.map((c) => c.active.length));
  const percent = percentIn(locale);
  const count = writerIn(locale, 0);

  // L'échelle ignore la première période (toujours 100 %), les mesures inachevées, qui l'étireraient vers le bas, et les cohortes vides.
  const rates = data.filter((c) => c.size > 0).flatMap((c) => c.active.slice(1, lastIsPartial ? -1 : undefined).map((a) => a / c.size));
  const low = Math.min(1, ...rates);
  const high = Math.max(0, ...rates);
  const step = (rate: number) => Math.max(1, Math.min(STEPS, 1 + Math.floor(((rate - low) / Math.max(0.001, high - low)) * STEPS)));

  const onKeyDown = (event: KeyboardEvent) => {
    const [r, c] = cursor;
    const move: Record<string, [number, number]> = { ArrowDown: [r + 1, c], ArrowUp: [r - 1, c], ArrowRight: [r, c + 1], ArrowLeft: [r, c - 1], Home: [r, 0], End: [r, (data[r]?.active.length ?? 1) - 1] };
    const to = move[event.key];
    if (!to) return;
    event.preventDefault();
    if (data[to[0]]?.active[to[1]] === undefined) return;
    setCursor(to);
    grid.current?.querySelector<HTMLElement>(`[data-cell="${to.join("-")}"]`)?.focus();
  };

  /** Une case, lue en toutes lettres. */
  const tell = ([r, c]: [number, number]) => {
    const picked = data[r];
    const value = picked?.active[c];
    if (!picked || value === undefined) return text.hint;
    const partial = lastIsPartial && c > 0 && c === picked.active.length - 1 ? ` (${text.partial.toLocaleLowerCase(locale)})` : "";
    return text.read(picked.label, `${text.period} ${c}`, picked.size > 0 ? percent(value / picked.size) : "–", count(value), count(picked.size)) + partial;
  };
  // La plus longue des lectures garde sa place : le tableau ne bouge pas sous le pointeur.
  const longest = data.map((cohort, r) => tell([r, cohort.active.length - 1])).reduce((long, one) => (one.length > long.length ? one : long), text.hint);
  // Une grille plus courte qu'avant ne laisse pas le curseur du clavier dans le vide.
  const [row, column] = data[cursor[0]]?.active[cursor[1]] === undefined ? [0, 0] : cursor;

  if (data.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
        <figcaption className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-3 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{text.empty}</p>
      </figure>
    );
  }

  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <figcaption className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
      <div className="mt-1 grid tabular-nums *:[grid-area:1/1]">
        <p aria-live="polite" className={cell ? "text-(--sr-ink)" : "text-(--sr-ink-3)"}>
          <bdi>{cell ? tell(cell) : text.hint}</bdi>
        </p>
        <p aria-hidden="true" className="invisible">{longest}</p>
      </div>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 tabular-nums" onPointerLeave={(e) => e.pointerType !== "touch" && setCell(null)}>
          <thead>
            <tr className="text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">
              <th scope="col" className="pe-3 text-start font-normal">{text.cohort}</th>
              <th scope="col" className="pe-3 text-end font-normal">{text.size}</th>
              {Array.from({ length: width }, (_, i) => (
                <th key={i} scope="col" className={`min-w-11 pb-1 text-center font-normal ${cell?.[1] === i ? "text-(--sr-ink)" : ""}`}>
                  <span className="sr-only">{text.period} </span>
                  {i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={grid} onKeyDown={onKeyDown}>
            {data.map((cohort, r) => (
              <tr key={cohort.label}>
                <th scope="row" className={`pe-3 text-start font-normal whitespace-nowrap ${cell?.[0] === r ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>{cohort.label}</th>
                <td className="pe-3 text-end text-(--sr-ink-3)">{count(cohort.size)}</td>
                {cohort.active.map((active, c) => {
                  const partial = lastIsPartial && c > 0 && c === cohort.active.length - 1;
                  const s = c === 0 || cohort.size <= 0 ? 0 : step(active / cohort.size);
                  const tint = s === 0 ? "var(--sr-card)" : `var(--sr-depth-${s})`;
                  return (
                    <td
                      key={c}
                      data-cell={`${r}-${c}`}
                      tabIndex={row === r && column === c ? 0 : -1}
                      onPointerEnter={() => setCell([r, c])}
                      onFocus={() => {
                        setCursor([r, c]);
                        setCell([r, c]);
                      }}
                      onBlur={() => setCell(null)}
                      className={`h-8 rounded-(--sr-radius-inner) text-center outline-(--sr-mark) hover:outline-2 focus-visible:outline-2 ${INKED}`}
                      style={
                        partial
                          ? { background: `repeating-linear-gradient(135deg, var(--sr-rule) 0 1px, transparent 1px 5px)`, color: "var(--sr-ink-2)" }
                          : { background: tint, color: s === 0 ? "var(--sr-ink-2)" : `var(--sr-on-depth-${s})` }
                      }
                    >
                      <span className={partial ? "rounded-(--sr-radius-inner) bg-(--sr-surface) px-1" : undefined}>{cohort.size > 0 ? Math.round((active / cohort.size) * 100) : "–"}</span>
                      {partial && <span className="sr-only"> ({text.partial})</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2} className="pt-2 pe-3 text-start font-medium whitespace-nowrap">{text.mean}</th>
              {mean.map((m, i) => (
                <td key={i} className="pt-2 text-center font-medium" title={text.meanOf(m.cohorts, count(m.base))}>
                  {Math.round(m.rate * 100)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
        {rates.length > 0 && (
          <span className="flex items-center gap-2">
            <bdi>{percent(low)}</bdi>
            <span aria-hidden="true" className="flex gap-0.5">
              {Array.from({ length: STEPS }, (_, i) => (
                <span key={i} className={`h-2.5 w-5 ${INKED}`} style={{ background: `var(--sr-depth-${i + 1})` }} />
              ))}
            </span>
            <bdi>{percent(high)}</bdi>
          </span>
        )}
        {lastIsPartial && (
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-2.5 w-5 ${INKED}`} style={{ background: "repeating-linear-gradient(135deg, var(--sr-edge) 0 1px, transparent 1px 4px)" }} />
            {text.partial}
          </span>
        )}
        {note && <span className="text-(--sr-ink-3)">{note}</span>}
      </div>
    </figure>
  );
}
