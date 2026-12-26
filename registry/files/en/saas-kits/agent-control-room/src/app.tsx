"use client";

import { useState, useSyncExternalStore } from "react";
import { AgentComposer } from "@/components/sillage/agent-ui/agent-composer";
import type { Engine } from "./engine";
import { RunList } from "./run-list";
import { RunView } from "./run-view";
import { sortRuns } from "./runs";
import { sampleEngine, type Scene } from "./sample";

export interface AppProps {
  /** Your engine. Without it, sample tasks. Create it outside the component: the screen keeps the first one it receives. */
  engine?: Engine;
  /** The situation shown by the sample engine. */
  state?: Scene;
}

/** Control room: what is waiting for you, what is running, and why something failed. */
export function App({ engine: given, state = "live" }: AppProps) {
  const [engine] = useState(() => given ?? sampleEngine(state));
  const { runs, link } = useSyncExternalStore(engine.follow, engine.read, engine.read);
  const [selected, setSelected] = useState<string | null>(null);
  // The most pressing task opens by default, then nothing changes without a gesture: the order of the list moves, not what you are reading.
  if (selected === null && runs[0]) setSelected(sortRuns(runs)[0]?.id ?? null);
  // On a phone, you start with the list.
  const [reading, setReading] = useState(false);
  const [asked, setAsked] = useState(false);
  const connected = link === "open";
  const blank = connected && runs.length === 0;
  const writing = asked || blank;
  const detail = reading || writing;
  const shown = writing ? undefined : runs.find((r) => r.id === selected);
  const waiting = runs.filter((r) => r.status === "waiting").length;

  const open = (id: string) => {
    setSelected(id);
    setReading(true);
    setAsked(false);
  };

  return (
    <div className="flex h-dvh flex-col bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink)">
      {link === "lost" && (
        <p role="status" className="bg-(--sr-warn-wash) px-5 py-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-warn)">Connection lost. The tasks carry on on the server, the screen shows their last known state.</p>
      )}
      {/* The list and the open task are the content: on a phone only one of them can be seen, and it must stay inside `main`. */}
      <main className="grid min-h-0 flex-1 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <nav aria-label="Tasks" className={`flex min-h-0 flex-col border-e border-(--sr-rule) bg-(--sr-side) ${detail ? "max-lg:hidden" : ""}`}>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h1 className="font-medium tracking-tight">Control</h1>
            <button
              type="button"
              disabled={!connected}
              onClick={() => setAsked(true)}
              className="min-h-9 rounded-(--sr-radius-control) bg-(--sr-mark) px-3.5 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-on-mark) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-mark-hover) disabled:opacity-50"
            >
              New task
            </button>
          </div>
          <p aria-live="polite" className="px-5 pb-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            {link === "opening" ? "Connecting to the engine…" : waiting === 0 ? "No one is waiting for you." : waiting === 1 ? "One task is waiting for your approval." : `${waiting} tasks are waiting for your approval.`}
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <RunList runs={runs} selected={shown?.id ?? null} onSelect={open} />
          </div>
        </nav>
        <div className={`min-h-0 min-w-0 overflow-y-auto ${detail ? "" : "max-lg:hidden"}`}>
          {detail && !blank && (
            <button
              type="button"
              onClick={() => {
                setReading(false);
                setAsked(false);
              }}
              className="mx-3 mt-3 min-h-11 px-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) hover:text-(--sr-ink) lg:hidden"
            >
              All tasks
            </button>
          )}
          {writing ? (
            <div className="mx-auto grid min-h-full max-w-2xl content-center gap-6 p-5 sm:p-8">
              <h2 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{blank ? "No task yet" : "What needs to be done?"}</h2>
              <p className="max-w-prose text-(--sr-ink-2)">Describe the expected result and what must not be touched. The agent will ask for your approval before anything that leaves here: sending, paying, deleting.</p>
              <AgentComposer onSend={(message) => engine.start(message.text).then(open)} placeholder="Reread the contracts that expire in January" />
            </div>
          ) : (
            shown && <RunView key={shown.id} run={shown} connected={connected} engine={engine} />
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
