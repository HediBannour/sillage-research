#!/usr/bin/env node
/**
 * Compares network captures of the same site (HAR files from the browser): before any choice, after a refusal, after an acceptance.
 * Usage: node har-trackers.mjs nothing.har refusal.har acceptance.har [--site=example.com]
 * It lists the hosts of other sites and the cookies: their name, who sets them, their lifetime. Never their value.
 * It sees neither the browser storage, nor what servers exchange with each other.
 */
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};
const within = (host, site) => host === site || host.endsWith(`.${site}`);
const headers = (list, name) => (list ?? []).filter((h) => h.name?.toLowerCase() === name).flatMap((h) => String(h.value).split("\n"));

/** Lifetime of a cookie in days. `max-age` wins over `expires`; without either, it leaves with the session. */
function lifetime(attributes, at) {
  const age = /;\s*max-age=(-?\d+)/i.exec(attributes)?.[1];
  const end = Date.parse(/;\s*expires=([^;]+)/i.exec(attributes)?.[1] ?? "");
  if (age === undefined && Number.isNaN(end)) return 0;
  return Math.round(age === undefined ? (end - at) / 86400000 : Number(age) / 86400);
}

/** What a capture shows: the hosts of other sites and their requests, the cookies set or sent. */
export function read(har, wanted) {
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) throw new Error("This file is not a HAR capture.");
  const site = wanted ?? hostOf(entries[0]?.request?.url ?? "").replace(/^www\./, "");
  const others = new Map(), cookies = new Map();
  const add = (name, by, days) => {
    const key = `${name} ${by}`;
    // A cookie sent without having been seen set: written by a script, or present before the capture. Its lifetime stays unknown.
    if (days !== undefined || !cookies.has(key)) cookies.set(key, { name, by, days: days ?? cookies.get(key)?.days });
  };
  for (const { request, response, startedDateTime } of entries) {
    const host = hostOf(request?.url);
    if (!host) continue;
    const by = within(host, site) ? site : host;
    if (by !== site) others.set(host, (others.get(host) ?? 0) + 1);
    for (const line of headers(response?.headers, "set-cookie")) {
      const name = line.split("=")[0].trim();
      const days = lifetime(line, Date.parse(startedDateTime));
      // A negative lifetime deletes the cookie.
      if (name && days >= 0) add(name, by, days);
    }
    for (const line of headers(request?.headers, "cookie")) for (const part of line.split(";")) if (part.includes("=")) add(part.split("=")[0].trim(), by);
  }
  return { site, requests: entries.length, others, cookies };
}

const yes = "yes", no = "no";
/** Numbers go to the right, the rest to the left. */
function table(head, rows) {
  const wide = head.map((_, i) => Math.max(...[head, ...rows].map((r) => String(r[i]).length)));
  const count = head.map((_, i) => rows.every((r) => Number.isInteger(r[i])));
  return [head, ...rows].map((r) => r.map((cell, i) => (count[i] ? String(cell).padStart(wide[i]) : String(cell).padEnd(wide[i]))).join("  ").trimEnd()).join("\n");
}
export function compare(captures) {
  const names = captures.map((c) => c.name);
  const hosts = [...new Set(captures.flatMap((c) => [...c.others.keys()]))].sort();
  const cookies = new Map(captures.flatMap((c) => [...c.cookies]));
  const last = (key) => captures.map((c) => c.cookies.get(key)?.days).find((d) => d !== undefined);
  const spell = (days) => (days === undefined ? "unknown" : days === 0 ? "session" : `${days} d`);
  return [
    hosts.length ? table(["host of another site, requests", ...names], hosts.map((h) => [h, ...captures.map((c) => c.others.get(h) ?? 0)])) : "No host of another site.",
    cookies.size
      ? table(["cookie", "for", "lifetime", ...names], [...cookies].sort().map(([key, { name, by }]) => [name, by, spell(last(key)), ...captures.map((c) => (c.cookies.has(key) ? yes : no))]))
      : "No cookie in these captures. Check that the browser exported them with their sensitive data: by default, it may remove them.",
  ];
}

function main() {
  const words = process.argv.slice(2);
  const files = words.filter((w) => !w.startsWith("--"));
  if (!files.length) {
    console.error("Usage: node har-trackers.mjs nothing.har [refusal.har acceptance.har …] [--site=example.com]");
    process.exit(2);
  }
  const wanted = words.find((w) => w.startsWith("--site="))?.split("=")[1];
  const captures = files.map((file) => ({ name: basename(file).replace(/\.har$/i, ""), ...read(JSON.parse(readFileSync(file, "utf8")), wanted) }));
  const [first] = captures;
  console.log(`Site: ${first.site} and its subdomains. Everything else counts as another site.`);
  if (captures.some((c) => c.site !== first.site)) console.log("The captures do not start from the same site: specify --site.");
  for (const c of captures) console.log(`${c.name}: ${c.requests} request(s), ${c.others.size} other host(s), ${c.cookies.size} cookie(s).`);
  for (const part of compare(captures)) console.log(`\n${part}`);
  console.log(`\nWhat appears in the “${first.name}” column was there before any choice: exempt from consent, or to be removed.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(`Unreadable capture. ${error.message}`);
    process.exit(2);
  }
}
