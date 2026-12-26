import { SilkFolds } from "@/effects/silk-folds";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const PALETTES = {
  Encre: ["var(--sr-paper)", "var(--sr-ink)"],
  Cuivre: ["var(--sr-paper)", "var(--sr-amber)"],
  Glace: ["var(--sr-paper)", "var(--sr-ice)"],
} as const;

export default defineDemo({
  fill: true,
  controls: {
    palette: { kind: "select", label: "Étoffe", options: ["Encre", "Cuivre", "Glace"], value: "Encre" },
    folds: { kind: "range", label: "Plis", min: 0.3, max: 3, step: 0.1, value: 1 },
    sheen: { kind: "range", label: "Brillance", min: 0, max: 1, step: 0.05, value: 0.6 },
    weave: { kind: "range", label: "Tissage", min: 0, max: 1, step: 0.05, value: 0.35 },
    angle: { kind: "range", label: "Direction", min: -90, max: 90, step: 2, value: 24, unit: "°" },
    speed: { kind: "range", label: "Souffle", min: 0, max: 4, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Drapé", set: { palette: "Encre", folds: 1, sheen: 0.6, weave: 0.35 } },
    { label: "Lin", set: { palette: "Encre", folds: 1.8, sheen: 0, weave: 1 } },
    { label: "Satin", set: { palette: "Cuivre", folds: 0.7, sheen: 1, weave: 0 } },
    { label: "Voile", set: { palette: "Glace", folds: 2.4, sheen: 0.4, weave: 0.2 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.16, 0.66], [0.38, 0.34], [0.6, 0.6], [0.82, 0.36], [0.56, 0.24], [0.3, 0.56]], 7000)),
  render: ({ palette, ...v }, mini) => <SilkFolds {...v} speed={mini ? 1.7 : v.speed} colors={PALETTES[palette]} className="min-h-80 w-full flex-1" />,
  usage: ({ palette, folds, sheen, weave, angle, speed }) => ({
    jsx: tag("SilkFolds", [
      palette === "Encre" ? "" : `colors={${JSON.stringify(PALETTES[palette]).replaceAll(",", ", ")}}`,
      prop("folds", folds, 1),
      prop("sheen", sheen, 0.6),
      prop("weave", weave, 0.35),
      prop("angle", angle, 24),
      prop("speed", speed, 1),
      'className="h-[36rem] w-full"',
    ]),
  }),
});
