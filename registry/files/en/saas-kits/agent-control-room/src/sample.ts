import type { Engine, Halt, LimitId, News, Run, RunStatus } from "./engine";

/**
 * A sample engine: tasks written in advance, played at real speed.
 * Delete it once yours is connected: no file other than `app.tsx` uses it.
 */
export type Scene = "live" | "empty" | "offline";

/** A step, dated in milliseconds of work since the beginning of the task. */
interface Step {
  id: string;
  parentId?: string;
  name: string;
  kind: "model" | "tool";
  start: number;
  end: number;
  detail?: string;
}
interface Script {
  id: string;
  agent: string;
  title: string;
  steps: Step[];
  /** `refused`: what is read after a refusal. `step`: the step that broke down. */
  halt?: Halt & { refused?: string; step?: string };
  /** What happens once the approval is given, or the breakdown fixed. Dated from the stop. */
  after?: Step[];
  result: string;
  /** In euros, per second of work. */
  rate: number;
  /** Tokens already used at the start. */
  memory: { rules: number; tools: number; files: number; talk: number };
}
/** A task being played. */
export interface Play {
  script: Script;
  /** Working time, in milliseconds. Negative: the task is queued. */
  clock: number;
  /** Time spent waiting for someone. */
  waited: number;
  resumed?: boolean;
  refused?: boolean;
  stopped?: boolean;
  dropped?: string[];
  compacted?: boolean;
  raised?: Partial<Record<LimitId, number>>;
}

const lastEnd = (steps: readonly Step[]) => Math.max(0, ...steps.map((s) => s.end));
/** Moment when the task stops by itself the first time. */
export const haltAt = (script: Script) => lastEnd(script.steps);
export const totalOf = (script: Script) => haltAt(script) + lastEnd(script.after ?? []);
const limitOf = ({ script, resumed }: Play) => (resumed || !script.halt ? totalOf(script) : haltAt(script));

export function statusOf(play: Play): RunStatus {
  const { script, clock } = play;
  if (play.stopped) return "stopped";
  if (play.refused) return "refused";
  if (clock < 0) return "queued";
  if (script.halt && !play.resumed && clock >= haltAt(script)) return script.halt.kind === "approval" ? "waiting" : "failed";
  return clock >= totalOf(script) ? "done" : "running";
}

/** Moves a task forward. The one that waits does not advance: it is its wait that grows. */
export function advance(play: Play, ms: number): Play {
  const status = statusOf(play);
  if (status === "waiting") return { ...play, waited: play.waited + ms };
  return status === "running" || status === "queued" ? { ...play, clock: Math.min(limitOf(play), play.clock + ms) } : play;
}

const WINDOW = 200_000;
/** Start of the sample tasks. A written time, not the clock's: the server and the browser then show the same log. */
const STARTED_AT = new Date(2026, 11, 22, 9, 12).getTime();

/** What the screen sees of a task. A step still to come is not in it: a real engine does not know it either. */
export function viewOf(play: Play): Run {
  const { script, clock, waited, raised = {} } = play;
  const { id, agent, title, halt, after = [], rate, memory } = script;
  const status = statusOf(play);
  const at = haltAt(script);
  const now = Math.max(0, clock + waited);
  const live = status === "running" || status === "waiting";
  const show = (step: Step, shift: number): Run["spans"] => {
    const [start, end] = [step.start + shift, step.end + shift];
    return start > now ? [] : [{ ...step, start, end: end > now ? (live ? undefined : now) : end, status: halt?.step === step.id ? "error" : "ok" }];
  };
  const spans = clock <= 0 ? [] : script.steps.flatMap((s) => show(s, 0));
  if (halt?.kind === "approval" && clock >= at)
    spans.push({ id: `${id}-you`, name: "Your approval", kind: "human", start: at, end: status === "waiting" ? undefined : at + waited, detail: "The time spent waiting for you. The agent billed nothing during that time." });
  if (play.resumed) spans.push(...after.flatMap((s) => show(s, at + waited)));
  const worked = Math.max(0, clock);
  const total = totalOf(script);
  const ends: Partial<Record<RunStatus, string>> = { done: script.result, refused: halt?.refused, stopped: "Stopped at your request. The work already done is kept in the trace." };
  const calls = [...script.steps, ...after.map((s) => ({ ...s, start: s.start + at }))].filter((s) => s.kind === "tool");
  return {
    id,
    agent,
    title,
    status,
    startedAt: STARTED_AT,
    now,
    spans,
    halt: status === "waiting" || status === "failed" ? halt : undefined,
    waited: status === "waiting" ? waited : undefined,
    outcome: ends[status],
    left: status === "running" ? limitOf(play) - clock : undefined,
    limits: [
      { id: "cost", used: (worked / 1000) * rate, projected: (total / 1000) * rate, max: raised.cost ?? 0.8 },
      { id: "time", used: worked / 1000, projected: total / 1000, max: raised.time ?? 60 },
      { id: "calls", used: calls.filter((s) => s.start < worked).length, projected: calls.length, max: raised.calls ?? 12 },
    ],
    memory: [
      { id: "rules", label: "Instructions", tokens: memory.rules },
      { id: "tools", label: "Tools", tokens: memory.tools },
      { id: "files", label: "Files read", tokens: memory.files, removable: true },
      { id: "talk", label: "Conversation", tokens: play.compacted ? 5_400 : memory.talk + Math.round(worked * 0.9) },
    ].filter((p) => p.tokens > 0 && !play.dropped?.includes(p.id)),
    window: WINDOW,
  };
}

const TICK = 200;
export function sampleEngine(scene: Scene = "live"): Engine {
  const link = scene === "offline" ? "lost" : "open";
  let plays = scene === "empty" ? [] : PLAYS;
  let news: News = { runs: plays.map(viewOf), link };
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const set = (next: Play[]) => {
    plays = next;
    news = { runs: plays.map(viewOf), link };
    for (const notify of listeners) notify();
  };
  const change = async (id: string, next: (play: Play) => Partial<Play>) => {
    if (link === "lost") throw new Error("Connection lost. Nothing was sent.");
    set(plays.map((p) => (p.script.id === id ? { ...p, ...next(p) } : p)));
  };
  return {
    read: () => news,
    follow(notify) {
      listeners.add(notify);
      if (link === "open") timer ??= setInterval(() => document.hidden || set(plays.map((p) => advance(p, TICK))), TICK);
      return () => {
        listeners.delete(notify);
        if (listeners.size) return;
        clearInterval(timer);
        timer = undefined;
      };
    },
    async start(text) {
      const play = playOf(text, plays.length + 1);
      set([play, ...plays]);
      return play.script.id;
    },
    resume: (id) => change(id, () => ({ resumed: true })),
    deny: (id) => change(id, () => ({ refused: true })),
    stop: (id) => change(id, () => ({ stopped: true })),
    raise: (id, limit) => change(id, (p) => ({ raised: { ...p.raised, [limit]: (viewOf(p).limits.find((l) => l.id === limit)?.projected ?? 1) * 1.25 } })),
    forget: (id, part) => change(id, (p) => ({ dropped: [...(p.dropped ?? []), part] })),
    compact: (id) => change(id, () => ({ compacted: true })),
  };
}

const step = (id: string, kind: Step["kind"], name: string, start: number, end: number, detail?: string, parentId?: string): Step => ({ id, kind, name, start, end, detail, parentId });
const memory = (rules: number, tools: number, files: number, talk: number) => ({ rules, tools, files, talk });

const PAYMENTS: Script = {
  id: "payments",
  agent: "Accounting",
  title: "Reconcile the December payments",
  rate: 0.021,
  memory: memory(6_200, 14_800, 38_400, 21_000),
  steps: [
    step("p1", "model", "Plan", 0, 1_700, "Compares the statement with the open invoices, then isolates the late ones."),
    step("p2", "tool", "Bank statement", 1_750, 4_200, "bank.statement: 212 entries from December 1 to 21."),
    step("p3", "tool", "Open invoices", 1_760, 3_100, "invoices.search: 47 invoices."),
    step("p4", "model", "Reconciliation", 4_250, 11_900, "44 invoices reconciled. Three have been overdue for more than thirty days."),
    step("p5", "tool", "Reading the exchanges", 7_400, 9_600, "mail.search: no answer from the three customers since the last reminder.", "p4"),
    step("p6", "model", "Writing the reminders", 11_950, 15_200),
  ],
  halt: {
    kind: "approval",
    title: "Send three payment reminders",
    reversible: false,
    refused: "Reminders set aside. The drafts stay in the mailbox.",
    effects: [
      { label: "To", value: "Quayside Press, The Courtyard, The Glasshouse" },
      { label: "Amount", value: "€4,372.50 in all" },
      { label: "Tone", value: "Second reminder, without a penalty" },
    ],
  },
  after: [step("p7", "tool", "Sending", 100, 1_900, "mail.send: three messages sent."), step("p8", "tool", "Note in the ledger", 1_950, 3_100, "ledger.annotate: three lines.")],
  result: "44 invoices out of 47 reconciled. Three reminders sent for €4,372.50.",
};

const RELEASE: Script = {
  id: "dependencies",
  agent: "Code maintenance",
  title: "Update the date library",
  rate: 0.021,
  memory: memory(9_100, 21_300, 52_000, 33_000),
  steps: [
    step("d1", "model", "Reading the changelog", 0, 4_600, "Two changes of behavior spotted, including the rounding of half days."),
    step("d2", "tool", "Installation", 4_700, 9_100, "pnpm up: one dependency changed."),
    step("d3", "model", "Adapting the code", 9_200, 19_400, "Four files modified."),
    step("d4", "tool", "Test suite", 19_500, 27_800, "2 tests fail in refunds.test.ts, the rounding has changed."),
  ],
  halt: {
    kind: "failure",
    step: "d4",
    reason: "Two tests fail in refunds.test.ts",
    advice: "The rounding of half days has changed in the new version. The agent can fix the calculation, or you can go back to the previous version.",
  },
  after: [step("d5", "model", "Fixing the rounding", 100, 5_200, "Explicit rounding up to the next day."), step("d6", "tool", "Test suite, second run", 5_300, 12_600, "318 tests pass.")],
  result: "Library up to date, 318 tests pass. The merge request is waiting for your review.",
};

const TICKETS: Script = {
  id: "tickets",
  agent: "Support",
  title: "Sort the messages of the night",
  rate: 0.012,
  memory: memory(4_800, 9_600, 17_500, 12_000),
  steps: [
    step("t1", "tool", "New messages", 0, 1_300, "inbox.list: 38 messages."),
    step("t2", "model", "Sorting", 1_400, 24_000, "By subject, then by urgency."),
    step("t3", "tool", "Orders mentioned", 6_000, 9_800, "orders.batch: 21 orders read in one query.", "t2"),
    step("t4", "tool", "Carrier tracking", 10_200, 15_900, "carrier.track: 9 parcels, 4 of them delayed by snow.", "t2"),
    step("t5", "model", "Draft replies", 24_100, 46_000),
  ],
  result: "38 messages sorted, 31 drafts ready. Four delayed parcels are flagged at the top.",
};

const INTERVIEWS: Script = {
  id: "interviews",
  agent: "Search",
  title: "Summarize six user interviews",
  rate: 0.018,
  memory: memory(3_900, 6_100, 71_000, 9_000),
  steps: [
    step("e1", "tool", "Transcriptions", 0, 2_100, "files.read: six files, 41,000 words."),
    step("e2", "model", "Cross reading", 2_200, 18_700),
    step("e3", "model", "Summary", 18_800, 26_000, "Three findings, each with the quotes that support it."),
  ],
  result: "Three findings, eleven quotes. The clearest one: nobody finds the export.",
};

const TRANSLATION: Script = {
  id: "translation",
  agent: "Translation",
  title: "Translate the pricing page into Italian",
  rate: 0.009,
  memory: memory(5_200, 3_000, 8_400, 1_000),
  steps: [step("i1", "tool", "Source page", 0, 900), step("i2", "model", "Translation", 1_000, 9_500, "Formal address, as on the French site."), step("i3", "model", "Review of the amounts", 9_600, 13_000)],
  result: "Page translated. The amounts and the units have been reviewed.",
};

export const PLAYS: Play[] = [
  { script: PAYMENTS, clock: 15_200, waited: 8_000 },
  { script: TICKETS, clock: 12_400, waited: 0 },
  { script: RELEASE, clock: 27_800, waited: 0 },
  { script: TRANSLATION, clock: -9_000, waited: 0 },
  { script: INTERVIEWS, clock: 26_000, waited: 0 },
];

/** A task given from the screen. */
function playOf(title: string, count: number): Play {
  return {
    clock: -1_500,
    waited: 0,
    script: {
      id: `task-${count}`,
      agent: "Generalist",
      title,
      rate: 0.015,
      memory: memory(4_000, 8_200, 0, 1_200),
      steps: [step(`n${count}-1`, "model", "Plan", 0, 2_400), step(`n${count}-2`, "tool", "Search in the documents", 2_500, 6_100), step(`n${count}-3`, "model", "Answer", 6_200, 12_000)],
      result: "Sample task finished. Connect your engine to get a real result.",
    },
  };
}
