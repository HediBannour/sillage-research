/**
 * Le serveur MCP du site, en développement et dans l'aperçu : /mcp y répond comme chez l'hébergeur.
 * Ce que montre « Try MCP » se vérifie donc sur cette machine, avant toute publication.
 */
import { readFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const SERVER = new URL("../packages/mcp/site.mjs", import.meta.url).href;

/** `folder` : là où le site trouve ses fichiers. La bibliothèque ne se charge qu'à la première demande d'un agent. */
const doorOn = (folder) => async (req, res, next) => {
  if (!/^(?:\/en)?\/mcp\/?(?:\?|$)/.test(req.url ?? "")) return next();
  try {
    const { answer } = await import(SERVER);
    const request = new Request(new URL(req.url, `http://${req.headers.host}`), {
      method: req.method,
      headers: Object.entries(req.headers).flatMap(([name, value]) => (typeof value === "string" ? [[name, value]] : [])),
      body: req.method === "POST" ? await buffer(req) : undefined,
    });
    const reply = await answer(request, async (path) => JSON.parse(await readFile(`${folder}/registry/${path}`, "utf8")));
    if (!reply) return next();
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    if (reply.body) Readable.fromWeb(reply.body).pipe(res);
    else res.end();
  } catch (error) {
    next(error);
  }
};

export function vitePluginMcp() {
  return {
    name: "mcp",
    configureServer: ({ middlewares, config }) => void middlewares.use(doorOn(config.publicDir)),
    configurePreviewServer: ({ middlewares, config }) => void middlewares.use(doorOn(fileURLToPath(new URL(`${config.build.outDir}`, `file://${config.root}/`)))),
  };
}
