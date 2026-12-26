/**
 * Lecture de « packages/saas-sites » : cent sites entiers d'éditeurs de logiciels, et les briques qu'ils partagent.
 * La fiche d'un site ne dit que ce que son code ne sait pas dire. Sa palette, ses polices et la suite de ses sections se lisent dans la page elle-même.
 */
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import ts from "typescript";
import { config, declared, dirs, literal, packagesIn, parse, pascal, read, readFonts, root, say, sharedFiles, typesOf } from "./lib-catalog.mjs";

const FOLDER = "packages/saas-sites";

/** Les couleurs d'un site, dans l'ordre où on les lit : le fond, ce qui est posé dessus, puis l'accent. */
export const ROLES = { paper: "Fond", card: "Surface", ink: "Texte", soft: "Texte second", line: "Filets", tint: "Accent", onTint: "Texte sur l'accent" };
/** À quoi sert chaque police d'un site. */
export const VOICES = { both: "Titres et texte", display: "Titres", text: "Texte", more: "Code et détails" };
/** Ce que tout site doit contenir : un visiteur les cherche, dans cet ordre ou dans un autre. */
export const PARTS = ["nav", "hero", "demo", "proof", "features", "plans", "faq", "end", "foot"];

/** Ce qu'un site règle d'un coup, lu dans son « LOOK ». */
function lookOf(tree, path) {
  const look = declared(tree).get("LOOK");
  const table = look && ts.isVariableStatement(look) ? literal(look, "LOOK") : undefined;
  if (!table) throw new Error(`${path} : « const LOOK: Look = { … } » introuvable`);
  return Object.fromEntries(
    table.properties.map(({ name, initializer }) => {
      if (ts.isStringLiteral(initializer)) return [name.text, initializer.text];
      if (initializer.kind === ts.SyntaxKind.TrueKeyword) return [name.text, true];
      const number = Number(initializer.getText(tree));
      if (Number.isNaN(number)) throw new Error(`${path} : dans LOOK, « ${name.text} » s'écrit en toutes lettres`);
      return [name.text, number];
    }),
  );
}

/** La police qu'une pile demande d'abord. */
const faceOf = (stack) => stack.split(",")[0].replace(/["']/g, "").trim();
function fontsOf(look, source, path, known) {
  const [display, text] = [faceOf(look.display), faceOf(look.text)];
  const roles = new Map(display === text ? [[text, VOICES.both]] : [[display, VOICES.display], [text, VOICES.text]]);
  // Une troisième police se demande sur place : « font-['Commit_Mono',…] ».
  for (const family of Object.keys(known)) if (!roles.has(family) && new RegExp(`["'[]${family.replaceAll(" ", "[ _]")}["',]`).test(source)) roles.set(family, VOICES.more);
  return [...roles].map(([family, role]) => {
    if (!known[family]) throw new Error(`${path} : police inconnue « ${family} ». L'ajouter dans packages/pages/fonts.json.`);
    return { family, role: say(role), ...known[family] };
  });
}

/** La section que dessine une brique, d'après le fichier où elle est rangée. */
const DRAWS = { nav: () => "nav", proof: () => "proof", features: () => "features", plans: () => "plans", faq: () => "faq", end: (name) => (name.startsWith("Foot") ? "foot" : "end") };
/** Le commentaire d'une fonction, sans les phrases qui parlent de ses propriétés à qui l'emploie. */
const docOf = (node) => (ts.getTextOfJSDocComment(ts.getJSDocCommentsAndTags(node).find(ts.isJSDoc)?.comment) ?? "").replace(/\s+/g, " ").trim().split(/(?<=[.!?]) (?=\S)/).filter((sentence) => !sentence.includes("`")).join(" ");
const functionsIn = (tree) => tree.statements.filter((node) => ts.isFunctionDeclaration(node) && node.name);
const opening = (node) => (ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : undefined);
const attribute = (node, name) => {
  const found = opening(node)?.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === name)?.initializer;
  const value = found && ts.isJsxExpression(found) ? found.expression : found;
  return value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) ? value.text : undefined;
};
/** Les mots d'un élément, sans ce qui se calcule. */
const wordsIn = (node) => {
  const words = [];
  const visit = (n) => {
    if (ts.isJsxText(n)) words.push(n.text);
    else if (ts.isJsxExpression(n) && n.expression && ts.isStringLiteral(n.expression)) words.push(n.expression.text);
    else if (ts.isJsxSelfClosingElement(n) && n.tagName.getText() === "br") words.push(" ");
    else if (!ts.isJsxAttributes(n)) ts.forEachChild(n, visit);
  };
  visit(node);
  return words.join("").replace(/\s+/g, " ").trim();
};
/** Tous les éléments sous un nœud, dans l'ordre où ils se lisent. */
function* elements(node) {
  if (opening(node)) yield node;
  for (const child of node.getChildren()) yield* elements(child);
}

const bricksOf = new Map();
/** Les briques d'un fichier de la boîte à outils : la section que chacune dessine, et ce qu'elle dit d'elle-même. Lues une fois par langue, pas une fois par site. */
function bricksIn(path, content) {
  const draws = DRAWS[basename(path, ".tsx")];
  if (!draws || !path.startsWith(`${FOLDER}/kit/`)) return [];
  if (!bricksOf.has(content)) bricksOf.set(content, functionsIn(parse(content, path)).filter((node) => node.modifiers?.length).map((node) => [node.name.text, { part: draws(node.name.text), text: docOf(node) }]));
  return bricksOf.get(content);
}

/**
 * Les sections d'un site, de haut en bas : { part, title, text }. Une brique dit ce qu'elle est dans le commentaire de sa fonction, un dessin
 * propre au site aussi. `title` est le titre qui s'y lit.
 */
function outlineOf(tree, page, shared) {
  const bricks = new Map(shared.flatMap(({ path, content }) => bricksIn(path, content)));
  const own = new Map(functionsIn(tree).map((node) => [node.name.text, node]));
  const main = own.get(page);
  if (!main) throw new Error(`« export function ${page} » introuvable`);
  const found = [];
  const seen = new Set();
  const HEADS = new Set(["h1", "h2", "Title"]);
  /** Le premier titre d'une section, même écrit dans un composant du site qu'elle contient. */
  const headOf = (node, known = new Set()) => {
    for (const element of elements(node)) {
      const tag = opening(element).tagName.getText();
      if (HEADS.has(tag)) return wordsIn(element);
      const inner = known.has(tag) ? undefined : own.get(tag);
      const head = inner && headOf(inner.body, known.add(tag));
      if (head) return head;
    }
    return "";
  };
  /** Un composant du site vaut par ce qu'il dessine : on y entre, une fois. */
  const walk = (node, doc) => {
    for (const element of elements(node)) {
      const tag = opening(element).tagName.getText();
      const brick = bricks.get(tag);
      const part = brick?.part ?? (tag === "Part" ? attribute(element, "name") : attribute(element, "data-part"));
      if (part && !found.some((one) => one.part === part && one.part !== "extra")) {
        found.push({ part, title: attribute(element, "title") ?? (brick ? "" : headOf(element)), text: brick?.text ?? doc });
      }
      const inner = brick ? undefined : own.get(tag);
      if (inner && !seen.has(tag)) {
        seen.add(tag);
        walk(inner.body, docOf(inner));
      }
    }
  };
  walk(main.body, "");
  return found;
}

const among = (sheet, what, value, table) => {
  if (!table[value]) throw new Error(`${sheet} : ${what} « ${value} ». Au choix : ${Object.keys(table).join(", ")}`);
};
/** Un site : sa fiche, et ce qui se lit dans son code. */
export function readSite(name, known = readFonts()) {
  const path = `${FOLDER}/${name}/page.tsx`;
  const sheet = `${FOLDER}/${name}/site.json`;
  const meta = JSON.parse(read(sheet));
  among(sheet, "groupe inconnu", meta.group, config.groups.saas);
  among(sheet, "hero inconnu", meta.hero, config.heroes);
  for (const mood of meta.moods) among(sheet, "ambiance inconnue", mood, config.moods);
  const source = read(path);
  const tree = parse(source, name);
  const look = lookOf(tree, path);
  const shared = sharedFiles(path, source);
  const fonts = fontsOf(look, source, path, known);
  const external = [...new Set([source, ...shared.map((f) => f.content)].flatMap(packagesIn))];
  const exported = `${pascal(name)}Page`;
  return {
    kind: "saas",
    name,
    category: "saas",
    ...meta,
    look,
    palette: Object.entries(ROLES).map(([key, role]) => ({ role: say(role), value: look[key] })),
    fonts,
    outline: outlineOf(tree, exported, shared),
    export: exported,
    path,
    source,
    shared,
    sheets: [...new Set(fonts.flatMap((f) => f.faces.map((face) => `${f.package}/${face.sheet}`)))],
    dependencies: [...external, ...fonts.map((f) => f.package)],
    devDependencies: typesOf(external),
    lines: source.trimEnd().split("\n").length,
  };
}

/** Leurs noms seuls : lire cent pages prend quelques secondes. */
export const siteNames = () => dirs(FOLDER).filter((name) => existsSync(join(root, FOLDER, name, "site.json")));
/** Tous les sites, rangés par groupe puis par rang. */
export function readSites() {
  const known = readFonts();
  const groups = Object.keys(config.groups.saas);
  return siteNames()
    .map((name) => readSite(name, known))
    .sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.rank - b.rank);
}
