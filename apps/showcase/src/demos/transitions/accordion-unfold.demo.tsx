import "@craft/transitions/accordion-unfold/transition.css";
import { useId, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const ENTRIES = [
  { ask: "Puis-je changer de formule en cours de mois\u00a0?", tell: "Oui. La différence est calculée au jour près, puis reportée sur la facture suivante." },
  { ask: "Que deviennent mes fichiers si j’arrête\u00a0?", tell: "Ils restent téléchargeables pendant 90 jours, puis ils sont effacés. Un rappel part 15 jours avant." },
  { ask: "Combien de personnes peuvent travailler ensemble\u00a0?", tell: "Autant que nécessaire. Seules celles qui modifient sont comptées, pas celles qui lisent." },
];

function Questions({ mini = false }: { mini?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className={`w-full max-w-lg border-t border-rule ${mini ? "" : "self-start sm:mt-[8vh]"}`}>
      {ENTRIES.map(({ ask, tell }, i) => (
        <div key={ask} className="accordion-unfold border-b border-rule" data-open={open === i ? "" : undefined}>
          <h3>
            <button
              type="button"
              aria-expanded={open === i}
              aria-controls={`${id}-${i}`}
              onClick={() => setOpen(open === i ? null : i)}
              className="flex min-h-14 w-full items-center justify-between gap-6 text-start font-medium text-ink"
            >
              {ask}
              <span data-sign aria-hidden="true" className="text-ink-2" />
            </button>
          </h3>
          <div data-panel id={`${id}-${i}`} role="region" aria-label={ask}>
            <div className="text-ink-2">
              <p className="pe-10 pb-5">{tell}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default defineDemo({
  controls: {
    open: ms("Ouverture", 380, 1000, 80),
    close: ms("Fermeture", 230, 1000, 60),
    shift: { kind: "range", label: "Distance du texte", min: 0, max: 24, step: 1, value: 8, unit: "px" },
  },
  presets: [
    { label: "Net", set: { open: 200, close: 130, shift: 0 } },
    { label: "Posé", set: { open: 560, close: 320, shift: 14 } },
  ],
  act: endless(async (hand) => {
    for (const rank of [1, 2, 0]) {
      await hand.press(["button", rank]);
      await hand.wait(1300);
    }
  }),
  render: (_, mini) => <Questions mini={mini} />,
  vars: (v) => ({ "--accordion-unfold-open": `${v.open}ms`, "--accordion-unfold-close": `${v.close}ms`, "--accordion-unfold-shift": `${v.shift}px` }),
});
