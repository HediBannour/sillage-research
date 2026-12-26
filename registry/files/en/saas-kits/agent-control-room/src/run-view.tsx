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
  /** False when the connection is cut: you read, you do not decide. */
  connected: boolean;
  engine: Engine;
}

/** An open task: what it asks, what it did, what it costs. */
export function RunView({ run, connected, engine }: RunViewProps) {
  const [tab, setTab] = useState<"trace" | "log">("trace");
  const [critical, setCritical] = useState(false);
  const [problem, setProblem] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const busy = useRef(false);
  const { id, halt, status, outcome, left } = run;

  /** The button pressed often leaves with the answer: the keyboard picks up at the title, not at the top of the page. */
  const backToTitle = () => keepFocus(() => title.current);
  /** Sends a request and waits for its answer. The screen changes when the engine says so, not before. */
  const ask = async (request: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setProblem("");
    await request().catch((error: unknown) => setProblem(error instanceof Error ? error.message : "The engine did not answer. Nothing has changed."));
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
            <button type="button" className={LINE} disabled={!connected} onClick={() => void ask(() => engine.stop(id))}>Stop</button>
          )}
        </header>

        {problem && <p role="alert" className="rounded-(--sr-radius-panel) bg-(--sr-bad-wash) px-5 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
        {status === "waiting" && halt?.kind === "approval" && (
          <fieldset disabled={!connected} className="min-w-0 disabled:opacity-60">
            <legend className="sr-only">Approval requested</legend>
            <ApprovalCard
              className="w-full"
              agent={run.agent}
              title={halt.title}
              effects={halt.effects}
              reversible={halt.reversible}
              onApprove={() => engine.resume(id).then(backToTitle)}
              onDeny={(reason) => engine.deny(id, reason).then(backToTitle)}
            />
            {!connected && <p className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">Approval will be possible as soon as the connection is back.</p>}
          </fieldset>
        )}
        {status === "failed" && halt?.kind === "failure" && (
          <div role="alert" className="rounded-(--sr-radius-panel) bg-(--sr-bad-wash) p-5 text-(length:--sr-text-sm)/[1.45]">
            <p className="font-medium text-(--sr-bad)">{halt.reason}</p>
            <p className="mt-1.5 max-w-prose text-(--sr-ink)">{halt.advice}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={LINE} disabled={!connected} onClick={() => void ask(() => engine.resume(id))}>Let the agent fix it</button>
              <button type="button" className={`${LINE} border-transparent!`} disabled={!connected} onClick={() => void ask(() => engine.stop(id))}>Go back</button>
            </div>
          </div>
        )}
        {outcome && <p className="max-w-prose rounded-(--sr-radius-panel) border border-(--sr-rule) p-5">{outcome}</p>}

        <div className="grid gap-3">
          <FluidSegmentedControl
            className="justify-self-start"
            size="sm"
            label="Detail"
            value={tab}
            onChange={setTab}
            options={[
              { value: "trace", label: "Trace" },
              { value: "log", label: "Journal" },
            ]}
          />
          {tab === "trace" ? (
            <TraceWaterfall spans={traceOf(run)} now={run.now} criticalPath={critical} onCriticalPathChange={setCritical} title="Steps" />
          ) : (
            <LogStream className="h-96" label={`Log, ${run.title}`} lines={logOf(run)} />
          )}
        </div>
      </div>

      <aside aria-label="Budget and memory" className="grid min-w-0 gap-10 md:max-xl:grid-cols-2">
        <section>
          <h3 className="mb-4 font-medium">Budget</h3>
          <RunBudget lines={budgetOf(run)} rule="At the first limit reached, the agent finishes the current step, then asks." onRaise={connected ? (limit) => void ask(() => engine.raise(id, limit as LimitId)) : undefined} />
        </section>
        <section>
          <h3 className="mb-4 font-medium">Memory</h3>
          <ContextWindowMeter
            parts={run.memory}
            budget={run.window}
            onRemove={connected ? (part) => void ask(() => engine.forget(id, part)) : undefined}
            onCompact={connected ? () => void ask(() => engine.compact(id)) : undefined}
          />
        </section>
        {status === "running" && left !== undefined && <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) md:max-xl:col-span-2">Step in progress, another {Math.ceil(left / 1000)} s of work planned.</p>}
      </aside>
    </div>
  );
}
