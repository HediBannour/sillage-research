#!/usr/bin/env node
/**
 * Relit les pages construites, sans navigateur : ce qu'un moteur de recherche, un lien partagé ou un lecteur d'écran y trouve, dans les deux langues.
 * Usage : node scripts/check-pages.mjs   (après « pnpm build »)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { root } from "./lib-catalog.mjs";
import { readSites } from "./lib-sites.mjs";

const dist = join(root, "apps/showcase/dist");
if (!existsSync(join(dist, "en/index.html"))) throw new Error("Aucune version construite : lancez d'abord « pnpm build ».");
/** Au premier affichage d'une page, scripts et styles compressés. Au-delà, un téléphone lent attend trop. */
const FIRST_LOAD = 260;
/** Les limites de Cloudflare Pages, offre gratuite. */
const MOST_FILES = 20_000;
const HEAVIEST = 25 * 1024 * 1024;
/** Au-delà, un moteur coupe : le titre d'une fiche dit d'abord son nom, puis sa nature. */
const LONGEST_TITLE = 75;
/** Des mots qu'aucune phrase anglaise n'emploie. Un nom de rue en porte parfois : « 12 quai de la Fosse », « rue du Port » passent. */
const FRENCH = /(?<![\p{L}/.-])(?:les|des|une|dans|avec|pour|cette|votre|vos|sont|leurs?|est|qui|que|pas|aux|sur|ou|à)(?![\p{L}/-])|[«»]/iu;
/** Le nom d'un site ne se traduit pas : « Pas perdus » en est un. */
const NAMES = new RegExp(readSites().map(({ title }) => title).join("|"), "g");

const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(dist.length + 1).replaceAll("\\", "/"));
const known = new Set(files);
const addressOf = (file) => `/${file.slice(0, -5)}`.replace(/\/index$/, "/");
const pages = new Map(files.filter((f) => f.endsWith(".html") && !/^(?:en\/)?preview\//.test(f)).map((f) => [addressOf(f), readFileSync(join(dist, f), "utf8")]));
const langOf = (path) => (path.startsWith("/en/") ? "en" : "fr");
/** La même page dans l'autre langue. */
const twinOf = (path) => (langOf(path) === "en" ? path.slice(3) : `/en${path}`);
const lost = (path) => path.endsWith("/404");

const wrong = [];
let checks = 0;
const expect = (where, ok, what) => {
  checks++;
  if (!ok) wrong.push(`${where} : ${what}`);
};
const all = (html, pattern) => [...html.matchAll(pattern)].map((m) => m[1]);
const plain = (text) => text.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">");
/** Le texte d'un morceau de page, comme une machine le cite : sans balises ni espaces insécables. */
const cited = (html) => plain(html.replace(/<[^>]+>/g, "")).replaceAll("\u00a0", " ").replace(/\s+/g, " ").trim();
const idsOf = new Map([...pages].map(([path, html]) => [path, all(html, /\sid="([^"]+)"/g)]));

const VOID = /^<(?:area|br|col|hr|img|input|link|meta|source|wbr)\b|\/>$/;
/** Ce qui se lit ou s'entend dans une page, un texte par ligne, sans son code ni ce qui s'annonce dans une autre langue. */
function spoken(html) {
  const lines = [];
  /** Combien d'éléments restent ouverts sous celui qui parle une autre langue. */
  let foreign = 0;
  for (const [part] of html.replace(/<(script|style|pre|code)[\s>][\s\S]*?<\/\1>/g, "").matchAll(/<\/?[a-z][^>]*>|[^<]+/gi)) {
    if (part.startsWith("</")) foreign -= foreign ? 1 : 0;
    else if (foreign) foreign += part.startsWith("<") && !VOID.test(part) ? 1 : 0;
    else if (!part.startsWith("<")) lines.push(part);
    else if (/\slang="/.test(part) && !part.startsWith("<html")) foreign = VOID.test(part) ? 0 : 1;
    else lines.push(...all(part, /\s(?:alt|aria-label|aria-description|aria-valuetext|content|placeholder|title)="([^"]*)"/g));
  }
  return lines.map(plain);
}

/** La page sans sa scène d'essai : le studio y retient les liens d'exemple, ils ne mènent nulle part exprès. */
function unstaged(html) {
  const at = html.search(/<div[^>]*\bpiece-stage\b/);
  let depth = 0;
  for (const tag of at < 0 ? [] : html.slice(at).matchAll(/<(\/?)div\b[^>]*>/g)) {
    depth += tag[1] ? -1 : 1;
    if (!depth) return html.slice(0, at) + html.slice(at + tag.index + tag[0].length);
  }
  return html;
}

const sizes = new Map();
const weigh = (file) => {
  if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(join(dist, file))).length);
  return sizes.get(file);
};
const seen = new Map();
let heaviest = { path: "", ko: 0 };
/** Sans adresse publique, une page ne se dit ni canonique, ni traduite : rien à vérifier là-dessus. */
const online = /<link rel="canonical"/.test(pages.get("/"));

/** Ce que la page dit aux machines : son adresse, ses deux langues, ses données structurées. Tout doit aussi se lire à l'écran. */
function structured(path, head, html) {
  const twin = twinOf(path);
  const [fr, en] = langOf(path) === "en" ? [twin, path] : [path, twin];
  const said = Object.fromEntries([...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="https?:\/\/[^/"]+([^"]*)"/g)].map(([, lang, to]) => [lang, to]));
  expect(path, said.fr === fr && said.en === en && said["x-default"] === en, `annonce ses langues ainsi : ${JSON.stringify(said)}`);
  const [canonical] = all(head, /<link rel="canonical" href="https?:\/\/[^/"]+([^"]*)"/g);
  expect(path, canonical === path, `se dit canonique sur ${canonical}`);

  const [script = ""] = all(head, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  let things = [];
  try {
    if (script) things = JSON.parse(script)["@graph"];
  } catch (error) {
    expect(path, false, `données structurées illisibles, ${error.message}`);
  }
  const the = (type) => things.find((thing) => thing["@type"] === type);
  const home = path === "/" || path === "/en/";
  const sheet = path.replace(/^\/en\//, "/").split("/").length > 2 && !path.includes("/guides/");
  const code = the("SoftwareSourceCode");
  if (code) expect(path, code.license === "https://opensource.org/license/mit" && code.isAccessibleForFree === true && code.url.endsWith(path), "le code ne se dit pas libre, ou pas à cette adresse");
  if (sheet) {
    const steps = the("BreadcrumbList")?.itemListElement ?? [];
    const [title = ""] = all(html, /<h1[^>]*>([\s\S]*?)<\/h1>/g);
    expect(path, steps.length === 2 && steps[1].item.endsWith(path), "le chemin jusqu'à la fiche manque");
    expect(path, steps[1]?.name.replaceAll("\u00a0", " ") === cited(title), `le chemin dit « ${steps[1]?.name} », le titre « ${cited(title)} »`);
  }
  if (!home) return;
  expect(path, the("WebSite") && code, "l'accueil ne présente ni le site ni son code");
  const text = cited(html.slice(html.indexOf('id="content"')).replace(/<(script|style)[\s>][\s\S]*?<\/\1>/g, ""));
  const questions = the("FAQPage")?.mainEntity ?? [];
  expect(path, questions.length >= 6, `${questions.length} questions`);
  for (const { name, acceptedAnswer } of questions) expect(path, text.includes(name) && text.includes(acceptedAnswer.text), `une réponse n'est pas à l'écran, « ${name} »`);
}

for (const [path, html] of pages) {
  const lang = langOf(path);
  const head = html.slice(0, html.indexOf("</head>"));
  expect(path, html.includes(`<html lang="${lang}"`), `la page ne se dit pas « ${lang} »`);
  const [title = ""] = all(head, /<title>([^<]*)<\/title>/g);
  const [description = ""] = all(head, /<meta name="description" content="([^"]*)"/g);
  for (const [kind, value] of Object.entries({ title, description })) {
    const key = `${lang} ${kind} ${value}`;
    expect(path, value.length >= (kind === "title" ? 12 : 40), `${kind} trop court, « ${value} »`);
    expect(path, !seen.has(key), `même ${kind} que ${seen.get(key)}`);
    seen.set(key, path);
  }
  expect(path, plain(title).length <= LONGEST_TITLE, `titre de ${plain(title).length} caractères, « ${title} »`);
  const meta = (name) => all(head, new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`, "g"))[0];
  for (const key of ["title", "description", "image", "image:alt"]) expect(path, meta(`og:${key}`) && meta(`twitter:${key}`) === meta(`og:${key}`), `« ${key} » manque au lien partagé`);
  const [image = ""] = all(head, /<meta property="og:image" content="([^"]*)"/g);
  expect(path, known.has(image.replace(/^https?:\/\/[^/]+\//, "")), `image de partage absente, ${image}`);

  // Le contenu seul : les fenêtres encore fermées du menu ont leurs propres titres, que personne n'entend.
  const levels = all(html.slice(html.indexOf('id="content"')), /<h([1-6])[\s>]/g).map(Number);
  expect(path, levels.filter((l) => l === 1).length === 1, `${levels.filter((l) => l === 1).length} titres h1`);
  const jump = levels.findIndex((level, i) => level > (levels[i - 1] ?? 0) + 1);
  expect(path, jump === -1, `le titre ${jump + 1} passe de h${levels[jump - 1] ?? 0} à h${levels[jump]}`);

  const ids = idsOf.get(path);
  const double = ids.find((id, i) => ids.indexOf(id) !== i);
  expect(path, !double, `deux éléments portent id="${double}"`);
  expect(path, !/>(?:undefined|null|NaN|\[object Object\])</.test(html.replace(/<(pre|code)[\s>][\s\S]*?<\/\1>/g, "")), "une valeur vide est écrite dans la page");
  expect(path, !/<img(?![^>]*\salt=)[^>]*>/.test(html), "une image n'a pas d'attribut alt");
  if (lang === "en") {
    const left = spoken(html).find((line) => FRENCH.test(line.replace(NAMES, "")));
    expect(path, !left, `reste en français, « ${left?.trim().slice(0, 90)} »`);
  }

  for (const [anchor, link] of new Map([...unstaged(html).matchAll(/<a\s[^>]*href="([^"]*)"[^>]*>/g)].map(([tag, to]) => [tag, plain(to)]))) {
    if (/^(?:https?:|mailto:)/.test(link)) continue;
    const [address, hash] = link.split("#");
    const target = address.split("?")[0] || path;
    expect(path, target.startsWith("/") && (pages.has(target) || known.has(target.slice(1)) || known.has(`${target.slice(1)}.html`)), `lien mort vers ${link}`);
    if (!pages.has(target)) continue;
    if (hash) expect(path, idsOf.get(target).includes(decodeURIComponent(hash)), `rien ne porte id="${hash}" dans ${target}`);
    // Un seul lien change de langue, et il le dit.
    const crossing = all(anchor, /\shreflang="([^"]+)"/gi)[0];
    expect(path, langOf(target) === (crossing ?? lang), `le lien vers ${link} change de langue sans le dire`);
  }
  for (const file of all(head, /(?:href|src)="\/([^"]+)"/g)) expect(path, known.has(file), `fichier absent, /${file}`);
  expect(path, pages.has(twinOf(path)), `n'existe pas dans l'autre langue, ${twinOf(path)}`);

  if (lost(path)) continue;
  if (online) structured(path, head, html);
  const first = [...all(head, /<(?:link rel="modulepreload"|script type="module")[^>]*(?:href|src)="\/([^"]+)"/g), ...all(head, /<link rel="stylesheet"[^>]*href="\/([^"]+)"/g)];
  const ko = Math.round([...new Set(first)].reduce((sum, file) => sum + (known.has(file) ? weigh(file) : 0), 0) / 1024);
  if (ko > heaviest.ko) heaviest = { path, ko };
  expect(path, ko <= FIRST_LOAD, `${ko} Ko au premier affichage, pour ${FIRST_LOAD} au plus`);
}

const shown = [...pages.keys()].filter((path) => !lost(path));
const listed = new Map([...readFileSync(join(dist, "sitemap.xml"), "utf8").matchAll(/<url><loc>https?:\/\/[^/<]+([^<]*)<\/loc>(.*?)<\/url>/g)].map(([, path, links]) => [path, links]));
expect("sitemap.xml", listed.size === shown.length && shown.every((path) => listed.has(path)), `${listed.size} adresses pour ${shown.length} pages`);
for (const [path, links] of listed) {
  const said = Object.fromEntries([...links.matchAll(/hreflang="([^"]+)" href="https?:\/\/[^/"]+([^"]*)"/g)].map(([, lang, to]) => [lang, to]));
  const [fr, en] = langOf(path) === "en" ? [twinOf(path), path] : [path, twinOf(path)];
  expect("sitemap.xml", said.fr === fr && said.en === en && said["x-default"] === en, `${path} annonce ${JSON.stringify(said)}`);
}
const robots = readFileSync(join(dist, "robots.txt"), "utf8");
expect("robots.txt", !/^Disallow: *\S/m.test(robots), "une partie du site est interdite");
expect("robots.txt", ["Googlebot", "Bingbot", "GPTBot", "OAI-SearchBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended"].every((name) => robots.includes(`User-agent: ${name}\n`)), "un robot attendu n'est pas nommé");
if (online) expect("robots.txt", /^Sitemap: https:\/\/\S+\/sitemap\.xml$/m.test(robots) && /\/llms\.txt$/m.test(robots) && /\/llms-full\.txt$/m.test(robots), "ni plan du site, ni llms.txt");
for (const file of ["llms.txt", "en/llms.txt"]) {
  const index = readFileSync(join(dist, file), "utf8");
  const links = all(index, /\]\(\/([^)]+)\)/g);
  const dead = links.find((link) => !known.has(link));
  expect(file, links.length > 200 && !dead, `lien mort vers /${dead}`);
}
// Les variables à emporter : la page y renvoie, une par mode et par langue.
for (const file of ["craft/dark", "craft/light", "en/craft/dark", "en/craft/light"].map((name) => `${name}.tokens.json`)) {
  const text = known.has(file) ? readFileSync(join(dist, file), "utf8") : "{}";
  const { color = {} } = JSON.parse(text);
  expect(file, Object.keys(color).length > 30, "les couleurs n'y sont pas");
  if (file.startsWith("en/")) expect(file, !FRENCH.test(text), `reste en français, « ${text.split("\n").find((line) => FRENCH.test(line))?.trim()} »`);
}
expect("dist", files.length < MOST_FILES, `${files.length} fichiers, Cloudflare Pages en accepte ${MOST_FILES}`);
for (const file of files) if (statSync(join(dist, file)).size > HEAVIEST) expect("dist", false, `${file} dépasse 25 Mo`);

for (const line of wrong.slice(0, 40)) console.log(`NON  ${line}`);
if (wrong.length > 40) console.log(`… et ${wrong.length - 40} autres.`);
console.log(`Pages : ${checks - wrong.length} sur ${checks} vérifications, ${shown.length} pages dans deux langues, ${files.length} fichiers. La plus lourde au premier affichage : ${heaviest.path}, ${heaviest.ko} Ko.`);
process.exit(wrong.length ? 1 : 0);
