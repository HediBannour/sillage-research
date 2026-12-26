"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface RunSide {
  id: string;
  /** What sets this run apart: a model, an instruction, a skill. */
  name: string;
  answer: ReactNode;
}

export interface RunMeasure {
  id: string;
  label: string;
  /** Value of each side, in order. */
  values: [number, number];
  /** Which direction is the good one. */
  better: "low" | "high";
  format: (value: number) => string;
}

export interface RunCompareProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "onChange"> {
  /** The two runs to compare. */
  sides: [RunSide, RunSide];
  /** What each run cost: the time, the price, the number of steps. */
  measures: readonly RunMeasure[];
  /** The side kept. */
  value?: string;
  /** Called with the identifier of the run kept. */
  onChange: (id: string) => void;
  /**
   * Hides the names until the choice: you judge the answer, not the reputation.
   * @default false
   */
  blind?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Two runs compared",
  first: "Answer A",
  second: "Answer B",
  pick: "Pick this one",
  picked: "Picked",
  measures: "Measurements of both runs",
  measure: "Measurement",
  better: "better",
};

/** Two runs of the same request. Read the answers, look at what they cost, keep one. */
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
      {/* The measures start from the center: the longest side is the one that used the most. */}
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
