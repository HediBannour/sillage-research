/**
 * Le même serveur, à une adresse du site : /mcp en français, /en/mcp en anglais. Rien à installer, ni compte ni clé.
 * Tout ce qu'il lit est déjà public : les fichiers du registre que le site sert. Il n'écrit rien et ne garde rien de personne.
 */
import { createMcpHandler, localhostAllowedOrigins, originValidationResponse } from "@modelcontextprotocol/server";
import { find, piecesOf, registryFrom } from "./catalog.mjs";
import { createServer } from "./tools.mjs";

/** Les adresses auxquelles il répond. scripts/build-worker.mjs les annonce à Cloudflare : toutes les autres restent de simples fichiers. */
export const DOORS = ["/mcp", "/en/mcp"];
/** Un client natif n'annonce pas d'origine. Une page web, si : seules celles-ci entrent. */
const FRIENDS = ["claude.ai", "claude.com", "chatgpt.com", "chat.openai.com", ...localhostAllowedOrigins()];

/** Les index déjà lus, d'une demande à l'autre : les relire coûterait plus que la réponse. */
const kept = new Map();

/** Lit un index d'avance, prépare la recherche et monte un premier serveur : la première demande n'attend rien de tout cela. */
export function prepare(lang, index) {
  const pieces = piecesOf(index);
  kept.set(lang, pieces);
  find(pieces, lang);
  createServer(registryFrom(undefined, kept), lang);
}

/** Répond à une demande, ou rend `undefined` si c'est au site de répondre. `read(chemin)` rend le contenu d'un fichier du registre. */
export async function answer(request, read) {
  const { pathname, hostname } = new URL(request.url);
  const door = pathname.replace(/\/$/, "");
  if (!DOORS.includes(door)) return undefined;
  const house = door.startsWith("/en/") ? "en" : "fr";
  // Lue par une personne ou un moteur de recherche, l'adresse est une page : son mode d'emploi. Un client MCP, lui, demande toujours un flux.
  if (request.method === "HEAD" || (request.method === "GET" && !request.headers.get("accept")?.includes("text/event-stream"))) return undefined;
  const refused = originValidationResponse(request, [hostname, ...FRIENDS]);
  if (refused) return refused;
  // Une demande, un serveur neuf : rien ne passe de l'une à l'autre.
  return createMcpHandler(() => createServer(registryFrom(read, kept), house)).fetch(request);
}
