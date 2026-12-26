import { useState } from "react";
import { RunCompare, type RunMeasure, type RunSide } from "@/agent-ui/run-compare";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const SIDES: [RunSide, RunSide] = [
  { id: "short", name: "Consigne courte", answer: "Bonjour, nous avons bien reçu votre demande et reviendrons vers vous dans les meilleurs délais. Merci de votre patience." },
  { id: "context", name: "Consigne avec contexte", answer: "Bonjour, la remise de février manquait bien\u00a0: 214 €. L’avoir part aujourd’hui, vous le recevrez avant 18 h." },
];
const MEASURES: RunMeasure[] = [
  { id: "time", label: "Durée", values: [2.1, 5.4], better: "low", format: (v) => `${v.toFixed(1).replace(".", ",")} s` },
  { id: "cost", label: "Coût", values: [0.4, 1.9], better: "low", format: (v) => `${v.toFixed(1).replace(".", ",")} c` },
  { id: "criteria", label: "Critères tenus", values: [2, 6], better: "high", format: (v) => `${v} sur 7` },
];
// #endregion

function Duel({ blind }: { blind: boolean }) {
  const [picked, setPicked] = useState<string>();
  return <RunCompare sides={SIDES} measures={MEASURES} value={picked} onChange={setPicked} blind={blind} className="w-[48rem] max-w-full" />;
}

export default defineDemo({
  controls: { blind: { kind: "toggle", label: "À l’aveugle", value: true } },
  render: ({ blind }) => <Duel key={String(blind)} blind={blind} />,
  act: async (hand) => {
    await hand.wait(500);
    await hand.press(["button", 1]);
    await hand.wait(700);
    await hand.over(["tbody tr", -1]);
    await hand.wait(1700);
  },
  usage: ({ blind }) => ({
    hooks: "const [picked, setPicked] = useState<string>();",
    jsx: tag("RunCompare", ["sides={SIDES}", "measures={MEASURES}", "value={picked}", "onChange={setPicked}", prop("blind", blind, false), 'className="w-[48rem] max-w-full"']),
  }),
});
