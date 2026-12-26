#!/usr/bin/env node
/**
 * Ce qu'une page dit aux moteurs : adresse finale, code de réponse, robots.txt, noindex, adresse canonique.
 * Usage : node page-signals.mjs https://exemple.fr/page [autre adresse …]
 * Il lit et ne modifie rien. Il ne sait pas ce que Google a décidé : seule la Search Console le montre.
 */
import { pathToFileURL } from "node:url";

const AGENT = "googlebot";
const HOPS = 10; // Google suit dix sauts au plus
const BYTES = 2_000_000;

/** « %C3%A9 » et « é » désignent le même chemin. */
const plain = (s) => {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
};

/** `*` vaut n'importe quelle suite, `$` final la fin de l'adresse. Sans expression régulière : un robots.txt piégé ne nous bloque pas. */
export function matches(pattern, path) {
  const end = pattern.endsWith("$");
  const parts = plain(end ? pattern.slice(0, -1) : pattern).split("*");
  const last = end && parts.length > 1 ? parts.pop() : null;
  const text = plain(path);
  if (!text.startsWith(parts[0])) return false;
  let at = parts[0].length;
  for (const part of parts.slice(1)) {
    const next = text.indexOf(part, at);
    if (next < 0) return false;
    at = next + part.length;
  }
  if (last !== null) return text.length - last.length >= at && text.endsWith(last);
  return !end || at === text.length;
}

export function parseRobots(text) {
  const groups = [], sitemaps = [];
  let open = null, listing = false;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*/, "");
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const field = line.slice(0, colon).trim().toLowerCase(), value = line.slice(colon + 1).trim();
    if (field === "sitemap") sitemaps.push(value);
    else if (field === "user-agent") {
      // Des lignes user-agent qui se suivent forment un seul groupe.
      if (!listing) groups.push((open = { agents: [], rules: [] }));
      open.agents.push(value === "*" ? "*" : value.toLowerCase().replace(/[^a-z_-].*/, ""));
      listing = true;
    } else if (field === "allow" || field === "disallow") {
      listing = false;
      if (open && value) open.rules.push({ allow: field === "allow", path: value });
    }
  }
  return { groups, sitemaps };
}

/** Le groupe le plus précis l'emporte seul ; dans ce groupe, la règle la plus longue ; à égalité, celle qui autorise. */
export function robotsRule(robots, path, agent = AGENT) {
  const names = [];
  for (let name = agent.toLowerCase(); name; name = name.includes("-") ? name.slice(0, name.lastIndexOf("-")) : "") names.push(name);
  const name = [...names, "*"].find((n) => robots.groups.some((g) => g.agents.includes(n)));
  const rules = robots.groups.filter((g) => g.agents.includes(name)).flatMap((g) => g.rules);
  let best = null;
  for (const rule of rules)
    if (matches(rule.path, path) && (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow))) best = rule;
  return { allowed: !best || best.allow, rule: best && `${best.allow ? "Allow" : "Disallow"}: ${best.path}` };
}

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", "#39": "'", "#039": "'" };
const text = (s) => s.replace(/&(#?\w+);/g, (all, name) => ENTITIES[name] ?? all).replace(/\s+/g, " ").trim();

function attributes(source) {
  const out = {};
  for (const [, name, double, single, bare] of source.matchAll(/([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g))
    out[name.toLowerCase()] ??= text(double ?? single ?? bare ?? "");
  return out;
}

export function readPage(html) {
  // Un noindex laissé dans un commentaire ou dans un script ne compte pas.
  const body = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const page = { title: "", h1: [], robots: [], canonical: [], languages: [], words: 0 };
  for (const [, tag, source] of body.matchAll(/<(meta|link)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const a = attributes(source);
    if (tag.toLowerCase() === "meta") {
      if (["robots", AGENT].includes(a.name?.toLowerCase())) page.robots.push(...(a.content ?? "").toLowerCase().split(",").map((r) => r.trim()).filter(Boolean));
      continue;
    }
    const rel = (a.rel ?? "").toLowerCase().split(" ");
    if (rel.includes("canonical")) page.canonical.push(a.href ?? "");
    if (rel.includes("alternate") && a.hreflang) page.languages.push({ lang: a.hreflang, href: a.href ?? "" });
  }
  const inside = (s) => text(s.replace(/<[^>]*>/g, " "));
  page.title = inside(body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  page.h1 = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => inside(m[1]));
  page.words = inside(body.replace(/^[\s\S]*?<body\b[^>]*>/i, "")).split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return page;
}

/** « googlebot: noindex » ne vise que ce robot ; une règle sans nom les vise tous. */
export function headerRules(value, agent = AGENT) {
  const out = [];
  let who = "*";
  for (const piece of (value ?? "").toLowerCase().split(",").map((p) => p.trim())) {
    const named = /^([a-z][\w-]*)\s*:\s*(.*)$/.exec(piece);
    const prefix = named && !/^(max-|unavailable_after)/.test(named[1]);
    if (prefix) who = named[1];
    const rule = prefix ? named[2] : piece;
    if (rule && (who === "*" || who === agent)) out.push(rule);
  }
  return out;
}

/** Suit les redirections une par une. `get(url)` rend { status, headers, body }. */
export async function walk(url, get) {
  const hops = [];
  let at = url;
  for (;;) {
    const answer = await get(at);
    const to = answer.status >= 300 && answer.status < 400 ? answer.headers.get("location") : null;
    if (!to) return { ...answer, hops, url: at };
    const next = new URL(to, at).href;
    hops.push({ status: answer.status, from: at, to: next });
    if (hops.some((h) => h.from === next)) return { ...answer, hops, url: at, stuck: "Les redirections tournent en rond." };
    if (hops.length > HOPS) return { ...answer, hops, url: at, stuck: `Plus de ${HOPS} redirections de suite : Google s'arrête avant la fin.` };
    at = next;
  }
}

const address = (href, base) => {
  try {
    const url = new URL(href, base);
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
};

/** Les portes, dans l'ordre. La première fermée est la seule à réparer d'abord. */
export function doors({ asked, url, status, stuck, hops = [], header, page, robots }) {
  const out = [];
  const add = (name, state, why) => out.push({ name, state, why });
  const hidden = [...new Set([...headerRules(header), ...(page?.robots ?? [])])].some((r) => r === "noindex" || r === "none");
  const read = robots?.failed ? null : robotsRule(robots ?? { groups: [] }, new URL(url).pathname + new URL(url).search);

  if (stuck) add("Lue", "fermée", stuck);
  else if (robots?.failed) add("Lue", "fermée", `robots.txt répond ${robots.failed} : Google suspend la lecture du site.`);
  else if (!read.allowed) add("Lue", "fermée", `robots.txt l'interdit : « ${read.rule} ».${hidden ? " Son noindex n'est donc jamais lu : l'adresse peut rester dans les résultats, sans description." : ""}`);
  else if (status === 401 || status === 403 || status === 429) add("Lue", "à vérifier", `Le serveur répond ${status} à ce programme. Il traite peut-être Google autrement : regarder « Inspection de l'URL ».`);
  else if (status >= 500) add("Lue", "fermée", `Le serveur répond ${status} : l'adresse finit par quitter l'index si cela dure.`);
  else if (status >= 400) add("Lue", "fermée", `Le serveur répond ${status} : la page n'existe pas pour Google.`);
  else add("Lue", "ouverte", `Réponse ${status}.`);

  if (page) {
    add("Autorisée", hidden ? "fermée" : "ouverte", hidden ? "La page demande à ne pas apparaître (noindex)." : "Aucun noindex.");
    const self = address(url);
    const canonical = [...new Set(page.canonical.map((c) => address(c, url)))];
    if (canonical.length > 1) add("Choisie", "fermée", `${canonical.length} adresses canoniques différentes : Google en choisira une, ou aucune.`);
    else if (!canonical.length) add("Choisie", "à vérifier", "Aucune adresse canonique. Sans doublon, ce n'est pas grave.");
    else if (canonical[0] !== self) add("Choisie", "fermée", `L'adresse canonique désigne une autre page : ${canonical[0] ?? page.canonical[0]}`);
    else add("Choisie", "ouverte", "La page se désigne elle-même.");
    if (page.words < 60) add("Gardée", "à vérifier", `${page.words} mots dans la page reçue. Son contenu arrive peut-être par JavaScript, ou il n'y en a pas.`);
  }
  const moved = hops.length > 0 && address(asked) !== address(url);
  return { doors: out, first: out.find((d) => d.state === "fermée") ?? null, moved: moved ? url : null };
}

async function get(url) {
  const answer = await fetch(url, { redirect: "manual", headers: { "user-agent": "page-signals" }, signal: AbortSignal.timeout(15_000) });
  const chunks = [];
  let size = 0;
  for await (const chunk of answer.body ?? []) {
    chunks.push(chunk);
    if ((size += chunk.length) > BYTES) break;
  }
  return { status: answer.status, headers: answer.headers, body: Buffer.concat(chunks).toString("utf8") };
}

async function robotsOf(url) {
  const file = await walk(new URL("/robots.txt", url).href, get);
  if (file.status >= 500 || file.status === 429) return { groups: [], sitemaps: [], failed: file.status };
  return file.status < 300 ? parseRobots(file.body) : { groups: [], sitemaps: [] }; // absent : tout est permis
}

async function main() {
  const asked = process.argv.slice(2);
  if (!asked.length || asked.some((u) => !/^https?:\/\//.test(u))) {
    console.error("Usage : node page-signals.mjs https://exemple.fr/page [autre adresse …]");
    process.exit(2);
  }
  let closed = 0;
  for (const url of asked) {
    console.log(url);
    try {
      const end = await walk(url, get);
      const robots = await robotsOf(end.url);
      const page = /html/i.test(end.headers.get("content-type") ?? "") && end.status < 300 ? readPage(end.body) : null;
      const result = doors({ asked: url, ...end, header: end.headers.get("x-robots-tag"), page, robots });
      for (const hop of end.hops) console.log(`  ${hop.status} → ${hop.to}`);
      if (result.moved) console.log("  Cette adresse est remplacée : c'est la dernière qui peut apparaître.");
      if (page) console.log(`  Titre : ${page.title || "aucun"} | H1 : ${page.h1.join(" / ") || "aucun"}${page.languages.length ? ` | Langues : ${page.languages.map((l) => l.lang).join(", ")}` : ""}`);
      for (const door of result.doors) console.log(`  ${door.name.padEnd(10)}${door.state.padEnd(12)}${door.why}`);
      console.log(result.first ? `  À réparer d'abord : « ${result.first.name} ».` : "  Rien ne bloque vu d'ici. Demander à la Search Console ce que Google a décidé, et pourquoi.");
      if (robots.sitemaps.length) console.log(`  Plans du site annoncés : ${robots.sitemaps.join(", ")}`);
      closed += result.first ? 1 : 0;
    } catch (error) {
      closed++;
      console.log(`  Pas de réponse : ${error.cause?.code ?? error.message}`);
    }
  }
  process.exit(closed ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
