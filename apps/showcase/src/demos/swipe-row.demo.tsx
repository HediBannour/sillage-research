import { useState } from "react";
import { SwipeRow } from "@/interactions/swipe-row";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const TASKS = [
  { id: "proof", title: "Signer le bon à tirer", note: "Imprimerie du Quai, avant 18 h" },
  { id: "parcel", title: "Envoyer les épreuves", note: "Deux colis, chez Odile" },
  { id: "paper", title: "Commander du papier vergé", note: "Il reste une rame" },
];
// #endregion

function Inbox({ reach }: { reach: number }) {
  const [tasks, setTasks] = useState(TASKS);
  const leave = (id: string) => setTasks((all) => all.filter((t) => t.id !== id));
  return (
    <div className="w-[27rem] max-w-full">
      <ul className="divide-y divide-rule overflow-hidden rounded-panel border border-rule bg-surface">
        {tasks.map((t) => (
          <li key={t.id}>
            <SwipeRow reach={reach} forward={{ label: "Fait", tone: "good", onAct: () => leave(t.id) }} back={{ label: "Retirer", tone: "bad", onAct: () => leave(t.id) }}>
              <p className="ps-5 pt-3.5 font-medium">{t.title}</p>
              <p className="ps-5 pb-3.5 text-sm text-ink-2">{t.note}</p>
            </SwipeRow>
          </li>
        ))}
        {tasks.length === 0 && <li className="flex items-center justify-between gap-4 p-5 text-ink-2">Tout est trié. <Button onClick={() => setTasks(TASKS)}>Recommencer</Button></li>}
      </ul>
    </div>
  );
}

export default defineDemo({
  controls: { reach: { kind: "range", label: "Distance pour agir", min: 0.2, max: 0.7, step: 0.05, value: 0.4 } },
  render: ({ reach }) => <Inbox reach={reach} />,
  act: async (hand) => {
    hand.finger();
    await hand.drag(["li", 0], [0.78, 0.5], { from: [0.2, 0.5], ms: 800 });
    await hand.wait(900);
    await hand.drag(["li", 1], [[0.36, 0.5], [0.56, 0.5]], { from: [0.56, 0.5], ms: 600 });
    await hand.wait(500);
    await hand.drag(["li", 1], [0.04, 0.5], { from: [0.56, 0.5], ms: 700 });
    await hand.wait(1100);
  },
  usage: ({ reach }) => ({
    hooks: "const [tasks, setTasks] = useState(TASKS);\nconst leave = (id: string) => setTasks((all) => all.filter((t) => t.id !== id));",
    jsx: `<ul className="w-[27rem] max-w-full divide-y divide-(--sr-rule)">\n  {tasks.map((t) => (\n    <li key={t.id}>\n${tag("SwipeRow", [prop("reach", reach, 0.4), 'forward={{ label: "Fait", tone: "good", onAct: () => leave(t.id) }}', 'back={{ label: "Retirer", tone: "bad", onAct: () => leave(t.id) }}'], '<p className="p-4">{t.title}</p>').replace(/^(?=.)/gm, "      ")}\n    </li>\n  ))}\n</ul>`,
  }),
});
