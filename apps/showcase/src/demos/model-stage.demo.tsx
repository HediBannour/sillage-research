import { ModelStage } from "@/effects/model-stage";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  fill: true,
  controls: {
    turntable: { kind: "range", label: "Plateau", min: 0, max: 12, step: 1, value: 3, unit: "tr/min" },
    exposure: { kind: "range", label: "Exposition", min: 0.3, max: 2, step: 0.05, value: 1 },
    angle: { kind: "select", label: "Angle", options: ["threeQuarter", "above", "low"], value: "threeQuarter" },
  },
  presets: [
    { label: "Trois quarts", set: { angle: "threeQuarter" } },
    { label: "Au-dessus", set: { angle: "above" } },
    { label: "Au ras", set: { angle: "low" } },
  ],
  // On la prend, on la tourne, on la regarde de haut.
  act: endless(async (hand) => {
    await hand.drag("[role=img]", [[0.78, 0.5], [0.56, 0.78]], { from: [0.24, 0.54], ms: 1100 });
    await hand.wait(900);
    await hand.drag("[role=img]", [[0.24, 0.3], [0.5, 0.42]], { from: [0.76, 0.6], ms: 1100 });
    await hand.wait(700);
  }),
  render: ({ turntable, exposure, angle }) => (
    <ModelStage src={"/models/molette.glb"} label="Molette de réglage en aluminium, repère orange" turntable={turntable} exposure={exposure} view={VIEWS[angle]} className="min-h-80 w-full flex-1" />
  ),
  usage: ({ turntable, exposure, angle }) => ({
    jsx: tag("ModelStage", [
      'src="/models/molette.glb"',
      'label="Molette de réglage en aluminium, repère orange"',
      prop("turntable", turntable, 3),
      prop("exposure", exposure, 1),
      angle === "threeQuarter" ? "" : `view={[${VIEWS[angle].join(", ")}]}`,
      'className="h-[36rem] w-full"',
    ]),
  }),
});

const VIEWS: Record<"threeQuarter" | "above" | "low", [number, number]> = { threeQuarter: [-28, 24], above: [-10, 62], low: [35, 6] };
