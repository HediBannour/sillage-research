#!/usr/bin/env node
/**
 * Test instable : quel est le vrai taux d'échec, et combien de passages verts faut-il pour conclure ?
 * Usage : node runs-needed.mjs --failures 3 --runs 50 [--confidence 0.95]
 * Intervalle de Wilson bilatéral, test exact de Fisher. Aucune dépendance.
 */
import { pathToFileURL } from "node:url";

/** Quantile de la loi normale (Acklam, erreur relative < 1,2e-9). */
export function quantile(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.97575) return -quantile(1 - p);
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
export function wilson(failures, runs, confidence = 0.95) {
  const z = quantile(1 - (1 - confidence) / 2), p = failures / runs, z2 = z * z;
  const mid = (p + z2 / (2 * runs)) / (1 + z2 / runs);
  const half = (z / (1 + z2 / runs)) * Math.sqrt((p * (1 - p)) / runs + z2 / (4 * runs * runs));
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}
/**
 * Passages verts d'affilée à obtenir après la correction. Si elle n'a rien changé, les échecs tombent au hasard parmi tous les passages,
 * d'avant et d'après : ce compte rend improbable qu'ils soient tous tombés avant. Le taux est mesuré, pas connu : on ne dépense que la
 * moitié du risque, et un test resté cassé passe alors moins souvent que promis, quel que soit son vrai taux.
 */
export function runsNeeded(failures, runs, confidence = 0.95) {
  let green = 0, chance = 1;
  while (chance >= (1 - confidence) / 2) {
    green += 1;
    chance *= (runs + green - failures) / (runs + green);
  }
  return green;
}
/** Probabilité d'obtenir `runs` passages verts sans avoir rien corrigé. */
export const luck = (rate, runs) => (1 - rate) ** runs;

function main() {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i < 0 ? fallback : Number(process.argv[i + 1]);
  };
  const failures = arg("failures"), runs = arg("runs"), confidence = arg("confidence", 0.95);
  if (!Number.isInteger(failures) || !Number.isInteger(runs) || runs < 1 || failures < 0 || failures > runs || !(confidence > 0.5 && confidence < 1)) {
    console.error("Usage : node runs-needed.mjs --failures 3 --runs 50 [--confidence 0.95]");
    process.exit(2);
  }
  const pct = (x) => `${(100 * x).toFixed(x < 0.1 ? 1 : 0).replace(".", ",")} %`;
  const [low, high] = wilson(failures, runs, confidence);
  console.log(`${failures} échec(s) sur ${runs}. Vrai taux probable : de ${pct(low)} à ${pct(high)}.`);
  if (!failures) return console.log("Aucun échec observé : augmenter la pression (processeur ralenti, parallèle, ordre aléatoire) avant de corriger.");
  console.log(`Après la correction : ${runsNeeded(failures, runs, confidence)} passages verts d'affilée pour conclure.`);
  console.log(`Trois passages verts sans rien corriger : ${pct(luck(failures / runs, 3))} de chances.`);
  if (failures < 3) console.log("Moins de 3 échecs observés : taux très incertain, continuer à mesurer.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
