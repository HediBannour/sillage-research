import { SignalGrid } from "@/effects/signal-grid";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Latence au 95e centile par tranche de dix minutes, un déploiement raté au milieu. Données d'exemple. */
const LATENCY = [212, 208, 219, 214, 221, 209, 216, 240, 391, 522, 610, 588, 432, 301, 244, 226, 218, 213, 207, 215, 210, 204, 211, 206];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    cell: { kind: "range", label: "Pas", min: 12, max: 36, step: 1, value: 20, unit: "px" },
    reach: { kind: "range", label: "Portée du pointeur", min: 0, max: 260, step: 10, value: 130, unit: "px" },
    data: { kind: "toggle", label: "Avec données", value: true },
  },
  presets: [
    { label: "Mesures", set: { data: true, cell: 20 } },
    { label: "Sans données", set: { data: false, cell: 20 } },
    { label: "Grille fine", set: { data: true, cell: 13 } },
    { label: "Grille large", set: { data: true, cell: 32 } },
  ],
  render: ({ cell, reach, data }, mini) => mini ? (
    <div className="relative size-full">
      <SignalGrid values={data ? LATENCY : undefined} cell={cell} reach={0} />
    </div>
  ) : (
    <div className="relative flex size-full min-h-80 items-end p-8">
      <SignalGrid values={data ? LATENCY : undefined} cell={cell} reach={reach} />
      <div className="relative rounded-panel border border-rule bg-paper p-5">
        <p className="text-2xl font-medium text-ink"><bdi>206 ms</bdi></p>
        <p className="text-sm text-ink-2">Latence au 95e centile, pic à 610 ms pendant le déploiement (données d’exemple)</p>
      </div>
    </div>
  ),
  usage: ({ cell, reach, data }) => ({
    jsx: tag("div", ['className="relative h-96 w-full"'], tag("SignalGrid", [data ? "values={LATENCY}" : "", prop("cell", cell, 20), prop("reach", reach, 130)])),
  }),
});
