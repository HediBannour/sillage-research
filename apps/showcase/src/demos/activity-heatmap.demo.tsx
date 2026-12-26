import { ActivityHeatmap } from "@/charts/activity-heatmap";
import { defineDemo } from "~/lib/demo";

// #region exemple
// Données d'exemple : un atelier fermé le week-end et trois semaines en août.
const yearOf = (peak: number) =>
  Array.from({ length: 365 }, (_, i) => {
    const day = new Date(Date.UTC(2025, 0, 1 + i));
    const closed = day.getUTCDay() % 6 === 0 || (day.getUTCMonth() === 7 && day.getUTCDate() < 22);
    const pace = 3 + Math.sin(i / 23) * 2 + ((i * 7919) % 11) / 3;
    return { date: day.toISOString().slice(0, 10), value: i === 318 ? peak : closed ? 0 : Math.max(0, Math.round(pace)) };
  });
// #endregion

export default defineDemo({
  controls: { peak: { kind: "range", label: "Journée record", min: 5, max: 200, step: 5, value: 90 } },
  draws: true,
  render: ({ peak }, mini) => <ActivityHeatmap title="Livraisons en 2025" data={yearOf(peak)} unit={["livraison", "livraisons"]} note={mini ? undefined : "Données d’exemple. La journée record ne pâlit pas les autres."} className="w-[52rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(1000);
    await hand.sweep("table", [[0.08, 0.35], [0.4, 0.7], [0.88, 0.45]], 1900);
    await hand.wait(1100);
  },
  usage: ({ peak }) => ({ jsx: `<ActivityHeatmap\n  title="Livraisons en 2025"\n  data={yearOf(${peak})}\n  unit={["livraison", "livraisons"]}\n  className="w-[52rem] max-w-full"\n/>` }),
});
