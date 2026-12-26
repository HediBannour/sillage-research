"use client";

import { useState } from "react";
import { LogStream } from "@/agent-ui/log-stream";
import type { Usage } from "./billing";
import { DocsPage } from "./docs-page";
import type { ApiKey } from "./keys";
import { KeysPage } from "./keys-page";
import type { Call, Platform } from "./platform";
import { callsOf, INCIDENT, KEYS, NO_USAGE, samplePlatform, USAGE, type Scene } from "./sample";
import { Button, Heading } from "./ui";
import { UsagePage } from "./usage-page";
import { useTraffic } from "./use-traffic";

const PAGES = { logs: "Journal", keys: "Clés", usage: "Usage et facture", docs: "Documentation" };
type PageId = keyof typeof PAGES;

export interface AppProps {
  /** Votre serveur. Sans lui, un serveur d'exemple. L'écran garde le premier reçu. */
  platform?: Platform;
  /** Ce que votre route a déjà chargé : les clés, l'usage du mois, les derniers appels et l'offre en cours. */
  initial?: { keys: ApiKey[]; usage: Usage; calls: Call[]; plan: string };
  /** Un incident en cours, écrit par vous. Sans lui, tout va bien. */
  incident?: { title: string; detail: string };
  /** La situation montrée avec les données d'exemple. */
  state?: Scene;
}

/** L'espace développeur d'une API d'expédition fictive, « Relais ». */
export function App({ state = "live", platform: given, incident = state === "incident" ? INCIDENT : undefined, initial: loaded }: AppProps) {
  const [platform] = useState(() => given ?? samplePlatform(state));
  const [initial] = useState(() => loaded ?? { keys: state === "empty" ? [] : KEYS, usage: state === "empty" ? NO_USAGE : USAGE, calls: callsOf(state), plan: "atelier" });
  const [keys, setKeys] = useState(initial.keys);
  const [page, setPage] = useState<PageId>(keys.length ? "logs" : "keys");
  // La clé en clair ne vit que dans la mémoire de cette page, jamais dans le stockage du navigateur.
  const [fresh, setFresh] = useState<{ id: string; secret: string } | null>(null);
  const { lines, billed, failing } = useTraffic(platform, initial.calls);
  const [plan, setPlan] = useState(initial.plan);
  const quiet = lines.length === 0;
  return (
    <div className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] bg-paper text-base text-ink lg:h-dvh lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1">
      <nav aria-label="Espace développeur" className="flex min-w-0 flex-col border-rule bg-side p-3 max-lg:border-b lg:border-e">
        <p className="px-3 pt-2 pb-4 font-medium tracking-tight max-lg:sr-only">Relais</p>
        <ul className="flex gap-1 overflow-x-auto lg:grid">
          {(Object.keys(PAGES) as PageId[]).map((id) => (
            <li key={id}>
              <button type="button" aria-current={page === id ? "page" : undefined} onClick={() => setPage(id)} className="min-h-10 w-full rounded-control px-3 text-start text-sm whitespace-nowrap text-ink-2 transition-colors duration-(--sr-dur-quick) hover:text-ink aria-[current=page]:bg-lift aria-[current=page]:text-ink">
                {PAGES[id]}
              </button>
            </li>
          ))}
        </ul>
        <p className={`mt-auto px-3 pb-2 text-sm max-lg:hidden ${incident ? "text-bad" : "text-ink-3"}`}>{incident ? "Incident en cours" : "Tous les services répondent"}</p>
      </nav>
      <main className="min-w-0 lg:overflow-y-auto">
        {incident && (
          <div role="status" className="bg-bad-wash px-5 py-3 text-sm sm:px-10">
            <span className="font-medium text-bad">{incident.title}</span> {incident.detail}
          </div>
        )}
        <div className="mx-auto max-w-[78rem] p-5 pb-24 sm:p-10">
          {page === "logs" && (
            <>
              <Heading title="Journal">
                {quiet ? "Vos appels s’affichent ici à la seconde où ils arrivent." : failing > 0 ? `${failing} % des derniers appels ont échoué de notre fait.` : "Aucun échec de notre fait dans les derniers appels."}
              </Heading>
              {quiet ? (
                <div className="rounded-panel border border-rule p-8 sm:p-12">
                  <h2 className="text-xl font-medium">Aucun appel reçu</h2>
                  <p className="mt-3 max-w-prose text-ink-2">Copiez un exemple de la documentation et lancez-le depuis votre terminal. Laissez cette page ouverte pour le voir arriver.</p>
                  <Button look="main" className="mt-6" onClick={() => setPage("docs")}>Ouvrir la documentation</Button>
                </div>
              ) : (
                <LogStream label="Appels reçus" lines={lines} className="h-[min(40rem,calc(100dvh-16rem))]" />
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
                // Une clé coupée ne se propose plus dans la documentation.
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
