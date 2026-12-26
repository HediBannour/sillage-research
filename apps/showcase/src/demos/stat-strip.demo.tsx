import { useState } from "react";
import { StatStrip, type StatCell } from "@/charts/stat-strip";
import { bandOf, heightOf, lineOf, type PlotPoint } from "@/lib/plot";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple.
const STATS: StatCell[] = [
  { id: "revenue", label: "Chiffre d’affaires", value: 48210, previous: 43900, format: (v) => `${Math.round(v).toLocaleString("fr-FR")} €`, trend: [31, 33, 32, 36, 35, 39, 41, 44, 48] },
  { id: "orders", label: "Commandes", value: 463, previous: 466, trend: [40, 44, 43, 46, 47, 45, 46, 47, 46] },
  { id: "delay", label: "Délai moyen", value: 6.2, previous: 7.9, betterWhen: "lower", format: (v) => `${v.toFixed(1).replace(".", ",")} j`, trend: [9, 8.6, 8.8, 8.1, 7.9, 7.4, 6.9, 6.6, 6.2] },
  { id: "returns", label: "Retours", value: 11, previous: 7, betterWhen: "lower", trend: [5, 6, 4, 7, 7, 6, 8, 9, 11] },
];
// #endregion

function Strip({ noise }: { noise: number }) {
  const [open, setOpen] = useState("revenue");
  return <StatStrip period="Novembre 2025, comparé à octobre. Données d’exemple." data={STATS} noise={noise} value={open} onChange={setOpen} className="w-[58rem] max-w-full" />;
}

/** Sur la carte, la mesure pressée ouvre sa courbe dessous : c'est à cela que sert la bande. */
function Mini({ noise }: { noise: number }) {
  const [open, setOpen] = useState("revenue");
  const cells = STATS.slice(0, 3);
  const values = cells.find((cell) => cell.id === open)?.trend ?? [];
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const line = values.map((value, i): PlotPoint => [(i / (values.length - 1)) * 100, 6 + heightOf(value, low, high) * 0.84]);
  return (
    <div className="w-[58rem] max-w-full">
      <StatStrip period="Novembre 2025, comparé à octobre. Données d’exemple." data={cells} noise={noise} value={open} onChange={setOpen} />
      <svg key={open} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" fill="none" className="mt-2 h-28 w-full transition-[clip-path] duration-(--sr-dur-scene) ease-move [clip-path:inset(0)] starting:[clip-path:inset(0_100%_0_0)]">
        <path d={bandOf(line, line.map(([x]): PlotPoint => [x, 100]))} fill="var(--sr-series-1)" opacity="0.16" />
        <path d={lineOf(line)} stroke="var(--sr-series-1)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export default defineDemo({
  controls: { noise: { kind: "range", label: "Seuil de bruit", min: 0, max: 15, step: 0.5, value: 1, unit: "%" } },
  draws: true,
  render: ({ noise }, mini) => mini ? <Mini noise={noise} /> : <Strip noise={noise} />,
  act: async (hand) => {
    await hand.wait(1000);
    for (const rank of [1, 2, 0]) {
      await hand.press(["button", rank], [0.3, 0.6]);
      await hand.wait(1000);
    }
  },
  usage: ({ noise }) => ({
    hooks: 'const [open, setOpen] = useState("revenue");',
    jsx: tag("StatStrip", ['period="Novembre 2025, comparé à octobre"', "data={STATS}", prop("noise", noise, 1), "value={open}", "onChange={setOpen}", 'className="w-[58rem] max-w-full"']),
  }),
});
