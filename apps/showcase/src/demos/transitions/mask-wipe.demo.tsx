import "@craft/transitions/mask-wipe/transition.css";
import { useState } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { defineDemo, ms } from "~/lib/demo";
import { Loop } from "~/ui/loop";

const LOOKS = [
  { value: "raw", label: "Original", filter: "none", alt: "Une banquise bleue vue du ciel" },
  { value: "print", label: "Noir et blanc", filter: "grayscale(1) contrast(1.35)", alt: "La même banquise en noir et blanc" },
  { value: "warm", label: "Tirage chaud", filter: "grayscale(1) sepia(0.9) saturate(2.4) hue-rotate(-18deg)", alt: "La même banquise dans des tons de cuivre" },
] as const;
type Look = (typeof LOOKS)[number]["value"];

function Darkroom({ turn, mini = false }: { turn: number; mini?: boolean }) {
  const [[now, was], setLook] = useState<[Look, Look | null]>(["raw", null]);
  const auto = LOOKS[turn % LOOKS.length]?.value ?? "raw";
  const [on, off] = mini ? [auto, turn === 0 ? null : LOOKS[(turn - 1) % LOOKS.length]?.value] : [now, was];
  return (
    <div className={mini ? "size-full" : "w-[36rem] max-w-full"}>
      <div className={`mask-wipe ${mini ? "size-full" : "aspect-3/2 rounded-panel"}`}>
        {LOOKS.map((l) => (
          <img key={l.value} src="/plates/banquise.webp" alt={l.value === on ? l.alt : ""} data-on={l.value === on ? "" : undefined} data-was={l.value === off ? "" : undefined} style={{ filter: l.filter }} className="size-full min-h-0 object-cover" />
        ))}
      </div>
      {!mini && <div className="mt-6 flex justify-center"><FluidSegmentedControl label="Tirage" options={LOOKS.map(({ value, label }) => ({ value, label }))} value={now} onChange={(next) => next !== now && setLook([next, now])} /></div>}
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 760, 2000, 200),
    angle: { kind: "range", label: "Direction", min: 0, max: 360, step: 5, value: 100, unit: "°" },
    soft: { kind: "range", label: "Front adouci", min: 0, max: 30, step: 1, value: 30, unit: "%" },
  },
  presets: [
    { label: "Volet net", set: { angle: 90, soft: 0 } },
    { label: "Lever de jour", set: { duration: 1400, angle: 0, soft: 30 } },
  ],
  render: (_, mini) => <Loop mini={mini} every={1800} label={null} className={mini ? "size-full" : ""}>{(turn) => <Darkroom turn={turn} mini={mini} />}</Loop>,
  vars: (v) => ({ "--mask-wipe-duration": `${v.duration}ms`, "--mask-wipe-angle": `${v.angle}deg`, "--mask-wipe-soft": `${v.soft}%` }),
});
