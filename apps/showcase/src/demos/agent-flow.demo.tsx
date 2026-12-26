import { useEffect, useState } from "react";
import { AgentFlow, type FlowLink, type FlowNode } from "@/agent-ui/agent-flow";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const LINKS: FlowLink[] = [
  { from: "brief", to: "web", label: "3 questions" },
  { from: "brief", to: "archives" },
  { from: "brief", to: "figures" },
  { from: "web", to: "draft", label: "14 sources" },
  { from: "archives", to: "draft" },
  { from: "figures", to: "charts" },
  { from: "charts", to: "review" },
  { from: "draft", to: "review", label: "2 100 mots" },
  { from: "review", to: "draft", label: "à reprendre" },
  { from: "review", to: "publish" },
];
/** Le travail, d'instant en instant. */
const RUN = (step: number): FlowNode[] => {
  const at = (from: number, to: number) => (step >= to ? "done" : step >= from ? "working" : "waiting");
  const review = step === 6 ? "blocked" : at(5, 7);
  return [
    { id: "brief", name: "Cadrage", status: at(0, 1), activity: step >= 1 ? "Trois questions posées" : "Lit la demande", metric: step >= 1 ? "12 s" : undefined },
    { id: "web", name: "Recherche", status: at(1, 3), activity: step >= 3 ? "14 sources gardées sur 61" : "Compare 61 pages", metric: step >= 3 ? "1 min" : undefined },
    { id: "archives", name: "Archives", status: at(1, 2), activity: step >= 2 ? "Deux études de 2023" : "Ouvre les études passées", metric: step >= 2 ? "34 s" : undefined },
    { id: "figures", name: "Chiffres", status: at(1, 3), activity: step >= 3 ? "4 séries vérifiées" : "Croise deux relevés", metric: step >= 3 ? "52 s" : undefined },
    { id: "charts", name: "Graphiques", status: at(3, 5), activity: step >= 5 ? "3 graphiques" : step >= 3 ? "Trace la fréquentation" : undefined, metric: step >= 5 ? "48 s" : undefined },
    { id: "draft", name: "Rédaction", status: at(3, 5), activity: step >= 5 ? "2 100 mots, 9 citations" : step >= 3 ? "Écrit la deuxième partie" : undefined, metric: step >= 5 ? "2 min" : undefined },
    { id: "review", name: "Relecture", status: review, activity: step === 6 ? "Une source contredit le texte. Garder\u00a0?" : step >= 7 ? "Une phrase corrigée" : step >= 5 ? "Vérifie chaque citation" : undefined, metric: step >= 7 ? "1 min" : undefined },
    { id: "publish", name: "Mise en ligne", status: at(7, 8), activity: step >= 8 ? "En ligne" : step >= 7 ? "Prépare la page" : undefined },
  ];
};
// #endregion

function Study({ step, playing, flow, pace = 2200, height = "h-[24rem]" }: { step: number; playing: boolean; flow: "auto" | "across" | "down"; pace?: number; height?: string }) {
  const [now, setNow] = useState(step);
  const [picked, setPicked] = useState<string>();
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setNow((n) => (n >= 9 ? 0 : n + 1)), pace);
    return () => clearInterval(timer);
  }, [playing, pace]);
  return <AgentFlow label="Étude sur la fréquentation des marchés" nodes={RUN(now)} links={LINKS} value={picked} onChange={(id) => setPicked(id === picked ? undefined : id)} flow={flow} className={`${height} w-full max-w-5xl`} />;
}

export default defineDemo({
  controls: {
    playing: { kind: "toggle", label: "Le travail avance", value: false },
    step: { kind: "range", label: "Instant montré", min: 0, max: 8, step: 1, value: 4 },
    flow: { kind: "select", label: "Sens de lecture", options: ["auto", "across", "down"], value: "auto" },
  },
  presets: [
    { label: "Le travail tourne", set: { playing: true, step: 0 } },
    { label: "La relecture bloque", set: { playing: false, step: 6 } },
  ],
  render: ({ playing, step, flow }, mini, live, seen = false) => (live ? <Study step={0} playing={seen} flow="across" pace={1300} height="h-[19rem]" /> : <Study key={`${step} ${String(playing)}`} step={step} playing={playing} flow={mini ? "across" : flow} />),
  act: async (hand) => {
    await hand.wait(5200);
    // Un agent choisi montre d'où vient son travail, et où il va.
    await hand.press('[data-id="draft"]');
    await hand.wait(1900);
    await hand.press('[data-id="draft"]');
    await hand.wait(2600);
  },
  usage: ({ step, flow }) => ({
    hooks: "const [picked, setPicked] = useState<string>();",
    jsx: tag("AgentFlow", ['label="Étude sur la fréquentation des marchés"', `nodes={RUN(${step})}`, "links={LINKS}", "value={picked}", "onChange={setPicked}", flow === "auto" ? "" : `flow="${flow}"`, 'className="h-[24rem] w-full max-w-5xl"']),
  }),
});
