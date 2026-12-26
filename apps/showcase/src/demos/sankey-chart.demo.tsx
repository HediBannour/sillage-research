import { SankeyChart, type SankeyLink } from "@/charts/sankey-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const ORDERS: SankeyLink[] = [
  { from: "Recherche", to: "Site", value: 610 },
  { from: "Recherche", to: "Téléphone", value: 30 },
  { from: "Lettre du jeudi", to: "Site", value: 240 },
  { from: "Lettre du jeudi", to: "Téléphone", value: 40 },
  { from: "Bouche à oreille", to: "Site", value: 180 },
  { from: "Site", to: "Payées", value: 720 },
  { from: "Site", to: "Laissées en route", value: 310 },
  { from: "Téléphone", to: "Payées", value: 62 },
  { from: "Payées", to: "Gardées", value: 741 },
  { from: "Payées", to: "Rendues", value: 41 },
];
// #endregion

export default defineDemo({
  controls: {
    focus: { kind: "select", label: "Étape suivie", options: ["Aucune", "Site", "Téléphone", "Payées", "Rendues"], value: "Site" },
    height: { kind: "range", label: "Hauteur", min: 220, max: 460, step: 20, value: 320, unit: "px" },
  },
  presets: [
    { label: "Vue d’ensemble", set: { focus: "Aucune" } },
    { label: "Suivre le site", set: { focus: "Site" } },
    { label: "Suivre le téléphone", set: { focus: "Téléphone" } },
  ],
  draws: true,
  render: ({ focus, height }, mini, live) => <SankeyChart key={focus} title="D’où viennent les commandes, et ce qu’elles deviennent" data={ORDERS} focus={focus === "Aucune" || live ? undefined : focus} height={mini ? 200 : height} note={mini ? undefined : "Données d’exemple, en commandes sur un mois."} className="max-w-3xl" />,
  act: async (hand) => {
    await hand.wait(1000);
    // De la recherche à la commande gardée, puis là où l'on en perd.
    for (const rank of [1, 3, 6, 7, 5]) {
      await hand.over(["[data-node]", rank], [0.4, 0.5]);
      await hand.wait(850);
    }
  },
  usage: ({ focus, height }) => ({
    jsx: tag("SankeyChart", ['title="D’où viennent les commandes, et ce qu’elles deviennent"', "data={ORDERS}", prop("focus", focus, "Aucune"), prop("height", height, 320), 'note="Données d’exemple, en commandes sur un mois."', 'className="max-w-3xl"']),
  }),
});
