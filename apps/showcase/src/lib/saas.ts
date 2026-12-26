import raw from "~/generated/saas/index.json";
import { once, type PageCode, type SiteName } from "~/lib/catalog";
import { plainOf } from "~/lib/snippet";

/** Un site tel que la galerie et la recherche le connaissent. */
export interface SiteEntry extends SiteName {
  line: string;
  niche: string;
  /** Le même métier dans l'autre langue : la recherche répond aux deux. */
  also: string;
  /** Clé de `catalog.heroes`. */
  hero: string;
  /** Clés de `catalog.moods`. */
  moods: string[];
  /** Sa couleur de fond, le temps que son affiche arrive. */
  back: string;
  /** Le nom de la référence dont il part. */
  inspired: string;
  text: string;
  fonts: string[];
}
/** Une section du site : son nom technique, le titre qu'on y lit, ce qu'elle fait. */
export interface SitePart {
  part: string;
  title: string;
  text: string;
}
export interface SiteDetail extends Omit<SiteEntry, "also" | "back" | "inspired" | "text" | "fonts"> {
  summary: string;
  mood: string;
  motion: string;
  uses: string[];
  inspired: { name: string; href: string };
  /** Pourquoi ce design fonctionne : trois principes, et la section où chacun se voit. */
  principles: SitePart[];
  outline: SitePart[];
  palette: { role: string; value: string }[];
  fonts: { family: string; name: string; role: string; from: string; copyright: string }[];
  path: string;
  export: string;
  lines: number;
  dependencies: string[];
  devDependencies: string[];
  /** La demande complète pour un agent. Le code s'y ajoute au moment de copier. */
  prompt: string;
}

/** Les cent sites, rangés par famille. À part de l'index commun : seules la galerie, la recherche et les fiches les demandent. */
export const sites = raw as SiteEntry[];

const files = import.meta.glob(["../generated/saas/*.json", "!../generated/saas/index.json"], { import: "default" });
function load<T>(file: string) {
  return once<T>(`saas/${file}`, files[`../generated/saas/${file}.json`]);
}
export const loadSite = (name: string) => load<SiteDetail>(name);
export const loadSiteCode = (name: string) => load<PageCode>(`${name}.code`);

/** La demande, puis la page entière : un agent n'a besoin de rien d'autre. */
export const sitePrompt = (site: SiteDetail, code: string) => `${site.prompt}\n\n## components/${site.name}.tsx\n\`\`\`tsx\n${code.trim()}\n\`\`\``;

/** Le code ou le prompt d'un site, sans ouvrir sa fiche. */
export async function fetchSite(name: string, what: "code" | "prompt"): Promise<string> {
  const [site, code] = await Promise.all([loadSite(name), loadSiteCode(name)]);
  if (!site || !code) throw new Error(`Fiche absente\u00a0: ${name}`);
  return what === "code" ? plainOf(code.html) : sitePrompt(site, plainOf(code.html));
}
