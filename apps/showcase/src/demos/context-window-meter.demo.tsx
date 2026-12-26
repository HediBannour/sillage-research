import { useState } from "react";
import { ContextWindowMeter, type ContextPart } from "@/agent-ui/context-window-meter";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PARTS: ContextPart[] = [
  { id: "rules", label: "Consignes du projet", tokens: 9_400 },
  { id: "tools", label: "Outils disponibles", tokens: 21_800 },
  { id: "files", label: "Fichiers joints", tokens: 46_000, removable: true },
  { id: "talk", label: "Conversation", tokens: 58_300 },
];
// #endregion

function Memory({ compactAt }: { compactAt: number }) {
  const [parts, setParts] = useState(PARTS);
  return (
    <ContextWindowMeter
      parts={parts}
      budget={200_000}
      compactAt={compactAt / 100}
      onRemove={(id) => setParts(parts.filter((p) => p.id !== id))}
      onCompact={() => setParts(parts.map((p) => (p.id === "talk" ? { ...p, tokens: 6_200 } : p)))}
      className="w-[26rem] max-w-full"
    />
  );
}

export default defineDemo({
  controls: { compactAt: { kind: "range", label: "Seuil du résumé", min: 50, max: 95, step: 5, value: 80, unit: "%" } },
  render: ({ compactAt }) => <Memory compactAt={compactAt} />,
  act: async (hand) => {
    await hand.press(["button", -1]);
    await hand.wait(1300);
    await hand.press(["button", 0]);
    await hand.wait(1500);
  },
  usage: ({ compactAt }) => ({
    hooks: "const [parts, setParts] = useState(PARTS);",
    jsx: tag("ContextWindowMeter", ["parts={parts}", "budget={200_000}", prop("compactAt", compactAt / 100, 0.8), "onRemove={(id) => setParts(parts.filter((p) => p.id !== id))}", 'className="w-[26rem] max-w-full"']),
  }),
});
