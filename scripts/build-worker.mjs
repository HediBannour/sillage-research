#!/usr/bin/env node
/**
 * Réunit packages/mcp et l'index du registre en un seul fichier, lu par Cloudflare Pages : dist/_worker.js. Le site répond alors lui-même aux agents, sur /mcp et /en/mcp.
 * dist/_routes.json limite son réveil à ces adresses : toutes les autres restent de simples fichiers, gratuits et sans limite.
 */
import { createRequire } from "node:module";
import { statSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DOORS } from "../packages/mcp/site.mjs";

const app = fileURLToPath(new URL("../apps/showcase", import.meta.url));
const { build } = await import(pathToFileURL(createRequire(`${app}/package.json`).resolve("vite")).href);
await build({
  configFile: false,
  root: app,
  logLevel: "warn",
  publicDir: false,
  // « workerd » : la variante que la bibliothèque prévoit pour Cloudflare, sans rien de Node.
  ssr: { noExternal: true, target: "webworker", resolve: { conditions: ["workerd", "worker", "browser", "module", "import", "default"] } },
  build: {
    ssr: "worker.mjs",
    outDir: `${app}/dist`,
    emptyOutDir: false,
    copyPublicDir: false,
    minify: true,
    target: "es2023",
    rolldownOptions: { output: { entryFileNames: "_worker.js", codeSplitting: false } },
  },
});
writeFileSync(`${app}/dist/_routes.json`, `${JSON.stringify({ version: 1, include: DOORS, exclude: [] }, null, 2)}\n`);
console.log(`Serveur MCP du site : ${DOORS.join(" et ")}, ${Math.round(statSync(`${app}/dist/_worker.js`).size / 1024)} Ko.`);
