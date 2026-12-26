"use client";

import type { ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface BudgetLine {
  id: string;
  /** Ce que l'on limite : le coût, la durée, le nombre d'étapes. */
  label: string;
  used: number;
  max: number;
  /** Valeur attendue à la fin, au rythme actuel. */
  projected?: number;
  /** Écrit la valeur dans son unité. */
  format: (value: number) => string;
}

export interface RunBudgetProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Les limites à suivre : une ligne pour le coût, une pour la durée. */
  lines: readonly BudgetLine[];
  /** Ce que fait l'agent quand une limite est atteinte. */
  rule: string;
  /** Relève une limite. Sans lui, elles ne se modifient pas ici. */
  onRaise?: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  limits: "Limites de l’exécution",
  of: (max: string) => `sur ${max}`,
  expected: (value: string) => `${value} prévus à la fin`,
  beyond: (value: string) => `${value} prévus, au-delà de la limite`,
  reached: "Limite atteinte",
  raise: "Relever",
  /** Suite du bouton, pour les lecteurs d'écran. */
  raiseWhat: (label: string) => `la limite de ${label.toLowerCase()}`,
};

/** Ce qu'un agent a le droit de dépenser, ce qu'il a dépensé, et où il finira à ce rythme. */
export function RunBudget({ lines, rule, onRaise, labels, className = "", ...rest }: RunBudgetProps) {
  const words = { ...LABELS, ...labels };
  return (
    <section {...rest} aria-label={words.limits} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <ul className="grid gap-6">
        {lines.map(({ id, label, used, max, projected = used, format }) => {
          const over = projected > max;
          const spent = used >= max;
          // L'échelle va jusqu'au plus grand des deux : un dépassement prévu se voit au-delà de la limite.
          const scale = Math.max(max, projected, used) * 1.04;
          const at = (v: number) => `${(v / scale) * 100}%`;
          return (
            <li key={id}>
              <p className="flex items-baseline justify-between gap-4">
                <span className="font-medium">{label}</span>
                <bdi className="tabular-nums">{format(used)} <span className="text-(--sr-ink-2)">{words.of(format(max))}</span></bdi>
              </p>
              <div
                role="meter"
                aria-label={label}
                aria-valuenow={Math.min(used, max)}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-valuetext={`${format(used)} ${words.of(format(max))}, ${words.expected(format(projected))}`}
                className={`relative mt-2 h-2 ${INKED}`}
              >
                <span className="absolute inset-y-0 start-0 rounded-full bg-(--sr-lift)" style={{ width: at(max) }} />
                {/* Le rythme actuel, en hachures : une prévision ne se confond pas avec une dépense. */}
                <span
                  className={`absolute inset-y-0 start-0 rounded-full transition-[width] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${over ? "text-(--sr-warn)" : "text-(--sr-ink-3)"}`}
                  style={{ width: at(projected), backgroundImage: "repeating-linear-gradient(115deg, currentColor 0 1.5px, transparent 1.5px 5px)" }}
                />
                <span className={`absolute inset-y-0 start-0 rounded-full transition-[width] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${spent ? "bg-(--sr-bad)" : "bg-(--sr-ink)"}`} style={{ width: at(used) }} />
                <span aria-hidden="true" className="absolute -inset-y-1 w-0.5 rounded-full bg-(--sr-ink-2)" style={{ insetInlineStart: at(max) }} />
              </div>
              <p className="mt-2 flex min-h-8 items-center justify-between gap-4 text-(--sr-ink-2)">
                {spent ? <span className="text-(--sr-bad)">{words.reached}</span> : over ? <bdi className="text-(--sr-warn)">{words.beyond(format(projected))}</bdi> : <bdi>{words.expected(format(projected))}</bdi>}
                {onRaise && (over || spent) && <button type="button" onClick={() => onRaise(id)} className="min-h-8 shrink-0 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-3 font-medium text-(--sr-ink) outline-(--sr-mark) hover:border-(--sr-edge) hover:bg-(--sr-lift) focus-visible:outline-2">{words.raise}<span className="sr-only"> {words.raiseWhat(label)}</span></button>}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 border-t border-(--sr-rule) pt-4 text-(--sr-ink-2)">{rule}</p>
    </section>
  );
}
