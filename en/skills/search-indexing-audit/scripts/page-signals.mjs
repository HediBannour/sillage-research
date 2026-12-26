#!/usr/bin/env node
/**
 * What a page tells search engines: final address, response code, robots.txt, noindex, canonical address.
 * Usage: node page-signals.mjs https://example.com/page [other address …]
 * It reads and changes nothing. It does not know what Google decided: only Search Console shows that.
 */
import { pathToFileURL } from "node:url";

const AGENT = "googlebot";
const HOPS = 10; // Google follows ten hops at most
const BYTES = 2_000_000;

/** “%C3%A9” and “é” name the same path. */
const plain = (s) => {
  try {
    return decodeURI(s);
  } catch {
    return s;
  }
};

/** `*` stands for any sequence, a final `$` for the end of the address. No regular expression: a booby-trapped robots.txt cannot block us. */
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
      // Consecutive user-agent lines form a single group.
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

/** The most specific group wins alone; in that group, the longest rule; in a tie, the one that allows. */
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
  // A noindex left in a comment or in a script does not count.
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

/** “googlebot: noindex” only targets that robot; a rule without a name targets them all. */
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

/** Follows redirects one by one. `get(url)` returns { status, headers, body }. */
export async function walk(url, get) {
  const hops = [];
  let at = url;
  for (;;) {
    const answer = await get(at);
    const to = answer.status >= 300 && answer.status < 400 ? answer.headers.get("location") : null;
    if (!to) return { ...answer, hops, url: at };
    const next = new URL(to, at).href;
    hops.push({ status: answer.status, from: at, to: next });
    if (hops.some((h) => h.from === next)) return { ...answer, hops, url: at, stuck: "The redirects go round in circles." };
    if (hops.length > HOPS) return { ...answer, hops, url: at, stuck: `More than ${HOPS} redirects in a row: Google stops before the end.` };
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

/** The doors, in order. The first closed one is the only one to repair first. */
export function doors({ asked, url, status, stuck, hops = [], header, page, robots }) {
  const out = [];
  const add = (name, state, why) => out.push({ name, state, why });
  const hidden = [...new Set([...headerRules(header), ...(page?.robots ?? [])])].some((r) => r === "noindex" || r === "none");
  const read = robots?.failed ? null : robotsRule(robots ?? { groups: [] }, new URL(url).pathname + new URL(url).search);

  if (stuck) add("Read", "closed", stuck);
  else if (robots?.failed) add("Read", "closed", `robots.txt answers ${robots.failed}: Google suspends reading the site.`);
  else if (!read.allowed) add("Read", "closed", `robots.txt forbids it: “${read.rule}”.${hidden ? " Its noindex is therefore never read: the address can stay in the results, without a description." : ""}`);
  else if (status === 401 || status === 403 || status === 429) add("Read", "to check", `The server answers ${status} to this program. It may treat Google differently: look at “URL Inspection”.`);
  else if (status >= 500) add("Read", "closed", `The server answers ${status}: the address ends up leaving the index if this lasts.`);
  else if (status >= 400) add("Read", "closed", `The server answers ${status}: the page does not exist for Google.`);
  else add("Read", "open", `Answer ${status}.`);

  if (page) {
    add("Allowed", hidden ? "closed" : "open", hidden ? "The page asks not to appear (noindex)." : "No noindex.");
    const self = address(url);
    const canonical = [...new Set(page.canonical.map((c) => address(c, url)))];
    if (canonical.length > 1) add("Chosen", "closed", `${canonical.length} different canonical addresses: Google will choose one of them, or none.`);
    else if (!canonical.length) add("Chosen", "to check", "No canonical address. Without a duplicate, that is not serious.");
    else if (canonical[0] !== self) add("Chosen", "closed", `The canonical address points to another page: ${canonical[0] ?? page.canonical[0]}`);
    else add("Chosen", "open", "The page points to itself.");
    if (page.words < 60) add("Kept", "to check", `${page.words} words in the page received. Its content may arrive through JavaScript, or there is none.`);
  }
  const moved = hops.length > 0 && address(asked) !== address(url);
  return { doors: out, first: out.find((d) => d.state === "closed") ?? null, moved: moved ? url : null };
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
  return file.status < 300 ? parseRobots(file.body) : { groups: [], sitemaps: [] }; // missing: everything is allowed
}

async function main() {
  const asked = process.argv.slice(2);
  if (!asked.length || asked.some((u) => !/^https?:\/\//.test(u))) {
    console.error("Usage: node page-signals.mjs https://example.com/page [other address …]");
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
      if (result.moved) console.log("  This address is replaced: only the last one can appear.");
      if (page) console.log(`  Title: ${page.title || "none"} | H1: ${page.h1.join(" / ") || "none"}${page.languages.length ? ` | Languages: ${page.languages.map((l) => l.lang).join(", ")}` : ""}`);
      for (const door of result.doors) console.log(`  ${door.name.padEnd(10)}${door.state.padEnd(12)}${door.why}`);
      console.log(result.first ? `  Repair first: “${result.first.name}”.` : "  Nothing blocks it as seen from here. Ask Search Console what Google decided, and why.");
      if (robots.sitemaps.length) console.log(`  Sitemaps announced: ${robots.sitemaps.join(", ")}`);
      closed += result.first ? 1 : 0;
    } catch (error) {
      closed++;
      console.log(`  No answer: ${error.cause?.code ?? error.message}`);
    }
  }
  process.exit(closed ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
