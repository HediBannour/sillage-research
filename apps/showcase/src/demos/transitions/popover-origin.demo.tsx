import "@craft/transitions/popover-origin/transition.css";
import { useId } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

function Menu() {
  const id = useId();
  return (
    <>
      <Button popoverTarget={id}>Actions sur le contrat</Button>
      <div id={id} popover="auto" className="popover-origin min-w-56 rounded-panel border border-rule bg-paper p-1 text-ink shadow-float">
        {["Renommer", "Dupliquer", "Exporter en PDF", "Archiver"].map((action) => (
          <button
            key={action}
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            className="block w-full rounded-control px-3 py-2 text-start text-sm hover:bg-lift focus-visible:bg-lift"
          >
            {action}
          </button>
        ))}
      </div>
    </>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Ouverture", 230, 800, 60),
    exit: ms("Fermeture", 150, 800, 40),
    scale: { kind: "range", label: "Échelle de départ", min: 0.7, max: 1, step: 0.01, value: 0.95 },
    gap: { kind: "range", label: "Écart avec le bouton", min: 0, max: 20, step: 1, value: 6, unit: "px" },
  },
  presets: [
    { label: "Fondu seul", set: { scale: 1 } },
    { label: "Ample", set: { enter: 320, exit: 180, scale: 0.86 } },
  ],
  render: () => <Menu />,
  vars: (v) => ({
    "--popover-origin-in": `${v.enter}ms`,
    "--popover-origin-out": `${v.exit}ms`,
    "--popover-origin-scale": String(v.scale),
    "--popover-origin-gap": `${v.gap}px`,
  }),
});
