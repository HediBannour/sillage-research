#!/usr/bin/env node
/**
 * Trésorerie sur 13 semaines, avec trois scénarios.
 * Usage : node runway.mjs previsions.json   (exemple : assets/previsions-exemple.json)
 * Chaque ligne porte une date et un montant : on suit l'argent qui bouge, pas les factures émises.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const DAY = 86400000;
const day = (d) => {
  const t = Date.parse(`${d}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(t)) throw new Error(`Date illisible : « ${d} ». Attendu : AAAA-MM-JJ.`);
  return t;
};
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** Dates d'une ligne : unique, hebdomadaire, ou mensuelle au même quantième (ramené au dernier jour du mois). */
function dates(line, end) {
  const first = day(line.date);
  if (!line.every) return [first];
  if (line.every !== "week" && line.every !== "month") throw new Error(`« ${line.label} » : every vaut week ou month.`);
  const out = [], d = new Date(first);
  for (let i = 0; ; i++) {
    const t = line.every === "week" ? first + i * 7 * DAY : Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, Math.min(d.getUTCDate(), new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i + 1, 0)).getUTCDate()));
    if (t > end) return out;
    out.push(t);
  }
}

export function forecast(input, scenario = {}, weeks = 13) {
  const { delayDays = 0, onlySure = false } = scenario;
  const start = day(input.start), end = start + weeks * 7 * DAY - DAY;
  if (!Number.isFinite(input.cash)) throw new Error("« cash » : solde bancaire de départ attendu.");
  const moves = [];
  for (const [sign, list] of [[1, input.in ?? []], [-1, input.out ?? []]])
    for (const line of list) {
      if (!(line.amount >= 0)) throw new Error(`« ${line.label} » : montant positif attendu, le sens vient de in ou out.`);
      if (sign > 0 && onlySure && !line.sure) continue;
      for (const t of dates(line, end)) {
        const at = sign > 0 && !line.fixed ? t + delayDays * DAY : t;
        if (at < start) throw new Error(`« ${line.label} » : ${iso(at)} est avant le début. Si c'est en retard, mettre la date réellement attendue.`);
        if (at <= end) moves.push({ at, amount: sign * line.amount, label: line.label });
      }
    }
  moves.sort((a, b) => a.at - b.at || a.amount - b.amount); // le même jour, les sorties d'abord : hypothèse prudente
  let cash = input.cash;
  let low = { cash, date: iso(start) };
  let under = null;
  const floor = input.floor ?? 0;
  if (cash < floor) under = iso(start);
  const rows = Array.from({ length: weeks }, (_, i) => ({ week: iso(start + i * 7 * DAY), in: 0, out: 0, end: 0 }));
  let k = 0;
  rows.forEach((row, i) => {
    const until = start + (i + 1) * 7 * DAY;
    for (; k < moves.length && moves[k].at < until; k++) {
      const m = moves[k];
      cash += m.amount;
      if (m.amount > 0) row.in += m.amount;
      else row.out -= m.amount;
      // Le creux se cherche au jour près : une semaine positive peut cacher un découvert le mardi.
      if (cash < low.cash) low = { cash, date: iso(m.at) };
      if (cash < floor && !under) under = iso(m.at);
    }
    row.end = cash;
  });
  return { rows, low, under, end: cash };
}

export const SCENARIOS = [
  ["prévu", {}],
  ["encaissements +21 jours", { delayDays: 21 }],
  ["seulement le sûr", { onlySure: true }],
];

function main() {
  if (!process.argv[2]) {
    console.error("Usage : node runway.mjs previsions.json");
    process.exit(2);
  }
  const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const eur = (x) => Math.round(x).toLocaleString("fr-FR").replace(/\s/g, " ").padStart(10);
  const base = forecast(input);
  console.log(`semaine du      entrées   sorties     solde`);
  for (const r of base.rows) console.log(`${r.week}  ${eur(r.in)}${eur(r.out)}${eur(r.end)}`);
  console.log(`\nPlancher : ${eur(input.floor ?? 0).trim()} €`);
  let bad = false;
  for (const [name, s] of SCENARIOS) {
    const { low, under } = forecast(input, s);
    bad ||= Boolean(under);
    console.log(`${name.padEnd(26)} point bas ${eur(low.cash)} € le ${low.date}${under ? `   SOUS LE PLANCHER dès le ${under}` : ""}`);
  }
  process.exit(bad ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
