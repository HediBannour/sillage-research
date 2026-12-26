"use client";

import { useId, useState, type ComponentProps } from "react";
import { formatDuration } from "@/lib/sillage/duration";

export interface ReasoningStep {
  id: string;
  /** Ce que le modèle fait à ce moment, en quelques mots. */
  title: string;
  /** Ce qu'il en a tiré. */
  detail?: string;
  /** Ce qu'il a consulté : pages, fichiers, tableaux. */
  sources?: readonly string[];
}

export interface ReasoningStepsProps extends Omit<ComponentProps<"section">, "children"> {
  /** Les étapes déjà parues. Pendant la réflexion, la dernière est en cours. */
  steps: readonly ReasoningStep[];
  /**
   * Le modèle réfléchit encore.
   * @default false
   */
  thinking?: boolean;
  /** Temps écoulé, en secondes. */
  seconds: number;
  /**
   * Étapes visibles au départ. Repliées, seule l'étape en cours se lit.
   * @default false
   */
  defaultOpen?: boolean;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  waiting: "Lit la demande",
  done: (duration: string) => `Réflexion de ${duration}`,
  count: (n: number) => (n > 1 ? `${n} étapes` : `${n} étape`),
};

/** Ce que fait un modèle avant de répondre, sur une ligne qui ne change pas de hauteur. Le détail s'ouvre à la demande. */
export function ReasoningSteps({ steps, thinking = false, seconds, defaultOpen = false, locale = "fr-FR", labels, className = "", ...rest }: ReasoningStepsProps) {
  const words = { ...LABELS, ...labels };
  const lasted = formatDuration(Math.round(seconds) * 1000, locale);
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const now = steps.at(-1);
  const line = thinking ? (now?.title ?? words.waiting) : words.done(lasted);
  return (
    <section {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        disabled={steps.length === 0}
        onClick={() => setOpen(!open)}
        className="group -mx-2 flex min-h-10 w-[calc(100%+1rem)] items-center gap-3 rounded-(--sr-radius-control) px-2 text-start outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 ${thinking ? "animate-spin [animation-duration:1.1s] [animation-play-state:var(--sr-loop)]" : "text-(--sr-ink-2)"}`}>
          {thinking ? <><circle cx="8" cy="8" r="6" opacity="0.25" /><path d="M8 2a6 6 0 0 1 6 6" /></> : <path d="M3 8.5l3.5 3.5L13 4.5" />}
        </svg>
        {/* Une étape remplace l'autre au même endroit : la réponse, dessous, ne bouge pas. */}
        <span className="relative min-w-0 flex-1 overflow-hidden">
          <span key={thinking ? now?.id : "done"} className="block truncate font-medium transition-[opacity,translate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) starting:translate-y-(--sr-shift-3) starting:opacity-0">{line}</span>
        </span>
        <span className="shrink-0 text-(--sr-ink-2) tabular-nums"><bdi>{thinking ? lasted : words.count(steps.length)}</bdi></span>
        <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 text-(--sr-ink-3) transition-transform duration-(--sr-dur-base) ease-(--sr-ease-move) group-hover:text-(--sr-ink) group-aria-expanded:rotate-180">
          <path d="m4 6.2 4 4 4-4" />
        </svg>
      </button>
      <div id={id} inert={!open} className="grid transition-[grid-template-rows,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter)" style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}>
        <ol className="min-h-0 overflow-hidden">
          {steps.map((step, i) => {
            const live = thinking && i === steps.length - 1;
            return (
              <li key={step.id} className="relative ps-7 pb-4 transition-[opacity,translate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) first:pt-3 last:pb-1 starting:translate-y-(--sr-shift-2) starting:opacity-0">
                {/* Le fil relie une étape à la suivante. Il s'arrête à la dernière. */}
                {i < steps.length - 1 && <span aria-hidden="true" className={`absolute start-[7.5px] w-px bg-(--sr-rule-strong) ${i === 0 ? "top-6 -bottom-1" : "top-3 -bottom-1"}`} />}
                <span aria-hidden="true" className={`absolute start-[4.5px] size-[7px] rounded-full ${i === 0 ? "top-[18px]" : "top-1.5"} ${live ? "bg-(--sr-ink)" : "bg-(--sr-ink-3)"}`} />
                <p className={live ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}>{step.title}</p>
                {step.detail && <p className="mt-1 max-w-prose text-(--sr-ink)">{step.detail}</p>}
                {step.sources && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {step.sources.map((s) => <li key={s} className="rounded-(--sr-radius-inner) bg-(--sr-lift) px-2 py-0.5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{s}</li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <span role="status" className="sr-only">{line}</span>
    </section>
  );
}
