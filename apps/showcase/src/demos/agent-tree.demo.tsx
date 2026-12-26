import { useState } from "react";
import { AgentTree, type AgentNode } from "@/agent-ui/agent-tree";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const RUN = (blocked: boolean): AgentNode => ({
  id: "lead",
  name: "Coordination",
  status: "working",
  activity: "Prépare la version 3.2",
  metric: "6 min",
  children: [
    {
      id: "review",
      name: "Relecture",
      status: "working",
      activity: "Lit le diff de src/billing",
      metric: "2 min",
      children: [
        { id: "security", name: "Sécurité", status: "done", activity: "Aucun secret, une entrée non validée", metric: "48 s" },
        { id: "perf", name: "Performance", status: "working", activity: "Mesure la requête des relances", metric: "1 min" },
      ],
    },
    blocked
      ? { id: "migration", name: "Migration", status: "blocked", activity: "Peut-on verrouiller invoices 4 s\u00a0?", metric: "3 min" }
      : { id: "migration", name: "Migration", status: "done", activity: "Index créé sans verrou", metric: "3 min" },
    { id: "tests", name: "Tests", status: "failed", activity: "2 échecs dans refunds.test.ts", metric: "1 min" },
    { id: "notes", name: "Notes de version", status: "waiting", activity: "Attend la relecture" },
  ],
});
// #endregion

function Team({ blocked }: { blocked: boolean }) {
  const [id, setId] = useState("perf");
  return (
    <div className="w-full max-w-xl rounded-panel border border-rule bg-surface p-3">
      <AgentTree label="Équipe d’agents" root={RUN(blocked)} value={id} onChange={setId} />
    </div>
  );
}

export default defineDemo({
  controls: { blocked: { kind: "toggle", label: "Un agent bloqué", value: true } },
  presets: [
    { label: "Un agent attend", set: { blocked: true } },
    { label: "Tout avance", set: { blocked: false } },
  ],
  render: ({ blocked }) => <Team blocked={blocked} />,
  usage: ({ blocked }) => ({
    hooks: 'const [selected, setSelected] = useState("perf");',
    jsx: tag("AgentTree", ['label="Équipe d’agents"', `root={RUN(${String(blocked)})}`, "value={selected}", "onChange={setSelected}", 'className="w-full max-w-xl"']),
  }),
});
