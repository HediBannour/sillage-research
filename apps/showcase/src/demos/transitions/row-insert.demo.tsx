import "@craft/transitions/row-insert/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

const QUEUE = [
  "Relevé bancaire de novembre",
  "Facture hébergement 2026-118",
  "Note de frais, déplacement à Lyon",
  "Facture traiteur 2026-119",
  "Avoir fournisseur 0043",
  "Facture électricité 2026-121",
];

function Inbox() {
  const [rows, setRows] = useState(() => QUEUE.slice(0, 3).map((text, id) => ({ id, text, initial: true, leaving: false })));
  const [next, setNext] = useState(3);
  const add = () => {
    setRows((all) => [{ id: next, text: QUEUE[next % QUEUE.length] ?? "", initial: false, leaving: false }, ...all].slice(0, 7));
    setNext((n) => n + 1);
  };
  const leave = (id: number) => setRows((all) => all.map((r) => (r.id === id ? { ...r, leaving: true, initial: false } : r)));
  const drop = (id: number) => setRows((all) => all.filter((r) => r.id !== id));
  return (
    <div className="w-full max-w-md">
      <Button onClick={add}>Recevoir un document</Button>
      <ul className="mt-4 border-t border-rule">
        {rows.map((row) => (
          <li
            key={row.id}
            className="row-insert border-b border-rule"
            data-initial={row.initial ? "" : undefined}
            data-leaving={row.leaving ? "" : undefined}
            onTransitionEnd={(e) => row.leaving && e.propertyName !== "background-color" && e.target === e.currentTarget && drop(row.id)}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="py-2.5 text-sm text-ink">{row.text}</span>
              <button type="button" onClick={() => leave(row.id)} className="min-h-8 px-2 text-sm text-ink-3 hover:text-ink">
                Classer<span className="sr-only"> {row.text}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <p className="py-6 text-sm text-ink-2">Tout est classé. Le prochain document arrivera ici.</p>}
    </div>
  );
}

export default defineDemo({
  controls: {
    space: ms("Ouverture de la place", 230, 900, 60),
    fade: ms("Fondu du contenu", 150, 900, 40),
  },
  presets: [
    { label: "Net", set: { space: 150, fade: 90 } },
    { label: "Posé", set: { space: 420, fade: 280 } },
  ],
  act: async (hand) => {
    await hand.press("button");
    await hand.wait(700);
    await hand.press("button");
    await hand.wait(900);
    // Classée, une ligne rend sa place.
    await hand.press(["li button", 2]);
    await hand.wait(700);
    await hand.press(["li button", 0]);
    await hand.wait(1000);
  },
  render: () => <Inbox />,
  vars: (v) => ({ "--row-insert-space": `${v.space}ms`, "--row-insert-fade": `${v.fade}ms` }),
});
