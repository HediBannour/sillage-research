import { OpticalGlassPrism } from "@/effects/optical-glass-prism";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

export default defineDemo({
  fill: true,
  controls: {
    shape: { kind: "select", label: "Taille", options: ["prism", "cube", "gem"], value: "prism" },
    dispersion: { kind: "range", label: "Dispersion", min: 0, max: 1, step: 0.05, value: 0.45 },
    ior: { kind: "range", label: "Indice", min: 1.1, max: 2.4, step: 0.02, value: 1.52 },
    speed: { kind: "range", label: "Rotation", min: 0, max: 4, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Prisme", set: { shape: "prism", dispersion: 0.45, ior: 1.52 } },
    { label: "Bloc de verre", set: { shape: "cube", dispersion: 0.25, ior: 1.46 } },
    { label: "Pierre taillée", set: { shape: "gem", dispersion: 0.8, ior: 2 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.14, 0.5], [0.4, 0.2], [0.82, 0.36], [0.74, 0.78], [0.34, 0.76], [0.2, 0.36]], 6400)),
  render: (v) => <OpticalGlassPrism {...v} className="min-h-80 w-full flex-1" />,
  usage: ({ shape, dispersion, ior, speed }) => ({
    jsx: tag("OpticalGlassPrism", [prop("shape", shape, "prism"), prop("dispersion", dispersion, 0.45), prop("ior", ior, 1.52), prop("speed", speed, 1), 'className="h-[36rem] w-full"']),
  }),
});
