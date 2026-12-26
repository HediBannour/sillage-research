import { RadarChart, type RadarDatum } from "@/charts/radar-chart";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
// Notes d'exemple, sur 10.
const CRITERIA: RadarDatum[] = [
  { label: "Tenue au pli", values: [8.5, 6] },
  { label: "Blancheur", values: [5.5, 9] },
  { label: "Opacité", values: [7.5, 6.5] },
  { label: "Prise d’encre", values: [6, 8.5] },
  { label: "Vieillissement", values: [9, 5] },
  { label: "Prix", values: [4, 7.5] },
];
// #endregion

export default defineDemo({
  controls: { both: { kind: "toggle", label: "Deux profils", value: true } },
  draws: true,
  render: ({ both }, mini) => <RadarChart title="Deux papiers pour un même livre" series={both ? ["Vergé", "Vélin"] : ["Vergé"]} data={CRITERIA} note={mini ? undefined : "Notes d’exemple, sur 10."} className="w-[42rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(700);
    for (const rank of [0, 2, 4]) {
      await hand.over(["tbody tr", rank], [0.55, 0.5]);
      await hand.wait(450);
    }
    // Un seul papier à la fois.
    await hand.press(["button", 0]);
    await hand.wait(1000);
    await hand.press(["button", 1]);
    await hand.wait(1000);
    await hand.press(["button", 1]);
    await hand.wait(700);
  },
  usage: ({ both }) => ({ jsx: tag("RadarChart", ['title="Deux papiers pour un même livre"', both ? 'series={["Vergé", "Vélin"]}' : 'series={["Vergé"]}', "data={CRITERIA}", 'className="w-[42rem] max-w-full"']) }),
});
