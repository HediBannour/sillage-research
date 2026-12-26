import "@craft/transitions/skeleton-resolve/transition.css";
import { useEffect, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";
import { endless } from "~/vignettes/beat";

function Analysis({ mini = false }: { mini?: boolean }) {
  const [run, setRun] = useState({ id: 0, delay: 1600 });
  const [ready, setReady] = useState(-1);
  useEffect(() => {
    const timer = setTimeout(() => setReady(run.id), run.delay);
    return () => clearTimeout(timer);
  }, [run]);
  const done = ready === run.id;
  const again = (delay: number) => setRun((r) => ({ id: r.id + 1, delay }));
  return (
    <div className={mini ? "w-full [--skeleton-resolve-tint:var(--sr-rule-strong)]" : "w-full max-w-md"}>
      <section
        key={run.id}
        className="skeleton-resolve rounded-panel border border-rule bg-surface p-6"
        data-ready={done ? "" : undefined}
        aria-busy={!done}
      >
        <div data-skeleton aria-hidden="true" className="flex flex-col gap-3">
          <div style={{ width: "64%", height: "1.25rem" }} />
          <div style={{ width: "92%", height: "0.9rem" }} />
          <div style={{ width: "78%", height: "0.9rem" }} />
        </div>
        <div data-content>
          <h3 className="text-lg font-medium text-ink">14 fichiers analysés</h3>
          <p className="mt-1 text-sm text-ink-2">Deux requêtes sans index dans orders.ts, un écouteur jamais retiré dans useSocket.</p>
        </div>
      </section>
      <div className="mt-4 flex gap-2">
        <Button onClick={() => again(1600)}>Réponse lente</Button>
        <Button onClick={() => again(120)}>Réponse rapide</Button>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    grace: ms("Délai avant le squelette", 180, 600),
    enter: ms("Arrivée du contenu", 230, 900, 60),
    exit: ms("Départ du squelette", 150, 900, 40),
  },
  presets: [
    { label: "Immédiat", set: { grace: 0, enter: 120, exit: 80 } },
    { label: "Posé", set: { grace: 250, enter: 480, exit: 300 } },
  ],
  // La réponse lente montre l'attente. La rapide ne la montre pas : c'est tout l'intérêt de la pièce.
  act: endless(async (hand) => {
    await hand.press("button");
    await hand.wait(2700);
    await hand.press(["button", 1]);
    await hand.wait(1700);
  }, 200),
  render: (_, mini) => <Analysis mini={mini} />,
  vars: (v) => ({ "--skeleton-resolve-grace": `${v.grace}ms`, "--skeleton-resolve-in": `${v.enter}ms`, "--skeleton-resolve-out": `${v.exit}ms` }),
});
