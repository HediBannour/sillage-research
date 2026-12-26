"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

export type BillingPeriod = "month" | "year";

export interface PricingPlan {
  id: string;
  name: string;
  /** À qui l'offre s'adresse, en une phrase. */
  audience: string;
  /** Prix par mois, payé chaque mois. */
  monthly: number;
  /** Prix par mois, payé à l'année. */
  yearly: number;
  features: readonly string[];
  /** Texte du bouton. */
  action: string;
}

export interface PricingSwitcherProps extends Omit<ComponentProps<"div">, "children"> {
  /** Les offres, de la plus petite à la plus grande. */
  plans: readonly PricingPlan[];
  /** Période affichée : au mois ou à l'année. */
  period: BillingPeriod;
  /** Appelé quand la personne change de période. */
  onPeriodChange: (period: BillingPeriod) => void;
  /** Appelé avec l'offre choisie. */
  onChoose: (id: string) => void;
  /** Offre mise en avant. Une seule, ou aucune. */
  featured?: string;
  /** Ce qui est vrai de l'offre au mois, écrit sous son prix : « sans engagement ». Rien par défaut. */
  monthlyTerms?: string;
  /** @default "EUR" */
  currency?: string;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  billing: "Facturation",
  month: "Au mois",
  year: "À l’année",
  upTo: (percent: string) => `Jusqu’à ${percent} de moins à l’année`,
  perMonth: "par mois",
  free: "pour toujours",
  yearly: (total: string, saved: string | null) => (saved ? `soit ${total} par an, ${saved} de moins` : `soit ${total} par an`),
};

/** Des offres côte à côte, au mois ou à l'année. Au changement, seuls les chiffres bougent, et l'économie s'écrit en toutes lettres. */
export function PricingSwitcher({ plans, period, onPeriodChange, onChoose, featured, monthlyTerms, currency = "EUR", locale = "fr-FR", labels, className = "", ...rest }: PricingSwitcherProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const money = (value: number) => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);
  const best = Math.max(0, ...plans.map((p) => (p.monthly ? Math.round((1 - p.yearly / p.monthly) * 100) : 0)));
  const percent = new Intl.NumberFormat(locale, { style: "percent" }).format(best / 100);
  return (
    <div {...rest} className={`@container text-(--sr-ink) ${className}`}>
      <fieldset className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-(length:--sr-text-sm)/[1.45]">
        <legend className="sr-only">{words.billing}</legend>
        <span className="relative inline-grid grid-cols-2 rounded-(--sr-radius-control) border border-(--sr-rule-strong) p-1">
          <span aria-hidden="true" className={`absolute inset-y-1 start-1 w-[calc(50%-4px)] rounded-(--sr-radius-inner) bg-(--sr-lift) forced-colors:bg-[Highlight] transition-[translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) ${period === "year" ? "translate-x-full rtl:-translate-x-full" : ""}`} />
          {(["month", "year"] as const).map((value) => (
            <label key={value} className="relative grid min-h-9 cursor-pointer place-items-center rounded-(--sr-radius-inner) px-4 font-medium text-(--sr-ink-2) has-checked:text-(--sr-ink) forced-colors:has-checked:text-[HighlightText] has-focus-visible:outline-2 has-focus-visible:outline-(--sr-mark)">
              <input type="radio" name={id} checked={period === value} onChange={() => onPeriodChange(value)} className="sr-only" />
              {words[value]}
            </label>
          ))}
        </span>
        {best > 0 && <span className="text-(--sr-ink-2)">{words.upTo(percent)}</span>}
      </fieldset>
      <ul className="grid divide-(--sr-rule) border-y border-(--sr-rule) max-@2xl:divide-y @2xl:auto-cols-fr @2xl:grid-flow-col @2xl:divide-x">
        {plans.map((plan) => {
          const price = period === "year" ? plan.yearly : plan.monthly;
          const saved = (plan.monthly - plan.yearly) * 12;
          return (
            <li key={plan.id} className={`grid grid-rows-[auto_auto_auto_1fr] p-6 ${plan.id === featured ? "bg-(--sr-surface)" : ""}`}>
              <h3 className="text-(length:--sr-text-lg)/[1.4] font-medium">{plan.name}</h3>
              <p className="mt-1 min-h-10 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{plan.audience}</p>
              <div className="mt-5">
                <p className="flex items-baseline gap-1.5">
                  <Price text={money(price)} />
                  <span className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{price ? words.perMonth : words.free}</span>
                </p>
                {/* La ligne existe toujours : rien ne descend quand on change de période. */}
                <p className="mt-1 min-h-5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{price === 0 ? "" : period === "year" ? words.yearly(money(plan.yearly * 12), saved > 0 ? money(saved) : null) : monthlyTerms}</p>
                <button
                  type="button"
                  onClick={() => onChoose(plan.id)}
                  className={`mt-5 min-h-11 w-full rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${plan.id === featured ? "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)"}`}
                >
                  {plan.action}
                </button>
              </div>
              <ul className="mt-6 grid content-start gap-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5">
                    <svg viewBox="0 0 16 16" className="mt-1 size-3 shrink-0 text-(--sr-ink-3)" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5" /></svg>
                    {feature}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Chaque chiffre roule vers le nouveau, à sa place. Le reste du prix ne bouge pas. */
function Price({ text }: { text: string }): ReactNode {
  const signs = [...text];
  return (
    <span dir="ltr" className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {signs.map((sign, i) => {
          // Compté depuis la droite : les unités restent les unités quand un chiffre s'ajoute.
          const key = signs.length - i;
          if (!/\d/.test(sign)) return <span key={key} className="whitespace-pre">{sign}</span>;
          return (
            <span key={key} className="relative h-[1.08em] overflow-hidden">
              <span className="invisible">0</span>
              <span className="absolute inset-x-0 top-0 grid transition-[translate] duration-(--sr-dur-slow) ease-(--sr-ease-enter)" style={{ translate: `0 ${-10 * Number(sign)}%` }}>
                {Array.from({ length: 10 }, (_, n) => <span key={n} className="h-[1.08em]">{n}</span>)}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
