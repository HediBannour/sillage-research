import "@craft/transitions/fade-rise/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Loop } from "~/ui/loop";
import { endless } from "~/vignettes/beat";

const FOUND = [
  ["Reliure copte à dos nu", "Atelier du 12 mars"],
  ["Coudre un cahier de seize pages", "Fiche technique"],
  ["Colles réversibles", "Fournitures"],
  ["Restaurer un dos en toile", "Fiche technique"],
  ["Presse à percussion", "Matériel"],
];

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1000, 80),
    distance: { kind: "range", label: "Distance", min: 0, max: 40, step: 1, value: 8, unit: "px" },
    step: ms("Retard entre deux lignes", 45, 200),
  },
  presets: [
    { label: "Ensemble", set: { step: 0 } },
    { label: "Ample", set: { duration: 620, distance: 24, step: 80 } },
  ],
  act: endless(async (hand) => {
    await hand.press("button");
    await hand.wait(2300);
  }, 0),
  render: () => (
    <Loop label="Relancer la recherche" className="w-96">
      {(turn) => (
        <ul key={turn} className="fade-rise w-full border-t border-rule text-sm">
          {FOUND.map(([title, where], i) => (
            <li key={title} style={{ "--i": i } as CSSProperties} className="flex items-baseline justify-between gap-4 border-b border-rule py-3">
              <span className="text-ink">{title}</span>
              <span className="shrink-0 text-ink-2">{where}</span>
            </li>
          ))}
        </ul>
      )}
    </Loop>
  ),
  vars: (v) => ({ "--fade-rise-duration": `${v.duration}ms`, "--fade-rise-distance": `${v.distance}px`, "--fade-rise-step": `${v.step}ms` }),
});
