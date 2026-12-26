import { FlutedGlass } from "@/effects/fluted-glass";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const PALETTES = {
  Chaud: ["var(--sr-amber)", "var(--sr-ember)", "var(--sr-paper)"],
  Froid: ["var(--sr-day)", "var(--sr-ice)", "var(--sr-paper)"],
  Encre: ["var(--sr-ink)", "var(--sr-ink-3)", "var(--sr-paper)"],
} as const;

export default defineDemo({
  fill: true,
  controls: {
    palette: { kind: "select", label: "Couleurs", options: ["Chaud", "Froid", "Encre"], value: "Chaud" },
    flute: { kind: "range", label: "Cannelure", min: 8, max: 160, step: 2, value: 44, unit: "px" },
    bend: { kind: "range", label: "Déviation", min: 0, max: 1, step: 0.05, value: 0.6 },
    angle: { kind: "range", label: "Inclinaison", min: -90, max: 90, step: 5, value: 0, unit: "°" },
    grain: { kind: "range", label: "Grain", min: 0, max: 1, step: 0.05, value: 0.2 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 4, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Porte vitrée", set: { palette: "Chaud", flute: 44, bend: 0.6, angle: 0 } },
    { label: "Fil", set: { palette: "Encre", flute: 14, bend: 0.9, angle: 0 } },
    { label: "Store", set: { palette: "Froid", flute: 72, bend: 0.5, angle: 90 } },
    { label: "Biais", set: { palette: "Chaud", flute: 96, bend: 0.8, angle: 35 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.12, 0.5], [0.36, 0.3], [0.6, 0.62], [0.86, 0.4], [0.62, 0.3], [0.3, 0.66]], 6400)),
  render: ({ palette, ...v }, mini) => <FlutedGlass {...v} flute={mini ? 30 : v.flute} speed={mini ? 1.8 : v.speed} colors={PALETTES[palette]} className="min-h-80 w-full flex-1" />,
  usage: ({ palette, flute, bend, angle, grain, speed }) => ({
    jsx: tag("FlutedGlass", [
      palette === "Chaud" ? "" : `colors={${JSON.stringify(PALETTES[palette]).replaceAll(",", ", ")}}`,
      prop("flute", flute, 44),
      prop("bend", bend, 0.6),
      prop("angle", angle, 0),
      prop("grain", grain, 0.2),
      prop("speed", speed, 1),
      'className="h-[36rem] w-full"',
    ]),
  }),
});
