import { ScatterChart } from "@/charts/scatter-chart";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : des casques imaginaires, leur prix en euros et leur autonomie en heures.
const HEADSETS = [
  ["Brume", 39, 14], ["Tind 200", 49, 26], ["Orso Mini", 59, 18], ["Kiro", 69, 24], ["Vela", 79, 38], ["Sable", 89, 22], ["Halden 1", 99, 31],
  ["Tind 500", 109, 36], ["Lune S", 119, 28], ["Kiro Air", 129, 34], ["Rive", 139, 46], ["Orso", 149, 33], ["Sable 2", 169, 41], ["Halden 2", 189, 44],
  ["Nacre", 199, 30], ["Vela Pro", 219, 52], ["Lune X", 249, 40], ["Tind 900", 279, 49], ["Halden 3", 299, 60], ["Onde", 329, 37], ["Nacre II", 379, 55],
].map(([label, x, y]) => ({ label: String(label), x: Number(x), y: Number(y) }));
const euros = (value: number) => `${value}\u00a0€`;
const hours = (value: number) => `${value}\u00a0h`;
// #endregion

export default defineDemo({
  controls: {
    frontier: { kind: "toggle", label: "Seulement les meilleurs", value: true },
    log: { kind: "toggle", label: "Prix en échelle qui multiplie", value: false },
  },
  draws: true,
  render: ({ frontier, log }, mini, live) => (
    <ScatterChart
      key={String(frontier)}
      title="Casques à réduction de bruit"
      data={HEADSETS}
      x={{ label: "Prix", format: euros, betterWhen: "lower", log }}
      y={{ label: "Autonomie", format: hours, betterWhen: "higher" }}
      defaultFrontier={frontier && !live}
      height={mini ? 170 : 300}
      note={mini ? undefined : "Données d’exemple."}
      className="w-[40rem] max-w-full"
    />
  ),
  act: async (hand) => {
    await hand.wait(900);
    await hand.press("label");
    await hand.wait(1000);
    // Un point battu dit par qui.
    await hand.sweep("[role=slider]", [[0.2, 0.75], [0.42, 0.62], [0.62, 0.66], [0.86, 0.6]], 1000);
    await hand.wait(900);
  },
  usage: ({ frontier, log }) => ({
    jsx: tag("ScatterChart", [
      'title="Casques à réduction de bruit"',
      "data={HEADSETS}",
      `x={{ label: "Prix", format: euros, betterWhen: "lower"${log ? ", log: true" : ""} }}`,
      'y={{ label: "Autonomie", format: hours, betterWhen: "higher" }}',
      frontier ? "defaultFrontier" : "",
      'className="w-[40rem] max-w-full"',
    ]),
  }),
});
