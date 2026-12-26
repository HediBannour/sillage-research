import { BarChart } from "@/charts/bar-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple.
const MONTHS = [["Jan", 286], ["Fév", 312], ["Mar", 348], ["Avr", 331], ["Mai", 402], ["Juin", 388], ["Juil", 274], ["Août", 158], ["Sep", 417], ["Oct", 446], ["Nov", 463], ["Déc", 391]].map(([label, value]) => ({ label: String(label), value: Number(value) }));
// #endregion

export default defineDemo({
  controls: {
    target: { kind: "range", label: "Objectif", min: 0, max: 600, step: 20, value: 400 },
    highlight: { kind: "select", label: "Mis en avant", options: ["aucun", "Août", "Nov"], value: "Nov" },
  },
  draws: true,
  render: ({ target, highlight }, mini) => <BarChart title="Commandes livrées, 2025" data={mini ? MONTHS.slice(-6) : MONTHS} target={target ? { value: target, label: "Objectif" } : undefined} highlight={highlight} height={mini ? 170 : undefined} note={mini ? undefined : "Données d’exemple."} className="w-[36rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(900);
    await hand.sweep("[role=slider]", [[0.06, 0.6], [0.94, 0.4]], 2400);
    await hand.wait(250);
    await hand.over("[role=slider]", [0.75, 0.35]);
    await hand.wait(900);
  },
  usage: ({ target, highlight }) => ({
    jsx: tag("BarChart", ['title="Commandes livrées, 2025"', "data={MONTHS}", target ? `target={{ value: ${target}, label: "Objectif" }}` : "", highlight === "aucun" ? "" : prop("highlight", highlight), 'className="w-[36rem] max-w-full"']),
  }),
});
