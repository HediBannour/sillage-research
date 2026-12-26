import { useState } from "react";
import { AgentComposer } from "@/agent-ui/agent-composer";
import { AgentTree, type AgentNode, type AgentStatus } from "@/agent-ui/agent-tree";
import { ApprovalCard } from "@/agent-ui/approval-card";
import { PlanCard, type PlanStep } from "@/agent-ui/plan-card";
import { StreamingCitation } from "@/agent-ui/streaming-citation";
import { ToolCallCard } from "@/agent-ui/tool-call-card";
import { TraceWaterfall, type TraceSpan } from "@/agent-ui/trace-waterfall";
import { useRise } from "~/vignettes/beat";
import { Acted, type Act } from "~/vignettes/hand";

interface Vignette {
  play: boolean;
  /** Faux quand la carte restera figée : la pièce montre alors son état le plus parlant. */
  live?: boolean;
}
const nothing = () => undefined;

const SPANS: TraceSpan[] = [
  { id: "run", name: "Trier le ticket 4812", kind: "model", start: 0, end: 14_200 },
  { id: "plan", parentId: "run", name: "Plan", kind: "model", start: 120, end: 1_640 },
  { id: "orders", parentId: "run", name: "Commandes récentes", kind: "tool", start: 1_710, end: 5_980 },
  { id: "similar", parentId: "run", name: "Tickets proches", kind: "tool", start: 1_720, end: 3_450 },
  { id: "draft", parentId: "run", name: "Rédaction", kind: "model", start: 6_020, end: 9_870, detail: "Réponse de 140 mots. Propose un échange, bon de retour joint." },
  { id: "ok", parentId: "run", name: "Accord de Samira", kind: "human", start: 9_900, end: 13_700 },
  { id: "send", parentId: "run", name: "Envoi", kind: "tool", start: 13_720, end: 14_160 },
];
const TICK = 200;
function Run({ play, live }: Vignette) {
  const last = SPANS[0]?.end ?? 0;
  const now = TICK * useRise(play, 44, last / TICK, live ? 4 : last / TICK);
  const [critical, setCritical] = useState(!live);
  const spans = now < last ? SPANS.filter((s) => s.start <= now).map((s) => ((s.end ?? 0) > now ? { ...s, end: undefined } : s)) : SPANS;
  return <TraceWaterfall className="w-[46rem] shrink-0" title="Triage du ticket 4812" spans={spans} now={now} criticalPath={critical} onCriticalPathChange={setCritical} />;
}
// L'exécution se déroule, puis on la lit : ce qui a vraiment coûté du temps, et le détail d'une étape.
const READ: Act = async (hand) => {
  await hand.wait(3300);
  await hand.press("label", [0.6, 0.5]);
  await hand.wait(1500);
  await hand.press(["[role=treeitem]", 4], [0.24, 0.5]);
  await hand.wait(2000);
};
export const Trace = ({ play, live }: Vignette) => <Acted play={play} act={READ}><Run play={play} live={live} /></Acted>;

function Gate() {
  const [agreed, setAgreed] = useState(false);
  return (
    <ApprovalCard
      className="w-[27rem] shrink-0"
      agent="L’agent facturation"
      title="Supprimer 412 factures brouillon"
      effects={[
        { label: "Table", value: "invoices, avant 2025" },
        { label: "Sauvegarde", value: "hier, 23 h 10" },
      ]}
      reversible={false}
      status={agreed ? "approved" : "pending"}
      decidedNote="par Inès, à 14 h 32"
      onApprove={() => setAgreed(true)}
      onDeny={nothing}
    />
  );
}
// Un appui bref ne suffit pas : il faut tenir jusqu'au bout.
const HOLD: Act = async (hand) => {
  await hand.wait(500);
  await hand.press("button", [0.5, 0.5], 1250);
  await hand.wait(2200);
};
export const Approval = ({ play }: Vignette) => <Acted play={play} act={HOLD}><Gate /></Acted>;

const SOURCES = [
  { id: "g", title: "Conditions de garantie", origin: "Document interne, page 4", excerpt: "La garantie couvre les pannes pendant 24 mois." },
  { id: "r", title: "Procédure de retour", origin: "Article 118", excerpt: "Enlèvement gratuit sous 3 jours." },
];
const ANSWER = "Oui, la panne est couverte\u00a0: la garantie dure 24 mois. [[g]] L’enlèvement est gratuit, sous trois jours. [[r]] Un geste commercial reste possible.";
const STROKE = 3;
function Reply({ play, live }: Vignette) {
  const whole = Math.ceil(ANSWER.length / STROKE);
  const length = STROKE * useRise(play, 38, whole, live ? 1 : whole);
  return (
    <div className="h-74 w-[25rem] shrink-0 text-lg">
      <StreamingCitation text={ANSWER.slice(0, length)} sources={SOURCES} streaming={length < ANSWER.length} />
    </div>
  );
}
// Une source survolée allume la phrase qu'elle soutient.
const PROVE: Act = async (hand) => {
  await hand.wait(2300);
  await hand.over(["ol > li", 0], [0.36, 0.5]);
  await hand.wait(1300);
  await hand.over(["ol > li", 1], [0.4, 0.5]);
  await hand.wait(1300);
};
export const Citation = ({ play, live }: Vignette) => <Acted play={play} act={PROVE}><Reply play={play} live={live} /></Acted>;

function Team({ play }: Vignette) {
  const [chosen, setChosen] = useState<string>();
  // La migration attend une réponse. Une fois ouverte, tout repart.
  const step = useRise(play && chosen !== undefined, 1100, 3);
  const at = (states: AgentStatus[]) => states[step] ?? "working";
  const migration = at(["blocked", "working", "done", "done"]);
  const root: AgentNode = {
    id: "lead",
    name: "Coordination",
    status: step === 3 ? "done" : "working",
    activity: step === 3 ? "Version 3.2 prête" : "Prépare la version 3.2",
    metric: `${step + 4} min`,
    children: [
      { id: "review", name: "Relecture", status: at(["working", "done", "done", "done"]), activity: "Lit src/billing", metric: "2 min" },
      { id: "migration", name: "Migration", status: migration, activity: migration === "blocked" ? "Verrouiller invoices\u00a0?" : "Crée l’index", metric: "3 min" },
      { id: "tests", name: "Tests", status: at(["waiting", "waiting", "working", "done"]), activity: "214 tests", metric: "1 min" },
    ],
  };
  return (
    <div className="h-72 w-[27rem] shrink-0">
      <AgentTree className="rounded-panel border border-rule bg-surface p-3" label="Équipe d’agents" root={root} value={chosen} onChange={setChosen} />
    </div>
  );
}
const ANSWERED: Act = async (hand) => {
  await hand.wait(700);
  await hand.press("[role=status] button");
  await hand.press(["[role=treeitem]", 2], [0.4, 0.5]);
  await hand.wait(4200);
};
export const Tree = ({ play }: Vignette) => <Acted play={play} act={ANSWERED}><Team play={play} /></Acted>;

function Calls({ play, live }: Vignette) {
  const step = useRise(play, 1500, 2, live ? 0 : 1);
  const [since] = useState(() => Date.now());
  return (
    <div className="flex h-74 w-[27rem] shrink-0 flex-col gap-2">
      <ToolCallCard name="read_file" status="success" args={{ path: "src/billing/late.ts" }} durationMs={38} result="184 lignes" />
      <ToolCallCard
        name="search_orders"
        status={step === 0 ? "running" : "success"}
        args={{ status: "late", limit: 20 }}
        startedAt={since}
        durationMs={step === 0 ? undefined : 1_480}
        result={step === 0 ? undefined : "4 commandes en retard"}
      />
      <ToolCallCard name="send_message" status={step === 0 ? "queued" : step === 1 ? "running" : "success"} args={{ to: "atelier" }} startedAt={live ? since + 1_500 : undefined} durationMs={step === 2 ? 1_460 : undefined} />
    </div>
  );
}
// Fermé, l'appel se lit d'un coup d'œil. Ouvert, il se vérifie.
const OPEN: Act = async (hand) => {
  await hand.wait(1500);
  await hand.press("article:nth-child(2) button", [0.3, 0.5]);
  await hand.wait(2600);
};
export const Tool = ({ play, live }: Vignette) => <Acted play={play} act={OPEN}><Calls play={play} live={live} /></Acted>;

const PLAN: readonly PlanStep[] = [
  { id: "a", title: "Lire le schéma actuel" },
  { id: "b", title: "Ajouter la colonne currency" },
  { id: "c", title: "Rendre la colonne obligatoire", needsApproval: true },
  { id: "d", title: "Relancer les tests" },
];
function Proposal({ play }: Vignette) {
  const [steps, setSteps] = useState(PLAN);
  const [going, setGoing] = useState(false);
  // L'agent s'arrête à l'étape qui demande un accord.
  const done = useRise(play && going, 950, steps.findIndex((s) => s.needsApproval));
  return (
    <PlanCard
      className="w-[27rem] shrink-0"
      goal="Facturer en plusieurs devises"
      steps={going ? steps.map((s, i): PlanStep => ({ ...s, state: i < done ? "done" : i === done ? "doing" : "todo" })) : steps}
      status={going ? "running" : "draft"}
      onChange={setSteps}
      onStart={() => setGoing(true)}
      onPause={() => setGoing(false)}
    />
  );
}
// Le plan se corrige avant de partir : les tests passent avant l'étape sans retour.
const CORRECT: Act = async (hand) => {
  await hand.wait(400);
  await hand.drag("[data-step]:nth-child(4) [data-remove] + button", [0.5, -2.3], { ms: 900 });
  await hand.wait(600);
  await hand.press("footer button");
  await hand.scroll((scene) => scene.closest("[data-plate]"), 0, 700);
  await hand.wait(3400);
};
export const Plan = ({ play }: Vignette) => <Acted play={play} act={CORRECT}><Proposal play={play} /></Acted>;

const MODES = [{ id: "propose", label: "Proposer", hint: "L’agent prépare les modifications et attend votre accord." }];
const FILES = [
  { id: "late", label: "late.ts", hint: "src/billing", tokens: 2140 },
  { id: "schema", label: "schema.sql", hint: "db", tokens: 8900 },
];
const FIRST = "Pourquoi les relances partent deux fois\u00a0?";
const NEXT = "Ensuite, ajoute un test pour les avoirs.";
function Desk({ ready }: { ready: boolean }) {
  const [running, setRunning] = useState(false);
  const [queue, setQueue] = useState<string[]>([]);
  return (
    <AgentComposer
      className="w-[36rem] shrink-0"
      onSend={({ text }) => (running ? setQueue([...queue, text]) : setRunning(true))}
      running={running}
      onStop={() => setRunning(false)}
      queue={queue}
      onUnqueue={(at) => setQueue(queue.filter((_, i) => i !== at))}
      sources={FILES}
      defaultContext={FILES}
      defaultText={ready ? FIRST : ""}
      placeholder="Demandez une modification. Tapez @ pour joindre un fichier."
      modes={MODES}
      used={41000}
    />
  );
}
// L'agent travaille déjà : la suite attend son tour, au-dessus du champ.
const ASK: Act = async (hand) => {
  await hand.type("textarea", FIRST, 48);
  await hand.wait(250);
  await hand.press("button[type=submit]");
  await hand.wait(700);
  await hand.type("textarea", NEXT, 44);
  await hand.wait(200);
  await hand.press("button[type=submit]");
  await hand.wait(1700);
};
export const Composer = ({ play, live }: Vignette) => <Acted play={play} act={ASK}><Desk ready={!live} /></Acted>;
