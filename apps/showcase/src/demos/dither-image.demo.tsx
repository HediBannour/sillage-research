import { DitherImage, type DitherLook } from "@/effects/dither-image";
import { defineDemo, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, PLATES, SCENE } from "~/lib/scene";
import { endless, useBeat } from "~/vignettes/beat";

const plate = PLATES[1] ?? PLATES[0];

/** Dans une carte, la photo passe d'une encre à l'autre : elle se montre telle quelle, puis s'imprime autrement. */
const INKS = [
  { look: "dot", cell: 5, contrast: 1.2 },
  { look: "line", cell: 6, contrast: 1.3 },
  { look: "glyph", cell: 11, contrast: 1.4 },
] as const;
function Inks({ seen }: { seen: boolean }) {
  const step = useBeat(seen, [3400, 900, 3400, 900, 3400, 900]);
  return <DitherImage src={plate?.src ?? ""} alt="" {...(INKS[step >> 1] ?? INKS[0])} clear={step % 2 === 1} lens={104} className="min-h-80 w-full flex-1" />;
}

export default defineDemo({
  fill: true,
  controls: {
    look: { kind: "select", label: "Impression", options: ["dot", "grain", "line", "glyph"], value: "dot" },
    cell: { kind: "range", label: "Case", min: 3, max: 24, step: 1, value: 6, unit: "px" },
    contrast: { kind: "range", label: "Contraste", min: 0.6, max: 2, step: 0.1, value: 1.2 },
    lens: { kind: "range", label: "Loupe", min: 0, max: 200, step: 4, value: 96, unit: "px" },
    clear: { kind: "toggle", label: "Image telle quelle", value: false },
  },
  presets: [
    { label: "Journal", set: { look: "dot", cell: 6, contrast: 1.2 } },
    { label: "Écran d’époque", set: { look: "grain", cell: 6, contrast: 1.2 } },
    { label: "Gravure", set: { look: "line", cell: 7, contrast: 1.3 } },
    { label: "Caractères", set: { look: "glyph", cell: 12, contrast: 1.4 } },
  ],
  // La loupe se promène sur l'image, et lui rend ses couleurs.
  act: endless((hand) => hand.trace("> *", [[0.12, 0.7], [0.3, 0.32], [0.52, 0.6], [0.74, 0.28], [0.88, 0.62], [0.6, 0.78], [0.34, 0.5]], 7600)),
  render: ({ look, ...v }, mini, _live, seen = false) => mini ? <Inks seen={seen} /> : <DitherImage src={plate?.src ?? ""} alt={plate?.alt ?? ""} look={look as DitherLook} {...v} className="min-h-80 w-full flex-1" />,
  usage: ({ look, cell, contrast, lens, clear }) => ({
    hooks: `${IMAGE_NOTE}\n${SCENE}`,
    jsx: tag("DitherImage", [
      "src={IMAGE}",
      'alt="Trois lignes de crête sous un ciel de nuit"',
      prop("look", look, "dot"),
      prop("cell", cell, 6),
      prop("contrast", contrast, 1.2),
      prop("lens", lens, 96),
      prop("clear", clear, false),
      'className="aspect-[4/3] w-full max-w-2xl"',
    ]),
  }),
});
