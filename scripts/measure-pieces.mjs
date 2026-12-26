#!/usr/bin/env node
/**
 * Poids réel de chaque composant : lui, ses fichiers partagés et ses paquets npm, réduits puis compressés en gzip. React n'est pas compté.
 * « later » : ce que la pièce ne charge qu'à l'usage, avec import().
 *
 * Usage : node scripts/measure-pieces.mjs [--write]
 *   --write met à jour packages/ui/weights.json, que lisent les fiches.
 *   Sans rien, échoue si un poids affiché ne dit plus la vérité : plus de 10 % et plus de 0,3 Ko d'écart.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { readComponents, root } from "./lib-catalog.mjs";

const { build } = await import(createRequire(join(root, "apps/showcase/package.json")).resolve("vite"));
const store = join(root, "packages/ui/weights.json");
const size = (chunks) => Math.round((chunks.reduce((n, f) => n + gzipSync(f.code).length, 0) / 1024) * 10) / 10;

async function weigh({ path: file, export: name }) {
  const entry = join(root, `packages/ui/${name}.entry.js`);
  const result = await build({
    configFile: false,
    root: join(root, "packages/ui"),
    logLevel: "silent",
    plugins: [{ name: "entry", resolveId: (id) => (id === entry ? id : null), load: (id) => (id === entry ? `import { ${name} } from ${JSON.stringify(join(root, file))}; globalThis.piece = ${name};` : null) }],
    build: { write: false, reportCompressedSize: false, modulePreload: false, rollupOptions: { input: entry, external: /^react(-dom)?($|\/)/ } },
  });
  const chunks = [result].flat().flatMap((r) => r.output).filter((f) => f.type === "chunk");
  return { first: size(chunks.filter((f) => f.isEntry)), later: size(chunks.filter((f) => !f.isEntry)) };
}

const queue = readComponents();
const found = [];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) found.push([next.name, await weigh(next)]);
  }),
);
found.sort(([a], [b]) => a.localeCompare(b));
const weights = { first: Object.fromEntries(found.map(([name, w]) => [name, w.first])), later: Object.fromEntries(found.filter(([, w]) => w.later).map(([name, w]) => [name, w.later])) };
if (process.argv.includes("--write")) {
  writeFileSync(store, `${JSON.stringify(weights, null, 2)}\n`);
  console.log(`${found.length} composants pesés.`);
} else {
  const known = JSON.parse(readFileSync(store, "utf8"));
  const far = (now, shown = 0) => Math.abs(now - shown) > Math.max(0.3, now * 0.1);
  const wrong = found.filter(([name, w]) => far(w.first, known.first[name]) || far(w.later, known.later[name]));
  for (const [name, w] of wrong) console.error(`NON ${name} : ${w.first} Ko mesurés${w.later ? `, puis ${w.later}` : ""} ; affiché : ${known.first[name] ?? "rien"}${known.later[name] ? `, puis ${known.later[name]}` : ""}`);
  const gone = Object.keys(known.first).filter((name) => !(name in weights.first));
  for (const name of gone) console.error(`NON ${name} : pesé, mais absent du catalogue`);
  console.log(`${found.length - wrong.length} composants sur ${found.length} au poids affiché.`);
  if (wrong.length || gone.length) {
    console.error("Mettre à jour : pnpm weigh, puis pnpm catalog");
    process.exit(1);
  }
}
