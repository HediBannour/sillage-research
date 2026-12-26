import { useState } from "react";
import { RunBudget } from "@/components/sillage/agent-ui/run-budget";
import { StackedBarChart } from "@/components/sillage/charts/stacked-bar-chart";
import { PricingSwitcher, type BillingPeriod } from "@/components/sillage/interactions/pricing-switcher";
import { bestPlan, costOf, count, ENDPOINTS, euro, monthOf, PLANS, type Usage } from "./billing";
import { said } from "./platform";
import { Heading } from "./ui";

export interface UsagePageProps {
  usage: Usage;
  /** Appels arrivés depuis l'ouverture de la page. Ils s'ajoutent à aujourd'hui. */
  billed: Readonly<Record<string, number>>;
  plan: string;
  onPlan: (id: string) => Promise<void>;
}

/** Ce qui est consommé, ce que cela coûtera, et l'offre qui coûterait moins. */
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
      <Heading title="Usage et facture">{empty ? "Rien à compter pour l’instant. Les appels faits avec une clé de test restent gratuits." : `Au rythme actuel, ${name} finira à ${count(total)} appels.`}</Heading>
      {problem && <p role="alert" className="mb-8 rounded-(--sr-radius-panel) bg-(--sr-bad-wash) px-5 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1fr)_20rem]">
        {empty ? <p className="border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">Le graphique se remplit dès le premier appel de production.</p> : <StackedBarChart title="Appels par jour" series={ENDPOINTS} data={rows} format={(v) => count(Math.round(v))} height={260} />}
        <section aria-label="Forfait" className="grid content-start gap-6">
          <RunBudget
            lines={[{ id: "calls", label: `Forfait ${plan.name}`, used, max: plan.included, projected: total, format: (v) => count(Math.round(v)) }]}
            rule={plan.extra === undefined ? `Le forfait atteint, les appels sont refusés jusqu’au ${next}.` : `Au-delà, ${euro(plan.extra)} le millier. Le service ne s’arrête pas.`}
          />
          <div className="border-t border-(--sr-rule) pt-5">
            <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Facture estimée pour {name}</p>
            <p className="mt-1 text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight tabular-nums">{bill === null ? "Appels refusés" : euro(bill)}</p>
            {best && best.id !== plan.id && !empty && (
              <p className="mt-3 text-(length:--sr-text-sm)/[1.45]">
                {bill === null ? `L’offre ${plan.name} ne couvre pas ce volume. ` : `L’offre ${best.name} coûterait ${euro(saving)} de moins à ce volume. `}
                <button type="button" onClick={() => choose(best.id)} className="font-medium underline underline-offset-4">Passer à {best.name}</button>
              </p>
            )}
          </div>
        </section>
      </div>
      <section aria-labelledby="plans" className="mt-20">
        <h2 id="plans" className="mb-6 text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight">Offres</h2>
        <PricingSwitcher plans={PLANS.map((p) => (p.id === current ? { ...p, action: "Offre actuelle" } : p))} period={period} onPeriodChange={setPeriod} featured={best?.id} onChoose={choose} />
        <p className="mt-5 max-w-prose text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Le changement prend effet tout de suite. La différence est calculée au jour près sur la prochaine facture.</p>
      </section>
    </>
  );
}
