import { Suspense, use, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { catalog, loadDetail, type EngineDetail, type Recipe } from "~/lib/catalog";
import { installOf, monthOf, recipePrompt, weightOf } from "~/lib/recipes";
import { plainOf } from "~/lib/snippet";
import { NotFound } from "~/pages/not-found";
import { Step } from "~/pages/piece";
import { Button } from "~/ui/button";
import { Code, CopyButton, Line, Marked } from "~/ui/code";
import { Film, RecipeStage } from "~/ui/recipe-stage";
import { Waiting } from "~/ui/waiting";

const FACT = "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";
const TALL = "max-h-[36rem]";

/** Un moteur : ses recettes en marche, ce qu'elles coûtent, et quand s'en passer. */
export function EnginePage({ name }: { name: string }) {
  const { engines } = catalog;
  const at = engines.findIndex((e) => e.name === name);
  const detail = loadDetail<EngineDetail>("engines", name);
  const before = engines[(at + engines.length - 1) % engines.length];
  const after = engines[(at + 1) % engines.length];
  if (at < 0 || !detail || !before || !after) return <NotFound what={`le moteur «\u00a0${name}\u00a0»`} />;
  const steps = (
    <span className="-me-2 flex items-center">
      <Step piece={{ href: `/engines/${before.name}`, title: before.title }} way="Précédente" />
      <Step piece={{ href: `/engines/${after.name}`, title: after.title }} way="Suivante" />
    </span>
  );
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-8 pb-28 sm:px-8">
      <Suspense fallback={<Waiting />}>
        <Item key={name} detail={detail} steps={steps} />
      </Suspense>
    </div>
  );
}

function Item({ detail, steps }: { detail: Promise<EngineDetail>; steps: ReactNode }) {
  const engine = use(detail);
  const [id, setId] = useState(engine.recipes[0]?.id ?? "");
  const [take, setTake] = useState(0);
  const recipe = engine.recipes.find((r) => r.id === id);
  if (!recipe) return null;
  const facts: [string, ReactNode][] = [
    ["Licence", engine.license],
    ["Poids à charger", weightOf(engine.weight)],
    ["Où ça tourne", engine.runs],
    ["Version", engine.version && (engine.released ? `${engine.version}, ${monthOf(engine.released)}` : engine.version)],
  ];
  return (
    <article>
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Fil d’Ariane" className="label flex min-w-0 items-center gap-2">
          <Link href="/engines" className="press inline-flex items-center whitespace-nowrap hover:text-ink">{catalog.categories.engines.label}</Link>
          <span aria-hidden="true" className="max-sm:hidden">/</span>
          <span className="truncate text-ink-3 normal-case max-sm:hidden">{catalog.groups.engines[engine.group]}</span>
        </nav>
        {steps}
      </div>
      <header className="mt-6 mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-3xl">
          <h1 className="title text-3xl">{engine.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{engine.summary}</p>
        </div>
        <div className="flex gap-2">
          <CopyButton look="primary" label="Copy Code" text={() => plainOf(recipe.codeHtml)} />
          <CopyButton label="Copy Prompt" text={() => recipePrompt(engine, recipe)} />
        </div>
      </header>

      <div className="grid items-start gap-x-10 gap-y-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <section aria-labelledby="recipes" className="overflow-hidden rounded-panel border border-rule bg-surface">
            <h2 id="recipes" className="sr-only">Recettes</h2>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule p-3">
              <FluidSegmentedControl label="Recette" options={engine.recipes.map((r) => ({ value: r.id, label: r.title }))} value={id} onChange={setId} />
              {recipe.live && <Button look="quiet" className="min-h-9! px-3!" onClick={() => setTake(take + 1)}>Rejouer</Button>}
            </div>
            {recipe.film ? <Film key={id} recipe={recipe} /> : <RecipeStage key={`${id}-${take}`} recipe={recipe} />}
            <p className="border-t border-rule px-5 py-4 text-sm text-ink-2"><Marked text={recipe.note} /></p>
          </section>
          <div className="mt-6">
            <Take key={id} engine={engine} recipe={recipe} />
          </div>
        </div>
        <aside aria-label="Fiche du moteur" className="text-sm xl:sticky xl:top-22">
          <dl className="grid gap-5 sm:max-xl:grid-cols-2">
            {facts.filter(([, value]) => value).map(([title, value]) => (
              <div key={title}>
                <dt className="text-ink-3">{title}</dt>
                <dd className="mt-0.5">{value}</dd>
              </div>
            ))}
          </dl>
          {engine.terms && <p className="mt-5 rounded-control bg-warn-wash px-4 py-3 text-warn">{engine.terms}</p>}
          <ul className="mt-6 grid gap-2 border-t border-rule pt-5">
            <li><a href={engine.repo} className={FACT}>Dépôt officiel</a></li>
            {(engine.links ?? []).map((l) => <li key={l.href}><a href={l.href} className={FACT}>{l.label}</a></li>)}
          </ul>
        </aside>
      </div>

      <div className="mt-24 grid gap-x-16 gap-y-14 lg:grid-cols-3">
        <Notes title="Quand le prendre">
          {engine.fits.map((f) => (
            <li key={f.need}>
              <Link href={`/engines?need=${f.need}`} className={`font-medium ${FACT}`}>{catalog.engineNeeds[f.need]?.label}</Link>
              <span className="mt-1 block text-ink-2"><Marked text={f.why} /></span>
            </li>
          ))}
        </Notes>
        <Notes title="Ce qu’il fait bien">{engine.strengths.map((s) => <li key={s} className="text-ink-2"><Marked text={s} /></li>)}</Notes>
        <Notes title="Ce qu’il faut savoir avant">{engine.limits.map((s) => <li key={s} className="text-ink-2"><Marked text={s} /></li>)}</Notes>
      </div>
    </article>
  );
}

function Notes({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="title text-xl">{title}</h2>
      <ul className="mt-5 grid gap-4">{children}</ul>
    </section>
  );
}

/** Ce que l'on emporte : le code de la recette, le prompt, et de quoi installer le moteur officiel. */
function Take({ engine, recipe }: { engine: EngineDetail; recipe: Recipe }) {
  const [tab, setTab] = useState("code");
  const prompt = recipePrompt(engine, recipe);
  const install = installOf(engine);
  const tabs = [
    { id: "code", label: recipe.file, content: <Code title={recipe.file} html={recipe.codeHtml} className={`p-5 ${TALL}`} /> },
    ...recipe.with.map((f) => ({ id: f.file, label: f.file, content: <pre tabIndex={0} role="region" aria-label={f.file} className={`overflow-auto p-5 font-code text-xs leading-relaxed text-ink-2 -outline-offset-2 ${TALL}`}>{f.code}</pre> })),
    { id: "prompt", label: "Prompt", content: <pre tabIndex={0} role="region" aria-label="Prompt pour l’agent" className={`overflow-auto p-5 font-code text-xs leading-relaxed whitespace-pre-wrap text-ink-2 -outline-offset-2 ${TALL}`}>{prompt}</pre> },
    {
      id: "install",
      label: "Install",
      content: (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <Line label="Le moteur, depuis son éditeur" text={install} />
          <div>
            <Line label={recipe.run ? "Lancer le rendu" : "La recette, dans le dépôt"} text={recipe.run ?? recipe.path} />
            {recipe.after && <p className="mt-2 text-sm text-ink-2">{recipe.after}</p>}
          </div>
          <p className="max-w-prose text-sm text-ink-2 lg:col-span-2">
            Aucun moteur n’est copié dans Sillage Research&nbsp;: il s’installe depuis sa source officielle, sous sa propre licence. Seules les recettes sont à nous, sous licence MIT.
          </p>
        </div>
      ),
    },
  ];
  const copy = tab === "prompt" ? prompt : tab === "install" ? install : (recipe.with.find((f) => f.file === tab)?.code ?? (() => plainOf(recipe.codeHtml)));
  return <MorphingTabs label="Récupérer la recette" tabs={tabs} value={tab} onChange={setTab} aside={<CopyButton look="quiet" text={copy} label="Copier" className="min-h-9! px-3!" />} />;
}
