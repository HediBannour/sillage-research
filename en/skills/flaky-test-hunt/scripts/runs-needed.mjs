#!/usr/bin/env node
/**
 * Flaky test: what is the true failure rate, and how many green runs does it take to conclude?
 * Usage: node runs-needed.mjs --failures 3 --runs 50 [--confidence 0.95]
 * Two-sided Wilson interval, Fisher's exact test. No dependency.
 */
import { pathToFileURL } from "node:url";

/** Quantile of the normal distribution (Acklam, relative error < 1.2e-9). */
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
 * Green runs in a row to reach after the fix. If it changed nothing, the failures fall at random among all the runs, before and after:
 * this count makes it unlikely that they all fell before. The rate is measured, not known: only half of the risk is spent, and a test
 * that is still broken then passes less often than promised, whatever its true rate.
 */
export function runsNeeded(failures, runs, confidence = 0.95) {
  let green = 0, chance = 1;
  while (chance >= (1 - confidence) / 2) {
    green += 1;
    chance *= (runs + green - failures) / (runs + green);
  }
  return green;
}
/** Probability of getting `runs` green runs without having fixed anything. */
export const luck = (rate, runs) => (1 - rate) ** runs;

function main() {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf(`--${name}`);
    return i < 0 ? fallback : Number(process.argv[i + 1]);
  };
  const failures = arg("failures"), runs = arg("runs"), confidence = arg("confidence", 0.95);
  if (!Number.isInteger(failures) || !Number.isInteger(runs) || runs < 1 || failures < 0 || failures > runs || !(confidence > 0.5 && confidence < 1)) {
    console.error("Usage: node runs-needed.mjs --failures 3 --runs 50 [--confidence 0.95]");
    process.exit(2);
  }
  const pct = (x) => `${(100 * x).toFixed(x < 0.1 ? 1 : 0)}%`;
  const [low, high] = wilson(failures, runs, confidence);
  console.log(`${failures} failure(s) out of ${runs}. Likely true rate: from ${pct(low)} to ${pct(high)}.`);
  if (!failures) return console.log("No failure observed: raise the pressure (slowed processor, parallel runs, random order) before fixing anything.");
  console.log(`After the fix: ${runsNeeded(failures, runs, confidence)} green runs in a row to conclude.`);
  console.log(`Three green runs without fixing anything: ${pct(luck(failures / runs, 3))} chance.`);
  if (failures < 3) console.log("Fewer than 3 failures observed: very uncertain rate, keep measuring.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
