import { WeightWave } from "@/effects/weight-wave";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  controls: {
    text: { kind: "select", label: "Texte", options: ["Le poids des mots", "Appuyer là où ça compte", "Encre fraîche"], value: "Le poids des mots" },
    light: { kind: "range", label: "Graisse au repos", min: 100, max: 700, step: 50, value: 300 },
    heavy: { kind: "range", label: "Graisse sous le pointeur", min: 400, max: 1000, step: 50, value: 900 },
    reach: { kind: "range", label: "Portée", min: 0.6, max: 4, step: 0.2, value: 1.4 },
  },
  act: endless((hand) => hand.trace("> *", [[0.02, 0.5], [0.34, 0.42], [0.66, 0.58], [0.98, 0.5], [0.66, 0.42], [0.3, 0.56]], 6000), 700),
  render: ({ text, light, heavy, reach }) => <WeightWave text={text} light={light} heavy={heavy} reach={reach} className="text-center text-[clamp(2.75rem,9vw,6.5rem)] leading-[1.02] tracking-tight text-balance" />,
  usage: ({ text, light, heavy, reach }) => ({
    jsx: tag("h1", ['className="text-7xl leading-none tracking-tight"'], tag("WeightWave", [prop("text", text), prop("light", light, 300), prop("heavy", heavy, 900), prop("reach", reach, 1.4)])),
  }),
});
