import "@craft/transitions/curtain-slide/transition.css";
import { useState, type CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";
import { endless } from "~/vignettes/beat";

const ACTS = [
  ["Acte I", "Le port, avant l’aube", "Deux pêcheurs attendent un bateau qui a du retard."],
  ["Acte II", "La maison du phare", "La gardienne a compté les lumières. Il en manque une."],
  ["Acte III", "Le port, le même jour", "Le bateau revient. Personne n’est à la barre."],
] as const;

function Programme() {
  const [[on, off], setAct] = useState<[number, number | null]>([0, null]);
  const go = (to: number) => setAct([to, on]);
  return (
    <div className="w-[28rem] max-w-full">
      <div className="curtain-slide rounded-panel border border-rule bg-surface" style={{ "--curtain-slide-way": off !== null && on < off ? -1 : 1 } as CSSProperties}>
        {ACTS.map(([act, title, text], i) => (
          <section key={act} aria-label={act} data-on={i === on ? "" : undefined} data-was={i === off ? "" : undefined} className="flex min-h-52 flex-col p-6">
            <p className="text-ink-2">{act}</p>
            <h3 className="mt-auto text-2xl font-medium tracking-tight text-ink">{title}</h3>
            <p className="mt-2 text-ink-2">{text}</p>
          </section>
        ))}
      </div>
      <div className="mt-6 flex justify-between">
        <Button look="quiet" disabled={on === 0} onClick={() => go(on - 1)}>Acte précédent</Button>
        <Button disabled={on === 2} onClick={() => go(on + 1)}>Acte suivant</Button>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: { duration: ms("Durée", 760, 2000, 300) },
  presets: [
    { label: "Vif", set: { duration: 520 } },
    { label: "Théâtre", set: { duration: 1400 } },
  ],
  act: endless(async (hand) => {
    for (const rank of [1, 1, 0, 0]) {
      await hand.press(["button", rank]);
      await hand.wait(1500);
    }
  }),
  render: () => <Programme />,
  vars: (v) => ({ "--curtain-slide-duration": `${v.duration}ms` }),
});
