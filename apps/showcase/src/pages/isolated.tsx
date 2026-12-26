import { lazy, Suspense, use, useMemo, type ComponentType } from "react";
import { useSearch } from "wouter";
import { loadDemo, loadDetail, type EngineDetail, type Kind } from "~/lib/catalog";
import { initialValues, type AnyValues, type Demo } from "~/lib/demo";
import { RecipeStage } from "~/ui/recipe-stage";
import { Arrived } from "~/ui/waiting";

/**
 * Une démo seule, sans portail : /preview/components/thinking-orb?mode=light&state=error
 * Sert aux captures, aux mesures et au test de démontage.
 */
export function Isolated({ kind, name }: { kind: Kind; name: string }) {
  const params = new URLSearchParams(useSearch());
  const demo = useMemo(() => loadDemo(kind, name), [kind, name]);
  if (!demo) return <p className="p-8 text-ink">Aucune démo pour {kind}/{name}.</p>;
  return (
    <div
      className="isolated branded flex min-h-dvh items-center justify-center bg-paper p-8 font-sans text-ink"
      data-mode={params.get("mode") ?? undefined}
      data-motion={params.get("motion") ?? undefined}
      dir={params.get("dir") ?? undefined}
    >
      <Suspense>
        <Scene demo={demo} params={params} />
      </Suspense>
    </div>
  );
}

function Scene({ demo, params }: { demo: Promise<Demo>; params: URLSearchParams }) {
  const { controls, fill, render } = use(demo);
  const values: AnyValues = initialValues(controls);
  for (const [key, control] of Object.entries(controls)) {
    const given = params.get(key);
    if (given === null) continue;
    values[key] = control.kind === "range" ? Number(given) : control.kind === "toggle" ? given === "true" : given;
  }
  return fill ? <div className="absolute inset-0 flex">{render(values)}</div> : <>{render(values)}</>;
}

/** Une recette de moteur seule : /preview/recipes/konva/seating-plan */
export function IsolatedRecipe({ engine, id }: { engine: string; id: string }) {
  const params = new URLSearchParams(useSearch());
  const detail = loadDetail<EngineDetail>("engines", engine);
  return (
    <div className="isolated branded flex h-dvh bg-paper font-sans text-ink" data-mode={params.get("mode") ?? undefined} data-motion={params.get("motion") ?? undefined}>
      <Suspense>{detail && <OneRecipe detail={detail} id={id} />}</Suspense>
    </div>
  );
}

function OneRecipe({ detail, id }: { detail: Promise<EngineDetail>; id: string }) {
  const recipe = use(detail).recipes.find((r) => r.id === id);
  return recipe ? <RecipeStage recipe={recipe} className="min-w-0 flex-1" /> : null;
}

type KitApp = ComponentType<{ state?: string }>;
const kits = Object.fromEntries(
  Object.entries(import.meta.glob<{ default: KitApp }>("../../../../packages/saas-kits/*/src/app.tsx")).map(([path, load]) => [path.split("/").at(-3) ?? "", lazy(load)]),
);

/** Un kit seul, à la taille de sa fenêtre : /preview/kits/agent-control-room?state=offline */
export function IsolatedKit({ name }: { name: string }) {
  const state = new URLSearchParams(useSearch()).get("state") ?? undefined;
  const Kit = kits[name];
  if (!Kit) return <p className="p-8 text-ink">Aucun kit nommé {name}.</p>;
  return (
    <div className="branded contents">
      <Suspense>
        <Kit key={state} state={state} />
        <Arrived />
      </Suspense>
    </div>
  );
}
