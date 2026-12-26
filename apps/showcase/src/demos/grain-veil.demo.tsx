import { GrainVeil } from "@/effects/grain-veil";
import { defineDemo, prop, tag } from "~/lib/demo";
import { IMAGE_NOTE, PLATES, SCENE } from "~/lib/scene";
import { useBeat } from "~/vignettes/beat";

const plate = PLATES[1] ?? PLATES[0];
const Photo = () => <img src={plate?.src} alt={plate?.alt ?? ""} width="1200" height="900" className="absolute inset-0 size-full object-cover" />;

/** La même photo, lisse puis sur pellicule : le grain se voit quand il arrive. */
function Turn({ seen }: { seen: boolean }) {
  const step = useBeat(seen, [1500, 2600, 2600], 1);
  return (
    <GrainVeil amount={[0, 0.55, 0.9][step]} size={step === 2 ? 2 : 1} live className="min-h-80 w-full flex-1 [&>span]:transition-opacity [&>span]:duration-(--sr-dur-slow)">
      <Photo />
    </GrainVeil>
  );
}

export default defineDemo({
  fill: true,
  controls: {
    amount: { kind: "range", label: "Présence", min: 0, max: 1, step: 0.05, value: 0.3 },
    size: { kind: "range", label: "Grosseur", min: 1, max: 4, step: 0.25, value: 1 },
    live: { kind: "toggle", label: "En vie", value: false },
  },
  presets: [
    { label: "Tirage", set: { amount: 0.3, size: 1, live: false } },
    { label: "Pellicule", set: { amount: 0.55, size: 1.25, live: true } },
    { label: "Photocopie", set: { amount: 1, size: 3, live: false } },
  ],
  render: ({ amount, size, live }, mini, _live, seen = false) =>
    mini ? (
      <Turn seen={seen} />
    ) : (
      <GrainVeil amount={amount} size={size} live={live} className="min-h-80 w-full flex-1">
        <Photo />
      </GrainVeil>
    ),
  usage: ({ amount, size, live }) => ({
    hooks: `${IMAGE_NOTE}\n${SCENE}`,
    jsx: tag("GrainVeil", [prop("amount", amount, 0.3), prop("size", size, 1), prop("live", live, false), 'className="aspect-[4/3] w-full max-w-2xl"'], '<img src={IMAGE} alt="Trois lignes de crête sous un ciel de nuit" className="size-full object-cover" />'),
  }),
});
