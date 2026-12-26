import { ZoomThrough } from "@/sections/zoom-through";
import { defineDemo, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, PLATES, SCENE } from "~/lib/scene";
import { Port, scrolling } from "~/ui/port";

const plate = PLATES[0];
const Told = () => (
  <div className="bg-linear-to-t from-(--sr-veil) to-transparent p-6 pt-24 text-(--sr-on-veil) sm:p-10 sm:pt-32">
    <p className="max-w-lg text-lg font-medium text-balance">La lave refroidit par le dessus. La croûte se fend, et l’on voit dessous.</p>
  </div>
);

export default defineDemo({
  fill: true,
  controls: {
    opening: { kind: "range", label: "Fenêtre au départ", min: 0.1, max: 0.6, step: 0.05, value: 0.3 },
    length: { kind: "range", label: "Longueur du passage", min: 0.8, max: 3, step: 0.1, value: 1.4 },
  },
  act: scrolling([[0.42, 1700, 350], [1, 1900, 1500]]),
  render: ({ opening, length }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.04}>
      <ZoomThrough title={["Sous la croûte,", "le feu"]} opening={opening} length={mini ? 2.4 : length} media={<img src={plate?.src} alt={plate?.alt ?? ""} width="1200" height="900" className="size-full object-cover" />}>
        <Told />
      </ZoomThrough>
    </Port>
  ),
  usage: ({ opening, length }) => ({
    hooks: `${IMAGE_NOTE}\n${SCENE}`,
    jsx: tag(
      "ZoomThrough",
      ['title={["Au-dessus des crêtes,", "la nuit"]}', 'media={<img src={IMAGE} alt="Trois lignes de crête sous un ciel de nuit" className="size-full object-cover" />}', prop("opening", opening, 0.3), prop("length", length, 1.4)],
      '<p className="bg-linear-to-t from-(--sr-veil) to-transparent p-10 pt-32 text-lg font-medium text-(--sr-on-veil)">Une phrase, une fois l’image ouverte.</p>',
    ),
  }),
});
