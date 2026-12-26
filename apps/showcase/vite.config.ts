import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Connect, type Plugin } from "vite";
import { vitePluginEnglish } from "../../scripts/vite-english.mjs";
import { vitePluginMcp } from "../../scripts/vite-mcp.mjs";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const modern = ["chrome123", "edge123", "firefox128", "safari17.5"];

/** La police du texte part avec la page : le titre ne change pas de forme après l'affichage. */
const preloadFont: Plugin = {
  name: "preload-font",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (_, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((file) => /sofia-sans-latin-wght-normal.*\.woff2$/.test(file))
        .map((file) => ({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", href: `/${file}`, crossorigin: "" }, injectTo: "head" as const })),
  },
};

/** Sans jeu de caractères annoncé, le navigateur lit llms.txt et les fiches en windows-1252 : « Ã©coute ». */
const sayUtf8: Connect.NextHandleFunction = (req, res, next) => {
  const kind = /\.(md|txt)(?:\?|$)/.exec(req.url ?? "")?.[1];
  if (kind) res.setHeader("Content-Type", `text/${kind === "md" ? "markdown" : "plain"}; charset=utf-8`);
  next();
};
/** L'aperçu répond comme l'hébergeur : « /en » mène à « /en/ », et une adresse inconnue rend la page « introuvable » de sa langue, avec le bon code. */
const notFound: Plugin = {
  name: "not-found",
  configurePreviewServer: ({ middlewares, config }) => () =>
    void middlewares.use((req, res, next) => {
      const path = req.url?.split("?")[0] ?? "";
      if (path === "/en") return void res.writeHead(308, { Location: "/en/" }).end();
      const page = `${config.root}/${config.build.outDir}/${path.startsWith("/en/") ? "en/" : ""}404.html`;
      if (path.endsWith(".html") || !existsSync(page)) return next();
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(readFileSync(page));
    }),
};
const utf8Text: Plugin = {
  name: "utf8-text",
  configureServer: ({ middlewares }) => void middlewares.use(sayUtf8),
  configurePreviewServer: ({ middlewares }) => void middlewares.use(sayUtf8),
};

export default defineConfig(({ isPreview, mode }) => ({
  // Un seul fichier de réglages, à la racine du dépôt.
  envDir: here("../.."),
  // Construit, chaque page est un fichier. En développement, une seule page les dessine toutes.
  appType: isPreview ? "mpa" : "spa",
  // light-dark() doit rester natif : sa réécriture fige le mode à la racine et casse les thèmes imbriqués.
  plugins: [mode === "en" && vitePluginEnglish(), react(), tailwindcss({ optimize: false }), preloadFont, utf8Text, vitePluginMcp(), notFound],
  // Le site anglais rejoint le français dans « dist » : ses images et ses fiches y sont déjà.
  build: { target: modern, cssTarget: modern, manifest: true, copyPublicDir: mode !== "en" },
  resolve: {
    alias: [
      { find: /^@\//, replacement: here("../../packages/ui/") },
      { find: /^@craft\//, replacement: here("../../craft/") },
      { find: /^@mcp\//, replacement: here("../../packages/mcp/") },
      { find: /^~\//, replacement: here("./src/") },
    ],
    dedupe: ["react", "react-dom"],
  },
  // Les moteurs se chargent à la demande : les annoncer évite un rechargement de page au premier essai.
  optimizeDeps: { entries: ["index.html", "../../packages/motion-hub/!(motion-canvas|remotion)/*.{ts,tsx}"] },
  // Deux serveurs, un par langue, tournent côte à côte sans se prendre leurs paquets préparés.
  cacheDir: mode === "en" ? "node_modules/.vite-en" : undefined,
  server: { port: mode === "en" ? 4175 : 4173, strictPort: false, fs: { allow: [here("../..")] } },
  preview: { port: 4174 },
}));
