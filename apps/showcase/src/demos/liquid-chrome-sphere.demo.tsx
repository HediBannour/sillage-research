import { LiquidChromeSphere } from "@/effects/liquid-chrome-sphere";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  fill: true,
  controls: {
    fluidity: { kind: "range", label: "Fluidité", min: 0, max: 1, step: 0.05, value: 0.55 },
    roughness: { kind: "range", label: "Rugosité", min: 0, max: 1, step: 0.05, value: 0.15 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 3, step: 0.1, value: 1 },
    tone: { kind: "select", label: "Lampes", options: ["steel", "ember", "ice"], value: "steel" },
  },
  presets: [
    { label: "Chrome", set: { fluidity: 0.55, roughness: 0.15, tone: "steel" } },
    { label: "Mercure", set: { fluidity: 1, roughness: 0.05, tone: "ice" } },
    { label: "Forge", set: { fluidity: 0.7, roughness: 0.3, tone: "ember" } },
    { label: "Bille", set: { fluidity: 0, roughness: 0, tone: "steel" } },
  ],
  // Le métal se tend vers la main.
  act: endless((hand) => hand.trace("> *", [[0.26, 0.6], [0.4, 0.24], [0.62, 0.26], [0.72, 0.6], [0.52, 0.8], [0.34, 0.5]], 7000)),
  render: (v, mini) => <LiquidChromeSphere {...v} fluidity={mini ? 0.85 : v.fluidity} className="min-h-80 w-full flex-1" />,
  usage: ({ fluidity, roughness, speed, tone }) => ({
    jsx: tag("LiquidChromeSphere", [prop("fluidity", fluidity, 0.55), prop("roughness", roughness, 0.15), prop("tone", tone, "steel"), prop("speed", speed, 1), 'className="h-[36rem] w-full"']),
  }),
});
