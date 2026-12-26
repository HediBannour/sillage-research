"use client";

import { useState } from "react";
import { AgentTree, type AgentNode } from "@/components/sillage/agent-ui/agent-tree";
import { ContextWindowMeter } from "@/components/sillage/agent-ui/context-window-meter";

const TEAM: AgentNode = {
  id: "lead",
  name: "Mise à jour de la documentation",
  status: "working",
  activity: "attend deux retours",
  metric: "4 min",
  children: [
    { id: "read", name: "Lecture du code", status: "done", activity: "38 fichiers lus", metric: "1 min 12 s" },
    { id: "write", name: "Rédaction", status: "working", activity: "réécrit le guide d’installation", metric: "2 min 40 s" },
    { id: "check", name: "Vérification", status: "waiting", activity: "commencera après la rédaction" },
  ],
};
const LOADS: Record<string, { id: string; label: string; tokens: number; removable?: boolean }[]> = {
  lead: [{ id: "rules", label: "Consignes", tokens: 6200 }, { id: "tools", label: "Outils", tokens: 9400 }, { id: "talk", label: "Conversation", tokens: 31000 }],
  read: [{ id: "rules", label: "Consignes", tokens: 6200 }, { id: "files", label: "Fichiers", tokens: 118000, removable: true }],
  write: [{ id: "rules", label: "Consignes", tokens: 6200 }, { id: "files", label: "Fichiers", tokens: 42000, removable: true }, { id: "talk", label: "Conversation", tokens: 18000 }],
  check: [{ id: "rules", label: "Consignes", tokens: 6200 }],
};

/** Qui fait quoi, et ce que chacun a en tête. Choisir un agent montre sa fenêtre de contexte. */
export default function TeamAtWork() {
  const [agent, setAgent] = useState("write");
  return (
    <div className="mx-auto grid w-full max-w-3xl items-start gap-10 md:grid-cols-2">
      <AgentTree label="Agents au travail" root={TEAM} value={agent} onChange={setAgent} />
      <ContextWindowMeter parts={LOADS[agent] ?? []} budget={200000} />
    </div>
  );
}
