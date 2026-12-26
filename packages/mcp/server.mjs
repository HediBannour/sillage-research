#!/usr/bin/env node
/**
 * Le serveur MCP sur votre machine, par son entrée et sa sortie. À l'adresse du site, c'est site.mjs qui répond.
 * Lancer : node packages/mcp/server.mjs [--lang en] [--registry dossier-ou-adresse]
 */
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { openRegistry } from "./disk.mjs";
import { createServer } from "./tools.mjs";
import { WORDS } from "./words.mjs";

const flag = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const registry = openRegistry(flag("--registry") ?? process.env.SILLAGE_REGISTRY);
const house = flag("--lang") ?? process.env.SILLAGE_LANG ?? "fr";
if (!(house in WORDS)) throw new Error(`--lang ${house} : au choix, ${Object.keys(WORDS).join(" ou ")}.`);

void serveStdio(() => createServer(registry, house));
