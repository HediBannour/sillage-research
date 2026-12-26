import { useEffect, useState } from "react";
import { RunBudget, type BudgetLine } from "@/agent-ui/run-budget";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const euro = (v: number) => `${v.toFixed(2).replace(".", ",")} €`;
const LIMITS = (pace: number): BudgetLine[] => [
  { id: "cost", label: "Coût", used: 1.84, max: 3, projected: 1.84 + 0.95 * pace, format: euro },
  { id: "time", label: "Durée", used: 22, max: 60, projected: 22 + 14 * pace, format: (v) => `${Math.round(v)} min` },
  { id: "steps", label: "Appels d’outils", used: 41, max: 80, projected: Math.round(41 + 17 * pace), format: (v) => String(Math.round(v)) },
];
// #endregion

/** `run` : le travail avance sous les yeux, et la dépense avec lui. */
function Limits({ pace, run }: { pace: number; run?: boolean }) {
  const [raised, setRaised] = useState<Record<string, number>>({});
  const [share, setShare] = useState(run === undefined ? 1 : 0.3);
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => setShare((s) => Math.min(1.35, s + 0.02)), 120);
    return () => clearInterval(timer);
  }, [run]);
  return (
    <RunBudget
      lines={LIMITS(pace).map((l) => ({ ...l, used: l.used * share, max: raised[l.id] ?? l.max }))}
      rule="À la première limite atteinte, l’agent termine l’étape en cours, puis demande."
      onRaise={(id) => setRaised({ ...raised, [id]: (LIMITS(pace).find((l) => l.id === id)?.projected ?? 0) * 1.2 })}
      className="w-[26rem] max-w-full"
    />
  );
}

export default defineDemo({
  controls: { pace: { kind: "range", label: "Reste à faire", min: 0, max: 3, step: 0.1, value: 1.6 } },
  render: ({ pace }, _, live, seen = false) => <Limits pace={pace} run={live ? seen : undefined} />,
  act: async (hand) => {
    await hand.wait(3300);
    await hand.press("button");
    await hand.wait(2600);
  },
  usage: ({ pace }) => ({ jsx: tag("RunBudget", [`lines={LIMITS(${pace})}`, 'rule="À la première limite atteinte, l’agent termine l’étape en cours, puis demande."', "onRaise={(id) => console.log(id)}", 'className="w-[26rem] max-w-full"']) }),
});
