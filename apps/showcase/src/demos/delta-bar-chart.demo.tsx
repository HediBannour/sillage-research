import { DeltaBarChart } from "@/charts/delta-bar-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const DATA = [
  { label: "Recherche", before: 412, after: 188 },
  { label: "Page produit", before: 296, after: 241 },
  { label: "Panier", before: 183, after: 181 },
  { label: "Paiement", before: 524, after: 611 },
  { label: "Compte client", before: 238, after: 206 },
  { label: "Suivi de commande", before: 341, after: 262 },
];
// #endregion

export default defineDemo({
  controls: {
    gap: { kind: "select", label: "Écart", options: ["absolute", "percent"], value: "absolute" },
    noise: { kind: "range", label: "Seuil de bruit", min: 0, max: 60, step: 1, value: 5 },
  },
  presets: [
    { label: "En millisecondes", set: { gap: "absolute", noise: 5 } },
    { label: "En pourcentage", set: { gap: "percent", noise: 5 } },
    { label: "Bruit écarté", set: { gap: "absolute", noise: 40 } },
  ],
  render: ({ gap, noise }) => (
    <DeltaBarChart
      className="w-full max-w-2xl"
      title="Latence au 95e centile, en ms"
      betterWhen="lower"
      data={DATA}
      mode={gap}
      noise={noise}
      note="Données d’exemple. Avant et après la mise en cache, sept jours de part et d’autre."
    />
  ),
  usage: ({ gap, noise }) => ({
    jsx: tag("DeltaBarChart", [
      'title="Latence au 95e centile, en ms"',
      'betterWhen="lower"',
      "data={DATA}",
      prop("mode", gap, "absolute"),
      prop("noise", noise, 0),
      'note="Avant et après la mise en cache, sept jours de part et d’autre."',
      'className="w-full max-w-2xl"',
    ]),
  }),
});
