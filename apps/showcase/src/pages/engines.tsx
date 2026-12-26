import { Link, useSearch } from "wouter";
import { catalog, type EngineEntry } from "~/lib/catalog";
import { answers, engines, free } from "~/lib/engines";
import { renderOf } from "~/lib/lang";
import { monthOf, weightOf } from "~/lib/recipes";
import { Clip } from "~/ui/clip";
import { Marked } from "~/ui/code";
import { ItemLink } from "~/ui/link";
import { Switch } from "~/ui/fields";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";
const NEEDS = Object.entries(catalog.engineNeeds);

/** L'adresse garde la question posée : on peut l'envoyer à quelqu'un. */
function ask(change: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(location.search);
  change(params);
  history.replaceState(history.state, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
}

export function EnginesPage() {
  const { label, line } = catalog.categories.engines;
  const params = new URLSearchParams(useSearch());
  const need = NEEDS.find(([id]) => id === params.get("need"))?.[0] ?? NEEDS[0]?.[0] ?? "";
  const open = params.has("free");
  const pick = (id: string) => ask((p) => p.set("need", id));
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">{line}</p>
      <Chooser need={need} open={open} onPick={pick} />
      <Matrix need={need} open={open} onPick={pick} />
      {Object.entries(catalog.groups.engines).map(([group, title]) => (
        <section key={group} aria-labelledby={`moteurs-${group}`} className="pt-20">
          <h2 id={`moteurs-${group}`} className="title mb-6 text-xl">{title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {engines.filter((e) => e.group === group).map((e) => <EnginePlate key={e.name} engine={e} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Une question, une réponse, et d'abord la question de savoir si l'on a besoin d'un moteur. */
function Chooser({ need, open, onPick }: { need: string; open: boolean; onPick: (id: string) => void }) {
  const about = catalog.engineNeeds[need];
  const all = answers(need);
  const list = all.filter((a) => !open || free(a.engine));
  const hidden = all.length - list.length;
  const [first, ...others] = list;
  return (
    <section aria-labelledby="choose" className="mt-14 overflow-hidden rounded-panel border border-rule bg-surface">
      <div className="grid lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="border-rule p-5 max-lg:border-b lg:border-e">
          <h2 id="choose" className="title text-xl">Quel outil choisir&nbsp;?</h2>
          <p className="mt-2 text-sm text-ink-2">Je veux…</p>
          <div role="radiogroup" aria-labelledby="choose" className="mt-3 grid gap-0.5 max-lg:grid-cols-2">
            {NEEDS.map(([id, { label }]) => (
              <label key={id} className="flex min-h-10 cursor-pointer items-center rounded-control px-3 py-1.5 text-sm leading-snug text-ink-2 transition-colors duration-(--sr-dur-quick) hover:text-ink has-checked:bg-lift has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-mark">
                <input type="radio" name="need" value={id} checked={id === need} onChange={() => onPick(id)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
          <div className="mt-4 border-t border-rule pt-3">
            <Switch label="Licence libre seulement" checked={open} onChange={(on) => ask((p) => (on ? p.set("free", "") : p.delete("free")))} />
          </div>
        </div>
        <div aria-live="polite" className="flex min-w-0 flex-col p-6 sm:p-10">
          {about && (
            <p className="max-w-prose text-ink-2">
              <span className="text-ink">Sans moteur d’abord.</span> {about.first}
              {about.href && <> <Link href={about.href} className={`text-ink ${FACT}`}>Voir comment</Link></>}
            </p>
          )}
          {first ? (
            <div className="mt-10">
              <p className="text-sm text-ink-2">{first.best ? "Sinon, prenez" : "Sinon, le plus proche est"}</p>
              <h3 className="title mt-1 text-3xl"><ItemLink href={`/engines/${first.engine.name}`} className="hover:underline hover:decoration-rule-strong hover:underline-offset-8">{first.engine.title}</ItemLink></h3>
              <p className="mt-3 max-w-prose text-lg text-ink-2"><Marked text={first.why} /></p>
              <Facts engine={first.engine} />
              {first.engine.terms && <p className="mt-4 max-w-prose rounded-control bg-warn-wash px-4 py-3 text-sm text-warn">{first.engine.terms}</p>}
            </div>
          ) : (
            <p className="mt-10 max-w-prose">Aucun moteur libre de cette liste ne répond à ce besoin.</p>
          )}
          {others.length > 0 && (
            <ul className="mt-auto grid gap-x-10 gap-y-5 pt-12 sm:grid-cols-2">
              {others.map(({ engine, best, why }) => (
                <li key={engine.name} className="border-t border-rule pt-4 text-sm">
                  <ItemLink href={`/engines/${engine.name}`} className={`font-medium ${FACT}`}>{engine.title}</ItemLink>
                  <span className="text-ink-3">{best ? ", tout aussi bon" : ", possible"}</span>
                  <p className="mt-1 text-ink-2"><Marked text={why} /></p>
                </li>
              ))}
            </ul>
          )}
          {hidden > 0 && <p className="mt-6 text-sm text-ink-3">{hidden === 1 ? "Un moteur écarté" : `${hidden} moteurs écartés`} à cause de sa licence.</p>}
        </div>
      </div>
    </section>
  );
}

function Facts({ engine }: { engine: EngineEntry }) {
  const facts = [engine.license, engine.runs, weightOf(engine.weight) && `${weightOf(engine.weight)} à charger`, engine.released && `Dernière version en ${monthOf(engine.released)}`];
  return (
    <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-2">
      {facts.filter(Boolean).map((f) => <li key={f}>{f}</li>)}
    </ul>
  );
}

/** Tout d'un coup d'œil. Les colonnes sont les mêmes questions que plus haut. */
function Matrix({ need, open, onPick }: { need: string; open: boolean; onPick: (id: string) => void }) {
  return (
    <section aria-labelledby="matrix" className="pt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h2 id="matrix" className="title text-xl">Tous les moteurs, tous les besoins</h2>
        <p className="flex gap-6 text-sm text-ink-2">
          <span className="flex items-center gap-2"><Dot best /> Le bon choix</span>
          <span className="flex items-center gap-2"><Dot /> Possible</span>
        </p>
      </div>
      <div tabIndex={0} role="region" aria-label="Matrice des moteurs" className="relative overflow-x-auto rounded-panel border border-rule bg-surface">
        <table className="w-full min-w-[68rem] text-sm">
          <thead>
            <tr className="align-bottom">
              <th scope="col" className="sticky start-0 z-10 bg-surface p-4 text-start font-medium">Moteur</th>
              {NEEDS.map(([id, { label }]) => (
                <th key={id} scope="col" className={`w-20 p-1 text-center font-normal ${id === need ? "bg-lift" : ""}`}>
                  <button type="button" aria-pressed={id === need} onClick={() => onPick(id)} className="press min-h-16 w-full rounded-inner px-1 pb-2 align-bottom text-xs leading-tight text-balance text-ink-2 hover:text-ink aria-pressed:text-ink">{label}</button>
                </th>
              ))}
              <th scope="col" className="p-4 text-end font-medium">Poids</th>
              <th scope="col" className="p-4 text-start font-medium">Licence</th>
            </tr>
          </thead>
          <tbody>
            {engines.map((e) => (
              <tr key={e.name} className={`group/row border-t border-rule transition-opacity duration-(--sr-dur-quick) ${open && !free(e) ? "opacity-35" : ""}`}>
                <th scope="row" className="sticky start-0 z-10 bg-surface p-0 text-start font-medium">
                  <ItemLink href={`/engines/${e.name}`} className="flex min-h-11 items-center px-4 whitespace-nowrap group-hover/row:underline group-hover/row:decoration-rule-strong group-hover/row:underline-offset-4">{e.title}</ItemLink>
                </th>
                {NEEDS.map(([id]) => {
                  const fit = e.fits.find((f) => f.need === id);
                  return (
                    <td key={id} className={`text-center ${id === need ? "bg-lift" : ""}`}>
                      {fit && <span title={fit.why.replaceAll("`", "")} className="inline-grid size-8 place-items-center"><Dot best={fit.best} /><span className="sr-only">{fit.best ? "Le bon choix" : "Possible"}</span></span>}
                    </td>
                  );
                })}
                <td className="px-4 text-end whitespace-nowrap text-ink-2 tabular-nums">{weightOf(e.weight) ?? <span className="text-ink-3">{e.group === "video" ? "hors page" : "à copier"}</span>}</td>
                <td className="px-4 whitespace-nowrap text-ink-2">{e.license}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-prose text-sm text-ink-3">Poids mesurés sur ce que chaque recette importe, réduits puis compressés en gzip, avec <code className="text-xs">node scripts/measure-engines.mjs</code>.</p>
    </section>
  );
}

const Dot = ({ best = false }: { best?: boolean }) => <i aria-hidden="true" className={`block size-3 rounded-full border-[1.5px] ${best ? "border-ink bg-ink" : "border-edge"}`} />;

/** La recette en marche, filmée. Le moteur lui-même ne se charge que sur sa page. */
function EnginePlate({ engine }: { engine: EngineEntry }) {
  return (
    <li className="plate relative overflow-hidden rounded-panel border border-rule bg-surface transition-colors duration-(--sr-dur-quick) hover:border-rule-strong has-[a:focus-visible]:border-ink">
      <div className="relative border-b border-rule">
        <img src={renderOf(`${engine.poster}.webp`)} alt="" width="960" height="540" loading="lazy" decoding="async" className="aspect-video h-auto w-full bg-veil object-cover" />
        <Clip file={engine.film} />
      </div>
      <div className="px-4 py-3.5">
        <h3 className="text-sm font-medium"><ItemLink href={`/engines/${engine.name}`} className="outline-none after:absolute after:inset-0">{engine.title}</ItemLink></h3>
        <p className="mt-0.5 text-sm text-ink-2">{engine.line}</p>
      </div>
    </li>
  );
}
