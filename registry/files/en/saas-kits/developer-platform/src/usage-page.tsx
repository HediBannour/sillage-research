import { useState } from "react";
import { RunBudget } from "@/components/sillage/agent-ui/run-budget";
import { StackedBarChart } from "@/components/sillage/charts/stacked-bar-chart";
import { PricingSwitcher, type BillingPeriod } from "@/components/sillage/interactions/pricing-switcher";
import { bestPlan, costOf, count, ENDPOINTS, euro, monthOf, PLANS, type Usage } from "./billing";
import { said } from "./platform";
import { Heading } from "./ui";

export interface UsagePageProps {
  usage: Usage;
  /** Calls that arrived since the page opened. They are added to today. */
  billed: Readonly<Record<string, number>>;
  plan: string;
  onPlan: (id: string) => Promise<void>;
}

/** What is used, what it will cost, and the plan that would cost less. */
export function UsagePage({ usage, billed, plan: current, onPlan }: UsagePageProps) {
  const [period, setPeriod] = useState<BillingPeriod>("month");
  const [problem, setProblem] = useState("");
  const { name, next, rows, used, total } = monthOf(usage, billed);
  const plan = PLANS.find((p) => p.id === current) ?? PLANS[0];
  if (!plan) return null;
  const empty = rows.length === 0;
  const best = bestPlan(total);
  const bill = costOf(plan, total);
  const saving = best && bill !== null ? bill - (costOf(best, total) ?? 0) : 0;
  const choose = (id: string) => {
    setProblem("");
    onPlan(id).catch((error: unknown) => setProblem(said(error)));
  };
  return (
    <>
      <Heading title="Usage and billing">{empty ? "Nothing to count yet. Calls made with a test key stay free." : `At this pace, ${name} will end at ${count(total)} calls.`}</Heading>
      {problem && <p role="alert" className="mb-8 rounded-(--sr-radius-panel) bg-(--sr-bad-wash) px-5 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {empty ? <p className="border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">The chart fills up from the first production call.</p> : <StackedBarChart title="Calls per day" series={ENDPOINTS} data={rows} format={(v) => count(Math.round(v))} height={260} />}
        <section aria-label="Allowance" className="grid content-start gap-6">
          <RunBudget
            lines={[{ id: "calls", label: `${plan.name} allowance`, used, max: plan.included, projected: total, format: (v) => count(Math.round(v)) }]}
            rule={plan.extra === undefined ? `Once the allowance is reached, calls are refused until ${next}.` : `Beyond it, ${euro(plan.extra)} per thousand. The service does not stop.`}
          />
          <div className="border-t border-(--sr-rule) pt-5">
            <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Estimated invoice for {name}</p>
            <p className="mt-1 text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">{bill === null ? "Refused calls" : euro(bill)}</p>
            {best && best.id !== plan.id && !empty && (
              <p className="mt-3 text-(length:--sr-text-sm)/[1.45]">
                {bill === null ? `The ${plan.name} plan does not cover this volume. ` : `The ${best.name} plan would cost ${euro(saving)} less at this volume. `}
                <button type="button" onClick={() => choose(best.id)} className="font-medium underline underline-offset-4">Switch to {best.name}</button>
              </p>
            )}
          </div>
        </section>
      </div>
      <section aria-labelledby="plans" className="mt-20">
        <h2 id="plans" className="mb-6 text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight">Plans</h2>
        <PricingSwitcher plans={PLANS.map((p) => (p.id === current ? { ...p, action: "Current plan" } : p))} period={period} onPeriodChange={setPeriod} featured={best?.id} onChoose={choose} />
        <p className="mt-5 max-w-prose text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">The change takes effect right away. The difference is calculated to the day on the next invoice.</p>
      </section>
    </>
  );
}
