import "@craft/transitions/avatar-spread/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless, useHover } from "~/vignettes/beat";

const PEOPLE = [
  ["Nadia", "NF"],
  ["Omar", "OB"],
  ["Lise", "LT"],
  ["Tom", "TV"],
  ["Inès", "IC"],
];

function Readers({ mini = false }: { mini?: boolean }) {
  const played = useHover();
  return (
    <div className="pb-8">
      <p className="mb-4 text-lg font-medium text-ink">Relecture du chapitre 3</p>
      <div className="avatar-spread rounded-full text-xs text-ink-2 outline-mark outline-offset-4 focus-visible:outline-2" style={{ "--n": PEOPLE.length } as CSSProperties} tabIndex={0} role="img" aria-label="Avec Nadia, Omar, Lise, Tom et Inès" {...(mini ? played : {})}>
        {PEOPLE.map(([name, initials], i) => (
          <span key={name} data-name={name} style={{ "--i": i } as CSSProperties} className="grid size-11 place-items-center rounded-full border-2 border-paper bg-lift">
            <span className="text-sm font-medium text-ink">{initials}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 230, 900, 60),
    overlap: { kind: "range", label: "Recouvrement au repos", min: 0, max: 24, step: 1, value: 12, unit: "px" },
    open: { kind: "range", label: "Écart ouvert", min: 8, max: 40, step: 1, value: 20, unit: "px" },
  },
  presets: [
    { label: "Serré", set: { overlap: 20, open: 28 } },
    { label: "Souple", set: { duration: 420 } },
  ],
  act: endless(async (hand) => {
    await hand.over("[role=img]", [0.3, 0.5]);
    await hand.wait(1700);
  }, 900),
  render: (_, mini) => <Readers mini={mini} />,
  vars: (v) => ({ "--avatar-spread-duration": `${v.duration}ms`, "--avatar-spread-overlap": `${v.overlap}px`, "--avatar-spread-open": `${v.open}px` }),
});
