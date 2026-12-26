import "@craft/transitions/sheet-recede/transition.css";
import { useId, useRef } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

function Sheet() {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <div className="sheet-recede-page w-full max-w-lg rounded-panel border border-rule bg-surface p-6">
        <p className="text-lg font-medium text-ink">148 candidatures</p>
        <p className="mt-1 mb-5 text-sm text-ink-2">Développeur back-end, Lyon ou à distance</p>
        <Button onClick={() => dialog.current?.showModal()}>Filtrer</Button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="sheet-recede w-[min(24rem,88vw)] bg-paper text-ink"
      >
        <div className="flex h-full flex-col gap-5 p-6">
          <h2 id={id} className="text-xl font-medium">Filtrer les candidatures</h2>
          <fieldset className="flex flex-col gap-3 text-sm">
            <legend className="mb-3 font-medium">Étape</legend>
            {["À lire", "Entretien prévu", "En attente de réponse"].map((step, i) => (
              <label key={step} className="flex items-center gap-3">
                <input type="checkbox" defaultChecked={i === 0} className="size-4 accent-mark" /> {step}
              </label>
            ))}
          </fieldset>
          <form method="dialog" className="mt-auto flex gap-2">
            <Button look="primary" type="submit">Appliquer</Button>
            <Button look="quiet" type="submit">Fermer</Button>
          </form>
        </div>
      </dialog>
    </>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Ouverture", 380, 1000, 100),
    exit: ms("Fermeture", 250, 1000, 80),
    depth: { kind: "range", label: "Échelle de la page", min: 0.9, max: 1, step: 0.002, value: 0.982 },
  },
  presets: [
    { label: "Sans recul", set: { depth: 1 } },
    { label: "Profond", set: { enter: 520, exit: 320, depth: 0.94 } },
  ],
  render: () => <Sheet />,
  vars: (v) => ({ "--sheet-recede-in": `${v.enter}ms`, "--sheet-recede-out": `${v.exit}ms`, "--sheet-recede-depth": String(v.depth) }),
});
