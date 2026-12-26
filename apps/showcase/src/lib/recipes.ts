import type { ComponentType } from "react";
import type { EngineDetail, Recipe } from "~/lib/catalog";
import { plainOf } from "~/lib/snippet";

type Mount = (host: HTMLElement, options?: { still?: boolean }) => Promise<() => void>;
export interface RecipeModule {
  /** Recette sans cadre : elle s'installe dans un élément et rend de quoi la retirer. */
  mount?: Mount;
  /** Recette React. */
  default?: ComponentType;
}

// Rien n'est chargé ici : chaque moteur arrive avec sa recette, quand elle entre à l'écran.
const modules = import.meta.glob<RecipeModule>([
  "../../../../packages/motion-hub/*/*.{ts,tsx}",
  // Ceux-là rendent des films : leurs paquets ne vont pas dans une page.
  "!../../../../packages/motion-hub/{motion-canvas,remotion}/*",
]);

export function loadRecipe(path: string): Promise<RecipeModule> {
  const load = modules[`../../../../${path}`];
  return load ? load() : Promise.reject(new Error(`Recette absente\u00a0: ${path}`));
}

const fence = (r: { file: string; code: string }) => `${r.file}\n\`\`\`${r.file.split(".").at(-1)}\n${r.code.trim()}\n\`\`\``;

/** Le prompt d'un moteur, avec la recette ouverte à l'écran. */
export function recipePrompt(engine: EngineDetail, recipe: Recipe): string {
  const start = `«\u00a0${recipe.title}\u00a0», fournie à la fin${recipe.run ? `. Lancement\u00a0: ${recipe.run}` : ""}. ${recipe.after ?? ""}`.trim();
  return `${engine.prompt.replace("{{recette}}", start)}\n\n${[{ ...recipe, code: plainOf(recipe.codeHtml) }, ...recipe.with].map(fence).join("\n\n")}`.replaceAll("\u00a0", " ");
}

export const installOf = (engine: { package?: string; version?: string; setup?: string }) => (engine.package ? `npm install ${engine.package}@${engine.version}` : (engine.setup ?? ""));

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const weightOf = (weight?: number) => (weight === undefined ? null : `${number.format(weight)}\u00a0Ko`);
export const monthOf = (date?: string) => (date ? new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date)) : null);
