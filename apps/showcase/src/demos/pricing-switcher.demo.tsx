import { useState } from "react";
import { PricingSwitcher, type BillingPeriod, type PricingPlan } from "@/interactions/pricing-switcher";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PLANS: PricingPlan[] = [
  { id: "free", name: "Libre", audience: "Pour essayer sur un vrai projet.", monthly: 0, yearly: 0, action: "Commencer", features: ["Un projet", "Trois personnes", "Historique de sept jours"] },
  { id: "atelier", name: "Atelier", audience: "Pour une équipe qui livre chaque semaine.", monthly: 29, yearly: 24, action: "Choisir Atelier", features: ["Projets illimités", "Douze personnes", "Historique d’un an", "Export comptable"] },
  { id: "maison", name: "Maison", audience: "Pour plusieurs équipes et leurs règles.", monthly: 90, yearly: 72, action: "Choisir Maison", features: ["Personnes illimitées", "Droits par équipe", "Journal des accès", "Réponse en quatre heures"] },
];
// #endregion

function Offers({ featured }: { featured: string }) {
  const [period, setPeriod] = useState<BillingPeriod>("year");
  return <PricingSwitcher plans={PLANS} period={period} onPeriodChange={setPeriod} onChoose={() => {}} featured={featured === "aucune" ? undefined : featured} monthlyTerms="sans engagement" className="w-[56rem] max-w-full" />;
}

export default defineDemo({
  controls: { featured: { kind: "select", label: "Offre conseillée", options: ["aucune", "atelier", "maison"], value: "atelier" } },
  render: ({ featured }) => <Offers featured={featured} />,
  act: async (hand) => {
    await hand.press(["label", 0]);
    await hand.wait(1300);
    await hand.press(["label", 1]);
    await hand.wait(1400);
  },
  usage: ({ featured }) => ({
    hooks: 'const [period, setPeriod] = useState<BillingPeriod>("year");',
    jsx: tag("PricingSwitcher", ["plans={PLANS}", "period={period}", "onPeriodChange={setPeriod}", "onChoose={(id) => console.log(id)}", featured === "aucune" ? "" : prop("featured", featured), 'monthlyTerms="sans engagement"', 'className="w-[56rem] max-w-full"']),
  }),
});
