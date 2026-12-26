#!/usr/bin/env node
/**
 * Lists the motion defects visible in the code (CSS, SCSS, JSX, Vue, Svelte).
 * Usage: node audit-motion.mjs <file or folder> [--json]
 * Exits with 1 if at least one defect is found. No dependency.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { pathToFileURL } from "node:url";

const EXTENSIONS = new Set([".css", ".scss", ".less", ".tsx", ".jsx", ".vue", ".svelte", ".html"]);
const LAYOUT = /^(?:top|left|right|bottom|inset|width|height|min-width|min-height|max-width|max-height|margin|padding|font-size|line-height)(?:-|$)/;
const LONG_MS = 600;

const toMs = (value) => parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);

/** Analyzes a text. Returns [{ line, rule, found, advice }]. */
export function audit(source) {
  const found = [];
  // Neutralizes comments without shifting the line numbers.
  const text = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const lineAt = (i) => text.slice(0, i).split("\n").length;
  const add = (index, rule, snippet, advice) => found.push({ line: lineAt(index), rule, found: snippet.trim().replace(/\s+/g, " ").slice(0, 90), advice });

  for (const m of text.matchAll(/transition(?:-property)?\s*:\s*([^;}{]+)/g)) {
    const value = m[1];
    if (/(?:^|,|\s)all(?:\s|,|$)/.test(value)) add(m.index, "transition-all", m[0], "Name the properties: all also animates the shadow, the border and whatever gets added tomorrow.");
    const layout = value.split(/,(?![^(]*\))/).map((p) => p.trim().split(/\s+/)[0]).filter((p) => LAYOUT.test(p));
    if (layout.length) add(m.index, "layout", m[0], `${layout.join(", ")} recalculates the page on every frame. Prefer transform or clip-path; for a short block that opens, grid-template-rows at least saves measuring.`);
    for (const [time] of value.matchAll(/(?<![\w.-])\d*\.?\d+m?s\b/g))
      if (toMs(time) > LONG_MS) {
        add(m.index, "long-duration", m[0], `${time}: beyond ${LONG_MS} ms, keep it for a single scene per screen.`);
        break;
      }
  }
  for (const m of text.matchAll(/(?:class|className)\s*=\s*(?:"[^"]*"|'[^']*'|\{`[^`]*`\})/g))
    if (/(?:^|[\s"'`:])transition-all(?=[\s"'`])/.test(m[0])) add(m.index, "transition-all", "transition-all", "Use transition-[opacity,transform] or a targeted class.");
  for (const m of text.matchAll(/animation\s*:\s*([^;}{]*\binfinite\b[^;}{]*)/g))
    add(m.index, "loop", m[0], "A loop signals work in progress. Check that it stops with it, and in reduced motion.");
  for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    const props = [...m[2].matchAll(/([\w-]+)\s*:/g)].map((p) => p[1]).filter((p) => LAYOUT.test(p));
    if (props.length) add(m.index, "layout", `@keyframes ${m[1]}`, `Animates ${[...new Set(props)].join(", ")}. Prefer transform or clip-path.`);
  }
  for (const m of text.matchAll(/cubic-bezier\(\s*[\d.]+\s*,\s*(-?[\d.]+)\s*,\s*[\d.]+\s*,\s*(-?[\d.]+)\s*\)/g))
    if (Math.max(+m[1], +m[2]) > 1.3 || Math.min(+m[1], +m[2]) < -0.3) add(m.index, "overshoot", m[0], "Marked overshoot: acceptable for an object pushed by the user, not for a menu or a text.");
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
    console.error("Usage: node audit-motion.mjs <file or folder> [--json]");
    process.exit(2);
  }
  const files = walk(target).filter((f) => EXTENSIONS.has(extname(f)));
  const sources = files.map((f) => [f, readFileSync(f, "utf8")]);
  const report = sources.flatMap(([file, s]) => audit(s).map((r) => ({ file, ...r })));
  const animated = sources.filter(([, s]) => moves(s));
  // One global rule is often enough: only its complete absence is reported.
  const reduced = sources.some(([, s]) => respects(s));
  if (animated.length && !reduced)
    report.unshift({ file: target, line: 0, rule: "reduced-motion", found: `${animated.length} animated file(s)`, advice: "No trace of prefers-reduced-motion. Cancel distances, scales and loops, keep the short fades." });

  if (flag === "--json") console.log(JSON.stringify(report, null, 2));
  else {
    for (const r of report) console.log(`${r.file}:${r.line}  ${r.rule}\n    ${r.found}\n    ${r.advice}`);
    console.log(`\n${files.length} files read, ${animated.length} animated, ${report.length} finding(s).`);
  }
  process.exit(report.length ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
