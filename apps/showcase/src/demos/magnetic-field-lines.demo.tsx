import { MagneticFieldLines, type FieldPole } from "@/effects/magnetic-field-lines";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

// #region exemple
const POLES: FieldPole[] = [
  { id: "price", x: 26, y: 38, charge: 2, label: "Prix" },
  { id: "time", x: 74, y: 30, charge: -1, label: "Délai" },
  { id: "quality", x: 58, y: 74, charge: -1, label: "Qualité" },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    density: { kind: "range", label: "Densité", min: 4, max: 24, step: 1, value: 12 },
    flow: { kind: "range", label: "Courant", min: 0, max: 3, step: 0.1, value: 1 },
  },
  act: endless(async (hand) => {
    await hand.drag(["button", 0], [[0.44, 0.66], [0.2, 0.62]], { on: "> *", ms: 1300 });
    await hand.wait(500);
    await hand.drag(["button", 1], [[0.56, 0.3], [0.84, 0.5]], { on: "> *", ms: 1300 });
    await hand.wait(500);
    await hand.drag(["button", 0], [[0.36, 0.24], [0.26, 0.38]], { on: "> *", ms: 1100 });
    await hand.drag(["button", 1], [[0.74, 0.3]], { on: "> *", ms: 900 });
    await hand.wait(500);
  }),
  render: (v, mini) => <MagneticFieldLines {...v} poles={mini ? POLES.map(({ label: _, ...pole }) => pole) : POLES} label="Compromis du projet" className="min-h-80 w-full flex-1" />,
  usage: ({ density, flow }) => ({
    jsx: tag("MagneticFieldLines", ["poles={POLES}", prop("density", density, 12), prop("flow", flow, 1), 'label="Compromis du projet"', 'className="h-[36rem] w-full"']),
  }),
});
