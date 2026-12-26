import { StackedBarChart, type StackDatum } from "@/charts/stacked-bar-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple.
const SOURCES = ["Reliure", "Réparation", "Papeterie", "Autres"];
const QUARTERS: StackDatum[] = [
  { label: "T1 24", values: [18200, 7400, 3100, 1200] },
  { label: "T2 24", values: [19800, 7900, 4600, 900] },
  { label: "T3 24", values: [14100, 9200, 5200, 1100] },
  { label: "T4 24", values: [26400, 8800, 9700, 1600] },
  { label: "T1 25", values: [21100, 10300, 5400, 1300] },
  { label: "T2 25", values: [23900, 11200, 6800, 1000] },
];
// #endregion

export default defineDemo({
  controls: {
    unit: { kind: "select", label: "Unité", options: ["amount", "share"], value: "amount" },
    focus: { kind: "select", label: "Série isolée", options: ["aucune", "Reliure", "Réparation", "Papeterie"], value: "aucune" },
  },
  draws: true,
  render: ({ unit, focus }, mini) => <StackedBarChart key={unit + focus} title="Revenus par activité" series={SOURCES} data={QUARTERS} defaultMode={unit} defaultFocus={focus === "aucune" ? undefined : focus} format={(v) => `${Math.round(v / 1000)} k€`} height={mini ? 130 : undefined} note={mini ? undefined : "Données d’exemple."} className="w-[36rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(800);
    // Isolée, une série se pose sur la ligne de base : elle se compare enfin.
    await hand.press(["button", 1]);
    await hand.wait(1300);
    await hand.press(["button", 1]);
    await hand.wait(600);
    await hand.press(["label", 1]);
    await hand.wait(800);
    await hand.sweep("[role=slider]", [[0.08, 0.5], [0.92, 0.5]], 1900);
    await hand.wait(500);
  },
  usage: ({ unit, focus }) => ({
    jsx: tag("StackedBarChart", ['title="Revenus par activité"', "series={SOURCES}", "data={QUARTERS}", prop("defaultMode", unit, "amount"), focus === "aucune" ? "" : prop("defaultFocus", focus), "format={(v) => `${Math.round(v / 1000)} k€`}", 'className="w-[36rem] max-w-full"']),
  }),
});
