import { catalog, mark, type Family, type Section } from "~/lib/catalog";
import { pieces } from "~/lib/pieces";
import type { search } from "~/lib/search";

export interface Leaf {
  href: string;
  label: string;
  group?: string;
}
export interface Branch {
  id: string;
  label: string;
  href: string;
  /** Compté dans le registre. Absent pour une page seule. */
  count?: number;
  leaves: Leaf[];
}

const section = (id: Section, list: readonly { name: string; title: string }[], groupOf?: (index: number) => string | undefined): Branch => ({
  id,
  label: catalog.categories[id].label,
  href: `/${id}`,
  count: catalog.counts[id],
  leaves: list.map(({ name, title }, i) => ({ href: `/${id}/${name}`, label: title, group: groupOf?.(i) })),
});
/** Une section dont chaque fiche porte le nom de son groupe. */
const grouped = (id: "saas" | "pages" | "demos" | "engines" | Family, list: readonly { name: string; title: string; group: string }[]) => section(id, list, (i) => catalog.groups[id][list[i]?.group ?? ""]);
const family = (id: Family) => grouped(id, pieces.filter((p) => p.family === id));

/** Les pages seules : l'adresse, le nom, ce qu'on y fait, et les autres mots qui y mènent. */
export const PAGES: readonly [href: string, label: string, line: string, words: string][] = [
  ["/#start", "Quick Start", "Installer, copier, brancher un agent", "commande mcp cli npx shadcn claude code cursor codex install installation"],
  ["/guides/installer", "Installer une pièce", "Un fichier à copier, ou une commande", "install installation next.js vite tailwind couleurs thème theme dark light labels traduire mettre à jour update dépannage"],
  ["/guides/blender", "Blender vers le Web", "Un modèle 3D léger, de Blender à la page", "guide gltf glb draco three 3d"],
  ["/mcp", "Serveur MCP", "Brancher Claude, ChatGPT, Codex ou Cursor", "mcp model context protocol connecteur connector agent claude code desktop chatgpt codex cursor try"],
  ["/#live", "Live Globe", "Qui regarde le site en ce moment", "visiteurs carte en ligne"],
  ["/#catalog", "Catalogue", "Toutes les pièces, en marche", "tout galerie"],
  ["/selection", "Votre sélection", "Plusieurs pièces, un seul prompt", `panier ensemble composer assembler écran cart bundle ${catalog.sets.map((s) => s.title).join(" ")}`],
  ["/principles", "Principes et variables", "Couleurs, rayons, durées, et ce qui est refusé", "tokens thème motion anti-slop accessibilité a11y"],
];

/** L'arborescence du site, dans l'ordre de la barre latérale. */
export const tree: Branch[] = [
  { id: "overview", label: "Overview", href: "/", leaves: PAGES.map(([href, label]) => ({ href, label })) },
  grouped("saas", catalog.saas),
  grouped("pages", catalog.pages),
  family("sections"),
  family("cta"),
  grouped("demos", catalog.demos),
  family("effects"),
  family("transitions"),
  family("agent-ui"),
  family("charts"),
  family("interactions"),
  section("kits", catalog.kits),
  grouped("engines", catalog.engines),
  section("skills", catalog.skills, (i) => catalog.domains[catalog.skills[i]?.domain ?? ""]),
  { id: "open-ui", label: "Open-UI Workflow", href: "/open-ui", leaves: [] },
];

type Search = typeof search;
let engine: Promise<Search> | undefined;
/** Le moteur de recherche et ses synonymes n'arrivent qu'au premier geste vers le champ : la page n'attend pas pour eux. */
export const loadSearch = (): Promise<Search> => (engine ??= mark(import("~/lib/search").then((m) => m.search)));
