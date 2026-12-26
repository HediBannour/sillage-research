import { MeshGradient } from "@/effects/mesh-gradient";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

/** Des températures, pas des teintes au hasard : chaque jeu va d'une chaleur à une autre. */
const PALETTES = {
  Aube: ["var(--sr-ember)", "var(--sr-amber)", "var(--sr-ice)", "var(--sr-paper)"],
  Braise: ["var(--sr-ember)", "var(--sr-amber)", "var(--sr-ember)", "var(--sr-paper)"],
  Banquise: ["var(--sr-ice)", "var(--sr-day)", "var(--sr-series-1)", "var(--sr-paper)"],
  Encre: ["var(--sr-ink-3)", "var(--sr-ink)", "var(--sr-ink-2)", "var(--sr-paper)"],
} as const;

export default defineDemo({
  fill: true,
  controls: {
    palette: { kind: "select", label: "Couleurs", options: ["Aube", "Braise", "Banquise", "Encre"], value: "Aube" },
    spread: { kind: "range", label: "Étendue", min: 0, max: 1, step: 0.05, value: 0.4 },
    warp: { kind: "range", label: "Torsion", min: 0, max: 1, step: 0.05, value: 0.6 },
    grain: { kind: "range", label: "Grain", min: 0, max: 1, step: 0.05, value: 0.35 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 4, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Aube", set: { palette: "Aube", spread: 0.4, warp: 0.6, grain: 0.35 } },
    { label: "Tirage", set: { palette: "Braise", spread: 0.35, warp: 0.4, grain: 0.8 } },
    { label: "Nappe", set: { palette: "Banquise", spread: 0.7, warp: 1, grain: 0.2 } },
    { label: "Noir et blanc", set: { palette: "Encre", spread: 0.4, warp: 0.8, grain: 0.6 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.2, 0.6], [0.4, 0.3], [0.62, 0.62], [0.82, 0.34], [0.6, 0.7], [0.3, 0.44]], 7000)),
  render: ({ palette, ...v }, mini) => <MeshGradient {...v} speed={mini ? 2.4 : v.speed} colors={PALETTES[palette]} className="min-h-80 w-full flex-1" />,
  usage: ({ palette, spread, warp, grain, speed }) => ({
    jsx: tag("MeshGradient", [
      palette === "Aube" ? "" : `colors={${JSON.stringify(PALETTES[palette]).replaceAll(",", ", ")}}`,
      prop("spread", spread, 0.4),
      prop("warp", warp, 0.6),
      prop("grain", grain, 0.35),
      prop("speed", speed, 1),
      'className="h-[36rem] w-full"',
    ]),
  }),
});
