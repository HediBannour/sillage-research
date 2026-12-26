#!/usr/bin/env node
/**
 * Relève les défauts de mouvement visibles dans le code (CSS, SCSS, JSX, Vue, Svelte).
 * Usage : node audit-motion.mjs <fichier ou dossier> [--json]
 * Sortie 1 si au moins un défaut est trouvé. Aucune dépendance.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const EXTENSIONS = new Set([".css", ".scss", ".less", ".tsx", ".jsx", ".vue", ".svelte", ".html"]);
const LAYOUT = /^(?:top|left|right|bottom|inset|width|height|min-width|min-height|max-width|max-height|margin|padding|font-size|line-height)(?:-|$)/;
const LONG_MS = 600;

const toMs = (value) => parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);

/** Analyse un texte. Renvoie [{ line, rule, found, advice }]. */
export function audit(source) {
  const found = [];
  // Neutralise les commentaires sans décaler les numéros de ligne.
  const text = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const lineAt = (i) => text.slice(0, i).split("\n").length;
  const add = (index, rule, snippet, advice) => found.push({ line: lineAt(index), rule, found: snippet.trim().replace(/\s+/g, " ").slice(0, 90), advice });

  for (const m of text.matchAll(/transition(?:-property)?\s*:\s*([^;}{]+)/g)) {
    const value = m[1];
    if (/(?:^|,|\s)all(?:\s|,|$)/.test(value)) add(m.index, "transition-all", m[0], "Nommer les propriétés : all anime aussi l'ombre, la bordure et ce qu'on ajoutera demain.");
    const layout = value.split(/,(?![^(]*\))/).map((p) => p.trim().split(/\s+/)[0]).filter((p) => LAYOUT.test(p));
    if (layout.length) add(m.index, "layout", m[0], `${layout.join(", ")} recalcule la page à chaque image. Préférer transform ou clip-path ; pour un bloc court qui s'ouvre, grid-template-rows évite au moins de mesurer.`);
    for (const [time] of value.matchAll(/(?<![\w.-])\d*\.?\d+m?s\b/g))
      if (toMs(time) > LONG_MS) {
        add(m.index, "long-duration", m[0], `${time} : au-delà de ${LONG_MS} ms, réserver à une seule scène par écran.`);
        break;
      }
  }
  for (const m of text.matchAll(/(?:class|className)\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\})/g))
    if (/(?:^|[\s"'`:])transition-all(?=[\s"'`])/.test(m[0])) add(m.index, "transition-all", "transition-all", "Utiliser transition-[opacity,transform] ou une classe ciblée.");
  for (const m of text.matchAll(/animation\s*:\s*([^;}{]*\binfinite\b[^;}{]*)/g))
    add(m.index, "loop", m[0], "Une boucle signale un travail en cours. Vérifier qu'elle s'arrête avec lui, et en mouvement réduit.");
  for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    const props = [...m[2].matchAll(/([\w-]+)\s*:/g)].map((p) => p[1]).filter((p) => LAYOUT.test(p));
    if (props.length) add(m.index, "layout", `@keyframes ${m[1]}`, `Anime ${[...new Set(props)].join(", ")}. Préférer transform ou clip-path.`);
  }
  for (const m of text.matchAll(/cubic-bezier\(\s*[\d.]+\s*,\s*(-?[\d.]+)\s*,\s*[\d.]+\s*,\s*(-?[\d.]+)\s*\)/g))
    if (Math.max(+m[1], +m[2]) > 1.3 || Math.min(+m[1], +m[2]) < -0.3) add(m.index, "overshoot", m[0], "Dépassement marqué : acceptable pour un objet poussé par l'utilisateur, pas pour un menu ou un texte.");
  return found.sort((a, b) => a.line - b.line);
}

const moves = (s) => /transition\s*:|animation\s*:|@keyframes|\btransition(?:-|\b)[^:]*["'\s]|\banimate-/.test(s);
const respects = (s) => /prefers-reduced-motion|motion-safe:|motion-reduce:|useReducedMotion/.test(s);

function walk(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((f) => (["node_modules", "dist", "build", ".git", ".next"].includes(f) ? [] : walk(join(path, f))));
}

function main() {
  const [target, flag] = process.argv.slice(2);
  if (!target) {
    console.error("Usage : node audit-motion.mjs <fichier ou dossier> [--json]");
    process.exit(2);
  }
  const files = walk(target).filter((f) => EXTENSIONS.has(extname(f)));
  const sources = files.map((f) => [f, readFileSync(f, "utf8")]);
  const report = sources.flatMap(([file, s]) => audit(s).map((r) => ({ file, ...r })));
  const animated = sources.filter(([, s]) => moves(s));
  // Une règle globale suffit souvent : on ne signale que son absence totale.
  const reduced = sources.some(([, s]) => respects(s));
  if (animated.length && !reduced)
    report.unshift({ file: target, line: 0, rule: "reduced-motion", found: `${animated.length} fichier(s) animé(s)`, advice: "Aucune trace de prefers-reduced-motion. Annuler distances, échelles et boucles, garder les fondus courts." });

  if (flag === "--json") console.log(JSON.stringify(report, null, 2));
  else {
    for (const r of report) console.log(`${r.file}:${r.line}  ${r.rule}\n    ${r.found}\n    ${r.advice}`);
    console.log(`\n${files.length} fichiers lus, ${animated.length} animés, ${report.length} constat(s).`);
  }
  process.exit(report.length ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
