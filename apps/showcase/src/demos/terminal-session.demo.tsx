import { useEffect, useRef, useState } from "react";
import { TerminalSession, type TerminalRun } from "@/agent-ui/terminal-session";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const E = "\u001b[";
const TESTS = ["rembourse une part de la facture", "refuse plus que le montant payé", "arrondit au centime", "garde la même clé en cas de reprise", "journalise chaque envoi", "prévient le client une seule fois", "respecte le plafond du jour", "reprend après une coupure"];
const PASSED = [...TESTS.map((name, i) => `${E}32m✓${E}39m ${name} ${E}2m${4 + ((i * 7) % 23)} ms${E}22m`), "", `${E}1mTests${E}22m  ${E}32m8 réussis${E}39m ${E}2m(8)${E}22m`].join("\n");
const FAILED = [
  `${E}32m✓${E}39m rembourse une part de la facture`,
  `${E}31m✗${E}39m arrondit au centime`,
  "",
  `  ${E}31mAttendu${E}39m\u00a0: 12900`,
  `  ${E}31mReçu${E}39m   \u00a0: 12899.999999999998`,
  "",
  `  ${E}2msrc/billing/refund.ts${E}22m:${E}33m14${E}39m`,
  `  ${E}90m13 │${E}39m const share = invoice.paid * part;`,
  `${E}31m>${E}39m ${E}90m14 │${E}39m return share * 100;`,
].join("\n");
const START: TerminalRun[] = [
  { id: "1", command: "pnpm test refund", folder: "~/facturation", output: FAILED, code: 1, ms: 2140 },
  { id: "2", command: "git diff --stat", folder: "~/facturation", output: ` src/billing/refund.ts | 2 ${E}32m+${E}31m-${E}39m\n 1 file changed, 1 insertion(+), 1 deletion(-)`, code: 0, ms: 38 },
];
const NEXT = "pnpm test refund";

/** Un faux terminal : la sortie arrive ligne par ligne, avec une barre de progression réécrite sur place. */
function useTerminal() {
  const [runs, setRuns] = useState(START);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const end = (id: string, code: number) => {
    clearInterval(timer.current);
    setRuns((all) => all.map((r) => (r.id === id ? { ...r, code, ms: 1860, output: code ? `${r.output ?? ""}\n${E}31m^C${E}39m` : r.output } : r)));
  };
  const run = (command: string) => {
    const id = String(runs.length + 1);
    const lines = command === NEXT ? PASSED.split("\n") : [`${command.split(" ")[0]}\u00a0: commande inconnue`];
    const start = command === NEXT ? 12 : 0;
    let step = 0;
    setRuns((all) => [...all, { id, command, folder: "~/facturation" }]);
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      step++;
      const bar = start ? `Compilation ${"█".repeat(Math.min(step, start))}${"░".repeat(Math.max(0, start - step))}` : "";
      const output = step <= start ? bar : lines.slice(0, step - start).join("\n");
      setRuns((all) => all.map((r) => (r.id === id ? { ...r, output } : r)));
      if (step >= start + lines.length) end(id, command === NEXT ? 0 : 127);
    }, 90);
  };
  return { runs, run, stop: (id: string) => end(id, 130) };
}
// #endregion

function Live({ keep, play, mini }: { keep: number; play: boolean; mini?: boolean }) {
  const { runs, run, stop } = useTerminal();
  const first = useRef(run);
  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(() => first.current(NEXT), 900);
    return () => clearTimeout(timer);
  }, [play]);
  return <TerminalSession label="Terminal de l’agent" runs={runs} keep={keep} onRun={run} onStop={stop} className={`${mini ? "h-[17rem] w-[43rem]" : "h-[26rem] w-[40rem]"} max-w-full`} />;
}

export default defineDemo({
  controls: { keep: { kind: "range", label: "Lignes gardées", min: 2, max: 20, step: 1, value: 6 } },
  render: ({ keep }, mini) => <Live keep={keep} play={!mini} mini={mini} />,
  act: async (hand) => {
    await hand.wait(300);
    await hand.type("input", NEXT, 70);
    await hand.wait(250);
    await hand.key("input", "Enter");
    await hand.wait(3900);
  },
  usage: ({ keep }) => ({
    hooks: "const { runs, run, stop } = useTerminal();",
    jsx: tag("TerminalSession", [prop("label", "Terminal de l’agent"), "runs={runs}", prop("keep", keep, 6), "onRun={run}", "onStop={stop}", 'className="h-[26rem] w-[40rem] max-w-full"']),
  }),
});
