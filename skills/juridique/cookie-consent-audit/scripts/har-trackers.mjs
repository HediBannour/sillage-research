#!/usr/bin/env node
/**
 * Compare des captures réseau d'un même site (fichiers HAR du navigateur) : avant tout choix, après un refus, après un accord.
 * Usage : node har-trackers.mjs rien.har refus.har accord.har [--site=exemple.fr]
 * Il relève les hôtes d'autres sites et les cookies : leur nom, qui les pose, leur durée. Jamais leur valeur.
 * Il ne voit ni le stockage du navigateur, ni ce que les serveurs échangent entre eux.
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

/** Durée d'un cookie en jours. `max-age` l'emporte sur `expires` ; sans l'un ni l'autre, il part avec la session. */
function lifetime(attributes, at) {
  const age = /;\s*max-age=(-?\d+)/i.exec(attributes)?.[1];
  const end = Date.parse(/;\s*expires=([^;]+)/i.exec(attributes)?.[1] ?? "");
  if (age === undefined && Number.isNaN(end)) return 0;
  return Math.round(age === undefined ? (end - at) / 86400000 : Number(age) / 86400);
}

/** Ce qu'une capture montre : les hôtes d'autres sites et leurs requêtes, les cookies posés ou envoyés. */
export function read(har, wanted) {
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) throw new Error("Ce fichier n'est pas une capture HAR.");
  const site = wanted ?? hostOf(entries[0]?.request?.url ?? "").replace(/^www\./, "");
  const others = new Map(), cookies = new Map();
  const add = (name, by, days) => {
    const key = `${name} ${by}`;
    // Un cookie envoyé sans avoir été vu posé : écrit par un script, ou présent avant la capture. Sa durée reste inconnue.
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
      // Une durée négative efface le cookie.
      if (name && days >= 0) add(name, by, days);
    }
    for (const line of headers(request?.headers, "cookie")) for (const part of line.split(";")) if (part.includes("=")) add(part.split("=")[0].trim(), by);
  }
  return { site, requests: entries.length, others, cookies };
}

const yes = "oui", no = "non";
/** Les nombres se rangent à droite, le reste à gauche. */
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
  const spell = (days) => (days === undefined ? "inconnue" : days === 0 ? "session" : `${days} j`);
  return [
    hosts.length ? table(["hôte d'un autre site, requêtes", ...names], hosts.map((h) => [h, ...captures.map((c) => c.others.get(h) ?? 0)])) : "Aucun hôte d'un autre site.",
    cookies.size
      ? table(["cookie", "pour", "durée", ...names], [...cookies].sort().map(([key, { name, by }]) => [name, by, spell(last(key)), ...captures.map((c) => (c.cookies.has(key) ? yes : no))]))
      : "Aucun cookie dans ces captures. Vérifier que le navigateur les a exportées avec leurs données sensibles : par défaut, il peut les retirer.",
  ];
}

function main() {
  const words = process.argv.slice(2);
  const files = words.filter((w) => !w.startsWith("--"));
  if (!files.length) {
    console.error("Usage : node har-trackers.mjs rien.har [refus.har accord.har …] [--site=exemple.fr]");
    process.exit(2);
  }
  const wanted = words.find((w) => w.startsWith("--site="))?.split("=")[1];
  const captures = files.map((file) => ({ name: basename(file).replace(/\.har$/i, ""), ...read(JSON.parse(readFileSync(file, "utf8")), wanted) }));
  const [first] = captures;
  console.log(`Site : ${first.site} et ses sous-domaines. Tout le reste compte comme un autre site.`);
  if (captures.some((c) => c.site !== first.site)) console.log("Les captures ne partent pas du même site : préciser --site.");
  for (const c of captures) console.log(`${c.name} : ${c.requests} requête(s), ${c.others.size} autre(s) hôte(s), ${c.cookies.size} cookie(s).`);
  for (const part of compare(captures)) console.log(`\n${part}`);
  console.log(`\nCe qui figure dans la colonne « ${first.name} » était là avant tout choix : exempté d'accord, ou à retirer.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(`Capture illisible. ${error.message}`);
    process.exit(2);
  }
}
