import { useEffect, useState } from "react";
import { TraceWaterfall, type TraceSpan } from "@/agent-ui/trace-waterfall";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
/** Exécution d'exemple : le triage d'un ticket de support. */
const SPANS: TraceSpan[] = [
  { id: "run", name: "Trier le ticket 4812", kind: "model", start: 0, end: 14_200 },
  { id: "plan", parentId: "run", name: "Plan", kind: "model", start: 120, end: 1_640, detail: "Décide de chercher le client, ses commandes et les tickets proches." },
  { id: "crm", parentId: "run", name: "Fiche client", kind: "tool", start: 1_700, end: 2_310, detail: "crm.lookup\u00a0: cliente depuis 2022, 14 commandes, aucun litige." },
  { id: "orders", parentId: "run", name: "Commandes récentes", kind: "tool", start: 1_710, end: 5_980, detail: "orders.search\u00a0: 3 pages lues l’une après l’autre. Une seule requête suffirait." },
  { id: "similar", parentId: "run", name: "Tickets proches", kind: "tool", start: 1_720, end: 3_450, detail: "tickets.search\u00a0: 6 résultats, dont 2 sur le même transporteur." },
  { id: "carrier", parentId: "run", name: "Suivi transporteur", kind: "tool", start: 2_400, end: 3_300, status: "error", detail: "carrier.track\u00a0: 503. Relancé une fois, puis abandonné sans bloquer la suite." },
  { id: "draft", parentId: "run", name: "Rédaction de la réponse", kind: "model", start: 6_020, end: 9_870 },
  { id: "tone", parentId: "draft", name: "Relecture du ton", kind: "model", start: 8_300, end: 9_800 },
  { id: "ok", parentId: "run", name: "Accord de Samira", kind: "human", start: 9_900, end: 13_700, detail: "Accordé avec une modification\u00a0: geste commercial de 10 €." },
  { id: "send", parentId: "run", name: "Envoi", kind: "tool", start: 13_720, end: 14_160 },
];
// #endregion

function Trace({ critical, live }: { critical: boolean; live: boolean }) {
  const [on, setOn] = useState(critical);
  const [now, setNow] = useState(5_200);
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow((n) => (n > 15_000 ? 1_000 : n + 120)), 120);
    return () => clearInterval(timer);
  }, [live]);
  const spans = live ? SPANS.filter((s) => s.start <= now).map((s) => ((s.end ?? 0) > now ? { ...s, end: undefined } : s)) : SPANS;
  return <TraceWaterfall className="w-full max-w-3xl" title="Triage du ticket 4812" spans={spans} now={now} criticalPath={on} onCriticalPathChange={setOn} />;
}

export default defineDemo({
  controls: {
    critical: { kind: "toggle", label: "Chemin critique", value: true },
    live: { kind: "toggle", label: "Rejouer en direct", value: false },
  },
  presets: [
    { label: "Chemin critique", set: { critical: true, live: false } },
    { label: "Tous les appels", set: { critical: false, live: false } },
    { label: "En direct", set: { critical: false, live: true } },
  ],
  render: ({ critical, live }) => <Trace key={String(critical)} critical={critical} live={live} />,
  usage: ({ critical, live }) => ({
    hooks: `const [critical, setCritical] = useState(${String(critical)});${live ? "\nconst [now, setNow] = useState(1_000);\nuseEffect(() => {\n  const timer = setInterval(() => setNow((n) => (n > 15_000 ? 1_000 : n + 120)), 120);\n  return () => clearInterval(timer);\n}, []);" : ""}`,
    jsx: tag("TraceWaterfall", [
      'title="Triage du ticket 4812"',
      live ? "spans={SPANS.filter((s) => s.start <= now).map((s) => ((s.end ?? 0) > now ? { ...s, end: undefined } : s))}" : "spans={SPANS}",
      live ? "now={now}" : "",
      "criticalPath={critical}",
      "onCriticalPathChange={setCritical}",
      'className="w-full max-w-3xl"',
    ]),
  }),
});
