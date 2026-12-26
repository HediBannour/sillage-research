import { SpreadChart } from "@/charts/spread-chart";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple : 4 000 temps de réponse, dont quelques-uns très longs.
const TIMES = Array.from({ length: 4000 }, (_, i) => {
  const [a, b] = [((i * 7919) % 4001) / 4001 || 0.001, ((i * 1327) % 3989) / 3989];
  const bell = Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
  return Math.round(Math.exp(5.9 + bell * 0.5) + (i % 45 === 0 ? 900 + 1700 * b : 0));
});
const duration = (ms: number) => (ms < 1000 ? `${Math.round(ms)}\u00a0ms` : `${(ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}\u00a0s`);
// #endregion

export default defineDemo({
  controls: {
    limit: { kind: "range", label: "Limite au départ", min: 200, max: 3000, step: 100, value: 1000, unit: "ms" },
    log: { kind: "toggle", label: "Axe qui multiplie", value: false },
  },
  draws: true,
  render: ({ limit, log }, mini) => <SpreadChart key={limit} title="Temps de réponse de la recherche, hier" data={TIMES} noun="appels" defaultLimit={limit} log={mini || log} format={duration} height={mini ? 124 : 180} note={mini ? undefined : "Données d’exemple."} className="w-[40rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(800);
    await hand.sweep(["[role=slider]", 0], [[0.2, 0.7], [0.6, 0.7]], 1300);
    // La limite se prend et se déplace : le compte suit.
    await hand.drag(["[role=slider]", 1], [[0.42, 0.6], [0.82, 0.6], [0.6, 0.6]], { on: ["[role=slider]", 0], ms: 1500 });
    await hand.wait(1100);
  },
  usage: ({ limit, log }) => ({
    jsx: tag("SpreadChart", ['title="Temps de réponse de la recherche, hier"', "data={TIMES}", 'noun="appels"', `defaultLimit={${limit}}`, log ? "log" : "", "format={duration}", 'className="w-[40rem] max-w-full"']),
  }),
});
