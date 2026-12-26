import "@craft/transitions/dialog-lift/transition.css";
import { useId, useRef, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

function Removal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [gone, setGone] = useState(false);
  return (
    <>
      <div className="flex w-full max-w-md items-center justify-between gap-6 rounded-panel border border-rule bg-card p-5">
        <div>
          <p className="font-medium text-ink">Atelier nord</p>
          <p className="text-sm text-ink-2" role="status">{gone ? "Supprimé dans 30 jours" : "42 fichiers, 3 personnes"}</p>
        </div>
        {gone ? <Button onClick={() => setGone(false)}>Annuler</Button> : <Button onClick={() => dialog.current?.showModal()}>Supprimer</Button>}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close("cancel")}
        onClose={(e) => setGone(e.currentTarget.returnValue === "delete")}
        className="dialog-lift w-[min(26rem,90vw)] rounded-panel bg-card p-0 text-ink shadow-float"
      >
        <div className="p-6">
          <h2 id={id} className="text-lg font-medium">Supprimer le projet «&nbsp;Atelier nord&nbsp;»&nbsp;?</h2>
          <p className="mt-2 text-sm text-ink-2">Ses 42 fichiers seront effacés dans 30 jours. D’ici là, vous pouvez revenir en arrière.</p>
          <form method="dialog" className="mt-6 flex justify-end gap-2">
            <Button look="quiet" type="submit" value="cancel" autoFocus>Garder le projet</Button>
            <Button look="primary" type="submit" value="delete">Supprimer</Button>
          </form>
        </div>
      </dialog>
    </>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Ouverture", 230, 800, 60),
    exit: ms("Fermeture", 150, 800, 40),
    rise: { kind: "range", label: "Montée", min: 0, max: 60, step: 2, value: 16, unit: "px" },
    scale: { kind: "range", label: "Échelle de départ", min: 0.8, max: 1, step: 0.01, value: 0.97 },
  },
  presets: [
    { label: "Fondu seul", set: { rise: 0, scale: 1 } },
    { label: "Ample", set: { enter: 420, exit: 220, rise: 44, scale: 0.92 } },
  ],
  render: () => <Removal />,
  vars: (v) => ({ "--dialog-lift-in": `${v.enter}ms`, "--dialog-lift-out": `${v.exit}ms`, "--dialog-lift-rise": `${v.rise}px`, "--dialog-lift-scale": String(v.scale) }),
});
