"use client";

import { useState } from "react";
import { ApprovalCard, type ApprovalStatus } from "@/components/sillage/agent-ui/approval-card";
import { RunBudget } from "@/components/sillage/agent-ui/run-budget";

const euros = (value: number) => `€${value.toFixed(2)}`;

/** An agent stops before the irreversible. The request says what, where and how much; the budget stays in sight. */
export default function ApprovalInRun() {
  const [status, setStatus] = useState<ApprovalStatus>("pending");
  const [max, setMax] = useState(2);
  return (
    <div className="mx-auto grid w-full max-w-3xl items-start gap-8 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <ApprovalCard
        title="Delete 214 inactive accounts"
        agent="Database upkeep"
        effects={[
          { label: "Table", value: "customers" },
          { label: "Criterion", value: "no sign-in for 3 years" },
          { label: "Backup", value: "made this morning, 4:10 a.m." },
        ]}
        reversible={false}
        status={status}
        decidedNote="just now"
        onApprove={() => setStatus("approved")}
        onDeny={() => setStatus("denied")}
      />
      <RunBudget
        lines={[
          { id: "cost", label: "Cost", used: 1.12, max, projected: 1.84, format: euros },
          { id: "steps", label: "Steps", used: 23, max: 60, projected: 38, format: (v) => String(v) },
        ]}
        rule="At the limit, the agent stops and asks."
        onRaise={() => setMax((m) => m + 1)}
      />
    </div>
  );
}
