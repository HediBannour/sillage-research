"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface ChoiceCard {
  value: string;
  label: string;
  /** Ce qui aide à choisir. */
  hint?: string;
  /** Prix, délai : écrit au bout de la ligne. */
  note?: string;
  /** Ce que ce choix demande en plus : une adresse, un créneau. Il s'ouvre dans la carte. */
  more?: ReactNode;
  disabled?: boolean;
}

export interface ChoiceCardsProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** La question, visible. */
  label: string;
  /** Les choix. Un seul tient à la fois. */
  options: readonly ChoiceCard[];
  /** Le choix en cours, ou `null` tant que rien n'est pris. */
  value: string | null;
  /** Appelé avec la valeur choisie. */
  onChange: (value: string) => void;
  /** Nom du choix dans un formulaire. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Un choix parmi quelques-uns. Celui que l'on prend s'ouvre sur ce qu'il demande, et rien de ce qui a été écrit ailleurs n'est perdu. */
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
              // Fermée, cette part garde ce qui y a été écrit, mais ne part pas avec le formulaire.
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
