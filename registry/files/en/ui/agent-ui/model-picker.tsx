"use client";

import { useId, type ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface ModelChoice {
  id: string;
  name: string;
  /** For what work to choose it, in one sentence. */
  fit: string;
  /** From 1 to 5. */
  depth: number;
  /** From 1 to 5. */
  speed: number;
  /** Price for one million tokens read, then written. */
  price: [number, number];
  /** Unavailable, with the reason. */
  unavailable?: string;
}

export interface ModelPickerProps extends Omit<ComponentProps<"fieldset">, "children" | "onChange"> {
  /** The models offered. */
  models: readonly ModelChoice[];
  /** Identifier of the chosen model. */
  value: string;
  /** Called with the identifier of the chosen model. */
  onChange: (id: string) => void;
  /** Estimated size of the request: tokens read and written. Gives the cost of this request, not a price per million. */
  estimate: [number, number];
  /** @default "EUR" */
  currency?: string;
  /** Name of the choice. */
  label: string;
  /** Name of the field in a form. */
  name?: string;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  depth: "Reasoning",
  speed: "Speed",
  outOf: (value: number) => `${value} out of 5`,
  under: (smallest: string) => `under ${smallest}`,
  more: (times: string) => `${times} times the cost`,
  less: (times: string) => `${times} times cheaper`,
  here: "this request",
  empty: "No model available right now.",
};

/** Choose a model for the job. The cost shown is that of the current request, not a rate to convert. */
export function ModelPicker({ models, value, onChange, estimate, currency = "EUR", label, name, locale = "en-US", labels, className = "", ...rest }: ModelPickerProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const cost = (m: ModelChoice) => (m.price[0] * estimate[0] + m.price[1] * estimate[1]) / 1e6;
  const coin = new Intl.NumberFormat(locale, { style: "currency", currency });
  // The smallest coin of the currency: a cent, but a whole yen.
  const smallest = 10 ** -(coin.resolvedOptions().maximumFractionDigits ?? 2);
  const money = (v: number) => (v > 0 && v < smallest ? words.under(coin.format(smallest)) : coin.format(v));
  const factor = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const reference = models.find((m) => m.id === value) ?? models[0];
  const base = reference ? cost(reference) : 0;
  return (
    <fieldset {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <legend className="mb-3 font-medium">{label}</legend>
      <div className="overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule)">
        {models.length === 0 && <p className="bg-(--sr-surface) p-4 text-(--sr-ink-2)">{words.empty}</p>}
        {models.map((m) => {
          const own = cost(m);
          const times = base > 0 && m.id !== value ? own / base : 1;
          return (
            <label
              key={m.id}
              className="group/model grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 border-(--sr-rule) bg-(--sr-surface) p-4 not-first:border-t hover:bg-(--sr-lift) has-checked:bg-(--sr-card) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--sr-mark) has-disabled:cursor-default has-disabled:opacity-50 has-disabled:hover:bg-(--sr-surface)"
            >
              <input type="radio" name={name ?? id} value={m.id} checked={m.id === value} disabled={m.unavailable !== undefined} onChange={() => onChange(m.id)} className="sr-only" />
              <span aria-hidden="true" className="mt-0.5 grid size-4 place-items-center rounded-full border border-(--sr-edge) group-has-checked/model:border-(--sr-mark)">
                <span className={`size-2 scale-0 rounded-full bg-(--sr-mark) transition-[scale] duration-(--sr-dur-base) ease-(--sr-ease-settle) group-has-checked/model:scale-100 ${INKED}`} />
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{m.name}</span>
                <span className="mt-0.5 block text-(--sr-ink-2)">{m.unavailable ?? m.fit}</span>
                <span className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-(--sr-ink-2)">
                  <Dots name={words.depth} value={m.depth} read={words.outOf(m.depth)} />
                  <Dots name={words.speed} value={m.speed} read={words.outOf(m.speed)} />
                </span>
              </span>
              <span className="text-end">
                <span className="block font-medium tabular-nums"><bdi>{money(own)}</bdi></span>
                <span className="block text-(--sr-ink-2)"><bdi>{times > 1.15 ? words.more(factor.format(times)) : times < 0.87 && times > 0 ? words.less(factor.format(1 / times)) : words.here}</bdi></span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const Dots = ({ name, value, read }: { name: string; value: number; read: string }) => (
  <span className="inline-flex items-center gap-2">
    {name}
    <span className="sr-only">{read}</span>
    <span aria-hidden="true" className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2.5 w-1 rounded-full ${INKED} ${i <= value ? "bg-(--sr-ink)" : "bg-(--sr-rule-strong)"}`} />)}</span>
  </span>
);
