/**
 * Lire le registre, y chercher, le raconter. Rien de MCP ici : scripts/build-catalog.mjs écrit llms-full.txt avec les mêmes fonctions.
 * Rien de Node non plus : le même fichier sert sur une machine et chez Cloudflare.
 */
import { BOOST, createSearch } from "./search.mjs";

export const piecesOf = (index) => index.items.filter((i) => i.meta?.family);
/**
 * Un registre, d'où qu'il vienne. `read(chemin)` rend le contenu d'un de ses fichiers.
 * `kept` garde les index déjà lus ; sans lui, ils sont relus à chaque appel.
 */
export function registryFrom(read, kept) {
  return {
    /** Les pièces du catalogue. */
    items: async (texts = "fr") => {
      if (kept?.has(texts)) return kept.get(texts);
      const pieces = piecesOf(await read(texts === "en" ? "index.en.json" : "index.json"));
      // On garde le résultat, jamais l'attente : chez Cloudflare, une demande ne peut pas finir le travail d'une autre.
      kept?.set(texts, pieces);
      return pieces;
    },
    /** La fiche avec son code. Le nom doit figurer dans l'index : il ne sert jamais de chemin tel quel. */
    item: (known, texts = "fr") => read(`r/${texts === "en" ? "en/" : ""}${known.name}.json`),
  };
}

/** Un skill dit aussi quand ne pas s'en servir : ces mots-là ne doivent pas mener à lui. */
const useful = (text) => text.split(/ (?:Ne pas utiliser|Do not use) /)[0];
/** Ce que la recherche lit d'une fiche. */
const entryOf = (item) => {
  const { meta } = item;
  const [, ...labels] = item.categories ?? [];
  return {
    name: item.name,
    item,
    boost: BOOST[meta.family] ?? 1,
    parts: [
      [10, `${item.name.replace(/^(saas|page|demo|kit|engine|set)-/, "")} ${item.title}`],
      [6, [meta.line, meta.niche, meta.also, meta.group, meta.inspired?.name, meta.hero, ...(meta.moods ?? []), ...labels].filter(Boolean).join(" ")],
      [5, meta.family],
      [4, useful(item.description)],
      [2, [meta.family === "pages" ? meta.direction : meta.when, ...(meta.craft ?? []), meta.inspiration, meta.component, ...(meta.pieces ?? []), ...(meta.recipes ?? []), ...(meta.why ?? [])].filter(Boolean).join(" ")],
    ],
  };
};

/** Préparer la recherche coûte bien plus que chercher : elle se garde tant que la liste des pièces est la même. */
const prepared = new WeakMap();
function searchIn(items, family = "") {
  if (!prepared.has(items)) prepared.set(items, new Map());
  const byFamily = prepared.get(items);
  if (!byFamily.has(family)) byFamily.set(family, createSearch(items.filter((i) => !family || i.meta.family === family).map(entryOf)));
  return byFamily.get(family);
}
/** Les pièces qui répondent, de la plus proche à la plus lointaine, avec les mots corrigés et ceux que rien ne rappelle. Sans demande, la famille entière. */
export function find(items, query, family) {
  if (!query.trim()) return { items: items.filter((i) => !family || i.meta.family === family), corrected: [], missed: [] };
  const { hits, corrected, missed } = searchIn(items, family)(query);
  return { items: hits.map((hit) => hit.item), corrected, missed };
}
export const search = (items, query, family) => find(items, query, family).items;

/** Les règles d'une fiche en texte : de quoi poser les variables sans la commande shadcn. */
export const cssText = (rules, margin = "") =>
  Object.entries(rules)
    .map(([key, value]) => (typeof value === "string" ? `${margin}${key}: ${value};` : `${margin}${key} {\n${cssText(value, `${margin}  `)}\n${margin}}`))
    .join("\n");

/** Le prompt prêt à servir : les réglages d'origine prennent la place des accolades. */
export const promptOf = ({ meta }) => (meta.prompt ?? "").replace(/\{\{\w+\}\}/g, () => meta.defaults ?? "- ceux d'origine");

const cell = (text) => String(text ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
const LANG = { tsx: "tsx", ts: "ts", mjs: "js", js: "js", css: "css", md: "markdown", json: "json", py: "python", html: "html" };
export const langOf = (path) => LANG[path.split(".").at(-1)] ?? "";
/** Une clôture plus longue que toutes celles du texte : un SKILL.md contient les siennes. */
export const fence = (text, lang = "") => {
  const longest = Math.max(2, ...[...text.matchAll(/^`{3,}/gm)].map((m) => m[0].length));
  const bar = "`".repeat(longest + 1);
  return `${bar}${lang}\n${text.trimEnd()}\n${bar}`;
};

/** Les mots qui entourent les textes d'une fiche. */
const WORDS = {
  fr: {
    kb: (n) => `${String(n).replace(".", ",")} Ko`,
    weight: (first, later) => `${first} compressés, sans React${later ? `, puis ${later} chargés à l'usage` : ""}`,
    without: "Sinon : ",
    use: "Employer : ",
    avoid: "Éviter : ",
    ux: "Note UX : ",
    component: "Composant : ",
    pieces: "Pièces : ",
    license: "Licence du moteur : ",
    niche: "Niche : ",
    inspired: "Inspiré de : ",
    hero: "Hero : ",
    moods: "Ambiance : ",
    direction: "Direction artistique : ",
    motion: "Mouvement : ",
    fonts: "Polices : ",
    variable: (name, value) => `${name} : ${value}`,
    head: "| Nom | Type | Défaut | Rôle |",
    required: "requis",
    brief: (name) => `Consigne complète, réglages compris : get_prompt sur le serveur MCP, ou \`registry/r/${name}.json\`, champ \`meta.prompt\`.`,
    parts: { principles: "Pourquoi ce design fonctionne", outline: "De haut en bas", why: "Pourquoi", craft: "Ce qui fait la page, à garder", change: "À remplacer d'abord", palette: "Palette", needs: "Ce qu'elle demande", limits: "Limites", recipes: "Recettes", props: "Propriétés", types: "Types", variables: "Variables", example: "Exemple", prompt: "Prompt" },
  },
  en: {
    kb: (n) => `${n} KB`,
    weight: (first, later) => `${first} compressed, without React${later ? `, then ${later} loaded on use` : ""}`,
    without: "Otherwise: ",
    use: "Use it when: ",
    avoid: "Avoid it when: ",
    ux: "UX note: ",
    component: "Component: ",
    pieces: "Pieces: ",
    license: "Engine license: ",
    niche: "Trade: ",
    inspired: "Inspired by: ",
    hero: "Hero: ",
    moods: "Mood: ",
    direction: "Art direction: ",
    motion: "Motion: ",
    fonts: "Fonts: ",
    variable: (name, value) => `${name}: ${value}`,
    head: "| Name | Type | Default | Role |",
    required: "required",
    brief: (name) => `Full instructions, settings included: get_prompt on the MCP server, or \`registry/r/en/${name}.json\`, field \`meta.prompt\`.`,
    parts: { principles: "Why this design works", outline: "From top to bottom", why: "Why it works", craft: "What makes the page, to keep", change: "Replace first", palette: "Palette", needs: "What it needs", limits: "Limits", recipes: "Recipes", props: "Props", types: "Types", variables: "Variables", example: "Example", prompt: "Prompt" },
  },
};
/** Poids, et ce que la pièce attend du navigateur ou de vous, avec ce qui se passe sans. */
export const demands = ({ weight, needs = [] }, lang = "fr") => {
  const w = WORDS[lang];
  return [
    weight && `- ${w.weight(w.kb(weight.first), weight.later && w.kb(weight.later))}`,
    ...needs.map(({ what, since, without }) => `- ${what}${since ? ` (${since})` : ""}. ${w.without}${without[0].toLowerCase()}${without.slice(1)}`),
  ]
    .filter(Boolean)
    .join("\n");
};

/** La fiche d'une pièce en Markdown : de quoi décider, puis l'employer. Le code n'y est pas. */
export function describe(item, { level = 1, lang = "fr" } = {}) {
  const { meta } = item;
  const { parts, ...w } = WORDS[lang];
  const h = "#".repeat(level + 1);
  const part = (title, body) => (body ? `${h} ${title}\n\n${body}\n` : "");
  const list = (rows) => rows?.map((r) => `- ${r}`).join("\n");
  return [
    `${"#".repeat(level)} ${item.title}\n`,
    `\`${item.name}\`, ${meta.file}${meta.export ? `, export \`${meta.export}\`` : ""}\n`,
    `${item.description}\n`,
    [meta.when && `- ${w.use}${meta.when}`, meta.avoid && `- ${w.avoid}${meta.avoid}`, meta.ux && `- ${w.ux}${meta.ux.note} (${meta.ux.source.label}, ${meta.ux.source.href})`, meta.component && `- ${w.component}\`${meta.component}\``, meta.pieces && `- ${w.pieces}${meta.pieces.map((name) => `\`${name}\``).join(", ")}`, meta.license && `- ${w.license}${meta.license}, ${meta.homepage}`, meta.niche && `- ${w.niche}${meta.niche}`, meta.inspired && `- ${w.inspired}${meta.inspired.name}, ${meta.inspired.href}`, meta.hero && `- ${w.hero}${meta.hero.toLowerCase()}`, meta.moods && `- ${w.moods}${meta.moods.join(", ")}`, meta.direction && `- ${w.direction}${meta.direction}`, meta.motion && `- ${w.motion}${meta.motion}`, Array.isArray(meta.fonts) && `- ${w.fonts}${meta.fonts.join(" ; ")}`].filter(Boolean).join("\n") + "\n",
    part(parts.principles, list(meta.principles?.map(({ title, text }) => `${title}. ${text}`))),
    part(parts.outline, meta.outline?.map((row, i) => `${i + 1}. ${row.filter(Boolean).map((text) => (/[.?!…]$/.test(text) ? text : `${text}.`)).join(" ")}`).join("\n")),
    part(parts.why, list(meta.why)),
    part(parts.craft, list(meta.craft)),
    part(parts.change, list(meta.change)),
    part(parts.palette, list(meta.palette?.map(({ role, value }) => w.variable(role, `\`${value}\``)))),
    part(parts.needs, demands(meta, lang)),
    part(parts.limits, list(meta.limits)),
    part(parts.recipes, list(meta.recipes)),
    part(parts.props, meta.props?.length && [w.head, "|---|---|---|---|", ...meta.props.map((p) => `| \`${p.name}\`${p.required ? ` (${w.required})` : ""} | \`${cell(p.type)}\` | ${p.default ? `\`${cell(p.default)}\`` : ""} | ${cell(p.description)} |`)].join("\n")),
    part(parts.types, meta.types?.length && fence(meta.types.map((t) => t.code).join("\n\n"), "ts")),
    part(parts.variables, list(meta.variables?.map((v) => `${w.variable(`\`${v.name}\``, `\`${v.value}\``)}${v.description ? `, ${v.description}` : ""}`))),
    part(parts.example, meta.usage && fence(meta.usage, meta.family === "transitions" ? "html" : "tsx")),
    // La consigne d'un site redit son plan, sa palette et ses principes : la fiche dit où elle est.
    meta.family === "saas" ? `${w.brief(item.name)}\n` : part(parts.prompt, fence(promptOf(item), "text")),
  ].filter((block) => block.trim()).join("\n");
}
