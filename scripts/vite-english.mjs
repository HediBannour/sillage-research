/**
 * Le site en anglais : les mêmes sources, dont chaque texte passe par les dictionnaires du dossier « en » au moment d'être lu.
 * vite.config.ts l'emploie avec « --mode en ». Un texte sans anglais reste en français, et se voit dans le journal de construction.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { root } from "./lib-catalog.mjs";
import { english } from "./lib-english.mjs";
import { labelsInEnglish } from "./lib-standalone.mjs";

const DATA = "apps/showcase/src/generated";
/** Les variables que la page « Principes » montre telles quelles. */
const SHOWN = /^craft\/(?:tokens|theme)\.css\?raw$/;
const SPEAKS = /^(?:apps\/showcase\/src\/(?!generated\/|static\.)|packages\/(?:saas-kits|saas-sites|motion-hub|pages)\/).+\.tsx?$/;
const PIECE = /^packages\/ui\/.+\.tsx?$/;

/** Le code tel que le site anglais le lit, ou `null` s'il ne change pas. */
export function spoken(path, code, missing) {
  if (PIECE.test(path)) return labelsInEnglish(path, code);
  return SPEAKS.test(path) ? english(path, code, missing) : null;
}

export function vitePluginEnglish() {
  const missing = [];
  const at = (id) => relative(root, id).replaceAll("\\", "/");
  return {
    name: "sillage-english",
    enforce: "pre",
    load(id) {
      const path = at(id);
      if (path.startsWith(`${DATA}/`)) {
        const twin = join(root, DATA, "en", path.slice(DATA.length));
        return existsSync(twin) ? readFileSync(twin, "utf8") : null;
      }
      if (!SHOWN.test(path)) return null;
      const file = path.split("?")[0];
      return `export default ${JSON.stringify(english(file, readFileSync(join(root, file), "utf8"), missing))};`;
    },
    transform(code, id) {
      const said = spoken(at(id), code, missing);
      return said === null ? null : { code: said, map: null };
    },
    transformIndexHtml: (html) => html.replace('<html lang="fr"', '<html lang="en"').replace("/site.webmanifest", "/en/site.webmanifest"),
    /** En développement, ce serveur n'a que les pages anglaises : « / » y mène, comme le lien « Français ». */
    configureServer: ({ middlewares }) =>
      void middlewares.use((req, res, next) => {
        const page = req.headers.accept?.includes("text/html") && !/^\/(?:en(?:\/|\?|$)|@)/.test(req.url);
        if (page) res.writeHead(302, { Location: `/en${req.url}` }).end();
        else next();
      }),
    buildEnd() {
      if (missing.length) this.warn(`${missing.length} textes du site n'ont pas d'anglais : « pnpm english » les liste. Le premier : ${missing[0].path}:${missing[0].line}, « ${missing[0].text.slice(0, 80)} ».`);
    },
  };
}
