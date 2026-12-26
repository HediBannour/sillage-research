import "@craft/transitions/icon-morph/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

type View = "list" | "menu" | "letter";
const VIEWS: Record<View, { icon: string; name: string; title: string }> = {
  list: { icon: "menu", name: "Ouvrir le menu", title: "Boîte de réception" },
  menu: { icon: "close", name: "Fermer le menu", title: "Menu" },
  letter: { icon: "back", name: "Revenir à la liste", title: "Nadia Ferrand" },
};
const LETTERS = ["Nadia Ferrand", "Atelier du Quai", "Service des eaux"];

function Mailbox() {
  const [view, setView] = useState<View>("list");
  const { icon, name, title } = VIEWS[view];
  return (
    <div className="w-80 max-w-full overflow-hidden rounded-panel border border-rule bg-surface">
      <div className="flex h-14 items-center gap-2 border-b border-rule px-2">
        <button type="button" aria-label={name} onClick={() => setView(view === "list" ? "menu" : "list")} className="press grid size-11 place-items-center rounded-control text-ink hover:bg-lift">
          <span className="icon-morph" data-icon={icon} aria-hidden="true"><i /><i /><i /></span>
        </button>
        <h3 className="font-medium text-ink">{title}</h3>
      </div>
      <div className="h-40 text-sm">
        {view === "list" && <ul>{LETTERS.map((from) => <li key={from}><button type="button" onClick={() => setView("letter")} className="flex min-h-12 w-full items-center px-5 text-ink hover:bg-lift">{from}</button></li>)}</ul>}
        {view === "menu" && <ul className="text-ink-2">{["Boîte de réception", "Envoyés", "Archives"].map((box) => <li key={box} className="flex min-h-12 items-center px-5">{box}</li>)}</ul>}
        {view === "letter" && <p className="p-5 leading-relaxed text-ink-2">Les plans sont signés. Je les dépose à la mairie jeudi matin, vous aurez le récépissé dans la journée.</p>}
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1000, 80),
    size: { kind: "range", label: "Taille", min: 16, max: 40, step: 1, value: 24, unit: "px" },
    stroke: { kind: "range", label: "Trait", min: 1, max: 4, step: 0.25, value: 1.75, unit: "px" },
  },
  presets: [
    { label: "Net", set: { duration: 180 } },
    { label: "Fin", set: { stroke: 1, size: 28 } },
  ],
  act: endless(async (hand) => {
    // Le menu et sa croix, puis une lettre et sa flèche de retour.
    await hand.press("button");
    await hand.wait(900);
    await hand.press("button");
    await hand.wait(600);
    await hand.press(["li button", 0], [0.3, 0.5]);
    await hand.wait(1200);
    await hand.press("button");
    await hand.wait(600);
  }),
  render: () => <Mailbox />,
  vars: (v) => ({ "--icon-morph-duration": `${v.duration}ms`, "--icon-morph-size": `${v.size}px`, "--icon-morph-stroke": `${v.stroke}px` }),
});
