import { KineticDotMatrix } from "@/effects/kinetic-dot-matrix";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  fill: true,
  controls: {
    gap: { kind: "range", label: "Écart", min: 14, max: 48, step: 2, value: 26, unit: "px" },
    force: { kind: "range", label: "Force", min: 0, max: 2, step: 0.1, value: 1 },
    memory: { kind: "range", label: "Mémoire", min: 0, max: 1, step: 0.05, value: 0.6 },
    tilt: { kind: "range", label: "Inclinaison", min: 0, max: 1, step: 0.02, value: 0.62 },
    swell: { kind: "range", label: "Houle", min: 0, max: 1, step: 0.05, value: 0.35 },
  },
  presets: [
    { label: "Lac", set: { gap: 26, force: 1, memory: 0.6, tilt: 0.62, swell: 0.35 } },
    { label: "Tambour", set: { gap: 20, force: 1.6, memory: 0.2, tilt: 0.3, swell: 0 } },
    { label: "Large", set: { gap: 18, force: 0.8, memory: 0.9, tilt: 0.84, swell: 0.8 } },
    { label: "Vu de dessus", set: { gap: 24, force: 1.2, memory: 0.5, tilt: 0, swell: 0.2 } },
  ],
  act: endless(async (hand) => {
    await hand.trace("> *", [[0.14, 0.7], [0.32, 0.5], [0.5, 0.74], [0.7, 0.48], [0.86, 0.7]], 3400);
    await hand.press("> *", [0.6, 0.62], 260);
    await hand.wait(700);
    await hand.press("> *", [0.32, 0.7], 260);
    await hand.wait(700);
  }),
  render: (v, mini) => <KineticDotMatrix {...v} gap={mini ? 16 : v.gap} force={mini ? 1.7 : v.force} swell={mini ? 0.6 : v.swell} className="min-h-80 w-full flex-1" />,
  usage: ({ gap, force, memory, tilt, swell }) => ({
    jsx: tag("KineticDotMatrix", [prop("gap", gap, 26), prop("force", force, 1), prop("memory", memory, 0.6), prop("tilt", tilt, 0.62), prop("swell", swell, 0.35), 'className="h-[36rem] w-full"']),
  }),
});
