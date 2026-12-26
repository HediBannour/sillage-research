#!/usr/bin/env node
/**
 * Contrôle craft/tokens.css :
 *  1. contrastes WCAG calculés en clair et en sombre, transparences composées ;
 *  2. toute variable --sr-* utilisée dans le dépôt existe ;
 *  3. aucune couleur en dur dans les composants ;
 *  4. une transition se lit sans tokens.css : chaque --sr-* y a sa valeur de repli.
 */
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const css = strip(readFileSync(join(root, "craft/tokens.css"), "utf8"));
const values = Object.fromEntries([...css.matchAll(/(--sr-[\w-]+):\s*light-dark\((.+)\);/g)].map((m) => [m[1], m[2].split(/,\s*(?![^(]*\))/)]));

/** #rrggbb ou rgb(r g b / a) */
function parse(text) {
  const hex = text.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (hex) return [...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), 1];
  const m = text.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
  if (!m) throw new Error(`Couleur illisible : ${text}`);
  return m.slice(1).map(Number);
}
const over = ([r, g, b, a], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a), 1];
const lum = ([r, g, b]) => {
  const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const FLOORS = ["paper", "surface", "card"];
/** [avant-plan, arrière-plan, seuil] */
const pairs = [
  ...["ink", "ink-2", "ink-3"].flatMap((i) => FLOORS.map((b) => [i, b, 4.5])),
  ...["ink", "ink-2"].flatMap((i) => ["lift", "note", "mark-wash"].map((b) => [i, b, 4.5])),
  ...FLOORS.map((b) => ["edge", b, 3]),
  ["on-mark", "mark", 4.5],
  ["on-mark", "mark-hover", 4.5],
  ...["good", "warn", "bad"].flatMap((s) => [...FLOORS, `${s}-wash`].map((b) => [s, b, 4.5])),
  ...["code-string", "code-number"].flatMap((s) => [...FLOORS, "lift"].map((b) => [s, b, 4.5])),
  ...["series-0", "series-1", "series-2", "series-3"].flatMap((s) => ["paper", "surface"].map((b) => [s, b, 3])),
  ...[1, 2, 3, 4, 5, 6].map((n) => [`on-depth-${n}`, `depth-${n}`, 4.5]),
];

let failures = 0;
let count = 0;
let tightest = { r: Infinity };
for (const [mode, i] of [["clair", 0], ["sombre", 1]]) {
  const color = (name) => {
    const raw = values[`--sr-${name}`]?.[i];
    if (!raw) throw new Error(`--sr-${name} n'est pas un light-dark()`);
    return parse(raw.trim());
  };
  const paper = color("paper");
  for (const [fg, bg, min] of pairs) {
    const b = over(color(bg), paper);
    const r = ratio(over(color(fg), b), b);
    count++;
    if (r / min < tightest.r) tightest = { r: r / min, label: `${mode}, ${fg} sur ${bg} ${r.toFixed(2)}:1 (seuil ${min})` };
    if (r < min) {
      failures++;
      console.error(`ÉCHEC  ${mode}  ${fg} sur ${bg}  ${r.toFixed(2)}:1 < ${min}`);
    }
  }
}

// --- Usage dans le dépôt -------------------------------------------------
const known = new Set([...css.matchAll(/(--sr-[\w-]+)\s*:/g)].map((m) => m[1]));
const files = ["packages/ui/*/*.{ts,tsx}", "packages/saas-kits/*/src/*.{ts,tsx}", "craft/transitions/*/*.css", "apps/showcase/src/**/*.{ts,tsx,css}"]
  .flatMap((pattern) => globSync(pattern, { cwd: root, exclude: (f) => /node_modules|generated/.test(String(f.name ?? f)) }))
  .filter((f) => !/node_modules|generated/.test(f));
const wrong = [];
for (const file of files) {
  const src = readFileSync(join(root, file), "utf8");
  for (const [, name, dynamic] of src.matchAll(/var\((--sr-[\w-]+)(\$\{)?/g)) {
    // Nom construit à l'exécution (`--sr-depth-${n}`) : le préfixe doit exister.
    if (dynamic ? ![...known].some((k) => k.startsWith(name)) : !known.has(name)) wrong.push(`variable inconnue ${name} dans ${file}`);
  }
  // Dans des données d'exemple, une couleur est une donnée : celle qu'un client a choisie.
  if (file.startsWith("packages/") && !file.endsWith("/sample.ts")) {
    const bare = strip(src).replace(/\/\/.*$/gm, "");
    for (const [m] of bare.matchAll(/["'\s[]#[0-9a-f]{6}\b|\brgba?\(\s*\d/gi)) wrong.push(`couleur en dur ${m.trim()} dans ${file}`);
  }
  if (file.startsWith("craft/transitions/"))
    for (const [, name] of strip(src).matchAll(/var\((--sr-[\w-]+)\s*\)/g)) wrong.push(`${name} sans valeur de repli dans ${file}`);
}
for (const w of wrong) console.error(`ÉCHEC  ${w}`);

console.log(`Contrastes : ${count - failures}/${count} conformes. Le plus serré : ${tightest.label}.`);
console.log(`Fichiers lus : ${files.length}. Usages fautifs : ${wrong.length}.`);
process.exit(failures + wrong.length ? 1 : 0);
