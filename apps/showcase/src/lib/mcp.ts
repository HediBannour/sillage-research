import { useSyncExternalStore } from "react";
import { origin } from "~/lib/catalog";
import { BASE } from "~/lib/lang";

/** L'adresse du serveur MCP : celle du site ouvert. Elle répond donc aussi en développement, avant toute publication. */
export const MCP_URL = `${origin}${BASE}/mcp`;
/** Claude et ChatGPT s'y connectent depuis leurs propres serveurs : une adresse de votre machine ne leur est pas accessible. */
export const reachable = origin.startsWith("https://");

export const CLAUDE_CODE = `claude mcp add --transport http sillage --scope user ${MCP_URL}`;
export const CODEX = `codex mcp add sillage --url ${MCP_URL}`;
export const CURSOR_JSON = JSON.stringify({ mcpServers: { sillage: { url: MCP_URL } } }, null, 2);
/** Le lien d'installation de Cursor : un nom, et le réglage du serveur en base64. */
export const CURSOR_LINK = `cursor://anysphere.cursor-deeplink/mcp/install?name=sillage&config=${encodeURIComponent(btoa(JSON.stringify({ url: MCP_URL })))}`;
/** Sans passer par le site : le même serveur, lancé depuis une copie du dépôt. */
export const LOCAL = 'claude mcp add --scope user sillage -- node "$PWD/packages/mcp/server.mjs"';

let open = false;
const listeners = new Set<() => void>();
/** La fenêtre « Try MCP » : une seule pour tout le site, ouverte par l'en-tête comme par l'accueil. */
export function setMcp(next: boolean): void {
  open = next;
  listeners.forEach((tell) => tell());
}
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};
export const useMcp = () => useSyncExternalStore(subscribe, () => open, () => false);
