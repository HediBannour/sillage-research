import { useState } from "react";
import { MosaicReveal, type MosaicOrder } from "@/effects/mosaic-reveal";
import { defineDemo, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, PLATES, SCENE } from "~/lib/scene";

function Plates({ order, tile, duration }: { order: MosaicOrder; tile: number; duration: number }) {
  const [index, setIndex] = useState(0);
  const plate = PLATES[index] ?? PLATES[0];
  if (!plate) return null;
  return (
    <figure className="w-full max-w-2xl">
      <MosaicReveal src={plate.src} alt={plate.alt} order={order} tile={tile} duration={duration} className="aspect-[4/3] rounded-panel" />
      <figcaption className="mt-3 flex flex-wrap gap-2">
        {PLATES.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className="min-h-9 rounded-control border border-edge px-3 text-sm text-ink not-aria-pressed:hover:bg-lift aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {p.name}
          </button>
        ))}
      </figcaption>
    </figure>
  );
}

export default defineDemo({
  controls: {
    order: { kind: "select", label: "Ordre", options: ["luma", "sweep", "center", "scatter"], value: "luma" },
    tile: { kind: "range", label: "Carreau", min: 16, max: 96, step: 4, value: 44, unit: "px" },
    duration: { kind: "range", label: "Durée", min: 400, max: 3000, step: 100, value: 1100, unit: "ms" },
  },
  presets: [
    { label: "Du sombre au clair", set: { order: "luma" } },
    { label: "En balayage", set: { order: "sweep" } },
    { label: "Depuis le centre", set: { order: "center" } },
    { label: "Dispersé", set: { order: "scatter" } },
  ],
  render: ({ order, tile, duration }) => <Plates order={order} tile={tile} duration={duration} />,
  usage: ({ order, tile, duration }) => ({
    hooks: `${IMAGE_NOTE}\n${SCENE}`,
    jsx: tag("MosaicReveal", [
      "src={IMAGE}",
      'alt="Trois lignes de crête bleues sous un ciel de nuit"',
      prop("order", order, "luma"),
      prop("tile", tile, 44),
      prop("duration", duration, 1100),
      'className="aspect-[4/3] w-full max-w-2xl rounded-(--sr-radius-panel)"',
    ]),
  }),
});
