import { useEffect, useState } from "react";
import { PlanCard, type PlanCardProps, type PlanStep } from "@/agent-ui/plan-card";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const STEPS: PlanStep[] = [
  { id: "read", title: "Lire le schéma actuel", detail: "invoices, invoice_lines, et leurs 9 index" },
  { id: "column", title: "Ajouter la colonne currency, sans valeur par défaut" },
  { id: "fill", title: "Remplir l’historique par lots de 5 000 lignes", detail: "Environ 20 minutes, sans verrou long" },
  { id: "switch", title: "Rendre la colonne obligatoire", needsApproval: true },
  { id: "tests", title: "Relancer les tests de facturation" },
];
// #endregion

type Status = NonNullable<PlanCardProps["status"]>;

/** Avancement simulé : une étape toutes les 1,6 s. */
function Run({ status: given }: { status: Status }) {
  const [steps, setSteps] = useState(STEPS);
  const [status, setStatus] = useState<Status>(given);
  const [at, setAt] = useState(given === "done" ? STEPS.length : given === "draft" ? 0 : 2);
  useEffect(() => {
    if (status !== "running") return;
    const timer = setTimeout(() => {
      if (at + 1 >= steps.length) setStatus("done");
      setAt(at + 1);
    }, 1600);
    return () => clearTimeout(timer);
  }, [status, at, steps.length]);
  const shown = status === "draft" ? steps : steps.map((s, i): PlanStep => ({ ...s, state: i < at ? "done" : i === at && status === "running" ? "doing" : "todo" }));
  return <PlanCard className="w-full max-w-xl" goal="Facturer en plusieurs devises" steps={shown} status={status} onChange={setSteps} onStart={() => setStatus("running")} onPause={() => setStatus("paused")} />;
}

export default defineDemo({
  controls: { status: { kind: "select", label: "Moment", options: ["draft", "running", "paused", "done"], value: "draft" } },
  presets: [
    { label: "À relire", set: { status: "draft" } },
    { label: "En cours", set: { status: "running" } },
    { label: "Terminé", set: { status: "done" } },
  ],
  render: ({ status }) => <Run key={status} status={status} />,
  usage: ({ status }) => ({
    hooks: `const [steps, setSteps] = useState(STEPS);\nconst [status, setStatus] = useState<"draft" | "running" | "paused" | "done">("${status}");`,
    jsx: tag("PlanCard", ['goal="Facturer en plusieurs devises"', "steps={steps}", "status={status}", "onChange={setSteps}", 'onStart={() => setStatus("running")}', 'onPause={() => setStatus("paused")}', 'className="w-full max-w-xl"']),
  }),
});
