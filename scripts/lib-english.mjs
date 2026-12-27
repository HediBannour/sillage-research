/**
 * L'anglais du dépôt. Le code, les fiches et les guides s'écrivent en français ; chaque texte a son anglais dans un dictionnaire.
 * Le site en anglais et les fiches « en/ » sont le même dépôt, lu à travers ces dictionnaires.
 *
 * Un dictionnaire : { "same": [textes identiques dans les deux langues], "texts": { "français": "anglais" }, "only": { "un dossier ou un fichier": { "français": "anglais" } } }.
 * « only » est pour un mot court dont le sens change avec l'endroit : « Entrée » est une touche du clavier, et une prise sur un synthétiseur.
 * Un site entier a son dictionnaire à lui, qui ne vaut que dans son dossier : cent sites peuvent dire « Essayer » chacun à sa façon.
 * La clé est le texte tel qu'il est écrit dans le fichier. Le changer sans changer son anglais se voit aussitôt : rien ne vieillit en silence.
 * scripts/check-english.mjs liste ce qui manque et ce qui ne sert plus.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Un dictionnaire par sujet, dans le dossier « en ». La liste dit de quels fichiers chacun porte les textes. */
export const BOOKS = {
  site: ["apps/showcase/src/pages", "apps/showcase/src/ui", "apps/showcase/src/lib", "apps/showcase/src/app.tsx", "apps/showcase/src/main.tsx"],
  demos: ["apps/showcase/src/demos", "apps/showcase/src/vignettes"],
  sheets: ["packages/ui"],
  gestures: ["packages/demos"],
  transitions: ["craft/transitions", "craft/tokens.css", "craft/theme.css"],
  pages: ["packages/pages"],
  kits: ["packages/saas-kits"],
  recipes: ["packages/motion-hub"],
  skills: ["skills"],
  catalog: ["sillage.config.json"],
};
/** Les sites entiers, et la boîte à outils qu'ils partagent. */
const SITES = "packages/saas-sites";
const siteBooks = readdirSync(join(root, SITES), { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name !== "node_modules")
  .map((e) => e.name)
  .sort();
for (const name of siteBooks) BOOKS[`sites/${name}`] = [`${SITES}/${name}`];
export const bookAt = (book) => `en/${book}.json`;

const same = new Map();
const texts = new Map();
/** Ce qui ne vaut que sous un dossier ou dans un fichier. */
const local = [];
for (const book of Object.keys(BOOKS)) {
  const path = bookAt(book);
  if (!existsSync(join(root, path))) continue;
  const read = JSON.parse(readFileSync(join(root, path), "utf8"));
  if (book.startsWith("sites/")) {
    const [under] = BOOKS[book];
    for (const text of read.same ?? []) local.push({ under, text, to: text, book, whole: true });
    for (const [text, to] of Object.entries(read.texts ?? {})) if (to) local.push({ under, text, to, book, whole: true });
    continue;
  }
  for (const text of read.same ?? []) same.set(text, book);
  for (const [from, to] of Object.entries(read.texts ?? {})) {
    if (!to) continue;
    if (texts.has(from) && texts.get(from).to !== to) throw new Error(`« ${from.slice(0, 80)} » a deux traductions, dans ${bookAt(texts.get(from).book)} et ${path}. Une seule suffit, ou changer l'un des deux textes français.`);
    if (!texts.has(from)) texts.set(from, { to, book });
  }
  for (const [under, said] of Object.entries(read.only ?? {})) for (const [text, to] of Object.entries(said)) local.push({ under, text, to, book });
}
/**
 * Les mots que seul le français du dépôt emploie, d'après ses propres traductions. « composants », seul entre deux guillemets, sans accent ni majuscule,
 * ressemble à une étiquette de code : c'est à cela qu'on le reconnaît.
 */
const wordsOf = (all) => new Set(all.flatMap((text) => text.toLowerCase().match(/\p{L}{3,}/gu) ?? []));
// Les sites n'y comptent pas : leurs noms inventés et leur jargon rendraient suspects des mots de code partout ailleurs.
const shared = local.filter((one) => !one.whole);
const alsoEnglish = wordsOf([...[...texts.values()].map((one) => one.to), ...shared.map((one) => one.to)]);
const FRENCH = new Set([...wordsOf([...texts.keys(), ...shared.map((one) => one.text)])].filter((word) => !alsoEnglish.has(word)));

const scopes = new Map();
for (const one of local) {
  if (!scopes.has(one.under)) scopes.set(one.under, new Map());
  scopes.get(one.under).set(one.text, one);
}
/** L'anglais propre à ce fichier, sinon à l'un des dossiers qui le contiennent. */
function here(text, path = "") {
  for (let at = path; at; at = at.slice(0, Math.max(0, at.lastIndexOf("/")))) {
    const one = scopes.get(at)?.get(text);
    if (one) return one;
  }
  return undefined;
}

const used = new Set();
/** L'anglais d'un texte, ou `undefined` s'il manque. `path` est le fichier où il se lit. */
export function find(text, path) {
  const own = here(text, path);
  if (own) return used.add(own), own.to;
  // Un site ne prend rien aux autres dictionnaires : le même mot n'y a pas toujours le même sens.
  if (path?.startsWith(`${SITES}/`) || (!texts.has(text) && !same.has(text))) return undefined;
  used.add(text);
  return texts.get(text)?.to ?? text;
}
/** Les traductions qu'aucun appel n'a demandées : leur français a changé, ou disparu. */
export const unused = () => [...[...[...texts].map(([text, { book }]) => ({ text, book })), ...[...same].map(([text, book]) => ({ text, book }))].filter(({ text }) => !used.has(text)), ...local.filter((one) => !used.has(one)).map((one) => (one.whole ? { text: one.text, book: one.book } : one))];

// --- Reconnaître un texte dans du code ---------------------------------------
const letters = (text) => (text.match(/\p{L}/gu) ?? []).length;
/** « À », devant un destinataire ou entre deux heures : le seul mot français d'une lettre qui s'affiche sans voisin. */
const worded = (text) => letters(text) > 1 || /(?<!\p{L})à(?!\p{L})/iu.test(text);
/** Ce qui ne s'affiche jamais, d'après la place du texte dans le code. */
const SILENT = new Set(
  "className class id key type role href src srcSet d viewBox fill stroke points transform rel target look tone kind variant size align side anchor dir lang code sprite mode as method encoding data-page rowKey path file icon shape easing preserveAspectRatio strokeLinecap strokeLinejoin autoComplete inputMode enterKeyHint decoding fetchPriority crossOrigin media sizes property content".split(" "),
);
/** Dans une fiche, ce qui désigne au lieu de dire. */
const FACTS = new Set("name id component package released license repo githubRepo version href file need group run film path tags pieces with site publisher address contact xHandle host family value hero moods part".split(" "));
const SHORT = new Set("branded flex grid block inline hidden absolute relative fixed sticky static invisible truncate uppercase italic underline prose press title label code group peer grow shrink ease auto none solid center start end left right top bottom both all contents isolate linear infinite normal forwards backwards alternate reverse running paused transparent antialiased container table plate range wipe evidence appear waiting drawer border outline rounded".split(" "));
/** Seul entre deux valeurs, « ${3} sur ${8} », un mot de liaison se lit aussi. */
const LINK = /^(?:à|avec|de|en|et|ou|par|pour|puis|sans|sur)$/;
/** Un chemin, ou une adresse du site. Un commentaire commence comme un chemin, mais il se lit. */
const PATH = /^\.{0,2}\/(?!\*|\/ [^\n]*$)/;
/** Une suite de classes, une couleur, un chemin, une commande, un nom de fichier, une fonction CSS… */
const technical = (text) => {
  if (/[\u00a0’«»…àâäéèêëîïôöùûüçœÀÂÉÈÊÎÔÙÛÇŒ]/.test(text)) return false;
  // Une suite de classes ne commence jamais par une majuscule : « Adresse e-mail » et « Devis 2026-118 » se lisent.
  if (/^\p{Lu}\p{Ll}+ [\p{Ll}\d]/u.test(text)) return false;
  if (/^(?:npx|pnpm|npm|node|git|claude|codex) /.test(text) || PATH.test(text) || /^[\w@~./#?&=:%+*$()[\]{}<>|^\\,;!'"-]+$/.test(text)) return true;
  // Un nombre ne dit rien : « 184 lignes » est une phrase, « p-4 text-sm » n'en est pas une.
  const words = text.split(/\s+/).filter((word) => !/^[\d.,]+$/.test(word));
  return words.filter((word) => /^[!a-z0-9([*&.#>-][^\s]*[-:[\]/()0-9_]/.test(word) || SHORT.has(word)).length * 2 >= words.length;
};
/** Une valeur CSS, ou la police d'un canvas : « 600 40px "Jost" ». */
const STYLE = /^(?:rgba?|hsla?|oklch|oklab|color-mix|(?:repeating-)?(?:linear|radial|conic)-gradient|translate\w*|scale\w*|rotate\w*|matrix\w*|perspective|polygon|inset|url|var|calc|clamp|min|max)\(|^(?:(?:italic|normal|bold|\d{3})\s+)*[\d.]*px ["\w]/;
/** Ce qu'une chaîne du code dit à une personne. Un mot seul, sans accent ni majuscule, est une étiquette technique, sauf s'il n'est que français. */
export function shows(text) {
  const bare = text.trim();
  if (!worded(bare)) return false;
  // « label="Exemplaires" », écrit dans un exemple : c'est la valeur qui parle.
  const [, prop, value] = bare.match(/^([\w-]+)="([^"]*)"$/) ?? [];
  if (prop) return !SILENT.has(prop) && shows(value);
  // Du JSX écrit dans un exemple : ce qui se lit est entre les balises.
  for (const [, inner] of bare.matchAll(/>\s*([^<>{}]*?)\s*(?=<)/g)) if (inner && shows(inner)) return true;
  // Une adresse seule se tait. Suivie d'une phrase, elle se lit.
  if (/^https?:\S*$|^[a-z]+\/[a-z.+-]+$|^&[a-z]+;$/i.test(bare) || STYLE.test(bare)) return false;
  if (!/\s/.test(bare)) return /[àâäéèêëîïôöùûüçœ’]/i.test(bare) || /^[A-ZÀ-Ý][a-zà-ÿ]/.test(bare) || FRENCH.has(bare);
  return !technical(bare);
}

const squeeze = (code) => code.replace(/\s+/g, " ").trim();
const parse = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, /x$/.test(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** Le nom sous lequel une chaîne est rangée : l'attribut JSX ou la propriété qui la porte. */
function placeOf(node) {
  let at = node.parent;
  while (at && (ts.isJsxExpression(at) || ts.isConditionalExpression(at) || ts.isParenthesizedExpression(at) || ts.isAsExpression(at) || ts.isBinaryExpression(at) || ts.isTemplateSpan(at) || ts.isTemplateExpression(at))) at = at.parent;
  if (!at) return undefined;
  if (ts.isJsxAttribute(at)) return at.name.getText();
  if (ts.isPropertyAssignment(at)) return at.name.getText().replace(/["']/g, "");
  return undefined;
}

/** Du GLSL : une directive de version, ou une fonction déclarée. */
const SHADER = /#version \d|^\s*(?:void|float|vec[234]|mat[234])\s+\w+\s*\(/m;
const quoted = (text) => JSON.stringify(text).replaceAll("\u00a0", "\\u00a0");
/** Une chaîne telle qu'elle s'écrit à cette place. Un attribut JSX ne connaît pas les échappements : « title="a \" b" » s'écrit {"…"}. */
const writer = (node) => {
  if (ts.isNoSubstitutionTemplateLiteral(node)) return (text) => `\`${text.replace(/[`\\]|\$\{/g, "\\$&")}\``;
  return ts.isJsxAttribute(node.parent) ? (text) => (/["\\\u00a0]/.test(text) ? `{${quoted(text)}}` : `"${text}"`) : quoted;
};
const asIs = (text) => text;

/** Les textes affichés par un fichier TypeScript. */
function textsIn(path, source) {
  const tree = parse(path, source);
  const found = [];
  const add = (kind, key, from, to, write = asIs) => found.push({ kind, key, from, to, write });
  const heard = (text) => (!path.startsWith(`${SITES}/`) && texts.has(text)) || here(text, path) !== undefined;
  // Les choix d'un réglage s'affichent tels quels, même d'un seul mot. Partout dans le fichier, ce mot est ce choix.
  const choices = new Set();
  const gather = (node) => {
    if (ts.isPropertyAssignment(node) && node.name.getText() === "options") for (const [, choice] of node.initializer.getText().matchAll(/"([^"]+)"/g)) if (letters(choice) > 1) choices.add(choice);
    ts.forEachChild(node, gather);
  };
  if (/\.demo\.tsx$/.test(path)) gather(tree);
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) return;
    // Le motif d'une recherche n'est pas une phrase.
    if (ts.isNewExpression(node) && node.expression.getText(tree) === "RegExp") return;
    if ((ts.isJsxElement(node) || ts.isJsxFragment(node)) && node.children.some((c) => ts.isJsxText(c) && worded(c.text))) {
      const kids = node.children.filter((c) => !ts.isJsxText(c) || c.text.trim());
      const [first, last] = [kids[0], kids.at(-1)];
      const lead = ts.isJsxText(first) ? source.slice(first.pos).match(/^\s*/)[0].length : 0;
      const [from, to] = [first.pos + lead, last.end - (ts.isJsxText(last) ? source.slice(last.pos, last.end).match(/\s*$/)[0].length : 0)];
      add("code", squeeze(source.slice(from, to)), from, to);
      if (ts.isJsxElement(node)) visit(node.openingElement);
      return;
    }
    // Un shader n'est pas une phrase. Ses commentaires sont lus avec ceux du fichier.
    if (ts.isTemplateLiteral(node) && SHADER.test(node.getText(tree))) return;
    if (ts.isTemplateExpression(node)) {
      const [from, to] = [node.getStart(tree) + 1, node.end - 1];
      const said = node.head.text + node.templateSpans.map((s) => `#${s.literal.text}`).join("");
      const words = said.replaceAll("#", " ");
      if (heard(source.slice(from, to)) || LINK.test(words.trim()) || (!SILENT.has(placeOf(node)) && shows(words.trim().replace(/^[:.,)\]]+\s*/, "")) && !PATH.test(said) && !/^(?:npx |https?:\S*$)/.test(said))) {
        add("gabarit", source.slice(from, to), from, to);
        return;
      }
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      // `role` dit la fonction d'un élément, ou le métier d'une personne : au second cas, le dictionnaire tranche.
      const trade = placeOf(node) === "role" && ts.isPropertyAssignment(node.parent) && heard(node.text);
      const silent = !trade && SILENT.has(placeOf(node)) && !/[àâéèêëîïôùûç’\u00a0]|\p{L}{2,},? \p{L}{2,}/iu.test(node.text);
      // Un mot sans accent ressemble à une étiquette du code : « livraisons », « apprend ». L'avoir mis au dictionnaire suffit à dire que non.
      if (choices.has(node.text) || (!silent && (shows(node.text) || heard(node.text)))) add("texte", node.text, node.getStart(tree), node.end, writer(node));
      return;
    } else if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && choices.has(node.name.text)) add("texte", node.name.text, node.name.getStart(tree), node.name.end);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

// --- Les commentaires, qui partent avec le code copié --------------------------
/** Un ordre donné à un outil n'est pas une phrase. */
const ORDER = /^(?:eslint|@ts-|#region|#endregion|prettier|global |glsl$|wgsl$|css$)/;
/** Un commentaire : sa clé, et comment le réécrire à la même place. « @default … » reste tel quel. */
function remark(source, from, to) {
  const raw = source.slice(from, to);
  const margin = source.slice(source.lastIndexOf("\n", from - 1) + 1, from).match(/^\s*/)[0];
  const spread = (text, first, next) => text.split("\n").map((line, i) => (i ? `${margin}${next}${line}` : `${first}${line}`).trimEnd()).join("\n");
  if (raw.startsWith("//")) return { kind: "commentaire", key: raw.split("\n").map((line) => line.trim().replace(/^\/\/ ?/, "")).join("\n"), from, to, write: (text) => spread(text, "// ", "// ") };
  const open = raw.startsWith("/**") ? "/**" : "/*";
  const lines = raw.slice(open.length, -2).split("\n").map((line, i) => (i ? line.replace(/^\s*\*? ?/, "") : line.trim()).trimEnd());
  const whole = lines.join("\n").trim();
  const tail = whole.match(/\s*@default [^\n]*$/)?.[0] ?? "";
  const next = /\n\s*\*/.test(raw.slice(0, -2)) ? " * " : "   ";
  const alone = lines.length > 1 && !lines[0];
  return {
    kind: "commentaire",
    key: whole.slice(0, whole.length - tail.length),
    from,
    to,
    write: (text) => (alone ? `${open}\n${margin}${next}${spread(text + tail, "", next)}\n${margin}${next === " * " ? " " : ""}*/` : `${open} ${spread(text + tail, "", next)} */`),
  };
}
const speaking = (unit) => worded(unit.key) && !ORDER.test(unit.key);

/** Les lignes « // » qui se suivent forment une seule phrase, sauf après un ordre donné à un outil. */
function joined(source, ranges) {
  const list = [];
  for (const { pos, end } of ranges.toSorted((a, b) => a.pos - b.pos)) {
    const last = list.at(-1);
    const follows = last && source.startsWith("//", last.pos) && !ORDER.test(source.slice(last.pos + 2, last.end).trimStart()) && source.startsWith("//", pos) && /^\n[ \t]*$/.test(source.slice(last.end, pos)) && !source.slice(source.lastIndexOf("\n", last.pos - 1) + 1, last.pos).trim();
    if (follows) last.end = end;
    else list.push({ pos, end });
  }
  return list;
}
function remarksIn(path, source) {
  const tree = parse(path, source);
  const found = new Map();
  const keep = (ranges) => ranges?.forEach((range) => found.set(range.pos, range));
  /** Après une balise ou une accolade JSX, « // » est du texte. */
  const closes = ({ parent, end }) => (ts.isJsxOpeningLikeElement(parent) || ts.isJsxClosingElement(parent) || ts.isJsxOpeningFragment(parent) || ts.isJsxClosingFragment(parent) || ts.isJsxExpression(parent)) && end === parent.end;
  const visit = (node) => {
    if (ts.isJSDoc(node)) return;
    const kids = node.getChildren(tree);
    if (kids.length) return kids.forEach(visit);
    if (ts.isJsxText(node)) return;
    keep(ts.getLeadingCommentRanges(source, node.pos));
    if (!closes(node)) keep(ts.getTrailingCommentRanges(source, node.end));
    // Un shader ou une feuille de style écrits dans le composant ont leurs propres commentaires.
    if (ts.isTemplateLiteralToken(node) && /[;{]/.test(node.getText(tree))) {
      const start = node.getStart(tree);
      for (const m of node.getText(tree).matchAll(/\/\*[\s\S]*?\*\/|(?<=^[`}]?|\s)\/\/ [^\n]*/g)) found.set(start + m.index, { pos: start + m.index, end: start + m.index + m[0].length });
    }
  };
  visit(tree);
  return joined(source, [...found.values()]).map(({ pos, end }) => remark(source, pos, end)).filter(speaking);
}

// --- Les autres fichiers -------------------------------------------------------
/** Une fiche JSON : ses phrases, et les textes de son exemple. */
function sheetIn(path, source) {
  const tree = ts.parseJsonText(path, source);
  const found = [];
  const visit = (node, place) => {
    if (ts.isPropertyAssignment(node)) return visit(node.initializer, node.name.text);
    if (!ts.isStringLiteral(node)) return ts.forEachChild(node, (child) => visit(child, place));
    const [from, to] = [node.getStart(tree), node.end];
    if (place === "usage") found.push({ kind: "exemple", inside: unitsOf("usage.tsx", node.text), source: node.text, from, to });
    else if (!FACTS.has(place) && worded(node.text) && !/^https?:/.test(node.text)) found.push({ kind: "texte", key: node.text, from, to, write: (text) => JSON.stringify(text) });
  };
  visit(tree);
  return found;
}
/** Ce que trouve l'expression. Le premier groupe est le texte. */
const matched = (source, pattern, kind = "texte") =>
  [...source.matchAll(pattern)]
    .filter((m) => worded(m[1]))
    .map((m) => ({ kind, key: m[1], from: m.index + m[0].indexOf(m[1]), to: m.index + m[0].indexOf(m[1]) + m[1].length, write: asIs }));
const headEnd = (source) => source.indexOf("\n---\n", 4) + 5;
const shifted = (units, by) => units.map((unit) => ({ ...unit, from: unit.from + by, to: unit.to + by }));

const cssRemarks = (source) => [...source.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => remark(source, m.index, m.index + m[0].length)).filter(speaking);
const htmlTexts = (source) => {
  const bare = source.replace(/<!--[\s\S]*?-->/g, (all) => " ".repeat(all.length));
  return [...matched(source, /<!--\s*([\s\S]*?)\s*-->/g, "commentaire"), ...matched(bare, />\s*([^<>\s][^<>]*?)\s*(?=<)/g), ...matched(bare, /\s(?:alt|aria-label|placeholder|title)="([^"]+)"/g)];
};
/** La fiche d'une transition : son en-tête, puis un texte par paragraphe. */
const cardTexts = (source) => {
  const at = headEnd(source);
  return [...matched(source.slice(0, at), /^(?:title|question|line): (.+)$/gm), ...shifted(matched(source.slice(at), /(?:^|\n\n)([\s\S]+?)(?=\n\n|\s*$)/g), at)];
};
const pythonTexts = (source) => [
  ...matched(source, /"""([\s\S]*?)"""/g, "commentaire"),
  ...matched(source, /(?:^|\s)# (.+)$/gm, "commentaire"),
  ...matched(source, /(?<!["\w])"([^"\n]+)"(?!")/g).filter(({ key }) => shows(key)),
];
/** Dans une démo, seule la région « exemple » se copie : les autres commentaires ne sortent pas du dépôt. */
const demoTexts = (path, source) => {
  const [from, to] = [source.indexOf("// #region exemple"), source.indexOf("// #endregion")];
  return [...textsIn(path, source), ...remarksIn(path, source).filter((unit) => from >= 0 && unit.from >= from && unit.to <= to)];
};

const READERS = [
  [/(?:^|\/)(?:package|weights|eval|check|fonts)\.json$|\.test\.mjs$|labels\.en\.ts$|showcase\/src\/(?:lib\/lang\.ts|lib\/wall\.json|vignettes\/index\.ts)$|packages\/ui\/index\.ts$|\.d\.ts$/, () => []],
  [/^packages\/ui\/.+\.tsx?$/, remarksIn],
  [/^apps\/showcase\/src\/demos\/.+\.tsx$/, demoTexts],
  [/^apps\/.+\.tsx?$/, textsIn],
  [/\.(?:tsx?|mjs)$/, (path, source) => [...textsIn(path, source), ...remarksIn(path, source)]],
  [/\.json$/, sheetIn],
  [/fiche\.md$/, (_, source) => cardTexts(source)],
  [/\.html$/, (_, source) => htmlTexts(source)],
  [/\.css$/, (_, source) => cssRemarks(source)],
  [/\.py$/, (_, source) => pythonTexts(source)],
];

/**
 * Les textes d'un fichier, dans l'ordre où ils s'y lisent. `key` est leur nom dans le dictionnaire, `write` les réécrit à leur place.
 *   code        le contenu d'un élément JSX, balises et valeurs comprises : son anglais s'écrit de la même façon ;
 *   gabarit     l'intérieur d'un texte entre accents graves, avec ses ${…} ;
 *   exemple     un extrait de code rangé dans une fiche : `inside` en porte les textes ;
 *   texte, commentaire.
 */
export function unitsOf(path, source) {
  const read = READERS.find(([pattern]) => pattern.test(path))?.[1];
  let end = -1;
  // Un commentaire ou une chaîne au milieu d'un texte déjà pris fait partie de lui.
  return (read?.(path, source) ?? []).toSorted((a, b) => a.from - b.from || b.to - a.to).filter((unit) => unit.from >= end && ((end = unit.to), true));
}
/** Les mêmes, exemples ouverts : de quoi remplir un dictionnaire. */
export const flat = (units) => units.flatMap((unit) => unit.inside ?? [unit]);

const GAP = String.raw`(?:[ \u00a0\u202f]|\\u00a0|&nbsp;)`;
const AMOUNT = String.raw`-?\d+(?:${GAP}\d{3})*(?:,\d+)?`;
const UNITS = { j: "d", ko: "KB", Mo: "MB", Go: "GB", "%": "%" };
const plain = (amount) => amount.replace(new RegExp(GAP, "g"), "#").replace(",", ".").replaceAll("#", ",");
/**
 * Un nombre seul, entre guillemets ou entre deux balises, s'écrit à l'anglaise : « 1 240,50 € » devient « €1,240.50 », « 38 % » devient « 38% ».
 * De même pour un nombre calculé, `${v} €`. Au milieu d'une phrase, c'est la traduction qui s'en charge.
 */
export const figures = (text) =>
  text
    .replace(/\.replace\("\.", ","\)/g, "")
    .replace(new RegExp(`(["'\`>]\\s*)(${AMOUNT})${GAP}?€(?=\\s*["'\`<])`, "g"), (_, before, amount) => `${before}€${plain(amount)}`)
    .replace(new RegExp(`(["'\`>]\\s*)(${AMOUNT})${GAP}(j|ko|Mo|Go|%)(?=\\s*["'\`<])`, "g"), (_, before, amount, unit) => `${before}${plain(amount)}${unit === "%" ? "" : " "}${UNITS[unit]}`)
    .replace(new RegExp(`\`(\\$\\{[^\`]*\\})${GAP}(k?)€\``, "g"), (_, value, kilo) => `\`€${value}${kilo.toUpperCase()}\``)
    .replace(new RegExp(`\\}${GAP}(j|ko|Mo|Go|%)\``, "g"), (_, unit) => `}${unit === "%" ? "" : " "}${UNITS[unit]}\``);

const lineAt = (source, at) => source.slice(0, at).split("\n").length;
const spoken = (path, source, units, missing) =>
  units.toReversed().reduce((text, unit) => {
    let to;
    if (unit.inside) to = JSON.stringify(spoken(path, unit.source, unit.inside, (key) => missing(key, unit)));
    else {
      const said = find(unit.key, path);
      if (said === undefined) return missing(unit.key, unit), text;
      to = unit.write(said);
    }
    return text.slice(0, unit.from) + to + text.slice(unit.to);
  }, source);

/** Un outil partagé est lu une fois par pièce qui s'en sert : il n'est traduit qu'une fois. */
const done = new Map();
/** Le même fichier, en anglais. `missing` reçoit les textes sans traduction : ils restent alors en français. */
export function english(path, source, missing = []) {
  const before = done.get(path);
  if (before?.source !== source) done.set(path, { source, ...translated(path, source) });
  const { text, lost } = done.get(path);
  missing.push(...lost);
  return text;
}
function translated(path, source) {
  const lost = [];
  const text = spoken(path, source, unitsOf(path, source), (key, { from }) => lost.push({ path, line: lineAt(source, from), text: key }));
  // Les textes d'un composant gardent leur langue ici : lib-standalone.mjs les remplace d'un bloc.
  return { lost, text: /^packages\/ui\/.+\.tsx?$/.test(path) ? text : figures(text.replace(/(\\?")fr-FR\1/g, "$1en-US$1")) };
}

/** Les fichiers dont un dictionnaire porte les textes. */
export function filesOf(book) {
  const walk = (path) =>
    statSync(join(root, path)).isDirectory()
      ? readdirSync(join(root, path))
          .filter((name) => name !== "node_modules")
          .flatMap((name) => walk(`${path}/${name}`))
      : [path];
  return BOOKS[book]
    .flatMap(walk)
    .filter((path) => READERS.some(([pattern]) => pattern.test(path)))
    .sort();
}
