import type { ContextPart } from "@/components/sillage/agent-ui/context-window-meter";
import type { TraceSpan } from "@/components/sillage/agent-ui/trace-waterfall";

export type RunStatus = "queued" | "running" | "waiting" | "failed" | "done" | "refused" | "stopped";
/** What stops a task: an approval to give, or a breakdown. */
export type Halt =
  | { kind: "approval"; title: string; effects: { label: string; value: string }[]; reversible: boolean }
  | { kind: "failure"; reason: string; advice: string };
export type LimitId = "cost" | "time" | "calls";

/** A task as the screen shows it. Durations are in milliseconds, counted from its start. */
export interface Run {
  id: string;
  agent: string;
  title: string;
  status: RunStatus;
  /** Moment of the start. It dates the log. */
  startedAt: number;
  /** Time elapsed. */
  now: number;
  /** The steps that have started. Without `end`, the step is in progress. */
  spans: TraceSpan[];
  /** What stops it, as long as it is waiting or broken down. */
  halt?: Halt;
  /** How long it has been waiting for your approval. */
  waited?: number;
  /** What it produced, once finished, denied or stopped. */
  outcome?: string;
  /** Work still planned, if your engine knows it. */
  left?: number;
  /** The cost in euros, the time in seconds, the calls as a number. */
  limits: { id: LimitId; used: number; max: number; projected?: number }[];
  /** What the agent has in memory, and the size of its window, in tokens. */
  memory: ContextPart[];
  window: number;
}

export interface News {
  runs: readonly Run[];
  /** `opening` before the first answer, `lost` when the stream is cut: you read, you no longer decide. */
  link: "opening" | "open" | "lost";
}

/**
 * The door to your agent engine. The screen sends requests and shows what `read` gives back: it decides nothing.
 * A rejected promise shows with its message, and the request can be made again.
 */
export interface Engine {
  /** The last known state. The same object as long as nothing has changed. */
  read: () => News;
  /** Signals every change (SSE, WebSocket). Returns the function that stops following. */
  follow: (notify: () => void) => () => void;
  /** Starts a task, and returns its identifier. */
  start: (text: string) => Promise<string>;
  /** Approves what is asked, or lets the agent fix its breakdown. */
  resume: (run: string) => Promise<void>;
  /** Denies. The reason is empty if the person gives none. */
  deny: (run: string, reason: string) => Promise<void>;
  stop: (run: string) => Promise<void>;
  /** Raises a limit of the budget. */
  raise: (run: string, limit: LimitId) => Promise<void>;
  /** Removes a piece from the memory. */
  forget: (run: string, part: string) => Promise<void>;
  /** Summarizes the conversation to make room. */
  compact: (run: string) => Promise<void>;
}
