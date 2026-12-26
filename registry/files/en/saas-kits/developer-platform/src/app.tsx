"use client";

import { useState } from "react";
import { LogStream } from "@/components/sillage/agent-ui/log-stream";
import type { Usage } from "./billing";
import { DocsPage } from "./docs-page";
import type { ApiKey } from "./keys";
import { KeysPage } from "./keys-page";
import type { Call, Platform } from "./platform";
import { callsOf, INCIDENT, KEYS, NO_USAGE, samplePlatform, USAGE, type Scene } from "./sample";
import { Button, Heading } from "./ui";
import { UsagePage } from "./usage-page";
import { useTraffic } from "./use-traffic";

const PAGES = { logs: "Journal", keys: "Keys", usage: "Usage and billing", docs: "Documentation" };
type PageId = keyof typeof PAGES;

export interface AppProps {
  /** Your server. Without it, a sample server. The screen keeps the first one it receives. */
  platform?: Platform;
  /** What your route has already loaded: the keys, the usage of the month, the latest calls and the current plan. */
  initial?: { keys: ApiKey[]; usage: Usage; calls: Call[]; plan: string };
  /** An ongoing incident, written by you. Without it, all is well. */
  incident?: { title: string; detail: string };
  /** The situation shown with the sample data. */
  state?: Scene;
}

/** The developer area of a fictional shipping API, “Relais”. */
export function App({ state = "live", platform: given, incident = state === "incident" ? INCIDENT : undefined, initial: loaded }: AppProps) {
  const [platform] = useState(() => given ?? samplePlatform(state));
  const [initial] = useState(() => loaded ?? { keys: state === "empty" ? [] : KEYS, usage: state === "empty" ? NO_USAGE : USAGE, calls: callsOf(state), plan: "workshop" });
  const [keys, setKeys] = useState(initial.keys);
  const [page, setPage] = useState<PageId>(keys.length ? "logs" : "keys");
  // The key in clear text lives only in the memory of this page, never in the browser's storage.
  const [fresh, setFresh] = useState<{ id: string; secret: string } | null>(null);
  const { lines, billed, failing } = useTraffic(platform, initial.calls);
  const [plan, setPlan] = useState(initial.plan);
  const quiet = lines.length === 0;
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink) lg:h-dvh lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1">
      <nav aria-label="Developer area" className="flex min-w-0 flex-col border-(--sr-rule) bg-(--sr-side) p-3 max-lg:border-b lg:border-e">
        <p className="px-3 pt-2 pb-4 font-medium tracking-tight max-lg:sr-only">Relais</p>
        <ul className="flex gap-1 overflow-x-auto lg:grid">
          {(Object.keys(PAGES) as PageId[]).map((id) => (
            <li key={id}>
              <button type="button" aria-current={page === id ? "page" : undefined} onClick={() => setPage(id)} className="min-h-10 w-full rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] whitespace-nowrap text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-[current=page]:bg-(--sr-lift) aria-[current=page]:text-(--sr-ink)">
                {PAGES[id]}
              </button>
            </li>
          ))}
        </ul>
        <p className={`mt-auto px-3 pb-2 text-(length:--sr-text-sm)/[1.45] max-lg:hidden ${incident ? "text-(--sr-bad)" : "text-(--sr-ink-3)"}`}>{incident ? "Incident in progress" : "All services are responding"}</p>
      </nav>
      <main className="min-w-0 lg:overflow-y-auto">
        {incident && (
          <div role="status" className="bg-(--sr-bad-wash) px-5 py-3 text-(length:--sr-text-sm)/[1.45] sm:px-10">
            <span className="font-medium text-(--sr-bad)">{incident.title}</span> {incident.detail}
          </div>
        )}
        <div className="mx-auto max-w-[78rem] p-5 pb-24 sm:p-10">
          {page === "logs" && (
            <>
              <Heading title="Journal">
                {quiet ? "Your calls show here the second they arrive." : failing > 0 ? `${failing}% of the latest calls failed because of us.` : "No failure on our side in the latest calls."}
              </Heading>
              {quiet ? (
                <div className="rounded-(--sr-radius-panel) border border-(--sr-rule) p-8 sm:p-12">
                  <h2 className="text-(length:--sr-text-xl)/[1.2] font-medium">No call received</h2>
                  <p className="mt-3 max-w-prose text-(--sr-ink-2)">Copy an example from the documentation and run it from your terminal. Leave this page open to see it arrive.</p>
                  <Button look="main" className="mt-6" onClick={() => setPage("docs")}>Open the documentation</Button>
                </div>
              ) : (
                <LogStream label="Calls received" lines={lines} className="h-[min(40rem,calc(100dvh-16rem))]" />
              )}
            </>
          )}
          {page === "keys" && (
            <KeysPage
              keys={keys}
              platform={platform}
              onCreated={(key, secret) => {
                setKeys((all) => [key, ...all]);
                setFresh({ id: key.id, secret });
              }}
              onRevoked={(id) => {
                setKeys((all) => all.filter((k) => k.id !== id));
                // A revoked key is no longer offered in the documentation.
                setFresh((now) => (now?.id === id ? null : now));
              }}
            />
          )}
          {page === "usage" && <UsagePage usage={initial.usage} billed={billed} plan={plan} onPlan={(id) => platform.choosePlan(id).then(() => setPlan(id))} />}
          {page === "docs" && <DocsPage secret={fresh?.secret ?? null} onNeedKey={() => setPage("keys")} />}
        </div>
      </main>
    </div>
  );
}

export default App;
