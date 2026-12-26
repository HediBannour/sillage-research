import { useState } from "react";
import { UndoBar } from "@/interactions/undo-bar";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Button } from "~/ui/button";

// #region exemple
const THREADS = [
  { id: "a", who: "Imprimerie du Quai", text: "Le bon à tirer est prêt, il manque le dos" },
  { id: "b", who: "Nadia", text: "J’ai déplacé la réunion à 15 h" },
  { id: "c", who: "Théâtre du Moulin", text: "Merci, tout est parfait" },
];
// #endregion

function Inbox({ duration }: { duration: number }) {
  const [threads, setThreads] = useState(THREADS);
  return (
    <div className="w-[30rem] max-w-full">
      <ul className="overflow-hidden rounded-panel border border-rule bg-surface">
        {threads.map((t) => (
          <li key={t.id} className="border-b border-rule last:border-b-0">
            <UndoBar message="Conversation archivée" duration={duration} onCommit={() => setThreads((all) => all.filter((x) => x.id !== t.id))}>
              {(remove) => (
                <div className="flex items-center gap-4 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{t.who}</p>
                    <p className="truncate text-sm text-ink-2">{t.text}</p>
                  </div>
                  <button type="button" onClick={remove} className="min-h-9 rounded-control border border-rule-strong px-3 text-sm hover:bg-lift">Archiver</button>
                </div>
              )}
            </UndoBar>
          </li>
        ))}
        {threads.length === 0 && <li className="p-6 text-center text-sm text-ink-2">Tout est rangé.</li>}
      </ul>
      {threads.length < THREADS.length && <Button look="quiet" className="mt-3 -ms-3" onClick={() => setThreads(THREADS)}>Remettre les trois conversations</Button>}
    </div>
  );
}

export default defineDemo({
  controls: { duration: { kind: "range", label: "Délai", min: 1500, max: 10000, step: 500, value: 5000, unit: "ms" } },
  render: ({ duration }, _, live) => <Inbox duration={live ? 2800 : duration} />,
  act: async (hand) => {
    await hand.press(["li button", 1]);
    await hand.wait(800);
    await hand.press(["li button", 2]);
    await hand.wait(700);
    await hand.press(["li button", 0]);
    await hand.over(["li", -1], [0.5, 1.6]);
    await hand.wait(3400);
  },
  usage: ({ duration }) => ({
    hooks: "const [threads, setThreads] = useState(THREADS);",
    jsx: `<ul className="w-[30rem] max-w-full rounded-(--sr-radius-panel) border border-(--sr-rule)">\n  {threads.map((t) => (\n    <li key={t.id}>\n      ${tag("UndoBar", ['message="Conversation archivée"', "onCommit={() => setThreads((all) => all.filter((x) => x.id !== t.id))}", prop("duration", duration, 5000)], '{(remove) => (\n  <div className="flex items-center gap-4 px-4 py-3 text-sm">\n    <span className="flex-1">{t.who} : {t.text}</span>\n    <button type="button" onClick={remove}>Archiver</button>\n  </div>\n)}').replace(/\n/g, "\n      ")}\n    </li>\n  ))}\n</ul>`,
  }),
});
