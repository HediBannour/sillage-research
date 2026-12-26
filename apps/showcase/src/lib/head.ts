import { catalog, origin, type Section } from "~/lib/catalog";
import { bare, BASE, LANG, TWIN, twinOf } from "~/lib/lang";
import { demos, pieces } from "~/lib/pieces";

/** Ce qu'une page dit d'elle-même à l'onglet, aux moteurs de recherche et à qui reçoit son lien. Sa description est dans lib/describe.ts. */
export interface Head {
  /** Son nom seul, comme en haut de la page. */
  name: string;
  title: string;
  /** Son image de partage, 1200 × 630, dans public/share. */
  image: string;
  /** La section dont elle est une fiche. */
  within?: { label: string; path: string };
  /** Vrai quand l'adresse ne mène à rien. */
  lost?: boolean;
}

/** Les noms des pièces sont en anglais : le titre dit en français de quoi il s'agit. */
const KIND: Record<Section, [one: string, many: string]> = {
  saas: ["site SaaS en React", "pages d’accueil à copier"],
  pages: ["page web en React et WebGL", "pages web en React et WebGL"],
  sections: ["section web en React", "sections web animées"],
  cta: ["CTA en React", "CTA React avec leur note UX"],
  demos: ["démo commentée", "démos commentées"],
  effects: ["effet React", "effets React"],
  transitions: ["transition CSS", "transitions sans script"],
  "agent-ui": ["composant React pour agents IA", "composants React pour agents IA"],
  charts: ["graphique React", "graphiques React"],
  interactions: ["composant React", "composants React"],
  kits: ["kit SaaS en React", "applications React à copier"],
  engines: ["recettes, poids et limites", "moteurs d’animation comparés"],
  skills: ["skill pour agents IA", "méthodes pour agents IA"],
};
const SITE = "Sillage Research";
/** Un moteur coupe un titre vers soixante caractères : le nom du site n'y est que s'il tient. Il l'affiche déjà à côté. */
const signed = (text: string) => (text.length + SITE.length < 63 ? `${text} | ${SITE}` : text);

/** Une fiche : son nom, puis sa nature. */
const sheet = (section: Section, title: string, image: string): Head => ({
  name: title,
  title: signed(`${title}, ${KIND[section][0]}`),
  image,
  within: { label: catalog.categories[section].label, path: `/${section}` },
});
const shelf = (section: Section): Head => {
  const { label } = catalog.categories[section];
  return { name: label, title: signed(`${label}, ${catalog.counts[section]} ${KIND[section][1]}`), image: section };
};
/** `title` : ce que quelqu'un chercherait, quand le nom de la page ne le dit pas. */
const page = (name: string, title = name, image = "home"): Head => ({ name, title: signed(title), image });

const heads = new Map<string, Head>([
  ["/", { name: SITE, title: `${SITE}, composants React gratuits avec MCP`, image: "home" }],
  ...(Object.keys(catalog.categories) as Section[]).map((s): [string, Head] => [`/${s}`, shelf(s)]),
  ...pieces.map((p): [string, Head] => [p.href, sheet(p.family, p.title, p.name)]),
  ...catalog.saas.map((s): [string, Head] => [`/saas/${s.name}`, sheet("saas", s.title, `saas-${s.name}`)]),
  ...catalog.pages.map((p): [string, Head] => [`/pages/${p.name}`, sheet("pages", p.title, `page-${p.name}`)]),
  ...demos.map((d): [string, Head] => [d.href, sheet("demos", d.title, d.name)]),
  ...catalog.engines.map((e): [string, Head] => [`/engines/${e.name}`, sheet("engines", e.title, `engine-${e.name}`)]),
  ...catalog.kits.map((k): [string, Head] => [`/kits/${k.name}`, sheet("kits", k.title, `kit-${k.name}`)]),
  ...catalog.skills.map((s): [string, Head] => [`/skills/${s.name}`, sheet("skills", s.title, `skills-${s.domain}`)]),
  ["/guides/installer", page(catalog.guides.installer.title, "Installer un composant React, par copie ou avec shadcn")],
  ["/guides/blender", page(catalog.guides.blender.title, "De Blender à React, un modèle 3D léger en glTF", "model-stage")],
  ["/open-ui", page(catalog.guides["open-ui"].title, "Open-UI Workflow, observer un geste avant de le coder")],
  ["/principles", page("Principes et variables")],
  ["/selection", page("Votre sélection")],
  ["/mcp", page("Serveur MCP gratuit, sans clé")],
  ["/legal", page("Mentions et données")],
]);

/** Toutes les pages du site, dans l'ordre du menu. Une barre finale ne change pas de page. */
export const PATHS: readonly string[] = [...heads.keys()];
export const headOf = (path: string): Head => heads.get(bare(path)) ?? { name: "Page introuvable", title: `Page introuvable | ${SITE}`, image: "home", lost: true };

export const shareOf = (head: Head) => `/share${BASE}/${head.image}.jpg`;
/** Ce que l'image de partage montre, pour qui l'entend. */
export const altOf = ({ name, within }: Head) => (within ? `Aperçu de ${name}, ${within.label}` : `${name}, en blanc sur fond noir`);
/** L'adresse d'une page, et celle de la même page dans l'autre langue. Une personne qui ne lit ni l'une ni l'autre reçoit l'anglais, quelle que soit la page qui le dit. */
export const linksOf = (path: string): Record<string, string> => ({ [LANG]: BASE + path, [TWIN.lang]: twinOf(path), "x-default": `/en${path}` });

const put = (list: readonly (readonly [selector: string, attribute: string, value: string])[]) => {
  for (const [selector, attribute, value] of list) document.querySelector(selector)?.setAttribute(attribute, value);
};
/** Quand on passe d'une page à l'autre sans recharger, l'onglet et le lien partagé suivent. */
export function applyHead(path: string): void {
  const head = headOf(path);
  // Écrite d'avance, la page ouverte a déjà tout.
  if (document.title === head.title) return;
  document.title = head.title;
  const url = origin + BASE + path;
  const links = linksOf(path);
  put([
    ['meta[property="og:title"]', "content", head.title],
    ['meta[property="og:url"]', "content", url],
    ['meta[property="og:image"]', "content", origin + shareOf(head)],
    ['meta[property="og:image:alt"]', "content", altOf(head)],
    ['meta[name="twitter:title"]', "content", head.title],
    ['meta[name="twitter:image"]', "content", origin + shareOf(head)],
    ['meta[name="twitter:image:alt"]', "content", altOf(head)],
    ['link[rel="canonical"]', "href", url],
    ...Object.entries(links).map(([lang, href]) => [`link[hreflang="${lang}"]`, "href", origin + href] as const),
  ]);
  void import("~/lib/describe").then(({ describe }) => {
    // Une page de plus a pu s'ouvrir entre-temps.
    if (document.title === head.title) put(['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]'].map((selector) => [selector, "content", describe(path)] as const));
  }, () => undefined);
}
