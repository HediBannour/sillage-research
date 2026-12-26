import { SparklineMetric } from "@/charts/sparkline-metric";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : commandes par jour, sur 30 jours, et les 30 jours d'avant.
const NOW = [31, 38, 36, 42, 29, 18, 21, 37, 44, 41, 46, 39, 22, 25, 43, 52, 49, 55, 47, 27, 30, 51, 58, 54, 63, 56, 33, 36, 61, 68];
const BEFORE = [28, 33, 35, 34, 30, 19, 17, 32, 36, 38, 35, 33, 20, 19, 35, 39, 37, 41, 36, 22, 21, 38, 40, 43, 39, 38, 24, 23, 40, 44];
const DAYS = NOW.map((value, i) => ({ label: `${i + 1} novembre`, value }));
// #endregion

export default defineDemo({
  controls: {
    summary: { kind: "select", label: "Chiffre", options: ["last", "sum", "mean"], value: "sum" },
    betterWhen: { kind: "select", label: "Mieux si", options: ["higher", "lower"], value: "higher" },
    compared: { kind: "toggle", label: "Période d’avant", value: true },
    area: { kind: "toggle", label: "Aire sous la courbe", value: true },
  },
  presets: [
    { label: "Total du mois", set: { summary: "sum", compared: true } },
    { label: "Moyenne par jour", set: { summary: "mean", compared: true } },
    { label: "Hier seulement", set: { summary: "last", compared: false } },
  ],
  render: ({ summary, betterWhen, compared, area }) => (
    <SparklineMetric
      className="w-full max-w-md"
      title="Commandes"
      data={DAYS}
      previous={compared ? BEFORE : undefined}
      summary={summary}
      betterWhen={betterWhen}
      area={area}
      note={compared ? "Données d’exemple. En pointillé, les 30 jours d’avant." : "Données d’exemple."}
    />
  ),
  usage: ({ summary, betterWhen, compared, area }) => ({
    jsx: tag("SparklineMetric", [
      'title="Commandes"',
      "data={DAYS}",
      compared ? "previous={BEFORE}" : "",
      prop("summary", summary, "last"),
      prop("betterWhen", betterWhen, "higher"),
      area ? "" : "area={false}",
      compared ? 'note="En pointillé, les 30 jours d’avant."' : "",
      'className="w-full max-w-md"',
    ]),
  }),
});
