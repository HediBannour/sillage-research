import { ContourField } from "@/effects/contour-field";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  fill: true,
  controls: {
    levels: { kind: "range", label: "Courbes", min: 6, max: 32, step: 1, value: 14 },
    scale: { kind: "range", label: "Resserrement", min: 0.6, max: 5, step: 0.1, value: 1.7 },
    drift: { kind: "range", label: "Vitesse", min: 0, max: 4, step: 0.1, value: 1 },
    rise: { kind: "range", label: "Sous le pointeur", min: -1, max: 1, step: 0.1, value: 0.6 },
  },
  presets: [
    { label: "Collines", set: { levels: 14, scale: 1.7, drift: 1, rise: 0.6 } },
    { label: "Massif", set: { levels: 20, scale: 3.6, drift: 0.6, rise: 0.4 } },
    { label: "Large", set: { levels: 26, scale: 0.8, drift: 1.4, rise: 0.8 } },
    { label: "Le doigt creuse", set: { levels: 16, scale: 1.4, drift: 0, rise: -1 } },
  ],
  // Une colline se lève sous la main, et se déplace avec elle.
  act: endless((hand) => hand.trace("> *", [[0.16, 0.66], [0.34, 0.36], [0.56, 0.56], [0.78, 0.32], [0.84, 0.66], [0.54, 0.44], [0.26, 0.58]], 7600)),
  render: (v, mini) => <ContourField {...v} levels={mini ? 13 : v.levels} scale={mini ? 1.4 : v.scale} rise={mini ? 1 : v.rise} className="min-h-80 w-full flex-1" />,
  usage: ({ levels, scale, drift, rise }) => ({
    jsx: tag("ContourField", [prop("levels", levels, 14), prop("scale", scale, 1.7), prop("drift", drift, 1), prop("rise", rise, 0.6), 'className="h-[36rem] w-full"']),
  }),
});
