import { BulletChart, type BulletDatum } from "@/charts/bullet-chart";
import { defineDemo } from "~/lib/demo";
import { useBeat } from "~/vignettes/beat";

// #region exemple
// Données d'exemple.
const GOALS = (share: number): BulletDatum[] => [
  { label: "Ventes", hint: "au trimestre", value: 610 * share, target: 60000, zones: [30000, 50000], max: 80000, format: (v) => `${Math.round(v).toLocaleString("fr-FR")} €` },
  { label: "Délai moyen", hint: "en jours", value: 6.2, target: 5, zones: [4, 8], max: 12, betterWhen: "lower", format: (v) => `${v.toFixed(1).replace(".", ",")} j` },
  { label: "Clients revenus", hint: "sur douze mois", value: 44, target: 40, zones: [20, 35], max: 60, format: (v) => `${Math.round(v)} %` },
];
// #endregion

/** Dans une carte, le trimestre avance, et les ventes montent jusqu'à leur objectif. */
const WEEKS = [34, 58, 79, 92, 106];
function Quarter({ seen }: { seen: boolean }) {
  const week = useBeat(seen, [1300, 1300, 1300, 1600, 2600]);
  return <BulletChart title="Objectifs du trimestre" data={GOALS(WEEKS[seen ? week : 3] ?? 0).slice(0, 2)} className="w-full" />;
}

export default defineDemo({
  controls: { share: { kind: "range", label: "Avancement des ventes", min: 20, max: 125, step: 1, value: 92, unit: "%" } },
  draws: true,
  render: ({ share }, mini, _live, seen = false) => mini ? <Quarter seen={seen} /> : <BulletChart title="Objectifs du trimestre" data={GOALS(share)} note="Données d’exemple." className="w-[42rem] max-w-full" />,
  usage: ({ share }) => ({ jsx: `<BulletChart title="Objectifs du trimestre" data={GOALS(${share})} className="w-[42rem] max-w-full" />` }),
});
