/**
 * Les README que le dépôt écrit sur lui-même, dans les deux langues : « README.md » en français, « README.en.md » à côté. À la racine, l'anglais est devant.
 * Ceux des familles se génèrent en entier. Dans ceux de la racine, seul ce qui est entre deux balises change : le catalogue, la commande, la mesure.
 */
import { FAMILIES } from "./lib-catalog.mjs";

const cell = (text) => String(text ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
export const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");
const generated = "<!-- Généré par `pnpm catalog` : modifier les fiches, pas ce fichier. -->";
const firstSentence = (text) => text.split(/(?<=\.) /)[0];

const WORDS = {
  fr: {
    file: "README.md",
    twin: "[English](README.en.md)",
    piece: ["Composant", "Ce qu'il fait", "Étiquettes"],
    pieces: "Chaque composant a sa fiche dans `<nom>.meta.json` : quand l'employer, quand l'éviter, accessibilité, clavier.",
    transition: ["Transition", "La question à laquelle elle répond", "Lignes"],
    transitions: "Un dossier par transition : `transition.css` (à copier), `markup.html` (la structure attendue), `fiche.md` (quand, pas quand, le détail qui compte). Les variables sont sur `:root`, préfixées par le nom de la transition ; les `--sr-*` sont facultatives, une valeur de repli les suit.",
    whole_page: ["Page", "Ce qu'elle montre", "Niche", "Polices"],
    whole_pages: "Un dossier par page : `page.tsx` et sa fiche `page.json` (niche, direction artistique, palette, ce qui est à garder, ce qui est à remplacer). Les outils communs sont dans `lib`, les polices et leurs licences dans `fonts.json`. Chaque page a sa propre palette et n'emploie aucune variable du dépôt.",
    site: ["Site", "Ce qu'il montre", "Métier", "Ouverture", "D'après"],
    sites: "Un dossier par site : `page.tsx` et sa fiche `site.json` (métier, référence, trois principes). Les briques communes sont dans `kit`, les polices et leurs licences dans `packages/pages/fonts.json`. Chaque site a sa palette, écrite dans son `LOOK`, et n'emploie aucune variable du dépôt.\n\nRien n'est repris des références : ni texte, ni logo, ni code, ni image. Elles sont citées pour ce qu'elles apprennent. Les marques, les clients et les prix des cent sites sont inventés, et chaque pied de page le dit.",
    demo: ["Démo", "Le geste", "Montée avec"],
    demos: "Une fiche par démo : d'où vient l'idée, pourquoi le geste marche, quand l'employer, quand l'éviter. La mise en scène est celle du composant, sur le site.",
    skill: ["Skill", "À quoi il sert"],
    skills: {
      folder: "skills",
      use: "Pour en utiliser un, copier son dossier dans `.claude/skills/` (ou l'équivalent de votre agent).",
      end: "Chaque dossier contient `SKILL.md` (la méthode) et `eval.json` (5 demandes, leurs critères, dont un piège). Certains ajoutent un script exécutable. En anglais : [`en/skills`](../en/skills/README.md).",
    },
    whole: ["Famille", "Pièces", "Ce qu'on y trouve"],
    names: "Toutes les pièces, par nom",
    group: (label, list) => `- ${label} : ${list}`,
    measured: ({ done, all, total, without, with: helped }) =>
      `${done} skills sur ${all} ont été mesurés, sans et avec, sur les mêmes demandes : ${without} critères satisfaits sur ${total} sans, ${helped} avec. La méthode, les ratés et les limites sont dans [\`bench/\`](bench/README.md).${done < all ? " Les autres ont une procédure et des cas d'essai, pas encore de résultat." : ""}`,
  },
  en: {
    file: "README.en.md",
    twin: "[Français](README.md)",
    piece: ["Component", "What it does", "Tags"],
    pieces: "Each component has its sheet in `<name>.meta.json`: when to use it, when to avoid it, accessibility, keyboard.",
    transition: ["Transition", "The question it answers", "Lines"],
    transitions: "One folder per transition: `transition.css` (to copy), `markup.html` (the expected structure), `fiche.md` (when, when not, the detail that matters). The variables sit on `:root`, prefixed with the name of the transition; the `--sr-*` ones are optional and always followed by a fallback.",
    whole_page: ["Page", "What it shows", "Niche", "Fonts"],
    whole_pages: "One folder per page: `page.tsx` and its sheet `page.json` (niche, art direction, palette, what to keep, what to replace). The shared tools are in `lib`, the fonts and their licenses in `fonts.json`. Each page has its own palette and uses no variable of the repository.",
    site: ["Site", "What it shows", "Trade", "Opening", "After"],
    sites: "One folder per site: `page.tsx` and its sheet `site.json` (trade, reference, three principles). The shared bricks are in `kit`, the fonts and their licenses in `packages/pages/fonts.json`. Each site has its own palette, written in its `LOOK`, and uses no variable of the repository.\n\nNothing is taken from the references: no text, no logo, no code, no image. They are named for what they teach. The brands, customers and prices of the hundred sites are made up, and every footer says so.",
    demo: ["Demo", "The gesture", "Built with"],
    demos: "One sheet per demo: where the idea comes from, why the gesture works, when to use it, when to avoid it. The staging is that of the component, on the site.",
    skill: ["Skill", "What it is for"],
    skills: {
      folder: "en/skills",
      use: "To use one, copy its folder into `.claude/skills/` (or whatever your agent uses).",
      end: "Each folder holds `SKILL.md` (the method). Some add a script to run. The method was written and measured in French: that version, with its 5 evaluation cases, is in [`skills`](../../skills/README.md).",
    },
    whole: ["Family", "Pieces", "What you will find"],
    names: "Every piece, by name",
    group: (label, list) => `- ${label}: ${list}`,
    measured: ({ done, all, total, without, with: helped }) =>
      `${done} of the ${all} skills have been measured, without and with, on the same requests: ${without} criteria met out of ${total} without, ${helped} with. The method, the failures and the limits are in [\`bench/\`](bench/README.en.md).${done < all ? " The others have a procedure and test cases, no result yet." : ""}`,
  },
};

/** Les fichiers entièrement générés : [chemin, contenu]. */
export function folderReadmes({ lang, config, components, transitions, demos, pages, sites, skills }) {
  const say = WORDS[lang];
  const page = (folder, { label, line }, ...parts) => [`${folder}/${say.file}`, [generated, `# ${label}`, say.twin, line, ...parts].join("\n\n") + "\n"];
  const byGroup = (family, list, head, row) =>
    Object.entries(config.groups[family]).map(([id, label]) => `## ${label}\n\n${table(head, list.filter((x) => x.group === id).map(row))}`);
  const files = FAMILIES.map((family) =>
    page(`packages/ui/${family}`, config.categories[family], ...byGroup(family, components.filter((c) => c.category === family), say.piece, (c) => [`[\`${c.export}\`](./${c.name}.tsx)`, c.summary, c.tags.map((t) => config.tags[t]).join(", ")]), say.pieces),
  );
  files.push(
    page("craft/transitions", config.categories.transitions, ...byGroup("transitions", transitions, say.transition, (t) => [`[\`${t.name}\`](./${t.name}/transition.css)`, t.summary, t.lines]), say.transitions),
    page("packages/pages", config.categories.pages, ...byGroup("pages", pages, say.whole_page, (p) => [`[${p.title}](./${p.name}/page.tsx)`, p.line, p.niche, p.fonts.map((f) => f.title).join(", ")]), say.whole_pages),
    page("packages/saas-sites", config.categories.saas, ...byGroup("saas", sites, say.site, (s) => [`[${s.title}](./${s.name}/page.tsx)`, s.line, s.niche, config.heroes[s.hero], `[${s.inspired.name}](${s.inspired.href})`]), say.sites),
    page("packages/demos", config.categories.demos, ...byGroup("demos", demos, say.demo, (d) => [`[${d.title}](./${d.path.split("/").at(-1)})`, d.line, `\`${d.component}\``]), say.demos),
  );
  // Les skills ont déjà un dossier par langue : le nom du fichier reste README.md.
  const { folder, use, end } = say.skills;
  const { label, line } = config.categories.skills;
  const domains = Object.entries(config.domains).map(([id, name]) => `## ${name}\n\n${table(say.skill, skills.filter((s) => s.domain === id).map((s) => [`[\`${s.name}\`](.${s.path.slice(folder.length)})`, firstSentence(s.description)]))}`);
  files.push([`${folder}/README.md`, [generated, `# ${label}`, line, use, ...domains, end].join("\n\n") + "\n"]);
  return files;
}

const PLACES = { saas: "packages/saas-sites", transitions: "craft/transitions", pages: "packages/pages", demos: "packages/demos", kits: "packages/saas-kits", engines: "packages/motion-hub", ...Object.fromEntries(FAMILIES.map((f) => [f, `packages/ui/${f}`])) };
/** Ce qui se remplit dans le README de la racine, par balise. */
export function rootBlocks({ lang, config, components, transitions, demos, pages, sites, kits, engines, skills }, { install, measured }) {
  const say = WORDS[lang];
  const { categories, groups, domains } = config;
  const code = (name) => `\`${name}\``;
  const shelves = [
    ["saas", sites, (s) => s.title, groups.saas, "group"],
    ["pages", pages, (p) => p.title, groups.pages, "group"],
    ...FAMILIES.map((id) => [id, components.filter((c) => c.category === id), (c) => code(c.export), groups[id], "group"]),
    ["transitions", transitions, (t) => code(t.name), groups.transitions, "group"],
    ["demos", demos, (d) => d.title, groups.demos, "group"],
    ["kits", kits, (k) => k.title],
    ["engines", engines, (e) => e.title, groups.engines, "group"],
    ["skills", skills, (s) => code(s.name), domains, "domain"],
  ];
  const place = (id) => (id === "skills" ? `${say.skills.folder}/README.md` : `${PLACES[id]}/${say.file}`);
  const names = shelves.map(([id, list, write, kinds, key]) => {
    const lines = kinds ? Object.entries(kinds).map(([kind, label]) => say.group(label, list.filter((x) => x[key] === kind).map(write).join(", "))) : [`- ${list.map(write).join(", ")}`];
    return `**${categories[id].label}**\n\n${lines.join("\n")}`;
  });
  return {
    catalogue: `${table(say.whole, shelves.map(([id, list]) => [`[${categories[id].label}](${place(id)})`, list.length, categories[id].line]))}\n\n<details>\n<summary>${say.names}</summary>\n\n${names.join("\n\n")}\n\n</details>`,
    installer: `\`\`\`bash\n${install}\n\`\`\``,
    mesure: say.measured(measured),
  };
}
/** Le même texte, balises remplies. Une paire manquante arrête tout : le README ne vieillit pas en silence. */
export function filled(path, text, blocks) {
  for (const [tag, content] of Object.entries(blocks)) {
    const [open, close] = [`<!-- ${tag} -->`, `<!-- /${tag} -->`];
    const [from, to] = [text.indexOf(open), text.indexOf(close)];
    if (from < 0 || to < from) throw new Error(`${path} : il manque la paire de balises ${open} … ${close}.`);
    text = `${text.slice(0, from)}${open}\n${content}\n${text.slice(to)}`;
  }
  return text;
}
