/**
 * L'entrée du site chez Cloudflare Pages, réunie en un fichier par scripts/build-worker.mjs. Elle ne se réveille que pour /mcp.
 * Les deux index sont dedans, et prêts avant la première demande : le plan gratuit compte dix millisecondes de calcul par réponse, pas le démarrage.
 */
import { answer, prepare } from "../../packages/mcp/site.mjs";
import english from "./public/registry/index.en.json";
import french from "./public/registry/index.json";

prepare("fr", french);
prepare("en", english);

export default {
  async fetch(request, { ASSETS }) {
    const read = async (path) => {
      const file = await ASSETS.fetch(new URL(`/registry/${path}`, request.url));
      if (!file.ok) throw new Error(`/registry/${path} : réponse ${file.status}`);
      return file.json();
    };
    return (await answer(request, read)) ?? ASSETS.fetch(request);
  },
};
