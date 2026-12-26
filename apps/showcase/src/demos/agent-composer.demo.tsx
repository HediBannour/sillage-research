import { useEffect, useState } from "react";
import { AgentComposer, type ComposerMode, type ContextItem } from "@/agent-ui/agent-composer";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const MODES: ComposerMode[] = [
  { id: "lire", label: "Lire seulement", hint: "L’agent lit et répond. Il ne modifie rien." },
  { id: "proposer", label: "Proposer", hint: "L’agent prépare les modifications et attend votre accord." },
  { id: "agir", label: "Agir", hint: "L’agent modifie les fichiers du projet. Il demande avant d’envoyer ou de supprimer." },
];
const FILES: ContextItem[] = [
  { id: "late", label: "late.ts", hint: "src/billing", tokens: 2140 },
  { id: "schema", label: "schema.sql", hint: "db", tokens: 8900 },
  { id: "export", label: "export-2025.csv", hint: "données", tokens: 131000 },
  { id: "notes", label: "Réunion du 12 novembre", hint: "notes", tokens: 3400 },
];
// #endregion

function Chat({ running: given, used, defaultMode, joined }: { running: boolean; used: number; defaultMode: string; joined: number }) {
  const [running, setRunning] = useState(given);
  const [queue, setQueue] = useState<string[]>(given ? ["Ensuite, ajoute un test pour les avoirs."] : []);
  useEffect(() => {
    if (!running || given) return;
    const timer = setTimeout(() => {
      setQueue((all) => all.slice(1));
      setRunning(queue.length > 0);
    }, 3500);
    return () => clearTimeout(timer);
  }, [running, given, queue.length]);
  return (
    <AgentComposer
      className="w-full max-w-2xl"
      placeholder="Demandez une modification. Tapez @ pour joindre un fichier."
      defaultText={given ? "" : "Pourquoi les relances partent deux fois\u00a0?"}
      running={running}
      onStop={() => {
        setRunning(false);
        setQueue([]);
      }}
      queue={queue}
      onUnqueue={(at) => setQueue((all) => all.filter((_, i) => i !== at))}
      onSend={({ text }) => (running ? setQueue((all) => [...all, text]) : setRunning(true))}
      sources={FILES}
      defaultContext={FILES.slice(0, joined)}
      modes={MODES}
      defaultMode={defaultMode}
      used={used}
    />
  );
}

export default defineDemo({
  controls: {
    running: { kind: "toggle", label: "L’agent travaille", value: false },
    defaultMode: { kind: "select", label: "Permission", options: ["lire", "proposer", "agir"], value: "proposer" },
    joined: { kind: "range", label: "Pièces jointes", min: 0, max: 4, step: 1, value: 2 },
    used: { kind: "range", label: "Conversation", min: 0, max: 200000, step: 5000, value: 40000, unit: "jetons" },
  },
  presets: [
    { label: "Prêt à partir", set: { running: false, joined: 2, used: 40000 } },
    { label: "Au travail", set: { running: true, joined: 0, used: 60000 } },
    { label: "Trop de contexte", set: { running: false, joined: 3, used: 90000 } },
  ],
  render: (v) => <Chat key={JSON.stringify(v)} {...v} />,
  usage: ({ running, defaultMode, joined, used }) => ({
    hooks: `const [running, setRunning] = useState(${String(running)});\nconst [queue, setQueue] = useState<string[]>([]);`,
    jsx: tag("AgentComposer", [
      'placeholder="Demandez une modification. Tapez @ pour joindre un fichier."',
      "running={running}",
      "onStop={() => setRunning(false)}",
      "queue={queue}",
      "onUnqueue={(at) => setQueue(queue.filter((_, i) => i !== at))}",
      "onSend={({ text }) => (running ? setQueue([...queue, text]) : setRunning(true))}",
      "sources={FILES}",
      joined > 0 ? `defaultContext={FILES.slice(0, ${joined})}` : "",
      "modes={MODES}",
      prop("defaultMode", defaultMode),
      prop("used", used, 0),
      'className="w-full max-w-2xl"',
    ]),
  }),
});
