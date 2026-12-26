#!/usr/bin/env node
/**
 * La version anglaise : aucun texte ne manque, aucun ne traîne, et le code traduit compile encore.
 * Usage : node scripts/check-english.mjs [--liste] [--menage]
 * --liste (« pnpm english ») : chaque texte à écrire, avec le dictionnaire et le fichier qui l'attendent. Sans compiler.
 * --menage : retire des dictionnaires les traductions dont le français a changé ou disparu.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";
import { frontmatter, githubRepo, readSkills, root } from "./lib-catalog.mjs";
import { BOOKS, bookAt, english, filesOf, find, unused } from "./lib-english.mjs";
import { BESIDE, besideOf, DOCUMENTS, printOf, repository, SAID, stamp, twinOf } from "./lib-registry.mjs";
import { spoken } from "./vite-english.mjs";

const read = (path) => readFileSync(join(root, path), "utf8");
const short = (text) => text.replace(/\s+/g, " ").slice(0, 110);
/** Ce qui trahit un passage resté en français. */
const LEFT = /[«»]|\u00a0[:;?!]|(?<!\p{L})(?:une|les|des|dans|avec|pour|votre|vos|cette|sont|leur)(?!\p{L})/iu;
/** Dans un site, ce qu'aucune lettre ne signale au traducteur : « 0,8 s », « 5 000 », « n° 3 », l'espace devant un deux-points. */
const FIGURES = /(?:\\u00a0|&nbsp;|\u00a0)(?:[:;?!]|\d{3}(?!\d))|(?<!\p{L})n°|\d,\d+(?:\\u00a0|&nbsp;|\u00a0)/iu;
let texts = 0;
const problems = [];

/** Ce qui n'a pas d'anglais, rangé par dictionnaire. */
const missing = new Map();
const lack = (book, { path, line, text }) => {
  if (!missing.has(book)) missing.set(book, new Map());
  if (!missing.get(book).has(text)) missing.get(book).set(text, `${path}${line ? `:${line}` : ""}`);
};
for (const book of Object.keys(BOOKS)) {
  for (const path of filesOf(book)) {
    const lost = [];
    const said = english(path, read(path), lost);
    for (const one of lost) lack(book, one);
    const [left] = (path.startsWith("packages/saas-sites/") && said.match(FIGURES)) || [];
    if (left) problems.push(`${path}, une fois en anglais : « ${left.replace(/\\u00a0|&nbsp;/g, " ")} » s'écrit encore à la française. Lui donner son anglais dans ${bookAt(book)}`);
  }
}
// Les fiches ajoutent des phrases écrites dans les scripts : ce que veut dire une propriété courante, ce qu'un navigateur sait faire.
for (const text of SAID) if (find(text) === undefined) lack("sheets", { path: "scripts/lib-catalog.mjs", text });
for (const one of repository("en").missing) if (one.path === "scripts") lack("sheets", { path: "scripts/lib-needs.mjs", text: one.text });

/** Un document entier a son double dans « en ». Son empreinte dit de quelle version du français il vient. */
const shape = (md) => [...md.replace(/^```[\s\S]*?^```/gm, "```").matchAll(/^(#{1,4}) |^```|^\|/gm)].map(([mark]) => mark.trim()).join("");
function twin(own, source, wanted) {
  if (!existsSync(join(root, own))) return void problems.push(`${own} manque : c'est l'anglais de ${source}`);
  const text = read(own);
  if (!text.includes(wanted)) problems.push(`${own} : ${source} a changé depuis. Relire l'anglais, puis y écrire « ${wanted} »`);
  if (shape(text) !== shape(read(source))) problems.push(`${own} : titres, tableaux ou blocs de code différents de ${source}`);
  // L'adresse du dépôt n'est pas une phrase. Un papier français garde son nom à côté du mot anglais : « (*certificat de travail*) ».
  const left = text.replaceAll(githubRepo, "").replace(/\(\*[^*\n]+\*\)/g, "").match(LEFT);
  if (left) problems.push(`${own} : « ${left[0].trim()} » reste du français`);
  return text;
}
const documents = [...Object.entries(DOCUMENTS).map(([name, { source }]) => [`en/${name}.md`, source]), ...BESIDE.map((source) => [besideOf(source), source])];
for (const [own, source] of documents) twin(own, source, stamp(read(source)));

/** Un skill se choisit sur sa description et se suit section par section : l'anglais tient les mêmes promesses que le français. */
const SECTIONS = ["When to use it", "When not to use it", "Procedure", "Examples", "Limits and failure modes"];
const skills = readSkills();
for (const { name, path, folder, files } of skills) {
  for (const f of files.filter((f) => f.startsWith("references/"))) twin(twinOf(`${folder}/${f}`), `${folder}/${f}`, stamp(read(`${folder}/${f}`)));
  const own = twinOf(path);
  const text = twin(own, path, `translated-from: "fr-${printOf(read(path))}"`);
  if (!text) continue;
  const { data, body } = frontmatter(text);
  const { description = "" } = data;
  if (data.name !== name) problems.push(`${own} : le nom doit rester « ${name} »`);
  if (description.length < 120 || description.length > 1024) problems.push(`${own} : description de ${description.length} caractères (attendu : 120 à 1024)`);
  if (!/\bUse (?:when|to|for|as|before|after|once|whenever)\b/.test(description) || !/\bDo not use\b/.test(description)) problems.push(`${own} : la description doit dire « Use when… » et « Do not use… »`);
  const found = [...body.matchAll(/^## (.+)$/gm)].map(([, title]) => title).filter((title) => SECTIONS.includes(title));
  if (found.join() !== SECTIONS.join()) problems.push(`${own} : sections attendues, dans l'ordre : ${SECTIONS.join(", ")}`);
  for (const [, cited] of body.matchAll(/`((?:scripts|assets|references)\/[\w./-]+)`/g)) if (!files.includes(cited)) problems.push(`${own} : fichier cité mais absent : ${cited}`);
}
const known = new Set([...skills.map((s) => s.name), "README.md"]);
for (const name of existsSync(join(root, "en/skills")) ? readdirSync(join(root, "en/skills")) : []) if (!known.has(name)) problems.push(`en/skills/${name} : ce skill n'existe plus en français`);

/** Dans un dictionnaire, l'anglais garde-t-il un signe du français ? */
for (const book of Object.keys(BOOKS)) {
  if (!existsSync(join(root, bookAt(book)))) {
    problems.push(`${bookAt(book)} n'existe pas`);
    continue;
  }
  const { same, texts: said, only = {} } = JSON.parse(read(bookAt(book)));
  const all = [said, ...Object.values(only)].flatMap(Object.entries);
  texts += same.length + all.length;
  for (const [from, to] of all) {
    const left = to.match(LEFT);
    if (left) problems.push(`${bookAt(book)} : « ${left[0].trim()} » reste dans l'anglais de « ${short(from)} »`);
  }
  for (const text of same) if (/[«»’]|[àâéèêëîïôùûç]/i.test(text)) problems.push(`${bookAt(book)} : « ${short(text)} » n'est pas le même en anglais`);
}
const idle = unused();
if (process.argv.includes("--menage")) {
  for (const book of new Set(idle.map((one) => one.book))) {
    const kept = JSON.parse(read(bookAt(book)));
    const gone = idle.filter((one) => one.book === book);
    const stays = (text, under) => !gone.some((one) => one.text === text && one.under === under);
    const left = (said, under) => Object.fromEntries(Object.entries(said).filter(([text]) => stays(text, under)));
    const next = { same: kept.same.filter((text) => stays(text)), texts: left(kept.texts) };
    const only = Object.entries(kept.only ?? {}).map(([under, said]) => [under, left(said, under)]).filter(([, said]) => Object.keys(said).length);
    if (only.length) next.only = Object.fromEntries(only);
    writeFileSync(join(root, bookAt(book)), JSON.stringify(next, null, 2) + "\n");
    console.log(`${bookAt(book)} : ${gone.length} retirée(s)`);
  }
} else for (const { text, book } of idle) problems.push(`${bookAt(book)} : « ${short(text)} » ne sert plus. « node scripts/check-english.mjs --menage » la retire.`);

const count = [...missing.values()].reduce((n, list) => n + list.size, 0);
if (process.argv.includes("--liste")) {
  for (const [book, list] of missing) {
    console.log(`\n${bookAt(book)} : ${list.size} à écrire`);
    for (const [text, where] of list) console.log(`  ${where}\n    ${JSON.stringify(text)}: "",`);
  }
} else {
  for (const [book, list] of missing) for (const [text, where] of [...list].slice(0, 5)) problems.push(`${bookAt(book)} : il manque « ${short(text)} » (${where})`);
  if (count) problems.push(`${count} textes sans anglais. « pnpm english » les liste tous.`);
  problems.push(...compiled());
}

/** Les types disent si une valeur traduite l'a été partout : « achat » dans les choix, mais pas dans l'objet qu'il ouvre. */
function compiled() {
  const at = join(root, "apps/showcase/tsconfig.json");
  const { fileNames, options } = ts.parseJsonConfigFileContent(ts.readConfigFile(at, ts.sys.readFile).config, ts.sys, dirname(at), undefined, at);
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (name, target) => {
    const source = host.readFile(name);
    return source === undefined ? undefined : ts.createSourceFile(name, spoken(relative(root, name).replaceAll("\\", "/"), source, []) ?? source, target);
  };
  return ts.getPreEmitDiagnostics(ts.createProgram(fileNames, options, host)).map(({ file, start, messageText }) => {
    const text = ts.flattenDiagnosticMessageText(messageText, " ");
    return file ? `${relative(root, file.fileName)}:${file.getLineAndCharacterOfPosition(start).line + 1}, une fois en anglais : ${text}` : text;
  });
}

if (problems.length) console.error(problems.map((p) => `NON  ${p}`).join("\n"));
console.log(`Anglais : ${texts} textes, ${documents.length} documents, ${skills.length} skills, ${problems.length} problème(s), ${count} à écrire.`);
process.exit(problems.length || count ? 1 : 0);
