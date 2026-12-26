import { useRef, useState } from "react";
import { ApprovalCard } from "@/components/sillage/agent-ui/approval-card";
import { ContextWindowMeter } from "@/components/sillage/agent-ui/context-window-meter";
import { LogStream } from "@/components/sillage/agent-ui/log-stream";
import { RunBudget } from "@/components/sillage/agent-ui/run-budget";
import { TraceWaterfall } from "@/components/sillage/agent-ui/trace-waterfall";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { keepFocus } from "@/lib/sillage/keep-focus";
import type { Engine, LimitId, Run } from "./engine";
import { STATUS } from "./run-list";
import { budgetOf, logOf, traceOf } from "./runs";

const LINE = "min-h-10 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-4 text-(length:--sr-text-sm)/[1.45] font-medium transition-colors duration-(--sr-dur-quick) hover:border-(--sr-edge) hover:bg-(--sr-lift) disabled:opacity-50";

export interface RunViewProps {
  run: Run;
  /** Faux quand la connexion est coupée : on lit, on ne décide pas. */
  connected: boolean;
  engine: Engine;
}

/** Une tâche ouverte : ce qu'elle demande, ce qu'elle a fait, ce qu'elle coûte. */
export function RunView({ run, connected, engine }: RunViewProps) {
  const [tab, setTab] = useState<"trace" | "log">("trace");
  const [critical, setCritical] = useState(false);
  const [problem, setProblem] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const { id, halt, status, outcome, left } = run;

  /** Le bouton pressé part souvent avec la réponse : le clavier reprend au titre, pas en haut de la page. */
  const backToTitle = () => keepFocus(() => title.current);
  /** Envoie une demande et attend sa réponse. L'écran change quand le moteur le dit, pas avant. */
  const ask = async (request: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setProblem("");
    await request().catch((error: unknown) => setProblem(error instanceof Error ? error.message : "Le moteur n’a pas répondu. Rien n’a changé."));
    busy.current = false;
    backToTitle();
  };

  return (
    <div className="grid items-start gap-x-8 gap-y-10 p-5 sm:p-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="grid min-w-0 gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 ref={title} tabIndex={-1} className="text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight text-balance outline-none">{run.title}</h2>
            <p className="mt-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
              {run.agent}, <span className={STATUS[status].tone}>{STATUS[status].label}</span>
            </p>
          </div>
          {(status === "running" || status === "queued") && (
            <button type="button" className={LINE} disabled={!connected} onClick={() => void ask(() => engine.stop(id))}>Arrêter</button>
          )}
        </header>

        {problem && <p role="alert" className="rounded-(--sr-radius-panel) bg-(--sr-bad-wash) px-5 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
        {status === "waiting" && halt?.kind === "approval" && (
          <fieldset disabled={!connected} className="min-w-0 disabled:opacity-60">
            <legend className="sr-only">Accord demandé</legend>
            <ApprovalCard
              className="w-full"
              agent={run.agent}
              title={halt.title}
              effects={halt.effects}
              reversible={halt.reversible}
              onApprove={() => engine.resume(id).then(backToTitle)}
              onDeny={(reason) => engine.deny(id, reason).then(backToTitle)}
            />
            {!connected && <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">L’accord sera possible dès le retour de la connexion.</p>}
          </fieldset>
        )}
        {status === "failed" && halt?.kind === "failure" && (
          <div role="alert" className="rounded-(--sr-radius-panel) bg-(--sr-bad-wash) p-5 text-(length:--sr-text-sm)/[1.45]">
            <p className="font-medium text-(--sr-bad)">{halt.reason}</p>
            <p className="mt-1.5 max-w-prose text-(--sr-ink)">{halt.advice}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={LINE} disabled={!connected} onClick={() => void ask(() => engine.resume(id))}>Laisser l’agent corriger</button>
              <button type="button" className={`${LINE} border-transparent!`} disabled={!connected} onClick={() => void ask(() => engine.stop(id))}>Revenir en arrière</button>
            </div>
          </div>
        )}
        {outcome && <p className="max-w-prose rounded-(--sr-radius-panel) border border-(--sr-rule) p-5">{outcome}</p>}

        <div className="grid gap-3">
          <FluidSegmentedControl
            className="justify-self-start"
            size="sm"
            label="Détail"
            value={tab}
            onChange={setTab}
            options={[
              { value: "trace", label: "Trace" },
              { value: "log", label: "Journal" },
            ]}
          />
          {tab === "trace" ? (
            <TraceWaterfall spans={traceOf(run)} now={run.now} criticalPath={critical} onCriticalPathChange={setCritical} title="Déroulé" />
          ) : (
            <LogStream className="h-96" label={`Journal, ${run.title}`} lines={logOf(run)} />
          )}
        </div>
      </div>

      <aside aria-label="Budget et mémoire" className="grid min-w-0 gap-10 md:max-xl:grid-cols-2">
        <section>
          <h3 className="mb-4 font-medium">Budget</h3>
          <RunBudget lines={budgetOf(run)} rule="À la première limite atteinte, l’agent finit l’étape en cours, puis demande." onRaise={connected ? (limit) => void ask(() => engine.raise(id, limit as LimitId)) : undefined} />
        </section>
        <section>
          <h3 className="mb-4 font-medium">Mémoire</h3>
          <ContextWindowMeter
            parts={run.memory}
            budget={run.window}
            onRemove={connected ? (part) => void ask(() => engine.forget(id, part)) : undefined}
            onCompact={connected ? () => void ask(() => engine.compact(id)) : undefined}
          />
        </section>
        {status === "running" && left !== undefined && <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) md:max-xl:col-span-2">Étape en cours, encore {Math.ceil(left / 1000)} s de travail prévues.</p>}
      </aside>
    </div>
  );
}
