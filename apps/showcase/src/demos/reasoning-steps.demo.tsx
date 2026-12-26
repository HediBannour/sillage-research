import { useEffect, useState } from "react";
import { ReasoningSteps, type ReasoningStep } from "@/agent-ui/reasoning-steps";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const STEPS: ReasoningStep[] = [
  { id: "read", title: "Relit les trois devis reçus", sources: ["devis-quai.pdf", "devis-morel.pdf", "devis-lanoe.pdf"] },
  { id: "compare", title: "Ramène les prix au volume", detail: "Deux devis comptent la livraison à part. Une fois ajoutée, l’écart passe de 210 € à 34 €." },
  { id: "delay", title: "Vérifie les délais", detail: "Un seul atelier tient la date du 14 mars.", sources: ["calendrier 2026"] },
  { id: "write", title: "Rédige la recommandation" },
];
// #endregion

function Answer({ pace, open, still = false, run = true }: { pace: number; open: boolean; still?: boolean; run?: boolean }) {
  const [time, setTime] = useState(still ? pace * 2.4 : 0);
  const total = pace * STEPS.length;
  const done = time >= total;
  useEffect(() => {
    if (done || !run) return;
    const timer = setInterval(() => setTime((t) => t + 0.1), 100);
    return () => clearInterval(timer);
  }, [done, run]);
  return (
    <div className="w-[30rem] max-w-full">
      <ReasoningSteps steps={STEPS.slice(0, Math.floor(time / pace) + 1)} thinking={!done} seconds={time} defaultOpen={open} />
      <p className={`mt-4 min-h-24 transition-opacity duration-(--sr-dur-slow) ${done ? "" : "opacity-0"}`} aria-hidden={!done}>
        Je retiens l’Atelier du Quai. Il coûte 34 € de plus que le moins cher, livraison comprise, mais c’est le seul à garantir le 14 mars.
      </p>
    </div>
  );
}

export default defineDemo({
  controls: {
    pace: { kind: "range", label: "Durée d’une étape", min: 0.6, max: 4, step: 0.2, value: 2, unit: "s" },
    open: { kind: "toggle", label: "Détail ouvert", value: false },
  },
  render: ({ pace, open }, mini, live, seen) => (live ? <Answer pace={1.5} open run={seen} /> : <Answer key={`${pace}${open}`} pace={pace} open={mini || open} still={mini} run={!mini} />),
  act: (hand) => hand.wait(8600),
  usage: ({ open }) => ({ jsx: tag("ReasoningSteps", ["steps={STEPS}", "seconds={14}", prop("defaultOpen", open, false), 'className="w-[30rem] max-w-full"']) }),
});
