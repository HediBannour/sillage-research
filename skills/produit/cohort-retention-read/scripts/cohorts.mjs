#!/usr/bin/env node
/**
 * Table de rétention par cohorte mensuelle, sans compter les périodes encore ouvertes.
 * Entrée : CSV avec en-tête « user,date » (une ligne par activité, AAAA-MM-JJ). La première activité fait la cohorte,
 * sauf si une colonne « signup » donne la date d'inscription.
 * Usage : node cohorts.mjs activite.csv --until 2026-12-21 [--json]
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const monthOf = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) throw new Error(`Date illisible : « ${d} ». Attendu : AAAA-MM-JJ.`);
  return +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1;
};
const label = (m) => `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;

const median = (xs) => xs.toSorted((a, b) => a - b)[xs.length >> 1];
/**
 * Mois réels où plusieurs cohortes perdent plus que les autres au même âge : un événement, pas un défaut de ces cohortes.
 * On compare la part gardée d'un mois sur l'autre à celle des autres cohortes de même âge ; 30 personnes au moins.
 */
function sharedDrops(list, gap = 0.1) {
  const months = new Map();
  const big = list.filter((c) => c.size >= 30);
  const held = (c, age) => (c.kept.length > age && c.kept[age - 1] ? c.kept[age] / c.kept[age - 1] : null);
  for (const c of big)
    for (let age = 1; age < c.kept.length; age++) {
      const others = big.filter((o) => o !== c).map((o) => held(o, age)).filter((x) => x !== null);
      const mine = held(c, age);
      if (mine === null || !others.length) continue;
      const at = months.get(c.start + age) ?? { cohorts: 0, seen: 0 };
      at.seen++;
      if (median(others) - mine >= gap) at.cohorts++;
      months.set(c.start + age, at);
    }
  return [...months].filter(([, n]) => n.cohorts > 1 && n.cohorts * 2 >= n.seen).sort(([a], [b]) => a - b).map(([m, n]) => ({ month: label(m), ...n }));
}

/** rows : [{ user, date, signup? }] ; until : dernier jour couvert par les données. */
export function cohorts(rows, until) {
  // Le mois de `until` est ouvert, sauf si `until` en est le dernier jour.
  const next = new Date(Date.parse(until) + 86400000).toISOString().slice(0, 10);
  monthOf(until);
  const lastClosed = monthOf(next) - 1;
  const people = new Map();
  for (const { user, date, signup } of rows) {
    if (date > until) throw new Error(`Activité du ${date} postérieure à la fin des données (${until}).`);
    const p = people.get(user) ?? { start: Infinity, active: new Set() };
    p.start = Math.min(p.start, monthOf(signup || date));
    p.active.add(monthOf(date));
    people.set(user, p);
  }
  const table = new Map();
  for (const { start, active } of people.values()) {
    const c = table.get(start) ?? { cohort: label(start), start, size: 0, kept: [] };
    c.size++;
    for (const m of active) if (m >= start) c.kept[m - start] = (c.kept[m - start] ?? 0) + 1;
    table.set(start, c);
  }
  const lines = [...table.values()].sort((a, b) => a.start - b.start).map(({ cohort, start, size, kept }) => ({
    cohort,
    start,
    size,
    // Périodes closes seulement. 0 : période close, personne.
    kept: Array.from({ length: Math.max(0, lastClosed - start + 1) }, (_, i) => kept[i] ?? 0),
  }));
  const list = lines.map(({ cohort, size, kept }) => ({ cohort, size, kept }));
  const span = Math.max(0, ...list.map((c) => c.kept.length));
  // Moyenne pondérée sur les seules cohortes qui ont atteint la période.
  const overall = Array.from({ length: span }, (_, i) => {
    const seen = list.filter((c) => c.kept.length > i);
    const size = seen.reduce((n, c) => n + c.size, 0);
    return { period: i, cohorts: seen.length, size, rate: seen.reduce((n, c) => n + c.kept[i], 0) / size };
  });
  return { cohorts: list, overall, drops: sharedDrops(lines), lastClosed: label(lastClosed) };
}

export function parse(csv) {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const cols = head.split(",").map((c) => c.trim().toLowerCase());
  if (!cols.includes("user") || !cols.includes("date")) throw new Error("En-tête attendu : user,date et, au choix, signup.");
  return lines.filter(Boolean).map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i], v.trim()])));
}

function main() {
  const [file] = process.argv.slice(2);
  const until = process.argv[process.argv.indexOf("--until") + 1];
  if (!file || !process.argv.includes("--until")) {
    console.error("Usage : node cohorts.mjs activite.csv --until AAAA-MM-JJ [--json]\n--until est obligatoire : sans lui, un mois commencé hier passerait pour une chute.");
    process.exit(2);
  }
  const result = cohorts(parse(readFileSync(file, "utf8")), until);
  if (process.argv.includes("--json")) return console.log(JSON.stringify(result, null, 2));
  const pct = (x) => `${Math.round(100 * x)} %`.padStart(6);
  console.log(`Dernier mois complet : ${result.lastClosed}\n\ncohorte  taille  ${result.overall.map((o) => `M${o.period}`.padStart(6)).join("")}`);
  for (const c of result.cohorts) console.log(`${c.cohort}  ${String(c.size).padStart(6)}  ${c.kept.map((k) => pct(k / c.size)).join("")}${c.size < 30 ? "   effectif faible" : ""}`);
  console.log(`\nensemble          ${result.overall.map((o) => pct(o.rate)).join("")}\ncohortes comptées ${result.overall.map((o) => String(o.cohorts).padStart(6)).join("")}`);
  for (const d of result.drops) console.log(`\nBaisse commune en ${d.month}, dans ${d.cohorts} cohortes sur ${d.seen} : chercher ce qui s'est passé ce mois-là avant d'accuser ces cohortes.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
