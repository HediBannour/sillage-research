import { HoloCardTilt } from "@/effects/holo-card-tilt";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless, useBeat } from "~/vignettes/beat";

const PASS = `<div className="flex h-full flex-col justify-between p-5">
  <p className="text-sm text-ink-2">Atelier du Quai</p>
  <div>
    <p className="text-2xl font-medium tracking-tight">Accès permanent</p>
    <p className="mt-1 font-code text-xs text-ink-2">Poste 14, valable jusqu’au 31 mars</p>
  </div>
</div>`;

const Pass = () => (
  <div className="flex h-full flex-col justify-between p-5">
    <p className="text-sm text-ink-2">Atelier du Quai</p>
    <div>
      <p className="text-2xl font-medium tracking-tight">Accès permanent</p>
      <p className="mt-1 font-code text-xs text-ink-2">Poste 14, valable jusqu’au 31 mars</p>
    </div>
  </div>
);

/** Dans une carte, les trois gravures passent sous la même lumière. */
const CUTS = [
  { pattern: "rings", iridescence: 0.9 },
  { pattern: "brushed", iridescence: 0.7 },
  { pattern: "grid", iridescence: 0.8 },
] as const;
function Cuts({ seen }: { seen: boolean }) {
  const cut = CUTS[useBeat(seen, [4200, 4200, 4200])] ?? CUTS[0];
  return <HoloCardTilt {...cut} tilt={14} className="h-56 w-88 max-w-full"><Pass /></HoloCardTilt>;
}

export default defineDemo({
  controls: {
    pattern: { kind: "select", label: "Gravure", options: ["brushed", "rings", "grid"], value: "brushed" },
    tilt: { kind: "range", label: "Inclinaison", min: 0, max: 24, step: 1, value: 11, unit: "°" },
    iridescence: { kind: "range", label: "Irisation", min: 0, max: 1, step: 0.05, value: 0.6 },
  },
  presets: [
    { label: "Aluminium", set: { pattern: "brushed", iridescence: 0 } },
    { label: "Disque", set: { pattern: "rings", iridescence: 0.8 } },
    { label: "Billet", set: { pattern: "grid", iridescence: 0.6 } },
  ],
  act: endless((hand) => hand.trace("> *", [[0.14, 0.3], [0.5, 0.12], [0.86, 0.32], [0.84, 0.74], [0.5, 0.88], [0.14, 0.7], [0.3, 0.3], [0.7, 0.46]], 6400)),
  render: (v, mini, _live, seen = false) => mini ? <Cuts seen={seen} /> : <HoloCardTilt {...v} className="h-56 w-88 max-w-full"><Pass /></HoloCardTilt>,
  usage: ({ pattern, tilt, iridescence }) => ({
    jsx: tag("HoloCardTilt", [prop("pattern", pattern, "brushed"), prop("tilt", tilt, 11), prop("iridescence", iridescence, 0.6), 'className="h-56 w-88"'], PASS),
  }),
});
