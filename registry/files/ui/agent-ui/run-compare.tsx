"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface RunSide {
  id: string;
  /** Ce qui distingue cet essai : un modèle, une consigne, un skill. */
  name: string;
  answer: ReactNode;
}

export interface RunMeasure {
  id: string;
  label: string;
  /** Valeur de chaque côté, dans l'ordre. */
  values: [number, number];
  /** Quel sens est le bon. */
  better: "low" | "high";
  format: (value: number) => string;
}

export interface RunCompareProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "onChange"> {
  /** Les deux essais à comparer. */
  sides: [RunSide, RunSide];
  /** Ce que chaque essai a coûté : le temps, le prix, le nombre d'étapes. */
  measures: readonly RunMeasure[];
  /** Le côté retenu. */
  value?: string;
  /** Appelé avec l'identifiant de l'essai retenu. */
  onChange: (id: string) => void;
  /**
   * Cache les noms jusqu'au choix : on juge la réponse, pas la réputation.
   * @default false
   */
  blind?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Comparaison de deux essais",
  first: "Réponse A",
  second: "Réponse B",
  pick: "Retenir celle-ci",
  picked: "Retenue",
  measures: "Mesures des deux essais",
  measure: "Mesure",
  better: "meilleur",
};

/** Deux essais de la même demande. On lit les réponses, on regarde ce qu'elles ont coûté, on en garde une. */
export function RunCompare({ sides, measures, value, onChange, blind = false, labels, className = "", ...rest }: RunCompareProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const hidden = blind && !value;
  const nameOf = (i: 0 | 1) => (hidden ? [words.first, words.second][i] : sides[i].name);
  return (
    <section {...rest} aria-label={words.title} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="grid gap-3 @xl:grid-cols-2">
        {([0, 1] as const).map((i) => {
          const side = sides[i];
          const chosen = value === side.id;
          return (
            <article key={side.id} aria-labelledby={`${id}-${i}`} className={`flex flex-col rounded-(--sr-radius-panel) border p-5 transition-[border-color,opacity] duration-(--sr-dur-base) ${chosen ? "border-(--sr-mark)" : "border-(--sr-rule)"} ${value && !chosen ? "opacity-60" : ""}`}>
              <h3 id={`${id}-${i}`} className="font-medium">{nameOf(i)}</h3>
              <div className="mt-3 flex-1 text-(length:--sr-text-base)/[1.55] text-(--sr-ink-2)">{side.answer}</div>
              <button type="button" aria-pressed={chosen} onClick={() => onChange(side.id)} className={`mt-5 min-h-10 self-start rounded-(--sr-radius-control) px-4 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${chosen ? "bg-(--sr-mark) text-(--sr-on-mark)" : "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)"}`}>
                {chosen ? words.picked : words.pick}
              </button>
            </article>
          );
        })}
      </div>
      {/* Les mesures partent du centre : le côté le plus long est celui qui a le plus consommé. */}
      <table className="mt-6 w-full">
        <caption className="sr-only">{words.measures}</caption>
        <thead className="sr-only"><tr><th>{nameOf(0)}</th><th>{words.measure}</th><th>{nameOf(1)}</th></tr></thead>
        <tbody>
          {measures.map((m) => {
            const top = Math.max(...m.values, 1e-9);
            const winner = m.values[0] === m.values[1] ? -1 : (m.better === "low" ? m.values[0] < m.values[1] : m.values[0] > m.values[1]) ? 0 : 1;
            const cell = (i: 0 | 1) => (
              <td className="w-[38%] py-2.5">
                <span className={`flex items-center gap-3 ${i === 0 ? "flex-row-reverse" : ""}`}>
                  <span className={`h-1.5 rounded-full transition-[width] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${INKED} ${winner === i ? "bg-(--sr-ink)" : "bg-(--sr-edge)"}`} style={{ width: `${(m.values[i] / top) * 58}%` }} />
                  <span className={`shrink-0 tabular-nums ${winner === i ? "font-medium" : "text-(--sr-ink-2)"}`}><bdi>{m.format(m.values[i])}</bdi>{winner === i && <span className="sr-only">, {words.better}</span>}</span>
                </span>
              </td>
            );
            return (
              <tr key={m.id} className="border-t border-(--sr-rule)">
                {cell(0)}
                <th scope="row" className="px-3 text-center font-normal text-(--sr-ink-2)">{m.label}</th>
                {cell(1)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
