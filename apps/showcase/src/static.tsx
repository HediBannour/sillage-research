import { prerender } from "react-dom/static";
import { App } from "~/app";
import { catalog, loadDetail, type EngineDetail } from "~/lib/catalog";
import { fullHeadOf as headOf } from "~/lib/describe";
import { altOf, linksOf, PATHS, shareOf } from "~/lib/head";
import { BASE, LANG } from "~/lib/lang";
import { pieces } from "~/lib/pieces";
import { prepare } from "~/lib/route";
import { structuredOf } from "~/lib/structured";

/**
 * Le site écrit d'avance : une page HTML complète par adresse, lisible sans script.
 * Construit par « vite build --ssr », puis appelé par scripts/build-pages.mjs.
 */
export { altOf, BASE, headOf, LANG, linksOf, PATHS, shareOf, structuredOf };

export async function render(path: string): Promise<string> {
  await prepare(path);
  // Sans cela, une pièce qui échoue laisserait un trou dans la page, et la construction serait verte.
  let failed: unknown;
  const { prelude } = await prerender(<App path={path} />, { progressiveChunkSize: Infinity, onError: (error) => void (failed ??= error) });
  const html = await new Response(prelude).text();
  if (failed) throw new Error(`${path} ne s’écrit pas d’avance`, { cause: failed });
  return html;
}

/** Les aperçus isolés, ouverts dans un cadre ou par les contrôles : une page vide chacun, que le script remplit. */
export async function isolated(): Promise<string[]> {
  const engines = await Promise.all(catalog.engines.map(async ({ name }) => ({ name, detail: await loadDetail<EngineDetail>("engines", name) })));
  return [
    ...pieces.map((p) => `/preview/${p.kind}/${p.name}`),
    ...catalog.saas.map((s) => `/preview/saas/${s.name}`),
    ...catalog.pages.map((p) => `/preview/pages/${p.name}`),
    ...catalog.kits.map((k) => `/preview/kits/${k.name}`),
    ...engines.flatMap(({ name, detail }) => (detail?.recipes ?? []).map((r) => `/preview/recipes/${name}/${r.id}`)),
  ];
}

/** Les fichiers source dont une page a besoin pour s'animer : annoncés dans son en-tête, ils arrivent ensemble plutôt qu'à la file. */
export function sourcesOf(path: string): string[] {
  const [, section = "", name] = path.split("/");
  const piece = pieces.find((p) => p.href === path) ?? (section === "demos" ? pieces.find((p) => p.name === catalog.demos.find((d) => d.name === name)?.component) : undefined);
  const item = (key: string) => `src/generated/items/${key}.json`;
  if (piece) return [`src/pages/${section === "demos" ? "demos" : "piece"}.tsx`, item(`${piece.kind}.${piece.name}`), `src/demos/${piece.kind === "transitions" ? "transitions/" : ""}${piece.name}.demo.tsx`];
  if (section === "saas") return ["src/pages/saas.tsx", ...(name ? [`src/generated/saas/${name}.json`] : [])];
  if (section === "pages") return ["src/pages/futures.tsx", ...(name ? [item(`pages.${name}`)] : [])];
  if (section === "kits") return ["src/pages/kits.tsx", ...(name ? [item(`kits.${name}`)] : [])];
  if (section === "engines") return name ? ["src/pages/engine.tsx", item(`engines.${name}`)] : ["src/pages/engines.tsx"];
  if (section === "skills") return name ? ["src/pages/skill.tsx", item(`skills.${name}`)] : ["src/pages/skills.tsx"];
  if (section === "demos") return ["src/pages/demos.tsx"];
  if (section === "guides" || section === "open-ui") return ["src/pages/guide.tsx"];
  if (section === "principles") return ["src/pages/foundation.tsx"];
  if (section === "selection") return ["src/pages/selection.tsx"];
  if (section === "legal") return ["src/pages/legal.tsx"];
  if (section === "mcp") return ["src/pages/mcp.tsx"];
  return [section ? "src/pages/category.tsx" : "src/pages/home.tsx"];
}

/** La même fiche en Markdown, pour un agent : props, exemple et limites, sans la page autour. L'accueil a le catalogue entier. */
export const textOf = (path: string): string | undefined => {
  if (path === "/") return `${BASE}/llms.txt`;
  const piece = pieces.find((p) => p.href === path);
  return piece && `${BASE}/llms/${piece.name}.md`;
};

/** Adresse du site, écrite dans l'en-tête de chaque page. */
export const site = catalog.site;
