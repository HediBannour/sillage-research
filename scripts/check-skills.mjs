#!/usr/bin/env node
/**
 * Structure des skills. Ne juge pas la qualité du fond : c'est le rôle de scripts/bench.mjs et de la relecture humaine.
 * Contrôle le format Agent Skills (nom, description), les sections obligatoires, les exemples, les 5 cas d'évaluation,
 * qu'aucun cas ne reprend l'exemple de son skill, et l'existence de chaque fichier cité.
 */
import { existsSync, globSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { config, readSkills, root } from "./lib-catalog.mjs";
import { mark, repeats, shown } from "./lib-eval.mjs";

const SECTIONS = ["## Quand l'activer", "## Quand ne pas l'activer", "## Procédure", "## Exemples", "## Limites et modes d'échec"];
const skills = readSkills();
// « Voir tel autre » doit mener quelque part : un skill, ou une pièce du catalogue.
const names = new Set([...skills.map((s) => s.name), ...globSync("packages/*/**/*.meta.json", { cwd: root, exclude: (f) => f.endsWith("node_modules") }).map((f) => basename(f, ".meta.json"))]);
const problems = [];
const seen = new Set();
for (const folder of globSync("skills/*/*/", { cwd: root }))
  if (!existsSync(join(root, folder, "SKILL.md"))) problems.push(`${folder} : SKILL.md absent`);

for (const s of skills) {
  const say = (text) => problems.push(`${s.path} : ${text}`);
  const { name, description = "" } = s.data;
  if (name !== s.name) say(`le nom « ${name} » doit être celui du dossier`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? "") || name.length > 64) say("nom hors format (minuscules, chiffres, tirets simples, 64 caractères)");
  if (seen.has(name)) say("nom déjà pris par un autre skill");
  if (!s.source.split("\n---")[0].includes(`\n  domain: ${s.domain}`)) say(`metadata.domain doit être « ${s.domain} », le nom de son dossier`);
  seen.add(name);
  if (description.length < 120 || description.length > 1024) say(`description de ${description.length} caractères (attendu : 120 à 1024)`);
  if (!/utiliser (?:quand|pour|dès|avant|après)/i.test(description)) say("la description ne dit pas quand utiliser le skill");
  if (!/ne pas utiliser/i.test(description)) say("la description ne dit pas quand ne pas l'utiliser");

  let last = -1;
  for (const section of SECTIONS) {
    const at = s.body.indexOf(`\n${section}\n`);
    if (at < 0) say(`section absente : ${section}`);
    else if (at < last) say(`section mal placée : ${section}`);
    last = Math.max(last, at);
  }
  const good = (s.body.match(/^### Réussi/gm) ?? []).length;
  const bad = (s.body.match(/^### Contre-exemple/gm) ?? []).length;
  if (good < 2) say(`${good} exemple(s) réussi(s), 2 attendus`);
  if (bad < 1) say("contre-exemple absent");
  if (!/^\d+\. |^### \d+\. /m.test(s.body)) say("la procédure n'a pas d'étapes numérotées");
  const lines = s.source.split("\n").length;
  if (lines > 500) say(`${lines} lignes, 500 au plus`);
  for (const [, cited] of s.body.matchAll(/`((?:scripts|assets|references)\/[\w./-]+)`/g))
    if (!existsSync(join(root, s.folder, cited))) say(`fichier cité mais absent : ${cited}`);
  const aside = s.body.split(`\n${SECTIONS[1]}\n`)[1]?.split("\n## ")[0] ?? "";
  for (const [, other] of [...aside.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g), ...description.matchAll(/\bvoir ([a-z0-9]+(?:-[a-z0-9]+)+)/g)])
    if (!names.has(other)) say(`renvoi vers « ${other} », qui n'existe pas`);
  for (const file of s.files)
    if (!s.body.includes(file) && !file.endsWith(".test.mjs")) say(`fichier jamais cité : ${file}`);
  if (/lorem ipsum|\bTODO\b|\bfoo\b|John Doe|\bAcme\b/i.test(s.source)) say("texte de remplissage");

  const cases = s.evals?.cases ?? [];
  if (s.evals?.skill !== s.name) say("eval.json : champ « skill » absent ou faux");
  if (cases.length !== 5) say(`eval.json : ${cases.length} cas, 5 attendus`);
  if (new Set(cases.map((c) => c.id)).size !== cases.length) say("eval.json : identifiants en double");
  if (!cases.some((c) => c.trap)) say("eval.json : aucun cas piège (« trap »)");
  for (const c of cases) {
    const same = repeats(shown(s, root), c.input ?? "");
    if (same.copied) say(`eval.json, ${c.id} : la demande reprend le skill (« ${same.run} »${same.numbers.length ? ` ; nombres ${same.numbers.join(", ")}` : ""}). Changer de métier et de nombres.`);
    if (!c.title || (c.input ?? "").length < 60) say(`eval.json, ${c.id} : titre ou demande trop courts`);
    if ((c.criteria ?? []).length < 3) say(`eval.json, ${c.id} : moins de 3 critères`);
    for (const k of c.criteria ?? []) if (!k.id || (k.check ?? "").length < 20) say(`eval.json, ${c.id} : critère trop vague`);
  }
}

// Une mesure ne vaut que pour le texte mesuré : on prévient, sans bloquer.
const results = existsSync(join(root, "bench/results")) ? readdirSync(join(root, "bench/results")).filter((f) => f.endsWith(".json")).sort() : [];
if (results.length) {
  const { date, cases } = JSON.parse(readFileSync(join(root, "bench/results", results.at(-1)), "utf8"));
  const known = new Map(skills.map((s) => [s.name, s]));
  const stale = cases.filter((c) => !known.has(c.skill) || !c.mark || c.mark !== mark(shown(known.get(c.skill), root)));
  if (stale.length) console.log(`À remesurer : ${stale.length} skill(s) modifiés depuis le relevé du ${date} (${stale.map((c) => c.skill).join(", ")}).`);
}

for (const domain of Object.keys(config.domains)) {
  const n = skills.filter((s) => s.domain === domain).length;
  console.log(`${String(n).padStart(2)}  ${config.domains[domain]}`);
}
for (const p of problems) console.error(`ÉCHEC  ${p}`);
console.log(`${skills.length} skills, ${skills.reduce((n, s) => n + (s.evals?.cases?.length ?? 0), 0)} cas d'évaluation, ${problems.length} problème(s).`);
process.exit(problems.length ? 1 : 0);
