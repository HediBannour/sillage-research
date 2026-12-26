"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface ChoiceCard {
  value: string;
  label: string;
  /** What helps to choose. */
  hint?: string;
  /** Price, delay: written at the end of the row. */
  note?: string;
  /** What this choice asks for besides: an address, a time slot. It opens inside the card. */
  more?: ReactNode;
  disabled?: boolean;
}

export interface ChoiceCardsProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** The question, visible. */
  label: string;
  /** The choices. Only one holds at a time. */
  options: readonly ChoiceCard[];
  /** The current choice, or `null` as long as nothing is taken. */
  value: string | null;
  /** Called with the chosen value. */
  onChange: (value: string) => void;
  /** Name of the choice in a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** One choice among a few. The one you take opens on what it asks for, and nothing written elsewhere is lost. */
export function ChoiceCards({ label, options, value, onChange, name, required = false, disabled = false, className = "", ...rest }: ChoiceCardsProps) {
  const id = useId();
  return (
    <div {...rest} role="radiogroup" aria-labelledby={`${id}-label`} aria-required={required || undefined} className={`grid [:where(&)]:w-full gap-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <span id={`${id}-label`} className="mb-1 font-medium">{label}</span>
      {options.map((option, i) => {
        const on = option.value === value;
        const off = disabled || option.disabled;
        return (
          <div key={option.value} className={`rounded-(--sr-radius-panel) border transition-[border-color,background-color] duration-(--sr-dur-base) has-[[data-choice]:focus-visible]:outline-2 has-[[data-choice]:focus-visible]:outline-offset-2 has-[[data-choice]:focus-visible]:outline-(--sr-mark) ${off ? "opacity-50" : ""} ${on ? "border-(--sr-mark) bg-(--sr-card)" : `border-(--sr-rule-strong) ${off ? "" : "hover:border-(--sr-edge)"}`}`}>
            <label className={`flex min-h-14 items-center gap-3 px-4 py-3 ${off ? "" : "cursor-pointer"}`}>
              <input
                type="radio"
                data-choice=""
                name={name ?? id}
                value={option.value}
                checked={on}
                required={required}
                disabled={off}
                aria-describedby={option.hint ? `${id}-${i}` : undefined}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span aria-hidden="true" className={`grid size-[1.125rem] shrink-0 place-items-center rounded-full border transition-colors duration-(--sr-dur-quick) ${INKED} ${on ? "border-(--sr-mark) bg-(--sr-mark)" : "border-(--sr-edge) bg-(--sr-paper)"}`}>
                <span className={`size-1.5 rounded-full bg-(--sr-on-mark) transition-[scale] duration-(--sr-dur-base) ease-(--sr-ease-settle) motion-reduce:transition-none ${on ? "" : "scale-0"}`} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-medium">{option.label}</span>
                {option.hint && <span id={`${id}-${i}`} aria-hidden="true" className="block text-(--sr-ink-2)"><bdi>{option.hint}</bdi></span>}
              </span>
              {option.note && <bdi className="shrink-0 self-start tabular-nums">{option.note}</bdi>}
            </label>
            {option.more && (
              // Closed, this part keeps what was written in it, but does not leave with the form.
              <fieldset disabled={off || !on} inert={!on} className={`grid min-w-0 transition-[grid-template-rows,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter) motion-reduce:transition-none ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}>
                <div className="min-h-0 overflow-hidden">
                  <div className="ps-[2.875rem] pe-4 pt-1 pb-4">{option.more}</div>
                </div>
              </fieldset>
            )}
          </div>
        );
      })}
    </div>
  );
}
