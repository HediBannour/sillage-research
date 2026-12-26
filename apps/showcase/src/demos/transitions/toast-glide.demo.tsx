import "@craft/transitions/toast-glide/transition.css";
import { useRef, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";

const LINES = ["Facture 2026-118 envoyée", "Lien copié", "Brouillon enregistré", "Rappel posé pour jeudi"];
interface Note {
  id: number;
  text: string;
  leaving: boolean;
}

/** `shown` : un message déjà là, et qui reste. */
function Notes({ shown = false }: { shown?: boolean }) {
  const [notes, setNotes] = useState<Note[]>(shown ? [{ id: -1, text: LINES[1] ?? "", leaving: false }] : []);
  const next = useRef(0);
  const add = () => {
    const id = next.current++;
    setNotes((all) => [...all.slice(-3), { id, text: LINES[id % LINES.length] ?? "", leaving: false }]);
  };
  const leave = (id: number) => setNotes((all) => all.map((n) => (n.id === id ? { ...n, leaving: true } : n)));
  return (
    <div className="flex w-80 max-w-full flex-col items-center gap-8">
      <div role="status" className="w-full">
      <ul className="flex h-64 flex-col justify-end">
        {notes.map((n) => (
          <li key={n.id} className="toast-glide" data-leaving={n.leaving ? "" : undefined} onTransitionEnd={(e) => n.leaving && e.target === e.currentTarget && e.propertyName !== "translate" && setNotes((all) => all.filter((o) => o.id !== n.id))}>
            <div>
              <div className="relative mt-2 flex min-h-12 items-center justify-between gap-3 overflow-hidden rounded-control border border-rule-strong bg-card ps-4 pe-1 text-sm text-ink">
                {n.text}
                <button type="button" onClick={() => leave(n.id)} className="min-h-10 rounded-control px-3 text-ink-2 hover:text-ink">Fermer<span className="sr-only"> «&nbsp;{n.text}&nbsp;»</span></button>
                {!shown && <i data-time onAnimationEnd={() => leave(n.id)} className="absolute inset-x-0 bottom-0 h-px bg-ink-2" />}
              </div>
            </div>
          </li>
        ))}
      </ul>
      </div>
      <Button onClick={add}>Envoyer un message</Button>
    </div>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Arrivée", 380, 1000, 80),
    exit: ms("Départ", 230, 1000, 80),
    life: ms("Temps de lecture", 5000, 12000, 1000),
  },
  presets: [
    { label: "Net", set: { enter: 230, exit: 150 } },
    { label: "Patient", set: { life: 9000 } },
  ],
  act: async (hand) => {
    for (const pause of [500, 700, 900]) {
      await hand.press(["button", -1]);
      await hand.wait(pause);
    }
    await hand.press(["li button", 1]);
    await hand.wait(1500);
  },
  render: (_, mini, live) => <Notes shown={mini && !live} />,
  vars: (v) => ({ "--toast-glide-in": `${v.enter}ms`, "--toast-glide-out": `${v.exit}ms`, "--toast-glide-life": `${v.life}ms` }),
});
