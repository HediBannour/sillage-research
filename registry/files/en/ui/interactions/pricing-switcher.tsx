"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

export type BillingPeriod = "month" | "year";

export interface PricingPlan {
  id: string;
  name: string;
  /** Who the plan is for, in one sentence. */
  audience: string;
  /** Price per month, paid every month. */
  monthly: number;
  /** Price per month, paid yearly. */
  yearly: number;
  features: readonly string[];
  /** Text of the button. */
  action: string;
}

export interface PricingSwitcherProps extends Omit<ComponentProps<"div">, "children"> {
  /** The plans, from the smallest to the largest. */
  plans: readonly PricingPlan[];
  /** Period shown: monthly or yearly. */
  period: BillingPeriod;
  /** Called when the person changes the period. */
  onPeriodChange: (period: BillingPeriod) => void;
  /** Called with the chosen plan. */
  onChoose: (id: string) => void;
  /** Plan put forward. Only one, or none. */
  featured?: string;
  /** What is true of the monthly plan, written under its price: “no commitment”. Nothing by default. */
  monthlyTerms?: string;
  /** @default "EUR" */
  currency?: string;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  billing: "Billing",
  month: "Monthly",
  year: "Yearly",
  upTo: (percent: string) => `Save up to ${percent} with yearly billing`,
  perMonth: "per month",
  free: "forever",
  yearly: (total: string, saved: string | null) => (saved ? `${total} a year, ${saved} less` : `${total} a year`),
};

/** Plans side by side, monthly or yearly. On switching, only the figures move, and the saving is written in full. */
export function PricingSwitcher({ plans, period, onPeriodChange, onChoose, featured, monthlyTerms, currency = "EUR", locale = "en-US", labels, className = "", ...rest }: PricingSwitcherProps) {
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
                {/* The line always exists: nothing moves down when the period changes. */}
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

/** Each digit rolls to the new one, in its place. The rest of the price does not move. */
function Price({ text }: { text: string }): ReactNode {
  const signs = [...text];
  return (
    <span dir="ltr" className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {signs.map((sign, i) => {
          // Counted from the right: units stay units when a digit is added.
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
