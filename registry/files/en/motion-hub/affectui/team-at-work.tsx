"use client";

import { useState } from "react";
import { AgentTree, type AgentNode } from "@/components/sillage/agent-ui/agent-tree";
import { ContextWindowMeter } from "@/components/sillage/agent-ui/context-window-meter";

const TEAM: AgentNode = {
  id: "lead",
  name: "Documentation update",
  status: "working",
  activity: "waiting for two answers",
  metric: "4 min",
  children: [
    { id: "read", name: "Reading the code", status: "done", activity: "38 files read", metric: "1 min 12 s" },
    { id: "write", name: "Writing", status: "working", activity: "rewriting the installation guide", metric: "2 min 40 s" },
    { id: "check", name: "Checking", status: "waiting", activity: "will start after the writing" },
  ],
};
const LOADS: Record<string, { id: string; label: string; tokens: number; removable?: boolean }[]> = {
  lead: [{ id: "rules", label: "Instructions", tokens: 6200 }, { id: "tools", label: "Tools", tokens: 9400 }, { id: "talk", label: "Conversation", tokens: 31000 }],
  read: [{ id: "rules", label: "Instructions", tokens: 6200 }, { id: "files", label: "Files", tokens: 118000, removable: true }],
  write: [{ id: "rules", label: "Instructions", tokens: 6200 }, { id: "files", label: "Files", tokens: 42000, removable: true }, { id: "talk", label: "Conversation", tokens: 18000 }],
  check: [{ id: "rules", label: "Instructions", tokens: 6200 }],
};

/** Who does what, and what each one has in mind. Choosing an agent shows its context window. */
export default function TeamAtWork() {
  const [agent, setAgent] = useState("write");
  return (
    <div className="mx-auto grid w-full max-w-3xl items-start gap-10 md:grid-cols-2">
      <AgentTree label="Agents at work" root={TEAM} value={agent} onChange={setAgent} />
      <ContextWindowMeter parts={LOADS[agent] ?? []} budget={200000} />
    </div>
  );
}
