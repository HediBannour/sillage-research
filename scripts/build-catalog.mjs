#!/usr/bin/env node
/**
 * Produit tout ce qui se déduit des vrais fichiers du dépôt. Rien de ce qui suit ne s'écrit à la main.
 *
 *   registry/index.json, registry/r/*.json   manifeste et fiches installables (format shadcn)
 *   registry/r/en/*.json                     les mêmes en anglais : textes, commentaires, fiches et prompts
 *   registry.json, registry/files            ce que lit « npx shadcn add compte/dépôt/nom »
 *   llms.txt, llms-full.txt                  index court, puis catalogue complet avec props et prompts
 *   README.md de chaque catégorie, et trois passages de ceux de la racine, dans les deux langues
 *   packages/ui/index.ts                     exports
 *   apps/showcase/public, src/generated      données du site, dans les deux langues (ignorées par Git)
 *   apps/showcase/src/styles/fonts.css       les polices des pages et des sites, d'après packages/pages/fonts.json, et leurs licences
 *
 * Usage : node scripts/build-catalog.mjs [--repo compte/nom] [--site https://adresse]
 *   --repo inscrit l'adresse GitHub dans sillage.config.json, puis régénère tous les liens.
 *   --site inscrit de même l'adresse du site, que portent les fiches installables servies par le site.
 *   --check échoue si un fichier publié n'est plus à jour (intégration continue).
 *   --si-absent ne fait rien quand les données du site existent déjà : « pnpm test » et « pnpm typecheck » marchent ainsi sur une copie neuve.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { marked } from "marked";
import { createCssVariablesTheme, createHighlighter } from "shiki";

if (process.argv.includes("--si-absent") && existsSync(new URL("../apps/showcase/src/generated/catalog.json", import.meta.url))) process.exit(0);

// Les deux adresses publiques, gardées dans sillage.config.json.
for (const [option, key, shape, wanted] of [
  ["--repo", "githubRepo", /^[\w.-]+\/[\w.-]+$/, "compte/nom"],
  ["--site", "site", /^https?:\/\/[\w.:-]+$/, "https://votre-adresse, sans barre finale"],
]) {
  const flag = process.argv.indexOf(option);
  if (flag < 0) continue;
  const value = process.argv[flag + 1] ?? "";
  if (!shape.test(value)) {
    console.error(`Attendu : ${option} ${wanted}`);
    process.exit(2);
  }
  const path = new URL("../sillage.config.json", import.meta.url);
  writeFileSync(path, readFileSync(path, "utf8").replace(new RegExp(`"${key}": "[^"]*"`), `"${key}": "${value}"`));
}
const { FAMILIES, config, githubRepo, rawOrigin, readFonts, root, siteOrigin } = await import("./lib-catalog.mjs");
const { addressed, at, besideOf, documentIn, FRONT, itemName, itemsFor, promptOf, repository, siteBrief } = await import("./lib-registry.mjs");
const { hunksOf, importOf, paletteOf, standalone, wholePage } = await import("./lib-standalone.mjs");
const { fontNotices, thirdParty } = await import("./lib-licenses.mjs");
const { readProofs } = await import("./lib-proofs.mjs");
const { filled, folderReadmes, rootBlocks, table } = await import("./lib-readme.mjs");
const { demands, describe, langOf } = await import("../packages/mcp/catalog.mjs");
const { english: inEnglish, find } = await import("./lib-english.mjs");
const { ABOUT, tokensJson } = await import("../apps/showcase/src/lib/tokens.ts");

const checking = process.argv.includes("--check");
const stale = [];
const [fr, en] = [repository("fr"), repository("en")];
const { components, transitions } = fr;

// Typographie des textes affichés par le site, propre à chaque langue. Le code, les fichiers à copier et les prompts n'y passent pas.
const SHOWN = new Set(["title", "summary", "when", "avoid", "detail", "a11y", "description", "keyboard", "check", "evidence", "html", "notesHtml", "line", "label", "inspiration", "why", "use", "strengths", "limits", "launch", "need", "note", "cost", "what", "without", "niche", "direction", "craft", "change", "role", "uses", "mood", "motion"]);
// Le juge cite les réponses en Markdown : les marques de gras n'ont pas de sens hors de leur page.
const spaced = {
  fr: (text) => text.replace(/\*\*/g, "").replace(/ (?=[:;!?»](?:[\s.,)…»<]|$))/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(?<=\p{L})(?:'|&#39;)(?=[\p{L}\d«]|$)/gu, "’"),
  en: (text) => text.replace(/\*\*/g, "").replace(/(?<=\p{L})(?:'|&#39;)(?=\p{L})|(?<=s)(?:'|&#39;)(?=[\s.,;:)]|$)/gu, "’"),
};
const typeset = (lang, value) =>
  Array.isArray(value)
    ? value.map((one) => typeset(lang, one))
    : typeof value !== "string"
      ? value
      : value
          .split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<[^>]+>)/)
          .map((part, i) => (i % 2 ? part : spaced[lang](part)))
          .join("");

const SITE = "apps/showcase";
const DATA = `${SITE}/src/generated`;
const out = (path, data) => {
  const full = join(root, path);
  const lang = path.startsWith(`${DATA}/en/`) ? "en" : "fr";
  const read = path.startsWith(`${DATA}/`) ? (key, value) => (SHOWN.has(key) ? typeset(lang, value) : value) : null;
  const text = typeof data === "string" ? data : JSON.stringify(data, read, 2) + "\n";
  if (existsSync(full) && readFileSync(full, "utf8") === text) return;
  if (checking && !path.startsWith(SITE)) return void stale.push(path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
/** Retire les fichiers générés qui n'ont plus de source. */
const prune = (folder, keep) => {
  if (!existsSync(join(root, folder))) return;
  for (const f of readdirSync(join(root, folder)))
    if (!keep.has(f)) {
      if (checking && !folder.startsWith(SITE)) stale.push(`${folder}/${f}`);
      else rmSync(join(root, folder, f), { recursive: true });
    }
};

/** La même chose, sous-dossiers compris. */
const pruneDeep = (folder, keep) => {
  if (!existsSync(join(root, folder))) return;
  for (const entry of readdirSync(join(root, folder), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name).slice(root.length).replaceAll("\\", "/");
    if (keep.has(path)) continue;
    if (checking) stale.push(path);
    else rmSync(join(root, path));
  }
};

// --- Les skills en anglais : ce qui passe par le dictionnaire se range à côté de ce qui s'écrit à la main -----
for (const s of en.skills) {
  for (const folder of ["scripts", "assets"]) {
    const own = s.files.filter((f) => f.path.startsWith(`${folder}/`));
    for (const f of own) out(`${s.folder}/${f.path}`, f.content);
    prune(`${s.folder}/${folder}`, new Set(own.map((f) => f.path.slice(folder.length + 1))));
  }
}

// --- Fiches installables, format shadcn --------------------------------------
const ITEM = "https://ui.shadcn.com/schema/registry-item.json";
/** L'index sert à chercher et à choisir : le code, les variables, les props et les prompts restent dans chaque fiche. */
const FOR_USE = new Set(["props", "types", "usage", "prompt", "defaults", "variables", "limits", "launch", "states", "needs", "outline", "principles", "motion"]);
const listed = ({ css: _css, files, meta, ...item }) => ({
  ...item,
  ...(files && { files: files.map(({ content: _content, ...f }) => f) }),
  meta: Object.fromEntries(Object.entries(meta).filter(([key]) => !FOR_USE.has(key))),
});
const REGISTRY = "https://ui.shadcn.com/schema/registry.json";
const publish = (folder, origin) => {
  const [items, english] = [itemsFor(fr, origin), itemsFor(en, origin)];
  for (const item of items) out(`${folder}/r/${item.name}.json`, { $schema: ITEM, ...item });
  for (const item of english) out(`${folder}/r/en/${item.name}.json`, { $schema: ITEM, ...item });
  prune(`${folder}/r`, new Set(["en", ...items.map((i) => `${i.name}.json`)]));
  prune(`${folder}/r/en`, new Set(english.map((i) => `${i.name}.json`)));
  // Le métier d'un site se cherche dans les deux langues : « payroll » mène à la paie, « paie » aussi.
  const both = (all, others) => all.map((item, i) => (item.meta.family === "saas" ? { ...item, meta: { ...item.meta, also: others[i].meta.niche } } : item));
  for (const [name, all] of [["index", both(items, english)], ["index.en", both(english, items)]]) out(`${folder}/${name}.json`, { $schema: REGISTRY, name: config.name, homepage: `https://github.com/${githubRepo}`, items: all.map(listed) });
  return { items, english };
};
const { items, english } = publish("registry", rawOrigin);
publish(`${SITE}/public/registry`, `${siteOrigin}/registry`);
/**
 * registry.json, à la racine : « npx shadcn add compte/dépôt/nom » part de là, puis lit chaque fichier dans le dépôt.
 * Un fichier publié tel quel est désigné à sa place ; un fichier adapté à l'installation est écrit dans registry/files.
 */
const written = new Map();
const kept = (path, content, folder = "") => {
  const source = join(root, path);
  if (existsSync(source) && readFileSync(source, "utf8") === content) return path;
  const base = `registry/files/${path.replace(/^packages\//, "")}`;
  const place = !folder || written.get(base) === content ? base : base.replace("registry/files/", `registry/files/${folder}`);
  if ((written.get(place) ?? content) !== content) throw new Error(`${place} : deux fiches publient ce fichier avec un contenu différent`);
  written.set(place, content);
  return place;
};
const linesOf = [...items.map((i) => ["", i]), ...english.map((i) => ["en/", i])].map(([folder, { meta: _meta, files, ...item }]) =>
  JSON.stringify({ ...item, name: folder + item.name, ...(files && { files: files.map(({ content, path, ...f }) => ({ path: kept(path, content, folder), ...f })) }) }),
);
for (const [place, content] of written) out(place, content);
pruneDeep("registry/files", new Set(written.keys()));
out("registry.json", `{\n"$schema": "${REGISTRY}",\n"name": ${JSON.stringify(config.name)},\n"homepage": "https://github.com/${githubRepo}",\n"items": [\n${linesOf.join(",\n")}\n]\n}\n`);
/** Les seuls chiffres du site : ce que contient réellement registry/index.json. */
const tally = (family) => items.filter((i) => i.meta.family === family).length;
const counts = {
  components: FAMILIES.reduce((n, f) => n + tally(f), 0),
  ...Object.fromEntries(Object.keys(config.categories).map((c) => [c, tally(c)])),
  evalCases: items.reduce((n, i) => n + (i.meta.cases ?? 0), 0),
  recipes: items.reduce((n, i) => n + (i.meta.recipes?.length ?? 0), 0),
};

// --- packages/ui/index.ts ----------------------------------------------------
out(
  "packages/ui/index.ts",
  `// Généré par scripts/build-catalog.mjs. Ne pas modifier ici.\n${FAMILIES.map((f) => components.filter((c) => c.category === f).map((c) => `export * from "./${f}/${c.name}";`).join("\n")).join("\n\n")}\n`,
);

// --- Les README -------------------------------------------------------------
for (const repo of [fr, en]) for (const [path, content] of folderReadmes(repo)) out(path, content);
/** Le dernier relevé d'essais fait foi. Le site charge d'abord les scores, puis les réponses à la demande. */
const latest = existsSync(join(root, "bench/results")) ? readdirSync(join(root, "bench/results")).filter((f) => f.endsWith(".json")).sort().at(-1) : undefined;
const bench = latest ? JSON.parse(readFileSync(join(root, "bench/results", latest), "utf8")) : { model: "", judge: "", date: "", runs: 0, cases: [] };
/** Les critères satisfaits d'un cas, sans le skill ou avec, tous essais confondus. */
const met = (c, arm) => c.runs.flatMap((r) => r[arm].verdicts).filter((v) => v.pass).length;
const sum = (value) => bench.cases.reduce((n, c) => n + value(c), 0);
const measured = { done: bench.cases.length, all: counts.skills, total: sum((c) => c.runs.length * c.criteria.length), without: sum((c) => met(c, "without")), with: sum((c) => met(c, "with")) };
for (const repo of [fr, en]) {
  const path = repo.lang === "fr" ? FRONT : besideOf(FRONT);
  const text = filled(path, readFileSync(join(root, path), "utf8"), rootBlocks(repo, { install: `npx shadcn@latest add ${at(rawOrigin, `${repo.folder}border-beam`)}`, measured }));
  out(path, text.replace(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+?(?=\.git|\/|\)|\s|$)(?=[^\n]*<!-- depot -->)/g, `https://github.com/${githubRepo}`));
}

// --- Le plan des cent sites -----------------------------------------------------
/** Ce qui distingue chaque site de son voisin, lu dans sa fiche et dans son code : le plan ne peut pas vieillir. En français, comme les décisions. */
const planOf = ({ sites }) => {
  const opens = Object.entries(config.heroes).map(([hero, label]) => `${label.toLowerCase()} ${sites.filter((s) => s.hero === hero).length}`);
  const row = (s) => {
    const { paper, ink, tint } = s.look;
    const colors = `${s.moods.includes("dark") ? "sombre" : "clair"} : fond \`${paper}\`, texte \`${ink}\`, accent \`${tint}\``;
    return `| ${s.rank} | **${s.title}**<br>\`${s.name}\` | [${s.inspired.name}](${s.inspired.href}) | ${config.heroes[s.hero]} | ${colors} | ${s.fonts.map((f) => f.family.replace(/ Variable$/, "")).join(" + ")} | ${s.principles.map((one) => one.title).join(" ; ")} |`;
  };
  return [
    "# Le plan des cent sites",
    "Écrit par `pnpm catalog`, d'après la fiche et le code de chaque site : ne pas le modifier ici.",
    "Cent pages d'accueil de logiciels imaginaires, dix familles de dix. Chacune part d'une référence réelle et n'en reprend que des principes : ni code, ni texte, ni logo, ni capture. Le nom de la référence n'est cité que sur la fiche.",
    "**Ce qui varie, et que `scripts/tests/sites.test.mjs` vérifie :** deux voisins n'ouvrent jamais de la même façon ; aucun trio fond, accent et polices ne sert deux fois ; dans une famille, aucune suite de sections ne se répète.",
    `**Les ouvertures :** ${opens.join(", ")}.`,
    ...Object.entries(config.groups.saas).map(([group, label], i) => [`## ${i + 1}. ${label}`, "", "| Rang | Site | Inspiré de | Ouverture | Palette | Polices | Principes repris |", "|---|---|---|---|---|---|---|", ...sites.filter((s) => s.group === group).map(row)].join("\n")),
  ].join("\n\n") + "\n";
};
if (fr.sites.length) out("docs/SAAS_100_PLAN.md", planOf(fr));

// --- llms.txt ----------------------------------------------------------------
const firstSentence = (text) => text.split(/(?<=[.!?]) /)[0];
const section = (title, lines) => (lines.length ? `## ${title}\n\n${lines.join("\n")}\n` : "");
const typesText = (c) => c.types.map((t) => t.code).join("\n\n");
/** Les phrases des index et des fiches en Markdown. `here` écrit un chemin de fichier dans le dépôt, une adresse servie sur le site. */
const TELL = {
  fr: {
    intro: (here, add, mcp) => [
      `Lire d'abord ${here("craft/tokens.css")} (variables), ${here("craft/motion.md")} (mouvement) et ${here("craft/anti-slop.md")} (ce qui est refusé).`,
      `Installer une pièce : \`npx shadcn@latest add ${add("<nom>")}\`. Elle arrive dans \`components/sillage/\`, avec les variables qu'elle emploie. \`sillage-shadcn\` la relie aux couleurs et à l'arrondi d'un projet shadcn. En anglais, textes d'interface et commentaires compris : \`${add("en/<nom>")}\`. Sans shadcn : copier le fichier indiqué et ses imports \`../lib\` et \`../hooks\`.`,
      `Props, types, exemple et prompt de chaque pièce : ${here("llms-full.txt")}. Les mêmes données pour un programme : \`registry/r/<nom>.json\`, champ \`meta\` ; ${here("registry/index.json")} les liste.`,
      `Chercher et récupérer une pièce sans lire de fichier : le serveur MCP, \`${mcp}/mcp\`, en lecture seule, sans compte ni clé. Dans Claude Code : \`claude mcp add --transport http sillage ${mcp}/mcp\`. Le même se lance depuis une copie du dépôt, dossier \`packages/mcp\`.`,
      "Utiliser un skill : la même commande, avec son nom, le pose dans `.claude/skills/<nom>/` du projet. Ailleurs, copier son dossier dans le répertoire de skills de l'agent.\n",
    ],
    demo: (d) => `Composant : \`${d.component}\`.`,
    page: (p) => `Niche : ${p.niche}.`,
    site: (s) => `Pour : ${s.niche}. Inspiré de ${s.inspired.name}.`,
    sets: "Ensembles : plusieurs pièces en une commande",
    license: "Licence",
    skills: "Skills : ",
    whole: (n) => `${n.components} composants, ${n.transitions} transitions, ${n.demos} démos, ${n.saas} sites SaaS, ${n.pages} pages futuristes, ${n.kits} kits, ${n.engines} moteurs, ${n.skills} skills. L'index court est dans \`llms.txt\`, le code dans \`registry/r/<nom>.json\`.`,
    full: "catalogue complet",
    component: (c, install) => [
      `- Installer : \`${install}\``,
      `- Importer : \`import { ${c.export} } from "${importOf(c.path)}"\``,
      `- Code : \`${c.path}\`${c.shared.length ? `, avec ${c.shared.map((f) => `\`${f.path}\``).join(", ")}` : ""}`,
      `- Style : variables \`--sr-*\`, posées par l'installation. Les vôtres, sur \`:root\`, l'emportent\n`,
    ],
    css: (t) => `- Code : \`${t.path}\`, CSS seul, sans dépendance\n`,
    head: ["Nom", "Type", "Défaut", "Rôle"],
    required: "requis",
    parts: { use: "Employer", avoid: "Éviter", needs: "Ce qu'elle demande", example: "Exemple", props: "Propriétés", types: "Types", detail: "Le détail qui compte", ux: "Note UX", a11y: "Accessibilité", keyboard: "Clavier", variables: "Variables" },
    pair: (a, b) => `- ${a} : ${b}`,
  },
  en: {
    intro: (here, add, mcp) => [
      `Read first: ${here("craft/tokens.css")} (variables), ${here("craft/motion.md")} (motion) and ${here("craft/anti-slop.md")} (what gets refused).`,
      `Install a piece: \`npx shadcn@latest add ${add("en/<name>")}\`. It lands in \`components/sillage/\`, with the variables it uses. \`en/sillage-shadcn\` connects it to the colors and radius of a shadcn project. Without \`en/\`, the interface texts and comments are in French. Without shadcn: copy the file and its \`../lib\` and \`../hooks\` imports.`,
      `Props, types, example and prompt of every piece: ${here("llms-full.txt")}. The same data for a program: \`registry/r/en/<name>.json\`, field \`meta\`; ${here("registry/index.en.json")} lists them.`,
      `Search and take a piece without reading any file: the MCP server, \`${mcp}/en/mcp\`, read-only, with no account and no key. In Claude Code: \`claude mcp add --transport http sillage ${mcp}/en/mcp\`. The same one runs from a copy of the repository, folder \`packages/mcp\`.`,
      "Use a skill: the same command, with its name, puts it in `.claude/skills/<name>/` of the project. Elsewhere, copy its folder, in `en/skills/`, into your agent's skills directory.\n",
    ],
    demo: (d) => `Component: \`${d.component}\`.`,
    page: (p) => `Niche: ${p.niche}.`,
    site: (s) => `For: ${s.niche}. Inspired by ${s.inspired.name}.`,
    sets: "Sets: several pieces in one command",
    license: "License",
    skills: "Skills: ",
    whole: (n) => `${n.components} components, ${n.transitions} transitions, ${n.demos} demos, ${n.saas} SaaS sites, ${n.pages} futuristic pages, ${n.kits} kits, ${n.engines} engines, ${n.skills} skills. The short index is in \`llms.txt\`, the code in \`registry/r/en/<name>.json\`.`,
    full: "full catalog",
    component: (c, install) => [
      `- Install: \`${install}\``,
      `- Import: \`import { ${c.export} } from "${importOf(c.path)}"\``,
      `- Code: \`${c.path}\`${c.shared.length ? `, with ${c.shared.map((f) => `\`${f.path}\``).join(", ")}` : ""}`,
      `- Style: \`--sr-*\` variables, set by the install. Yours, on \`:root\`, win\n`,
    ],
    css: (t) => `- Code: \`${t.path}\`, CSS only, no dependency\n`,
    head: ["Name", "Type", "Default", "Role"],
    required: "required",
    parts: { use: "Use it when", avoid: "Avoid it when", needs: "What it needs", example: "Example", props: "Props", types: "Types", detail: "The detail that matters", ux: "UX note", a11y: "Accessibility", keyboard: "Keyboard", variables: "Variables" },
    pair: (a, b) => `- ${a}: ${b}`,
  },
};
/** Le même index, deux lecteurs : dans le dépôt, chaque pièce est un fichier ; sur le site, une adresse. */
const llmsWith = (repo, link, here, origin) => {
  const { categories, domains, title, summary } = repo.config;
  const tell = TELL[repo.lang];
  return [
    `# ${title}\n`,
    `> ${summary}\n`,
    ...tell.intro(here, (name) => at(origin, name), siteOrigin),
    section(categories.saas.label, repo.sites.map((s) => `- [${s.title}](${link(s)}): ${s.line}. ${tell.site(s)}`)),
    section(categories.pages.label, repo.pages.map((p) => `- [${p.title}](${link(p)}): ${p.line}. ${tell.page(p)}`)),
    ...FAMILIES.map((id) => section(categories[id].label, repo.components.filter((c) => c.category === id).map((c) => `- [${c.export}](${link(c)}): ${c.summary}`))),
    section(categories.transitions.label, repo.transitions.map((t) => `- [${t.name}](${link(t)}): ${t.summary}`)),
    section(categories.demos.label, repo.demos.map((d) => `- [${d.title}](${link(d)}): ${d.line}. ${tell.demo(d)}`)),
    section(tell.sets, repo.sets.map((s) => `- [${s.title}](${link(s)}): ${s.line} ${s.pieces.map((name) => `\`${name}\``).join(", ")}`)),
    section(categories.kits.label, repo.kits.map((k) => `- [${k.title}](${link(k)}): ${k.summary}`)),
    section(categories.engines.label, repo.engines.map((e) => `- [${e.title}](${link(e)}): ${firstSentence(e.summary)} ${tell.license} ${e.license}.`)),
    ...Object.entries(domains).map(([id, label]) => section(`${tell.skills}${label}`, repo.skills.filter((s) => s.domain === id).map((s) => `- [${s.name}](${link(s)}): ${firstSentence(s.description)}`))),
  ].filter(Boolean).join("\n");
};
/** Une fiche par pièce : de quoi décider et l'employer juste, sans charger son code. */
function sheetOf(x, { lang, folder }) {
  const { parts, ...tell } = TELL[lang];
  const block = (title, body) => (body ? `## ${title}\n\n${body}\n` : "");
  const start = [`# ${x.title}\n`, `> ${x.summary}\n`];
  const lines =
    x.kind === "transitions"
      ? [
          ...start,
          tell.css(x),
          `${x.notes.replace(/^# .*\n+/, "").trim()}\n`,
          block(parts.needs, demands(x, lang)),
          block("HTML", `\`\`\`html\n${x.markup.trim()}\n\`\`\``),
          block(parts.variables, x.variables.map((v) => `${tell.pair(`\`${v.name}\``, `\`${v.value}\``)}${v.description ? `, ${v.description}` : ""}`).join("\n")),
        ]
      : [
          ...start,
          ...tell.component(x, `npx shadcn@latest add ${siteOrigin}/registry/r/${folder}${x.name}.json`),
          block(parts.use, x.when),
          block(parts.avoid, x.avoid),
          block(parts.needs, demands(x, lang)),
          block(parts.example, `\`\`\`tsx\n${x.usage}\n\`\`\``),
          block(parts.props, table(tell.head, x.props.map((p) => [`\`${p.name}\`${p.required ? ` (${tell.required})` : ""}`, `\`${p.type}\``, p.default ? `\`${p.default}\`` : "", p.description]))),
          block(parts.types, x.types.length && `\`\`\`ts\n${typesText(x)}\n\`\`\``),
          block(parts.detail, x.detail),
          block(parts.ux, x.ux && `${x.ux.note}\n\n[${x.ux.source.label}](${x.ux.source.href})`),
          block(parts.a11y, x.a11y),
          block(parts.keyboard, (x.keyboard ?? []).map(([key, effect]) => tell.pair(key, effect)).join("\n")),
        ];
  return lines.filter(Boolean).join("\n");
}
// Tout le catalogue en un fichier, prompts remplis. Il se lit dans le même registre que le serveur MCP : les deux disent la même chose.
const fullOf = (repo, all) =>
  [
    `# ${repo.config.title}, ${TELL[repo.lang].full}\n`,
    `> ${repo.config.summary}\n`,
    `${TELL[repo.lang].whole(counts)}\n`,
    ...Object.entries(repo.config.categories).map(([id, { label, line }]) => `# ${label}\n\n${line}\n\n${all.filter((i) => i.meta.family === id).map((i) => describe(i, { level: 2, lang: repo.lang })).join("\n")}`),
  ].join("\n");

const inRepo = (folder) => (x) => (x.kind === "kits" ? x.folder : x.kind === "sets" ? `registry/r/${folder}${itemName(x)}.json` : x.path);
out("llms.txt", llmsWith(fr, inRepo(""), (path) => `\`${path}\``, rawOrigin));
out("en/llms.txt", llmsWith(en, (x) => `../${inRepo("en/")(x)}`, (path) => `\`${/^craft\/.*\.md$/.test(path) ? path.replace("craft/", "en/") : path}\``, rawOrigin));
out("llms-full.txt", fullOf(fr, items));
for (const [repo, all] of [[fr, items], [en, english]]) {
  const start = `${SITE}/public/${repo.folder}`;
  const link = (x) => (x.kind === "components" || x.kind === "transitions" ? `/${repo.folder}llms/${x.name}.md` : `/registry/r/${repo.folder}${itemName(x)}.json`);
  out(`${start}llms.txt`, llmsWith(repo, link, (path) => `[${path}](/${/^(?:llms-full\.txt|craft\/.*)$/.test(path) ? repo.folder : ""}${path})`, `${siteOrigin}/registry`));
  out(`${start}llms-full.txt`, fullOf(repo, all));
  for (const x of [...repo.components, ...repo.transitions]) out(`${start}llms/${x.name}.md`, sheetOf(x, repo));
  prune(`${start}llms`, new Set([...components, ...transitions].map((c) => `${c.name}.md`)));
}
out(`${SITE}/public/en/site.webmanifest`, readFileSync(join(root, SITE, "public/site.webmanifest"), "utf8").replace('"lang": "fr"', '"lang": "en"').replace('"start_url": "/"', '"start_url": "/en/"'));
// Les variables : la feuille elle-même, puis un fichier par mode pour un outil de design ou de construction.
const sheet = readFileSync(join(root, "craft/tokens.css"), "utf8");
for (const { lang, folder, missing } of [fr, en]) {
  const [css, say] = lang === "fr" ? [sheet, (text) => text] : [inEnglish("craft/tokens.css", sheet, missing), find];
  out(`${SITE}/public/${folder}craft/tokens.css`, css);
  for (const mode of ["dark", "light"]) out(`${SITE}/public/${folder}craft/${mode}.tokens.json`, tokensJson(css, mode, say(ABOUT[mode])));
}
/** Les polices des pages : une règle par fichier, que le navigateur ne télécharge que pour la page qui l'emploie. */
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
/** La police du code est déjà celle du site : elle n'a pas besoin d'une seconde règle. */
const face = (family, { file, weight, stretch, style }) =>
  `@font-face {\n  font-family: "${family}";\n  src: url("/fonts/${file}") format("woff2");\n  font-weight: ${weight};\n${stretch ? `  font-stretch: ${stretch};\n` : ""}${style ? `  font-style: ${style};\n` : ""}  font-display: swap;\n  unicode-range: ${LATIN};\n}`;
out(`${SITE}/src/styles/fonts.css`, `/* Écrit par « pnpm catalog » d'après packages/pages/fonts.json. Licences : public/fonts/LICENSES.txt. */\n${Object.entries(readFonts()).filter(([, { bundled }]) => !bundled).flatMap(([family, { faces }]) => faces.map((one) => face(family, one))).join("\n")}\n`);
out(`${SITE}/public/fonts/LICENSES.txt`, fontNotices());
out(`${SITE}/public/LICENSE.txt`, readFileSync(join(root, "LICENSE"), "utf8"));
const others = thirdParty();
out("THIRD_PARTY_LICENSES.md", others);
out(`${SITE}/public/THIRD_PARTY_LICENSES.txt`, others.replace("[LICENSE](LICENSE)", "/LICENSE.txt").replace("[licenses/GPL-3.0.txt](licenses/GPL-3.0.txt)", "/GPL-3.0.txt"));
out(`${SITE}/public/GPL-3.0.txt`, readFileSync(join(root, "licenses/GPL-3.0.txt"), "utf8"));

// --- Données du site ---------------------------------------------------------
const highlighter = await createHighlighter({
  themes: [createCssVariablesTheme({ name: "sillage", variablePrefix: "--code-" })],
  langs: ["tsx", "ts", "css", "html", "json", "bash", "sql", "markdown", "glsl", "python"],
});
/** Quatre tons suffisent, une lettre chacun : le reste du code garde la couleur du texte. Un style par mot pesait quatre fois plus. */
const TONES = { comment: "c", keyword: "k", punctuation: "k", string: "s", "string-expression": "s", constant: "n" };
const safe = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const colored = (code, lang) =>
  highlighter
    .codeToTokens(code, { lang, theme: "sillage" })
    .tokens.map((line) => {
      let html = "";
      let tone = "";
      for (const { content, color } of line) {
        // Une espace n'a pas de couleur : elle ne coupe pas le ton en cours.
        const next = content.trim() ? (TONES[/--code-token-([\w-]+)/.exec(color ?? "")?.[1]] ?? "") : tone;
        if (next !== tone) html += `${tone && "</span>"}${next && `<span class="${next}">`}`;
        tone = next;
        html += safe(content);
      }
      return `${html}${tone && "</span>"}`;
    })
    .join("\n");
// Colorer prend les deux tiers du temps : ce qui l'a déjà été est gardé d'une fois sur l'autre, hors de Git.
const paintedAt = join(root, "node_modules/.cache/sillage-research", `couleurs-2-${JSON.parse(readFileSync(join(root, "node_modules/shiki/package.json"), "utf8")).version}.json`);
const before = (() => {
  try {
    return new Map(Object.entries(JSON.parse(readFileSync(paintedAt, "utf8"))));
  } catch {
    return new Map();
  }
})();
const painted = new Map();
const paint = (code, lang) => {
  const key = createHash("sha1").update(`${lang}\n${code}`).digest("base64url");
  const html = painted.get(key) ?? before.get(key) ?? `<pre><code>${colored(code.trimEnd(), lang)}</code></pre>`;
  painted.set(key, html);
  return html;
};
const known = new Set(highlighter.getLoadedLanguages());
/** La langue du document en cours. */
let tongue = "fr";
/** Deux tableaux d'un même document ont parfois les mêmes colonnes : à partir du second, son rang les distingue. */
const ranked = (html) => {
  const seen = new Map();
  return html.replace(/(?<=<div class="wide" tabindex="0" role="region" aria-label=")[^"]+/g, (name) => {
    const rank = (seen.get(name) ?? 0) + 1;
    seen.set(name, rank);
    return rank === 1 ? name : `${name} (${rank})`;
  });
};
marked.use({
  // Ici, un retour à la ligne est voulu : une ligne par heure dans un journal, une par champ dans un rapport.
  breaks: true,
  renderer: {
    // Dans un texte, le bloc défile seul : le clavier doit pouvoir s'y poser. Ailleurs, la zone qui l'entoure s'en charge.
    code: ({ text, lang }) => paint(text, known.has(lang ?? "") ? lang : "text").replace("<pre>", '<pre tabindex="0">'),
    // Un tableau plus large que la colonne défile seul lui aussi, sans perdre son rôle de tableau.
    table({ header, rows }) {
      const row = (cells) => this.tablerow({ text: cells.map((cell) => this.tablecell(cell)).join("") });
      const about = header.map((cell) => cell.text.replace(/[`*"<>]/g, "")).filter(Boolean).join(", ");
      // La case vide, en haut à gauche, n'intitule rien.
      const head = row(header).replace(/<th[^>]*><\/th>/g, "<td></td>");
      return `<div class="wide" tabindex="0" role="region" aria-label="${tongue === "fr" ? "Tableau\u00a0:" : "Table:"} ${about}"><table><thead>${head}</thead><tbody>${rows.map(row).join("")}</tbody></table></div>\n`;
    },
    // Une case à cocher de document n'est pas une commande : la puce suffit.
    checkbox: () => "",
  },
  hooks: { postprocess: (html) => ranked(html) },
});
/** Dans un skill anglais, « (*certificat de travail*) » est le nom français d'un papier : un lecteur d'écran change de voix pour le dire. */
const french = (text) => text.replace(/\(\*([^*\n]+)\*\)/g, '(<em lang="fr">$1</em>)');
/** Le HTML d'un texte cité se lit, il ne s'exécute pas. */
const quoted = (tokens) => {
  marked.walkTokens(tokens, (t) => t.type === "html" && Object.assign(t, { type: "text", text: t.raw, escaped: false }));
  return ranked(marked.parser(tokens));
};
/** Une demande de personne : son code reste du code. */
const asked = (text) => quoted(marked.lexer(text));
/** Une réponse d'agent s'insère sous un h2 du site : ses titres commencent donc à h3, sans changer leur ordre. */
const nested = (text) => {
  const tokens = marked.lexer(text);
  const depths = [];
  marked.walkTokens(tokens, (t) => t.type === "heading" && depths.push(t.depth));
  const shift = 3 - Math.min(...depths, 3);
  marked.walkTokens(tokens, (t) => {
    if (t.type === "heading") t.depth = Math.min(6, t.depth + shift);
  });
  // Plus bas sur la page, le skill a parfois un tableau aux mêmes colonnes : celui-ci dit d'où il vient.
  return quoted(tokens).replaceAll('aria-label="Tableau\u00a0:', 'aria-label="Tableau de la réponse\u00a0:').replaceAll('aria-label="Table:', 'aria-label="Table in the answer:');
};

const proofs = await readProofs(components.map((c) => c.name));
/** Les lignes colorées qui changent quand les textes d'un composant passent en anglais. Le reste du code ne voyage qu'une fois. */
function englishOf(c, repo, body, demo) {
  const own = repo.texts.get(c.name);
  if (own.source === c.source) return [];
  const translated = standalone(own, demo, repo.lang).body;
  const lit = paint(translated, "tsx").split("\n");
  let shift = 0;
  return hunksOf(body, translated).map(([at, cut, lines]) => {
    const from = at + shift;
    shift += lines.length - cut;
    return [at, cut, lit.slice(from, from + lines.length)];
  });
}
/**
 * Les classes d'un seul site. Cent sites dans la feuille commune la rendraient lourde pour tout le monde : chacun apporte la sienne avec son code.
 * Le thème est celui de Tailwind, sans aucune variable du dépôt : ce que voit une personne qui copie la page chez elle.
 */
const stylesOf = (s) => `${[
  `/* Écrit par « pnpm catalog » : les classes du site ${s.title}, et elles seules. */`,
  "@layer theme, base, components, utilities;",
  '@import "tailwindcss/theme.css" layer(theme) theme(reference);',
  '@import "tailwindcss/utilities.css" layer(utilities) source(none);',
  ...[s, ...s.shared].map(({ path }) => `@source "../../../../../${path}";`),
].join("\n")}\n`;
/** Tout ce que le site affiche, dans une langue. */
function siteData(repo) {
  const { lang, folder, config: names } = repo;
  const data = `${DATA}${folder && `/${folder.slice(0, -1)}`}`;
  const shown = (text) => typeset(lang, text);
  tongue = lang;
  const keep = new Set();
  const detail = (kind, name, value) => {
    keep.add(`${kind}.${name}.json`);
    out(`${data}/items/${kind}.${name}.json`, { kind, name, ...value });
  };
  for (const c of repo.components) {
    const { title, category, tags, summary, when, avoid, detail: why, a11y, ux, keyboard = [], props, path, exampleData, shared, needs, weight } = c;
    const demo = c.demo ? readFileSync(join(root, c.demo), "utf8") : "";
    const single = standalone(c, demo, lang);
    detail("components", c.name, {
      title, category, tags, summary, when, avoid, detail: why, a11y, ux, keyboard, export: c.export, props, path, needs, weight,
      proofs: proofs.get(c.name),
      typesHtml: c.types.length ? paint(typesText(c), "ts") : "",
      shared: shared.map((f) => f.path),
      dependencies: c.dependencies,
      devDependencies: c.devDependencies,
      data: exampleData,
      imports: single.imports,
      // Le site en déduit le texte à copier : l'envoyer aussi alourdissait chaque fiche d'un tiers.
      bodyHtml: paint(single.body, "tsx"),
      english: englishOf(c, repo, single.body, demo),
    });
  }
  for (const t of repo.transitions) {
    const { title, summary, path, css, markup, notes, variables, tags, needs, lines } = t;
    detail("transitions", t.name, { title, category: "transitions", tags, summary, path, needs, lines, css, markup, markupHtml: paint(markup, "html"), notes, notesHtml: marked.parse(notes), variables });
  }
  for (const s of repo.skills) {
    detail("skills", s.name, {
      title: s.title,
      domain: s.domain,
      description: s.description,
      path: s.path,
      folder: s.folder,
      source: s.source,
      html: marked.parse((lang === "en" ? french : String)(s.body.replace(/^#\s+.+$/m, ""))),
      cases: (s.evals?.cases ?? []).map(({ input, ...c }) => ({ ...c, html: asked(input) })),
      files: s.files,
    });
  }
  for (const e of repo.engines) detail("engines", e.name, { ...e, prompt: promptOf(e, repo, rawOrigin), recipes: e.recipes.map(({ code, ...r }) => ({ ...r, codeHtml: paint(code, langOf(r.file)) })) });
  for (const p of repo.pages) {
    const { title, line, summary, niche, direction, craft, change, palette, fonts, sources, path, group, lines, dependencies, devDependencies } = p;
    detail("pages", p.name, {
      title, line, summary, niche, direction, craft, change, palette, sources, path, group, lines, dependencies, devDependencies,
      export: p.export,
      fonts: fonts.map(({ family, title: name, role, package: from, copyright }) => ({ family, name, role, from, copyright })),
    });
    detail("code", p.name, { html: paint(wholePage(p), "tsx") });
  }
  // Un site a son propre dossier : la fiche, son code et sa feuille de style n'arrivent qu'avec lui, et la galerie n'a que ses cartes.
  const own = (file, value) => {
    out(`${data}/saas/${file}`, value);
    return file;
  };
  const sites = repo.sites.flatMap((s) => {
    const { title, line, summary, niche, mood, motion, uses, principles, inspired, hero, moods, palette, look, fonts, outline, path, group, lines, dependencies, devDependencies } = s;
    return [
      own(`${s.name}.json`, {
        name: s.name, title, line, summary, niche, mood, motion, uses, inspired, hero, moods, palette, path, group, lines, dependencies, devDependencies,
        principles: principles.map((p) => ({ ...p, text: shown(p.text) })),
        outline: outline.map((one) => ({ ...one, text: shown(one.text) })),
        look: Object.fromEntries(Object.entries(look).filter(([, value]) => typeof value !== "string")),
        export: s.export,
        fonts: fonts.map(({ family, title: name, role, package: from, copyright }) => ({ family, name, role, from, copyright })),
        prompt: siteBrief(s, repo),
      }),
      own(`${s.name}.code.json`, { html: paint(wholePage(s), "tsx") }),
      // Les classes sont les mêmes dans les deux langues.
      ...(lang === "fr" ? [own(`${s.name}.css`, stylesOf(s))] : []),
    ];
  });
  const cards = repo.sites.map(({ name, title, line, niche, group, hero, moods, look, inspired, uses, summary, fonts }, i) => ({ name, title, line, niche, also: (lang === "fr" ? en : fr).sites[i].niche, group, hero, moods, back: look.paper, inspired: inspired.name, text: `${summary} ${uses.join(" ")}`, fonts: fonts.map((f) => f.title) }));
  prune(`${data}/saas`, new Set([...sites, own("index.json", cards)]));
  for (const k of repo.kits) detail("kits", k.name, { title: k.title, summary: k.summary, line: k.line, path: k.path, folder: k.folder, launch: k.launch, states: k.states, components: k.components, prompt: promptOf(k, repo, rawOrigin), files: k.files.map(({ content, ...f }) => ({ ...f, html: paint(content, langOf(f.name)) })) });
  prune(`${data}/items`, keep);

  for (const name of ["motion", "anti-slop"]) {
    const { text } = documentIn(lang, name, repo.missing);
    out(`${SITE}/public/${folder}craft/${name}.md`, text);
    out(`${data}/docs/${name}.json`, { title: text.match(/^#\s+(.+)$/m)?.[1] ?? name, text, html: marked.parse(text.replace(/^#\s+.+$/m, "")) });
  }
  // Un guide : un titre, un chapeau, le corps, puis le prompt qui en fait faire autant à un agent.
  const guides = {};
  for (const name of ["installer", "blender", "open-ui"]) {
    const { path, text: written } = documentIn(lang, `guide-${name}`, repo.missing);
    out(path, addressed(readFileSync(join(root, path), "utf8")));
    const text = addressed(written);
    const [, title, summary, body, prompt] = text.match(/^# (.+)\n\n(.+)\n\n([\s\S]+?)\n```prompt\n([\s\S]+?)\n```\s*$/) ?? [];
    if (!prompt) throw new Error(`${path} : titre, chapeau ou prompt absent`);
    out(`${data}/docs/${name}.json`, { title, summary: marked.parseInline(summary), text, html: marked.parse(body), prompt });
    guides[name] = { title: shown(title), summary: shown(firstSentence(summary.replace(/`|\[([^\]]+)\]\([^)]+\)/g, "$1"))) };
  }

  const titles = new Map(repo.skills.map((s) => [s.name, s.title]));
  const { cases, ...about } = bench;
  out(`${data}/bench.json`, {
    ...about,
    file: latest ? `bench/results/${latest}` : "",
    cases: cases.map((c) => ({ skill: c.skill, caseId: c.caseId, title: lang === "fr" ? c.title : (titles.get(c.skill) ?? c.title), total: c.runs.length * c.criteria.length, without: met(c, "without"), with: met(c, "with") })),
  });
  // Les demandes et les réponses des essais sont en français : les deux sites lisent les mêmes.
  if (lang === "fr") {
    const show = (c, r) => ({ ...r, html: c.render === "html" ? null : nested(r.text) });
    for (const c of cases) out(`${data}/bench/${c.skill}.json`, { ...c, input: undefined, asked: asked(c.input), runs: c.runs.map((r) => ({ without: show(c, r.without), with: show(c, r.with) })) });
    prune(`${data}/bench`, new Set(cases.map((c) => `${c.skill}.json`)));
  }

  const shelf = ({ name, title, category, tags, lines, line, rank, span, mini, group }) => {
    if (!line) throw new Error(`${category}/${name} : la fiche n'a pas de « line »`);
    return { name, title, category, tags, lines, line, rank: rank ?? 999, span, mini, group };
  };
  // Toutes les pages chargent cet index : il n'a que de quoi dessiner le menu et les cartes. Les longs textes sont dans les trois fichiers qui suivent.
  out(`${data}/catalog.json`, {
    githubRepo,
    site: siteOrigin,
    agentLogos: config.agentLogos !== false,
    summary: shown(names.summary),
    publisher: { anonymous: false, name: "", address: "", contact: "", xHandle: "", host: "", ...config.publisher },
    guides,
    browsers: repo.browsers,
    palette: paletteOf(["paper", "side", "surface", "card", "lift", "ink", "ink-2", "ink-3", "edge", "mark", "on-mark", "mark-wash"]),
    counts,
    categories: names.categories,
    domains: names.domains,
    tags: names.tags,
    groups: Object.fromEntries(Object.entries(names.groups).map(([family, groups]) => [family, Object.fromEntries(Object.entries(groups).map(([id, label]) => [id, shown(label)]))])),
    engineNeeds: names.engineNeeds,
    heroes: names.heroes,
    moods: names.moods,
    components: repo.components.map(shelf),
    transitions: repo.transitions.map(shelf),
    // Cent sites : l'index n'en garde que le nom. Leurs cartes sont dans saas/index.json.
    saas: repo.sites.map(({ name, title, group }) => ({ name, title, group })),
    pages: repo.pages.map(({ name, title, line, niche, group, palette, fonts }) => ({ name, title, line, niche, group, back: palette[0].value, fonts: fonts.map((f) => f.title) })),
    demos: repo.demos.map(({ kind: _kind, rank: _rank, inspiration: _inspiration, why: _why, use: _use, avoid: _avoid, ...d }) => d),
    engines: repo.engines.map(({ name, title, line, group }) => ({ name, title, line, group })),
    sets: repo.sets.map(({ kind: _kind, ...s }) => s),
    kits: repo.kits.map(({ name, title, line, components: used, files }) => ({ name, title, line, components: used, files: files.length })),
    skills: repo.skills.map((s) => ({
      name: s.name,
      title: s.title,
      domain: s.domain,
      cases: s.evals?.cases?.length ?? 0,
      script: s.files.some((f) => f.path.startsWith("scripts/")),
    })),
  });
  const told = (list, key) => Object.fromEntries(list.map((x) => [x.name, shown(x[key])]));
  out(`${data}/texts.json`, { pieces: told([...repo.components, ...repo.transitions], "summary"), engines: told(repo.engines, "summary"), kits: told(repo.kits, "summary"), skills: told(repo.skills, "description") });
  out(`${data}/reasons.json`, Object.fromEntries(repo.demos.map(({ name, inspiration, why, use, avoid }) => [name, { inspiration, why, use, avoid }])));
  out(`${data}/engines.json`, repo.engines.map(({ kind: _kind, folder: _folder, recipes, ...e }) => ({ ...e, recipes: recipes.length, poster: recipes[0].film ?? `${e.name}-${recipes[0].id}`, film: recipes[0].film ? `${recipes[0].film}.mp4` : `${e.name}-${recipes[0].id}.webm` })));
}
siteData(fr);
siteData(en);

if (painted.size !== before.size || [...painted.keys()].some((key) => !before.has(key))) {
  // Écrit à côté puis renommé : deux générations en même temps ne se gênent pas.
  mkdirSync(dirname(paintedAt), { recursive: true });
  writeFileSync(`${paintedAt}.${process.pid}`, JSON.stringify(Object.fromEntries(painted)));
  renameSync(`${paintedAt}.${process.pid}`, paintedAt);
}

const missing = new Map(en.missing.map((m) => [m.text, m]));
if (missing.size) {
  console.error(`${missing.size} textes n'ont pas d'anglais : ils restent en français dans la version anglaise. « pnpm english » les liste.`);
  if (checking) process.exit(1);
}
if (stale.length) {
  console.error(`Fichiers générés périmés, lancer « pnpm catalog » :\n${stale.join("\n")}`);
  process.exit(1);
}
console.log(`Catalogue : ${counts.components} composants, ${counts.transitions} transitions, ${counts.demos} démos, ${counts.saas} sites, ${counts.pages} pages, ${counts.kits} kits, ${counts.engines} moteurs, ${counts.skills} skills.`);
