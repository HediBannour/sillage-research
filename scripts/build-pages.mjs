#!/usr/bin/env node
/**
 * Écrit une page HTML complète par adresse et par langue : titre, description, image de partage et contenu, lisibles sans script.
 * Dernière étape de scripts/build-site.mjs, après les quatre constructions.
 *
 *   dist/<adresse>.html, dist/en/<adresse>.html      une par page du site
 *   dist/preview/**, dist/en/preview/**              des pages vides, pour les aperçus dans un cadre ; les moteurs ne les lisent pas
 *   dist/404.html, dist/en/404.html                  servies pour toute adresse inconnue
 *   dist/sitemap.xml, robots.txt
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.NODE_ENV = "production";
const app = fileURLToPath(new URL("../apps/showcase", import.meta.url));
const dist = join(app, "dist");
const TONGUES = [
  { built: "dist", bundle: "node_modules/.static", locale: "fr_FR", alone: "Aperçu" },
  { built: "node_modules/.site-en", bundle: "node_modules/.static-en", locale: "en_US", alone: "Preview" },
];

const safe = (text) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const write = (path, text) => {
  mkdirSync(dirname(join(dist, path)), { recursive: true });
  writeFileSync(join(dist, path), text);
};
const HEAD = /<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/;
const ROOT = '<div id="root"></div>';

async function pagesOf({ built, bundle, locale, alone }) {
  const { altOf, BASE, headOf, isolated, linksOf, PATHS, render, shareOf, site, sourcesOf, structuredOf, textOf } = await import(pathToFileURL(join(app, bundle, "static.js")).href);
  /** Tant que l'adresse publique n'est pas choisie, une page ne se dit pas canonique sur « localhost ». */
  const online = !/\/\/(?:localhost|127\.0\.0\.1)/.test(site);
  const template = readFileSync(join(app, built, "index.html"), "utf8");
  const manifest = JSON.parse(readFileSync(join(app, built, ".vite/manifest.json"), "utf8"));
  if (!HEAD.test(template) || !template.includes(ROOT)) throw new Error("index.html : titre, description ou racine introuvable.");
  const put = (path, text) => write(BASE.slice(1) + path, text);

  /** Un fichier et tout ce qu'il importe d'emblée. */
  function closure(key, seen = new Set()) {
    const entry = manifest[key];
    if (!entry || seen.has(entry.file)) return seen;
    seen.add(entry.file);
    for (const other of entry.imports ?? []) closure(other, seen);
    return seen;
  }
  const main = closure("index.html");
  const preloads = (path) =>
    [...new Set(sourcesOf(path).flatMap((key) => [...closure(key)]))]
      .filter((file) => !main.has(file) && file.endsWith(".js"))
      .map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`);

  /** Les données structurées d'une page, dans un script que rien n'exécute. */
  const graph = (path) => {
    const things = structuredOf(path);
    return things.length > 0 && `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": things }).replaceAll("<", "\\u003c")}</script>`;
  };

  function headTags(path, head) {
    const url = site + BASE + path;
    return [
      `<title>${safe(head.title)}</title>`,
      `<meta name="description" content="${safe(head.description)}" />`,
      head.lost && `<meta name="robots" content="noindex" />`,
      online && !head.lost && `<link rel="canonical" href="${safe(url)}" />`,
      ...(online && !head.lost ? Object.entries(linksOf(path)).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${safe(site + href)}" />`) : []),
      `<meta property="og:type" content="website" />`,
      `<meta property="og:site_name" content="Sillage Research" />`,
      `<meta property="og:locale" content="${locale}" />`,
      `<meta property="og:title" content="${safe(head.title)}" />`,
      `<meta property="og:description" content="${safe(head.description)}" />`,
      !head.lost && `<meta property="og:url" content="${safe(url)}" />`,
      `<meta property="og:image" content="${safe(site + shareOf(head))}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="${safe(altOf(head))}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${safe(head.title)}" />`,
      `<meta name="twitter:description" content="${safe(head.description)}" />`,
      `<meta name="twitter:image" content="${safe(site + shareOf(head))}" />`,
      `<meta name="twitter:image:alt" content="${safe(altOf(head))}" />`,
      textOf(path) && `<link rel="alternate" type="text/markdown" href="${textOf(path)}" />`,
      online && !head.lost && graph(path),
      ...(head.lost ? [] : preloads(path)),
    ].filter(Boolean).join("\n    ");
  }
  const filled = (tags, root) => template.replace(HEAD, () => tags).replace(ROOT, () => root);

  let weight = 0;
  for (const path of PATHS) {
    const html = await render(path);
    if (!html.includes("<h1")) throw new Error(`${BASE}${path} : la page écrite d'avance n'a pas de titre.`);
    const page = filled(headTags(path, headOf(path)), `<div id="root" data-page="${path}">${html}</div>`);
    weight += page.length;
    put(path === "/" ? "/index.html" : `${path}.html`, page);
  }
  put("/404.html", filled(headTags("/404", headOf("/404")), `<div id="root" data-page="404">${await render("/404")}</div>`));
  const frames = await isolated();
  for (const path of frames) put(`${path}.html`, filled(`<title>${alone} | Sillage Research</title>\n    <meta name="robots" content="noindex" />`, ROOT));
  rmSync(join(app, bundle), { recursive: true });
  return { site, online, weight, frames: frames.length, listed: PATHS.map((path) => ({ url: site + BASE + path, links: Object.entries(linksOf(path)) })) };
}

// L'anglais d'abord : le français remplace ensuite la page modèle de « dist » par la sienne.
const [french, english] = TONGUES;
const done = [await pagesOf(english), await pagesOf(french)];
// Le nom d'un fichier change avec son contenu : ce que les deux sites ont en commun ne se range qu'une fois.
cpSync(join(app, english.built, "assets"), join(dist, "assets"), { recursive: true });
rmSync(join(app, english.built), { recursive: true });
rmSync(join(dist, ".vite"), { recursive: true });

const { site, online } = done[0];
const listed = done.toReversed().flatMap((d) => d.listed);
/** Les robots des assistants et des moteurs, sous le nom que leur éditeur documente. L'étoile suffirait : les nommer dit que c'est voulu. */
const WELCOME = [
  "Googlebot", "Google-Extended", "Bingbot", "Applebot", "Applebot-Extended",
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User",
  "MistralAI-Index", "MistralAI-Training", "MistralAI-User",
  "Meta-WebIndexer", "Meta-ExternalAgent", "Meta-ExternalFetcher",
  "Amazonbot", "Amzn-SearchBot", "Amzn-User",
  "CCBot",
];
// Les aperçus isolés portent un noindex : les interdire ici empêcherait de le lire.
write("robots.txt", [
  "# Tout est ouvert, aux moteurs comme aux assistants. / Everything is open, to search engines and assistants alike.",
  ...(online ? ["#", "# Pour un agent / For an agent:", ...["/llms.txt", "/llms-full.txt", "/en/llms.txt", "/en/llms-full.txt", "/mcp"].map((path) => `#   ${site}${path}`)] : []),
  "",
  "User-agent: *",
  "Allow: /",
  "",
  ...WELCOME.map((name) => `User-agent: ${name}`),
  "Allow: /",
  "",
  ...(online ? [`Sitemap: ${site}/sitemap.xml`, ""] : []),
].join("\n"));
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${listed
    .map(({ url, links }) => `  <url><loc>${safe(url)}</loc>${links.map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${safe(site + href)}"/>`).join("")}</url>`)
    .join("\n")}\n</urlset>\n`,
);
const sum = (key) => done.reduce((total, d) => total + d[key], 0);
console.log(`${listed.length} pages écrites d'avance dans deux langues, ${Math.round(sum("weight") / listed.length / 1024)} Ko en moyenne, et ${sum("frames")} aperçus isolés.${online ? "" : "\nAdresse publique non choisie (pnpm catalog --site …) : ni canonique, ni lien entre les langues, ni plan du site dans robots.txt."}`);
