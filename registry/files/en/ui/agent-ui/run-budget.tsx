"use client";

import type { ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface BudgetLine {
  id: string;
  /** What is limited: the cost, the duration, the number of steps. */
  label: string;
  used: number;
  max: number;
  /** Value expected at the end, at the current pace. */
  projected?: number;
  /** Writes the value in its unit. */
  format: (value: number) => string;
}

export interface RunBudgetProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** The limits to follow: one line for the cost, one for the duration. */
  lines: readonly BudgetLine[];
  /** What the agent does when a limit is reached. */
  rule: string;
  /** Raises a limit. Without it, they cannot be changed here. */
  onRaise?: (id: string) => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  limits: "Run limits",
  of: (max: string) => `of ${max}`,
  expected: (value: string) => `${value} expected by the end`,
  beyond: (value: string) => `${value} expected, over the limit`,
  reached: "Limit reached",
  raise: "Raise",
  /** Rest of the button, for screen readers. */
  raiseWhat: (label: string) => `the ${label.toLowerCase()} limit`,
};

/** What an agent is allowed to spend, what it has spent, and where it will end at this pace. */
export function RunBudget({ lines, rule, onRaise, labels, className = "", ...rest }: RunBudgetProps) {
  const words = { ...LABELS, ...labels };
  return (
    <section {...rest} aria-label={words.limits} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <ul className="grid gap-6">
        {lines.map(({ id, label, used, max, projected = used, format }) => {
          const over = projected > max;
          const spent = used >= max;
          // The scale goes up to the larger of the two: an expected overrun shows beyond the limit.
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
                {/* The current pace, hatched: a forecast must not be mistaken for an expense. */}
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
