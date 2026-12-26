import { AreaChart } from "@/charts/area-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : visites par jour, creux du week-end compris.
const DAYS = Array.from({ length: 45 }, (_, i) => {
  const wave = 620 + i * 9 + Math.sin(i / 4) * 90;
  const value = Math.round(wave * (i % 7 > 4 ? 0.56 : 1) + ((i * 37) % 60));
  return { label: i < 28 ? `${i + 1} fév.` : `${i - 27} mars`, value };
});
// #endregion

export default defineDemo({
  controls: {
    measure: { kind: "select", label: "Calcul", options: ["sum", "mean"], value: "sum" },
    selected: { kind: "toggle", label: "Période choisie", value: true },
  },
  draws: true,
  render: ({ measure, selected }, mini, live) => <AreaChart key={String(selected)} title="Visites de la boutique" data={DAYS} measure={measure} defaultRange={selected && !live ? [18, 31] : undefined} height={mini ? 140 : undefined} note={mini ? undefined : "Données d’exemple. Glissez sur la courbe pour choisir une période."} className="w-[44rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(1000);
    // On glisse sur la courbe : la somme de la période se fait sous les yeux.
    await hand.drag("[role=slider]", [0.7, 0.5], { from: [0.28, 0.6], ms: 1900 });
    await hand.wait(1300);
    await hand.drag("[role=slider]", [0.99, 0.4], { from: [0.84, 0.5], ms: 900 });
    await hand.wait(1100);
    await hand.press("button");
    await hand.wait(700);
  },
  usage: ({ measure, selected }) => ({ jsx: tag("AreaChart", ['title="Visites de la boutique"', "data={DAYS}", prop("measure", measure, "sum"), selected ? "defaultRange={[18, 31]}" : "", 'className="w-[44rem] max-w-full"']) }),
});
