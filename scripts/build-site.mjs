#!/usr/bin/env node
/**
 * Construit le site : le français, l'anglais, puis chaque page écrite d'avance dans les deux langues. C'est ce que lance « pnpm build ».
 *
 *   dist/             le français, et tout ce que les deux langues partagent
 *   dist/en/          les pages anglaises
 *   dist/_worker.js   le serveur MCP du site, pour Cloudflare Pages
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = fileURLToPath(new URL("../apps/showcase", import.meta.url));
const vite = join(dirname(createRequire(join(app, "package.json")).resolve("vite/package.json")), "bin/vite.js");
const run = (...args) =>
  new Promise((done, fail) => {
    const child = spawn(process.execPath, args, { cwd: app, stdio: "inherit" });
    child.on("close", (code) => (code === 0 ? done() : fail(new Error(`La construction s'est arrêtée : ${args.slice(1).join(" ")}`))));
  });
const build = (outDir, ...args) => run(vite, "build", "--outDir", outDir, "--emptyOutDir", "--logLevel", "warn", ...args);

// Vite refuse deux constructions de la même langue à la fois : elles pourraient écrire au même endroit. Les langues avancent donc ensemble, les étapes l'une après l'autre.
await Promise.all([build("dist"), build("node_modules/.site-en", "--mode", "en")]);
// Le même site pour Node, qui écrit ensuite chaque page d'avance.
const page = ["--ssr", "src/static.tsx"];
await Promise.all([build("node_modules/.static", ...page), build("node_modules/.static-en", "--mode", "en", ...page)]);
await run(fileURLToPath(new URL("build-pages.mjs", import.meta.url)));
await run(fileURLToPath(new URL("build-worker.mjs", import.meta.url)));
