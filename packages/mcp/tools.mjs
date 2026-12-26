/**
 * Sillage Research, pour un agent. Cinq outils, tous en lecture : ce qu'il y a, chercher, prendre une pièce, étudier un site, prendre une consigne.
 * server.mjs les donne sur une machine, site.mjs à l'adresse du site.
 */
import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { cssText, describe, fence, find, langOf, promptOf, search } from "./catalog.mjs";
import { WORDS } from "./words.mjs";

/** Au-delà, en caractères, certains clients coupent la réponse : le code se prend fichier par fichier, et un long fichier en plusieurs fois. */
const MOST_CODE = 36_000;

const say = (text) => ({ content: [{ type: "text", text }] });
const fail = (text) => ({ ...say(text), isError: true });
const readOnly = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };
/** Une démo et un ensemble montrent des composants : c'est là que se trouve le code. */
const ownerOf = ({ meta }) => meta.component ?? meta.pieces?.join(", ");

/** Ce qui tient dans une réponse à partir d'une ligne. Aucune ligne n'est coupée. */
function slice(content, from) {
  const lines = content.trimEnd().split("\n");
  let to = from;
  for (let size = lines[from - 1]?.length ?? 0; to < lines.length && (size += lines[to].length + 1) <= MOST_CODE; ) to += 1;
  return { text: lines.slice(from - 1, to).join("\n"), to, all: lines.length };
}
/** Le code d'une pièce. `from` reprend un fichier là où la réponse d'avant s'est arrêtée. */
function codeOf({ name, files = [], css, dependencies = [], meta }, words, { file, from }) {
  // Sans la commande shadcn, les variables se posent à la main : elles sont rendues comme un fichier de plus.
  const full = css ? [...files, { path: "variables.css", content: cssText(css) }] : files;
  if (full.length === 0) return fail(words.empty(name, ownerOf({ meta })));
  const wanted = file ? full.filter((f) => f.path === file) : full;
  const sizes = full.map((f) => words.size(f.path, f.content.length)).join("\n");
  if (wanted.length === 0) return fail(words.absent(name, file, sizes));
  const packages = dependencies.length > 0 && words.packages(dependencies.join(" "));
  const [first] = wanted;
  if (wanted.length > 1) {
    const long = wanted.reduce((n, f) => n + f.content.length, 0) > MOST_CODE;
    return say([packages, ...(long ? [words.long(full.length, sizes)] : wanted.map((f) => `${f.path}\n\n${fence(f.content, langOf(f.path))}`))].filter(Boolean).join("\n\n"));
  }
  const { text, to, all } = slice(first.content, from);
  if (from > all) return fail(words.past(first.path, all));
  const whole = from === 1 && to === all;
  return say([from === 1 && packages, whole ? first.path : words.lines(first.path, from, to, all), fence(text, langOf(first.path))].filter(Boolean).join("\n\n"));
}

/** `registry` : où lire. `house` : la langue du serveur, pour ses consignes et pour ses réponses quand la demande n'en choisit pas une autre. */
export function createServer(registry, house) {
  const { families, instructions, overview, search: seek, get, site, prompt } = WORDS[house];
  const lang = (text) => z.enum(Object.keys(WORDS)).default(house).describe(text);
  const from = z.number().int().min(1).default(1).describe(get.from);
  const server = new McpServer({ name: "sillage", version: "0.1.0" }, { instructions });
  /** La fiche entière d'une pièce, ou une erreur qui dit laquelle demander à la place. Le nom d'un site se comprend sans « saas- ». */
  const take = async (name, lang, family) => {
    const items = await registry.items(lang);
    const pool = family ? items.filter((i) => i.meta.family === family) : items;
    const known = pool.find((i) => i.name === name) ?? pool.find((i) => i.name === `saas-${name}`);
    if (known) return { item: await registry.item(known, lang) };
    return { wrong: fail(WORDS[lang].get.unknown(name, search(items, name, family).slice(0, 5).map((i) => i.name).join(", "))) };
  };

  server.registerTool("catalog_overview", { title: overview.title, description: overview.description, annotations: readOnly }, async () => {
    const items = await registry.items(house);
    const rows = Object.entries(families).map(([id, label]) => overview.row(id, items.filter((i) => i.meta.family === id).length, label));
    return say([overview.start, rows.join("\n"), overview.variables, overview.next].join("\n\n"));
  });

  server.registerTool(
    "search_catalog",
    {
      title: seek.title,
      description: seek.description,
      inputSchema: z.object({
        query: z.string().max(200).default("").describe(seek.query),
        family: z.enum(Object.keys(families)).optional().describe(seek.family),
        limit: z.number().int().min(1).max(100).default(8).describe(seek.limit),
        lang: lang(seek.lang),
      }),
      annotations: readOnly,
    },
    async ({ query, family, limit, lang }) => {
      const words = WORDS[lang].search;
      const { items: found, corrected, missed } = find(await registry.items(lang), query, family);
      if (found.length === 0) return say(words.nothing(query, family, Object.keys(families).join(", ")));
      const rest = found.length - limit;
      return say(
        [
          missed.length > 0 && words.missed(missed.join(" ")),
          corrected.length > 0 && words.corrected(corrected.join(" ")),
          found.slice(0, limit).map((i) => words.row(i.name, i.meta.family, i.description.split(/(?<=[.!?]) /)[0])).join("\n"),
          rest > 0 && words.rest(rest),
        ]
          .filter(Boolean)
          .join("\n\n"),
      );
    },
  );

  server.registerTool(
    "get_item",
    {
      title: get.title,
      description: get.description,
      inputSchema: z.object({
        name: z.string().max(120).describe(get.name),
        part: z.enum(["sheet", "code", "prompt"]).default("sheet"),
        file: z.string().max(300).optional().describe(get.file),
        from,
        lang: lang(get.lang),
      }),
      annotations: readOnly,
    },
    async ({ name, part, file, from, lang }) => {
      const words = WORDS[lang].get;
      const { item, wrong } = await take(name, lang);
      if (wrong) return wrong;
      if (part === "prompt") return say(promptOf(item));
      if (part === "code") return codeOf(item, words, { file, from });
      return say(`${describe(item, { lang })}\n## ${words.files}\n\n${item.files?.map((f) => `- ${f.path}`).join("\n") || words.borrowed(ownerOf(item))}`);
    },
  );

  server.registerTool(
    "get_saas_site",
    {
      title: site.title,
      description: site.description,
      inputSchema: z.object({
        name: z.string().max(120).describe(site.name),
        part: z.enum(["breakdown", "prompt", "code"]).default("breakdown"),
        from,
        lang: lang(get.lang),
      }),
      annotations: readOnly,
    },
    async ({ name, part, from, lang }) => {
      const { item, wrong } = await take(name, lang, "saas");
      return wrong ?? (part === "code" ? codeOf(item, WORDS[lang].get, { from }) : say(part === "prompt" ? promptOf(item) : describe(item, { lang })));
    },
  );

  server.registerTool(
    "get_prompt",
    {
      title: prompt.title,
      description: prompt.description,
      inputSchema: z.object({ name: z.string().max(120).describe(prompt.name), lang: lang(get.lang) }),
      annotations: readOnly,
    },
    async ({ name, lang }) => {
      const { item, wrong } = await take(name, lang);
      return wrong ?? say(promptOf(item));
    },
  );
  return server;
}
