"use client";

import { useState } from "react";
import { ApprovalCard, type ApprovalStatus } from "@/components/sillage/agent-ui/approval-card";
import { RunBudget } from "@/components/sillage/agent-ui/run-budget";

const euros = (value: number) => `${value.toFixed(2).replace(".", ",")} €`;

/** Un agent s'arrête avant l'irréversible. La demande dit quoi, où et combien ; le budget reste en vue. */
export default function ApprovalInRun() {
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  const [max, setMax] = useState(2);
  return (
    <div className="mx-auto grid w-full max-w-3xl items-start gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <ApprovalCard
        title="Supprimer 214 comptes inactifs"
        agent="Entretien de la base"
        effects={[
          { label: "Table", value: "customers" },
          { label: "Critère", value: "aucune connexion depuis 3 ans" },
          { label: "Sauvegarde", value: "faite ce matin, 04 h 10" },
        ]}
        reversible={false}
        status={status}
        decidedNote="à l’instant"
        onApprove={() => setStatus("approved")}
        onDeny={() => setStatus("denied")}
      />
      <RunBudget
        lines={[
          { id: "cost", label: "Coût", used: 1.12, max, projected: 1.84, format: euros },
          { id: "steps", label: "Étapes", used: 23, max: 60, projected: 38, format: (v) => String(v) },
        ]}
        rule="À la limite, l’agent s’arrête et demande."
        onRaise={() => setMax((m) => m + 1)}
      />
    </div>
  );
}
