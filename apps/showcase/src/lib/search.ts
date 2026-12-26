import { BOOST, createSearch, type SearchEntry } from "@mcp/search.mjs";
import { catalog, type Family, type Section } from "~/lib/catalog";
import { engines } from "~/lib/engines";
import { pieces } from "~/lib/pieces";
import { explained } from "~/lib/reasons";
import { sites } from "~/lib/saas";
import { firstOf, texts } from "~/lib/texts";
import { PAGES } from "~/lib/tree";

/** Une réponse : où elle mène, ce qu'elle est, et ce que la recherche y lit. */
export interface Answer extends SearchEntry {
  href: string;
  label: string;
  /** La section où elle se range, en un mot : une réponse dit d'où elle vient. */
  place: string;
  /** Ce qu'elle fait, en une ligne. Les noms sont en anglais : c'est elle qui aide à choisir. */
  line: string;
}

const PLACE: Record<Section, string> = { saas: "Site SaaS", pages: "Page entière", sections: "Section web", cta: "CTA", demos: "Démo", effects: "Effet", transitions: "Transition", "agent-ui": "Agent UI", charts: "Graphique", interactions: "Interaction", kits: "Kit", engines: "Moteur", skills: "Skill" };
const page = (href: string, label: string, line: string, words: string): Answer => ({ href, name: href, label, line, place: "Page", parts: [[10, label], [6, `${line} ${words}`]] });
/** Les mêmes textes et les mêmes poids que le serveur MCP : une demande reçoit ici et là la même réponse. */
const answer = (section: Section, path: string, label: string, line: string, group: string | undefined, { name = path, words = "", text = "", more = "" }: { name?: string; words?: string; text?: string; more?: string }): Answer => ({
  href: `/${section}/${path}`,
  name,
  label,
  line,
  place: PLACE[section],
  boost: BOOST[section] ?? 1,
  parts: [
    [10, `${path} ${label}`],
    [6, `${line} ${group ?? ""} ${words}`],
    [5, `${section} ${catalog.categories[section].label}`],
    [4, text],
    [2, more],
  ],
});
const family = (id: Family) => pieces.filter((p) => p.family === id).map((p) => answer(id, p.name, p.title, p.line, catalog.groups[id][p.group], { words: p.tags.map((t) => `${t} ${catalog.tags[t]}`).join(" "), text: texts.pieces[p.name] }));
/** Un skill dit aussi quand ne pas s'en servir : ces mots-là ne doivent pas mener à lui. */
const useful = (text: string) => text.split(/ (?:Ne pas utiliser|Do not use) /)[0] ?? "";

/** Tout ce qui se trouve, dans l'ordre du menu : à égalité, le premier passe devant. */
const answers: Answer[] = [
  ...PAGES.map((one) => page(...one)),
  // Le nom d'une référence mène au site qui s'en inspire.
  ...sites.map((s) => answer("saas", s.name, s.title, s.line, catalog.groups.saas[s.group], { name: `saas-${s.name}`, words: `${s.niche} ${s.also} ${s.inspired} ${catalog.heroes[s.hero]} ${s.moods.map((mood) => catalog.moods[mood]).join(" ")}`, text: s.text, more: s.fonts.join(" ") })),
  ...catalog.pages.map((p) => answer("pages", p.name, p.title, p.line, catalog.groups.pages[p.group], { name: `page-${p.name}`, words: p.niche, more: p.fonts.join(" ") })),
  ...family("sections"),
  ...family("cta"),
  ...catalog.demos.map(explained).map((d) => answer("demos", d.name, d.title, d.line, catalog.groups.demos[d.group], { name: `demo-${d.name}`, words: d.number, more: `${d.inspiration} ${d.component} ${d.use}` })),
  ...family("effects"),
  ...family("transitions"),
  ...family("agent-ui"),
  ...family("charts"),
  ...family("interactions"),
  ...catalog.kits.map((k) => answer("kits", k.name, k.title, k.line, undefined, { name: `kit-${k.name}`, text: texts.kits[k.name], more: k.components.join(" ") })),
  ...engines.map((e) => answer("engines", e.name, e.title, e.line, catalog.groups.engines[e.group], { name: `engine-${e.name}`, words: e.package, text: e.summary, more: e.license })),
  ...catalog.skills.map((s) => {
    const text = texts.skills[s.name] ?? "";
    return { ...answer("skills", s.name, s.title, "", catalog.domains[s.domain], { text: useful(text) }), line: firstOf(text) };
  }),
  page("/open-ui", "Open-UI Workflow", "", "design génération interface composants"),
];

const find = createSearch(answers);
let last: { query: string; found: ReturnType<typeof find> } | undefined;

/** Chercher dans tout le site. La liste et son décompte posent la même question : elle n'est résolue qu'une fois. */
export function search(query: string) {
  if (last?.query !== query) last = { query, found: find(query) };
  return last.found;
}
