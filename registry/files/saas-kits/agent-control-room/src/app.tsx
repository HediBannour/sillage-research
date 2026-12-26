"use client";

import { useState, useSyncExternalStore } from "react";
import { AgentComposer } from "@/components/sillage/agent-ui/agent-composer";
import type { Engine } from "./engine";
import { RunList } from "./run-list";
import { RunView } from "./run-view";
import { sortRuns } from "./runs";
import { sampleEngine, type Scene } from "./sample";

export interface AppProps {
  /** Votre moteur. Sans lui, des tâches d'exemple. Créez-le hors du composant : l'écran garde le premier reçu. */
  engine?: Engine;
  /** La situation montrée par le moteur d'exemple. */
  state?: Scene;
}

/** Salle de contrôle : ce qui vous attend, ce qui tourne, et pourquoi quelque chose a échoué. */
export function App({ engine: given, state = "live" }: AppProps) {
  const [engine] = useState(() => given ?? sampleEngine(state));
  const { runs, link } = useSyncExternalStore(engine.follow, engine.read, engine.read);
  const [selected, setSelected] = useState<string | null>(null);
  // La plus pressante est ouverte d'office, puis plus rien ne change sans un geste : l'ordre de la liste bouge, pas la lecture.
  if (selected === null && runs[0]) setSelected(sortRuns(runs)[0]?.id ?? null);
  // Sur un téléphone, on commence par la liste.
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
        <p role="status" className="bg-(--sr-warn-wash) px-5 py-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-warn)">Connexion perdue. Les tâches continuent côté serveur, l’écran montre leur dernier état connu.</p>
      )}
      {/* La liste et la tâche ouverte sont le contenu : sur un téléphone on ne voit que l’une des deux, elle doit rester dans `main`. */}
      <main className="grid min-h-0 flex-1 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <nav aria-label="Tâches" className={`flex min-h-0 flex-col border-e border-(--sr-rule) bg-(--sr-side) ${detail ? "max-lg:hidden" : ""}`}>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
            <h1 className="font-medium tracking-tight">Régie</h1>
            <button
              type="button"
              disabled={!connected}
              onClick={() => setAsked(true)}
              className="min-h-9 rounded-(--sr-radius-control) bg-(--sr-mark) px-3.5 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-on-mark) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-mark-hover) disabled:opacity-50"
            >
              Nouvelle tâche
            </button>
          </div>
          <p aria-live="polite" className="px-5 pb-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            {link === "opening" ? "Connexion au moteur…" : waiting === 0 ? "Personne ne vous attend." : waiting === 1 ? "Une tâche attend votre accord." : `${waiting} tâches attendent votre accord.`}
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
              Toutes les tâches
            </button>
          )}
          {writing ? (
            <div className="mx-auto grid min-h-full max-w-2xl content-center gap-6 p-5 sm:p-8">
              <h2 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{blank ? "Aucune tâche pour l’instant" : "Que faut-il faire\u00a0?"}</h2>
              <p className="max-w-prose text-(--sr-ink-2)">Décrivez le résultat attendu et ce qu’il ne faut pas toucher. L’agent demandera votre accord avant tout ce qui sort d’ici&nbsp;: envoi, paiement, suppression.</p>
              <AgentComposer onSend={(message) => engine.start(message.text).then(open)} placeholder="Relire les contrats qui expirent en janvier" />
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
