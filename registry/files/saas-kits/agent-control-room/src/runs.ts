import type { LogLine } from "@/components/sillage/agent-ui/log-stream";
import type { BudgetLine } from "@/components/sillage/agent-ui/run-budget";
import type { TraceSpan } from "@/components/sillage/agent-ui/trace-waterfall";
import type { LimitId, Run, RunStatus } from "./engine";

export const duration = (ms: number) => (ms < 60_000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60_000)} min ${String(Math.floor((ms % 60_000) / 1000)).padStart(2, "0")}`);
export const euro = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

const RANK: Record<RunStatus, number> = { waiting: 0, failed: 1, running: 2, queued: 3, done: 4, refused: 5, stopped: 6 };
/** Ce qui vous attend d'abord, puis ce qui a échoué, puis le reste. L'ordre d'arrivée départage. */
export const sortRuns = (runs: readonly Run[]) => [...runs].sort((a, b) => RANK[a.status] - RANK[b.status]);

/** Les étapes sous une même racine, la tâche : la trace se lit alors d'un seul tenant. */
export function traceOf({ id, title, status, now, spans }: Run): TraceSpan[] {
  if (now <= 0) return [];
  const live = status === "running" || status === "waiting";
  return [{ id, name: title, kind: "model", start: 0, end: live ? undefined : now }, ...spans.map((s) => ({ ...s, parentId: s.parentId ?? id }))];
}

/** Le journal se déduit des étapes : une ligne au départ, une à l'arrivée. */
export function logOf({ startedAt, spans }: Run): LogLine[] {
  return spans
    .flatMap((s) => {
      const who = s.kind === "human" ? "accord" : s.kind === "tool" ? "outil" : "modèle";
      const first = { id: `${s.id}-a`, at: s.start, level: "info" as const, text: `${who}  ${s.name}` };
      if (s.end === undefined) return [first];
      const failed = s.status === "error";
      return [first, { id: `${s.id}-b`, at: s.end, level: failed ? ("error" as const) : ("info" as const), text: failed ? `${s.name}\u00a0: ${s.detail ?? "échec"}` : `${s.name}, terminé en ${duration(s.end - s.start)}` }];
    })
    .sort((a, b) => a.at - b.at)
    .map(({ at, ...line }) => ({ ...line, time: new Date(startedAt + at).toLocaleTimeString("fr-FR") }));
}

const LIMITS: Record<LimitId, Pick<BudgetLine, "label" | "format">> = {
  cost: { label: "Coût", format: euro },
  time: { label: "Travail", format: (v) => `${Math.round(v)} s` },
  calls: { label: "Appels d’outils", format: (v) => String(Math.round(v)) },
};
export const budgetOf = (run: Run): BudgetLine[] => run.limits.map((limit) => ({ ...limit, ...LIMITS[limit.id] }));
