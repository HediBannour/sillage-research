import { DitherGradient } from "@/effects/dither-gradient";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const INKS = { Encre: "var(--sr-ink)", Braise: "var(--sr-ember)", Glace: "var(--sr-ice)" } as const;

export default defineDemo({
  fill: true,
  controls: {
    ink: { kind: "select", label: "Encre", options: ["Encre", "Braise", "Glace"], value: "Encre" },
    cell: { kind: "range", label: "Point", min: 1, max: 12, step: 1, value: 3, unit: "px" },
    tones: { kind: "range", label: "Tons", min: 2, max: 8, step: 1, value: 3 },
    angle: { kind: "range", label: "Direction", min: -180, max: 180, step: 5, value: 0, unit: "°" },
    swell: { kind: "range", label: "Vagues", min: 0, max: 1, step: 0.05, value: 0.5 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 4, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Marée", set: { ink: "Encre", cell: 3, tones: 3, swell: 0.5, angle: 0 } },
    { label: "Une seule encre", set: { ink: "Encre", cell: 4, tones: 2, swell: 0.7, angle: 0 } },
    { label: "Gros points", set: { ink: "Braise", cell: 9, tones: 4, swell: 0.6, angle: 0 } },
    { label: "De côté", set: { ink: "Glace", cell: 3, tones: 3, swell: 0.4, angle: 90 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.14, 0.4], [0.36, 0.24], [0.6, 0.5], [0.84, 0.28], [0.6, 0.62], [0.32, 0.4]], 6800)),
  render: ({ ink, ...v }, mini) => <DitherGradient {...v} speed={mini ? 1.6 : v.speed} color={INKS[ink]} className="min-h-80 w-full flex-1" />,
  usage: ({ ink, cell, tones, angle, swell, speed }) => ({
    jsx: tag("DitherGradient", [ink === "Encre" ? "" : `color="${INKS[ink]}"`, prop("cell", cell, 3), prop("tones", tones, 3), prop("angle", angle, 0), prop("swell", swell, 0.5), prop("speed", speed, 1), 'className="h-[36rem] w-full"']),
  }),
});
