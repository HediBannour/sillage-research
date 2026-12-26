import "@craft/transitions/blur-focus/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";
import { endless } from "~/vignettes/beat";

const STEPS = ["Pliez les feuilles par quatre.", "Percez cinq trous dans le pli.", "Passez le fil du dedans vers le dehors.", "Serrez sans marquer le papier."];

function Guide() {
  const [at, setAt] = useState(0);
  return (
    <div className="w-[26rem] max-w-full">
      <ol className="blur-focus grid gap-4 text-xl font-medium tracking-tight text-ink">
        {STEPS.map((text, i) => <li key={text} data-on={i === at ? "" : undefined} aria-current={i === at ? "step" : undefined}>{text}</li>)}
      </ol>
      <div className="mt-8 flex gap-2">
        <Button look="primary" onClick={() => setAt((at + 1) % STEPS.length)}>{at === STEPS.length - 1 ? "Recommencer" : "Étape suivante"}</Button>
        <Button look="quiet" disabled={at === 0} onClick={() => setAt(at - 1)}>Précédente</Button>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée", 380, 1000, 80),
    radius: { kind: "range", label: "Flou", min: 0, max: 10, step: 0.5, value: 3, unit: "px" },
    dim: { kind: "range", label: "Opacité en retrait", min: 0.2, max: 1, step: 0.05, value: 0.5 },
  },
  presets: [
    { label: "Sans flou", set: { radius: 0 } },
    { label: "Objectif ouvert", set: { duration: 620, radius: 7, dim: 0.6 } },
  ],
  act: endless(async (hand) => {
    for (const _ of STEPS) {
      await hand.press("button");
      await hand.wait(1000);
    }
  }),
  render: () => <Guide />,
  vars: (v) => ({ "--blur-focus-duration": `${v.duration}ms`, "--blur-focus-radius": `${v.radius}px`, "--blur-focus-dim": String(v.dim) }),
});
