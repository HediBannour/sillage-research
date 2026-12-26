import { useState } from "react";
import { CohortRetentionChart } from "@/charts/cohort-retention-chart";
import { DeltaBarChart } from "@/charts/delta-bar-chart";
import { FunnelChart } from "@/charts/funnel-chart";
import { SkillBenchmarkChart } from "@/charts/skill-benchmark-chart";
import { SparklineMetric } from "@/charts/sparkline-metric";
import { benchRows } from "~/lib/bench";
import { endless, useBeat, useRise } from "~/vignettes/beat";
import { Acted, type Act } from "~/vignettes/hand";

interface Vignette {
  play: boolean;
  /** Faux quand la carte restera figée : la pièce montre alors son état le plus parlant. */
  live?: boolean;
}

const COHORTS = [
  { label: "Mai", size: 214, active: [214, 141, 113, 101, 94, 90] },
  { label: "Juin", size: 268, active: [268, 182, 147, 131, 124] },
  { label: "Juillet", size: 187, active: [187, 116, 91, 80] },
  { label: "Août", size: 142, active: [142, 81, 62] },
  { label: "Septembre", size: 391, active: [391, 285] },
];
/** Les mois arrivent l'un après l'autre, comme dans la vraie vie. */
function Months({ play, live }: Vignette) {
  const seen = useRise(play, 520, COHORTS.length, live ? 2 : COHORTS.length);
  const cohorts = COHORTS.slice(0, seen).map((c, i) => ({ ...c, active: c.active.slice(0, seen - i + 1) }));
  return (
    <div className="h-[19rem] w-[29rem] shrink-0">
      <CohortRetentionChart title="Clients encore actifs (en %)" data={cohorts} lastIsPartial />
    </div>
  );
}
// Une case survolée se lit en toutes lettres.
const BROWSE: Act = async (hand) => {
  await hand.wait(1900);
  await hand.sweep("tbody", [[0.36, 0.1], [0.94, 0.12], [0.66, 0.5], [0.52, 0.9], [0.52, 0.3]], 1000);
  await hand.wait(600);
};
export const Cohort = ({ play, live }: Vignette) => <Acted play={play} act={BROWSE}><Months play={play} live={live} /></Acted>;

const BEFORE = [
  { label: "Recherche", before: 412, after: 188 },
  { label: "Panier", before: 296, after: 241 },
  { label: "Paiement", before: 524, after: 611 },
];
const AFTER = [
  { label: "Recherche", before: 412, after: 164 },
  { label: "Panier", before: 296, after: 318 },
  { label: "Paiement", before: 524, after: 402 },
];
export function Delta({ play }: Vignette) {
  const step = useBeat(play, [2600, 2600]);
  return <DeltaBarChart className="w-[28rem] shrink-0" title="Latence, en ms" betterWhen="lower" data={step === 0 ? BEFORE : AFTER} />;
}

function Skills({ live }: { live: boolean }) {
  const [view, setView] = useState<"with" | "without">(live ? "without" : "with");
  return <SkillBenchmarkChart className="w-[43rem] shrink-0" title="Critères satisfaits" data={benchRows.slice(0, 3)} view={view} onViewChange={setView} note="" />;
}
const COMPARE = endless(async (hand) => {
  await hand.press(["label", 1]);
  await hand.wait(2300);
  await hand.press(["label", 0]);
  await hand.wait(700);
}, 300);
export const Bench = ({ play, live = false }: Vignette) => <Acted play={play} act={COMPARE}><Skills live={live} /></Acted>;

const ORDERS = [31, 38, 36, 42, 29, 18, 21, 37, 44, 41, 46, 39, 22, 25, 43, 52, 49, 55, 47, 27, 30, 51, 58, 54, 63, 56, 33, 36, 61, 68];
const EARLIER = [28, 33, 35, 34, 30, 19, 17, 32, 36, 38, 35, 33, 20, 19, 35, 39, 37, 41, 36, 22, 21, 38, 40, 43, 39, 38, 24, 23, 40, 44];
const DAYS = ORDERS.map((value, i) => ({ label: `${i + 1} novembre`, value }));
// Le total du mois, puis chaque jour sous la main.
const FOLLOW: Act = async (hand) => {
  await hand.wait(1300);
  await hand.trace("[role=slider]", [[0.04, 0.8], [0.3, 0.5], [0.52, 0.56], [0.72, 0.3], [0.98, 0.2]], 3400);
  await hand.wait(500);
};
export const Spark = ({ play }: Vignette) => <Acted play={play} act={FOLLOW}><SparklineMetric className="w-80 shrink-0" title="Commandes" summary="sum" data={DAYS} previous={EARLIER} /></Acted>;

const VISITS = [
  { label: "Voit un produit", value: 18420 },
  { label: "Ajoute au panier", value: 6310 },
  { label: "Paie", value: 3204 },
];
const BETTER = [
  { label: "Voit un produit", value: 18420 },
  { label: "Ajoute au panier", value: 9870 },
  { label: "Paie", value: 4310 },
];
export function Funnel({ play }: Vignette) {
  const step = useBeat(play, [2600, 2600]);
  return <FunnelChart className="w-[26rem] shrink-0" title="Du produit au paiement" data={step === 0 ? VISITS : BETTER} />;
}
