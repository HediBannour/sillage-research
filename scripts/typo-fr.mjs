#!/usr/bin/env node
/**
 * Relit la typographie française des textes d'interface : les règles sont dans lib-typo.mjs.
 * Sans --fix, liste les oublis et sort en erreur.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { filesIn, root } from "./lib-catalog.mjs";
import { oversights, typeset } from "./lib-typo.mjs";

const fix = process.argv.includes("--fix");
const files = ["apps/showcase/src", "packages/ui", "packages/saas-kits", "packages/saas-sites", "packages/pages"]
  .flatMap((dir) => filesIn(dir))
  // Ce qui est copié (prompt, code) finit dans un terminal ou un éditeur : espaces ordinaires.
  .filter((f) => /\.tsx?$/.test(f) && !/src\/generated\/|prompt\.ts$|lib\/(copy|snippet)\.ts$|tool-call-card\.demo/.test(f));

let found = 0;
for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  const missed = oversights(file, source);
  found += missed.length;
  if (fix && missed.length) writeFileSync(join(root, file), typeset(file, source));
  if (!fix) for (const { line, written } of missed) console.log(`${file}:${line}  ${written.trim().slice(0, 110)}`);
}
console.log(`${found} texte(s) ${fix ? "corrigé(s)" : "à corriger"}.`);
process.exit(found && !fix ? 1 : 0);
