import { useState } from "react";
import { AgentComposer, type ComposerMode } from "@/agent-ui/agent-composer";
import { AgentInbox } from "@/agent-ui/agent-inbox";
import { ApprovalCard } from "@/agent-ui/approval-card";
import { DiffReview, type DiffHunk, type DiffVerdict } from "@/agent-ui/diff-review";
import { LogStream } from "@/agent-ui/log-stream";
import { ModelPicker } from "@/agent-ui/model-picker";
import { PlanCard, type PlanStep } from "@/agent-ui/plan-card";
import { RunBudget } from "@/agent-ui/run-budget";
import { StreamingCitation } from "@/agent-ui/streaming-citation";
import { TraceWaterfall } from "@/agent-ui/trace-waterfall";
import { VoiceComposer } from "@/agent-ui/voice-composer";
import { tell, useLate, type Scenes } from "./kit";

function Approve({ reversible }: { reversible: boolean }) {
  const [status, setStatus] = useState<"pending" | "approved">("pending");
  return (
    <ApprovalCard
      title="Rembourser 4 800 €"
      agent="Facturation"
      effects={[{ label: "Montant", value: "4 800 €" }]}
      reversible={reversible}
      status={status}
      onApprove={() => {
        tell("approuvé");
        setTimeout(() => setStatus("approved"), 1000);
      }}
      onDeny={() => tell("refusé")}
    />
  );
}

const NONE: ComposerMode[] = [];
const MODES: ComposerMode[] = [
  { id: "read", label: "Lecture seule", hint: "Lit sans modifier" },
  { id: "write", label: "Tout modifier", hint: "Modifie sans demander" },
];
function LateModes() {
  const [modes] = useLate(NONE, MODES);
  return <AgentComposer modes={modes} onSend={(message) => tell(message.mode)} />;
}

const STEPS: PlanStep[] = [
  { id: "1", title: "Lire le contrat" },
  { id: "2", title: "Repérer les écarts" },
  { id: "3", title: "Écrire la synthèse" },
];
const FIRST = STEPS.slice(0, 1);
function Plan({ late = false }: { late?: boolean }) {
  const [steps, setSteps] = useLate<PlanStep[]>(late ? FIRST : STEPS, STEPS);
  return <PlanCard goal="Relire un contrat" steps={steps} onChange={setSteps} onStart={() => undefined} />;
}

const HUNKS: DiffHunk[] = [
  { id: "h1", why: "Ajoute un journal", start: 10, lines: [{ kind: "same", text: "a" }, { kind: "add", text: "b" }, { kind: "add", text: "c" }, { kind: "same", text: "d" }] },
  { id: "h2", why: "Corrige le montant", start: 40, lines: [{ kind: "same", text: "x" }, { kind: "del", text: "y" }, { kind: "add", text: "z" }] },
];
function Diff() {
  const [verdicts, setVerdicts] = useState<Record<string, DiffVerdict | undefined>>({});
  return (
    <DiffReview
      file="src/app.ts"
      hunks={HUNKS}
      verdicts={verdicts}
      onDecide={(id, verdict) => {
        tell(`${id}=${verdict}`);
        setVerdicts((all) => ({ ...all, [id]: verdict }));
      }}
      onApply={() => undefined}
    />
  );
}

const CODE = [{ id: "labor", title: "Code du travail", origin: "art. L1234-1", excerpt: "Le préavis est de deux mois." }];
const ANSWER =
  "Le préavis dure deux mois pour un cadre[[labor]]. Une autre phrase, assez longue pour éloigner la suite et passer à la ligne suivante sans difficulté[[labor]]. D’après le Code du travail, art. L1234-1, le préavis est dû[[labor]].";

export const agents: Scenes = {
  approve: () => <Approve reversible />,
  "approve-hold": () => <Approve reversible={false} />,
  deny: () => <ApprovalCard title="Envoyer la relance" agent="Relances" effects={[]} onApprove={() => undefined} onDeny={() => tell("refusé")} />,
  "composer-late": () => <LateModes />,
  "composer-code": () => <AgentComposer sources={[{ id: "f", label: "facture.pdf", tokens: 100 }]} onSend={(message) => tell(message.text)} />,
  "composer-fails": () => <AgentComposer onSend={() => Promise.reject(new Error("hors ligne"))} />,
  "models-none": () => <ModelPicker label="Modèle" models={[]} value="" onChange={() => undefined} estimate={[1000, 500]} />,
  "plan-late": () => <Plan late />,
  plan: () => <Plan />,
  diff: () => <Diff />,
  "trace-orphan": () => (
    <TraceWaterfall
      spans={[
        { id: "a", name: "Racine", kind: "model", start: 0, end: 1000 },
        { id: "b", parentId: "absent", name: "Étape orpheline", kind: "tool", start: 100, end: 900 },
      ]}
    />
  ),
  citation: () => <StreamingCitation className="w-[600px] pt-10" text={ANSWER} sources={CODE} />,
  budget: () => (
    <RunBudget
      rule="L’agent s’arrête."
      onRaise={(id) => tell(id)}
      lines={[
        { id: "steps", label: "Étapes", used: 20, max: 20, format: String },
        { id: "cost", label: "Coût", used: 3, max: 5, projected: 7, format: (v) => `${v} €` },
      ]}
    />
  ),
  voice: () => (
    <VoiceComposer
      onSend={() => tell("envoyé")}
      transcribe={() => {
        tell("transcription");
        return new Promise((done) => setTimeout(() => done("bonjour"), 600));
      }}
    />
  ),
  inbox: () => <AgentInbox items={[]} onAnswer={() => undefined} />,
  log: () => <LogStream className="h-60" label="Journal" lines={[]} />,
};
