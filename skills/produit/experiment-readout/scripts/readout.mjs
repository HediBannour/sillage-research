#!/usr/bin/env node
/**
 * Test à deux groupes sur un taux : l'effectif avant, la lecture après.
 * Avant : node readout.mjs --plan 0.034 --min 0.005 [--per-week 12000] [--split 0.5]
 *   --plan   taux actuel                      --per-week  personnes affectées par semaine, les deux groupes ensemble
 * Après : node readout.mjs --a 412/12000 --b 470/12000 [--split 0.5] [--min 0.005] [--confidence 0.95]
 *   --split  part prévue du groupe A          --min  plus petit écart utile, en points absolus (0.005 = 0,5 point)
 * Contrôle la répartition (SRM), donne l'intervalle de l'écart (Newcombe) et ce que le test pouvait détecter.
 */
import { pathToFileURL } from "node:url";

/** Fonction de répartition normale (Abramowitz et Stegun 7.1.26, erreur < 1,5e-7). */
export function cdf(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}
const quantile = (p) => {
  let lo = -8, hi = 8;
  while (hi - lo > 1e-9) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};
function wilson(x, n, z) {
  const p = x / n, d = 1 + (z * z) / n, mid = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [mid - half, mid + half];
}

export function readout({ a, b, split = 0.5, min, confidence = 0.95 }) {
  for (const [name, g] of [["A", a], ["B", b]])
    if (!(Number.isInteger(g.x) && Number.isInteger(g.n) && g.n > 0 && g.x >= 0 && g.x <= g.n)) throw new Error(`Groupe ${name} : attendu « réussites/effectif » en nombres entiers.`);
  const n = a.n + b.n, pa = a.x / a.n, pb = b.x / b.n, diff = pb - pa;
  // Répartition observée contre répartition prévue. Seuil strict : une anomalie invalide tout le reste.
  const srm = 2 * (1 - cdf(Math.abs(a.n - n * split) / Math.sqrt(n * split * (1 - split))));
  const z = quantile(1 - (1 - confidence) / 2);
  const [la, ua] = wilson(a.x, a.n, z), [lb, ub] = wilson(b.x, b.n, z);
  const low = diff - Math.sqrt((pb - lb) ** 2 + (ua - pa) ** 2);
  const high = diff + Math.sqrt((ub - pb) ** 2 + (pa - la) ** 2);
  const pool = (a.x + b.x) / n;
  const se = Math.sqrt(pool * (1 - pool) * (1 / a.n + 1 / b.n));
  const p = se ? 2 * (1 - cdf(Math.abs(diff) / se)) : 1;
  // Plus petit écart détectable 8 fois sur 10.
  const detectable = (z + quantile(0.8)) * Math.sqrt(pa * (1 - pa) * (1 / a.n + 1 / b.n));

  let verdict;
  if (srm < 0.001) verdict = "invalid";
  else if (Math.min(a.x, a.n - a.x, b.x, b.n - b.x) < 10) verdict = "too-few";
  else if (low > 0) verdict = min && low < min ? "better-size-unsure" : "better";
  else if (high < 0) verdict = "worse";
  else if (min && high < min && low > -min) verdict = "no-useful-effect";
  else verdict = "unsure";
  return { pa, pb, diff, low, high, p, srm, detectable, verdict };
}

/** Personnes à affecter pour repérer 8 fois sur 10 un passage de `base` à `base + min` (Fleiss, sans correction de continuité). */
export function plan({ base, min, split = 0.5, confidence = 0.95, power = 0.8 }) {
  const other = base + min;
  if (!(base > 0 && base < 1 && other > 0 && other < 1 && min !== 0)) throw new Error("Attendu : un taux entre 0 et 1, et un écart utile non nul, en points absolus (0.005 = 0,5 point).");
  const k = (1 - split) / split, mean = (base + k * other) / (1 + k);
  const noise = quantile(1 - (1 - confidence) / 2) * Math.sqrt((1 + 1 / k) * mean * (1 - mean));
  const signal = quantile(power) * Math.sqrt(base * (1 - base) + (other * (1 - other)) / k);
  const a = ((noise + signal) / min) ** 2;
  return { a, b: a * k, total: a * (1 + k) };
}

const SAY = {
  invalid: "INVALIDE. La répartition entre groupes n'est pas celle prévue : ne pas lire le résultat, chercher la cause.",
  "too-few": "TROP PEU DE CAS. Moins de 10 dans une case : continuer ou renoncer.",
  better: "B FAIT MIEUX. Tout l'intervalle est au-dessus de zéro.",
  "better-size-unsure": "B FAIT PROBABLEMENT MIEUX, mais le gain peut être inférieur au minimum utile.",
  worse: "B FAIT MOINS BIEN. Tout l'intervalle est sous zéro.",
  "no-useful-effect": "PAS D'EFFET UTILE. L'écart, s'il existe, est plus petit que le minimum utile.",
  unsure: "INCERTAIN. Les données acceptent un gain comme une perte. Ce n'est pas « aucun effet ».",
};

function main() {
  const get = (k) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : undefined);
  const group = (s) => { const [x, n] = String(s).split("/").map(Number); return { x, n }; };
  const num = (k) => (get(k) === undefined ? undefined : Number(get(k)));
  if (get("plan") && get("min")) {
    const need = plan({ base: num("plan"), min: num("min"), split: num("split"), confidence: num("confidence") });
    const people = (x) => Math.ceil(x).toLocaleString("fr-FR");
    console.log(`Pour repérer 8 fois sur 10 un écart de ${(100 * num("min")).toFixed(2).replace(".", ",")} point : ${people(need.a)} personnes en A, ${people(need.b)} en B, ${people(need.total)} en tout.`);
    if (get("per-week")) {
      const weeks = Math.ceil(need.total / num("per-week"));
      console.log(`À ${people(num("per-week"))} personnes par semaine : ${weeks} semaine(s).${weeks > 8 ? " Trop long : changement plus fort, étape plus fréquente, ou observation de personnes." : ""}`);
    }
    return;
  }
  if (!get("a") || !get("b")) {
    console.error("Usage\n  avant : node readout.mjs --plan 0.034 --min 0.005 [--per-week 12000]\n  après : node readout.mjs --a 412/12000 --b 470/12000 [--split 0.5] [--min 0.005]");
    process.exit(2);
  }
  const r = readout({ a: group(get("a")), b: group(get("b")), split: num("split"), min: num("min"), confidence: num("confidence") });
  const pct = (x, sign) => `${sign && x > 0 ? "+" : ""}${(100 * x).toFixed(2).replace(".", ",")}`;
  console.log(SAY[r.verdict]);
  console.log(`A ${pct(r.pa)} %   B ${pct(r.pb)} %   écart ${pct(r.diff, true)} point, intervalle de ${pct(r.low, true)} à ${pct(r.high, true)}`);
  const chance = (x) => (x < 0.001 ? "p < 0,001" : `p = ${x.toFixed(3).replace(".", ",")}`);
  console.log(`Répartition : ${r.srm < 0.001 ? "anormale" : "conforme"} (${chance(r.srm)}). Écart : ${chance(r.p)}.`);
  console.log(`Ce test pouvait repérer 8 fois sur 10 un écart d'au moins ${pct(r.detectable)} point(s).`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
