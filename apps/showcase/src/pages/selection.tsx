import { Suspense, use, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { catalog, origin, type PieceSet } from "~/lib/catalog";
import { useBrand } from "~/lib/brand";
import { installOf, loadChosen, selectionPrompt, type Chosen } from "~/lib/copy";
import { BASE } from "~/lib/lang";
import { pieces } from "~/lib/pieces";
import { addPicks, clearPicks, pieceOf, togglePick, usePicks } from "~/lib/selection";
import { tongue } from "~/lib/tongue";
import { useView } from "~/lib/view";
import { Button } from "~/ui/button";
import { CopyButton } from "~/ui/code";
import { Switch, TongueField } from "~/ui/fields";
import { ItemLink } from "~/ui/link";
import { Waiting } from "~/ui/waiting";

const LINK = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

/** Plusieurs pièces, un seul prompt : ce qu'on a gardé en parcourant le catalogue, ou un ensemble déjà composé. */
export function SelectionPage() {
  // Un lien partagé ajoute ses pièces à celles que la personne avait déjà, sans rien effacer.
  const shared = new URLSearchParams(useSearch()).get("p");
  useEffect(() => {
    if (shared === null) return;
    addPicks(shared.split(","));
    history.replaceState(history.state, "", location.pathname);
  }, [shared]);
  const picks = usePicks();
  // Lue ici pour que chaque commande d'installation suive la langue choisie.
  tongue.use();
  // Les fiches d'une pièce ajoutée se chargent derrière : l'écran garde l'état d'avant plutôt que de clignoter.
  const settled = useDeferredValue(picks);
  const chosen = useMemo(() => loadChosen(settled), [settled]);
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      {picks.length === 0 ? (
        <header>
          <h1 className="title text-3xl">Votre sélection</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Le plus de chaque carte garde une pièce ici, avec ses réglages. Un seul prompt les emporte toutes.</p>
        </header>
      ) : (
        <Suspense fallback={<Waiting />}>
          <Board chosen={chosen} />
        </Suspense>
      )}
      <section aria-labelledby="sets-title" className="mt-28">
        <h2 id="sets-title" className="title text-2xl">Ensembles prêts</h2>
        <p className="mt-3 max-w-prose text-ink-2">Des pièces faites pour tenir sur un même écran.</p>
        <ul className="mt-8 grid gap-x-12 md:grid-cols-2 xl:grid-cols-3">
          {catalog.sets.map((set) => <Ensemble key={set.name} set={set} missing={set.pieces.filter((name) => !picks.some((p) => p.name === name)).length} />)}
        </ul>
      </section>
    </div>
  );
}

/** Ce que la personne a changé, en toutes lettres. */
function changesOf({ demo, values }: Chosen): string {
  return Object.entries(demo.controls)
    .filter(([key, control]) => values[key] !== control.value)
    .map(([key, control]) => {
      const value = values[key];
      return typeof value === "boolean" ? `${control.label}\u00a0: ${value ? "oui" : "non"}` : `${control.label}\u00a0: ${typeof value === "number" ? value.toLocaleString("fr-FR") : value}${control.kind === "range" && control.unit ? `\u00a0${control.unit}` : ""}`;
    })
    .join(", ");
}

function Board({ chosen }: { chosen: Promise<Chosen[]> }) {
  const list = use(chosen);
  const { mode } = useView();
  // Lues ici pour que le prompt suive la marque et la langue pendant qu'on les choisit.
  useBrand();
  tongue.use();
  const [goal, setGoal] = useState("");
  const [joined, setJoined] = useState(true);
  const prompt = selectionPrompt(list, { goal, joined, mode });
  const names = list.map(({ item }) => item.name);
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h1 className="title text-3xl">Votre sélection</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Un seul prompt pour {list.length > 1 ? `ces ${list.length} pièces, à leurs réglages` : "cette pièce, à ses réglages"}. Elles vous attendent ici d’une visite à l’autre, sur cet appareil.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton look="primary" text={prompt} label="Copy Prompt" />
          <CopyButton text={installOf(...names)} label="Copy Install" />
        </div>
      </header>
      <div className="mt-12 grid items-start gap-x-12 gap-y-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <label htmlFor="goal" className="font-medium">Ce que vous construisez</label>
          <textarea
            id="goal"
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Une page où le support valide les remboursements proposés par un agent."
            aria-describedby="goal-hint"
            className="mt-2 block w-full resize-y rounded-control border border-edge bg-card px-3.5 py-2.5 text-base text-ink outline-mark placeholder:text-ink-3 focus-visible:outline-2"
          />
          <p id="goal-hint" className="mt-2 text-sm text-ink-2">Facultatif. Une phrase suffit&nbsp;: elle ouvre le prompt.</p>
          <div className="mt-10 flex min-h-10 items-center justify-between gap-4">
            <h2 className="font-medium">{list.length} {list.length > 1 ? "pièces" : "pièce"}</h2>
            <span className="-me-3 flex">
              <CopyButton look="quiet" text={`${origin}${BASE}/selection?p=${names.join(",")}`} label="Copier le lien" className="px-3!" />
              <Button look="quiet" className="px-3!" onClick={clearPicks}>Tout retirer</Button>
            </span>
          </div>
          <ul className="border-t border-rule">
            {list.map((one) => {
              const piece = pieceOf(one.item.name);
              const changes = changesOf(one);
              return piece && (
                <li key={piece.name} className="flex items-start gap-4 border-b border-rule py-4">
                  <div className="min-w-0 flex-1">
                    <ItemLink href={piece.href} className={`font-medium ${LINK}`}>{piece.title}</ItemLink>
                    <p className="mt-1 text-sm text-ink-2">{piece.line}</p>
                    {changes && <p className="mt-1 text-sm text-ink-3">{changes}</p>}
                  </div>
                  <button type="button" aria-label={`Retirer ${piece.title}`} onClick={() => togglePick(piece.name)} className="press -me-2 grid size-9 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-lift hover:text-ink pointer-coarse:size-11">
                    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <section aria-label="Prompt" className="overflow-hidden rounded-panel border border-rule bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-rule px-5 py-1.5">
            <p className="text-sm text-ink-2 tabular-nums">Prompt, {Math.max(1, Math.round(prompt.length / 1024)).toLocaleString("fr-FR")}&nbsp;Ko</p>
            <Switch label="Joindre le code des pièces" checked={joined} onChange={setJoined} />
          </div>
          {list.some(({ item }) => item.kind === "components" && item.english.length > 0) && <TongueField className="border-b border-rule px-5 py-1.5" />}
          <pre tabIndex={0} role="region" aria-label="Prompt pour l’agent" className="max-h-[44rem] overflow-auto p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2 -outline-offset-2">{prompt}</pre>
          <p className="border-t border-rule px-5 py-3 text-sm text-ink-2">{joined ? "Le code part avec\u00a0: tout agent peut s’en servir, même sans accès à Internet." : "L’agent installe les pièces lui-même, avec la commande."}</p>
        </section>
      </div>
    </>
  );
}

const TITLES = new Map(pieces.map((p) => [p.name, p]));

function Ensemble({ set, missing }: { set: PieceSet; missing: number }) {
  return (
    <li className="flex flex-col border-t border-rule py-6">
      <h3 className="font-medium">{set.title}</h3>
      <p className="mt-1 text-sm text-ink-2">{set.line}</p>
      <p className="mt-4 mb-5 text-sm leading-relaxed">
        {set.pieces.map((name, i) => {
          const piece = TITLES.get(name);
          return piece && <span key={name}>{i > 0 && ", "}<ItemLink href={piece.href} className={LINK}>{piece.title}</ItemLink></span>;
        })}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button disabled={missing === 0} onClick={() => addPicks(set.pieces)}>{missing === 0 ? "Dans la sélection" : `Ajouter ${missing === set.pieces.length ? "ces" : "les"} ${missing} ${missing === set.pieces.length ? "" : missing > 1 ? "autres " : "autre "}${missing > 1 ? "pièces" : "pièce"}`}</Button>
        <CopyButton look="quiet" text={installOf(`set-${set.name}`)} label="Copy Install" name={`Copy Install\u00a0: ${set.title.toLowerCase()}`} />
      </div>
    </li>
  );
}
