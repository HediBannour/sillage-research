#!/usr/bin/env node
/**
 * Two-group test on a rate: the sample size before, the reading after.
 * Before: node readout.mjs --plan 0.034 --min 0.005 [--per-week 12000] [--split 0.5]
 *   --plan   current rate                     --per-week  people assigned per week, both groups together
 * After:  node readout.mjs --a 412/12000 --b 470/12000 [--split 0.5] [--min 0.005] [--confidence 0.95]
 *   --split  planned share of group A         --min  smallest useful difference, in absolute points (0.005 = 0.5 point)
 * Checks the split (SRM), gives the interval of the difference (Newcombe) and what the test could detect.
 */
import { pathToFileURL } from "node:url";

/** Normal cumulative distribution function (Abramowitz and Stegun 7.1.26, error < 1.5e-7). */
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
    if (!(Number.isInteger(g.x) && Number.isInteger(g.n) && g.n > 0 && g.x >= 0 && g.x <= g.n)) throw new Error(`Group ${name}: “successes/people” expected, in whole numbers.`);
  const n = a.n + b.n, pa = a.x / a.n, pb = b.x / b.n, diff = pb - pa;
  // Observed split against planned split. Strict threshold: an anomaly invalidates everything else.
  const srm = 2 * (1 - cdf(Math.abs(a.n - n * split) / Math.sqrt(n * split * (1 - split))));
  const z = quantile(1 - (1 - confidence) / 2);
  const [la, ua] = wilson(a.x, a.n, z), [lb, ub] = wilson(b.x, b.n, z);
  const low = diff - Math.sqrt((pb - lb) ** 2 + (ua - pa) ** 2);
  const high = diff + Math.sqrt((ub - pb) ** 2 + (pa - la) ** 2);
  const pool = (a.x + b.x) / n;
  const se = Math.sqrt(pool * (1 - pool) * (1 / a.n + 1 / b.n));
  const p = se ? 2 * (1 - cdf(Math.abs(diff) / se)) : 1;
  // Smallest difference detectable 8 times out of 10.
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

/** People to assign in order to detect, 8 times out of 10, a move from `base` to `base + min` (Fleiss, without continuity correction). */
export function plan({ base, min, split = 0.5, confidence = 0.95, power = 0.8 }) {
  const other = base + min;
  if (!(base > 0 && base < 1 && other > 0 && other < 1 && min !== 0)) throw new Error("Expected: a rate between 0 and 1, and a useful difference other than zero, in absolute points (0.005 = 0.5 point).");
  const k = (1 - split) / split, mean = (base + k * other) / (1 + k);
  const noise = quantile(1 - (1 - confidence) / 2) * Math.sqrt((1 + 1 / k) * mean * (1 - mean));
  const signal = quantile(power) * Math.sqrt(base * (1 - base) + (other * (1 - other)) / k);
  const a = ((noise + signal) / min) ** 2;
  return { a, b: a * k, total: a * (1 + k) };
}

const SAY = {
  invalid: "INVALID. The split between groups is not the planned one: do not read the result, look for the cause.",
  "too-few": "TOO FEW CASES. Fewer than 10 in one cell: keep going or give up.",
  better: "B DOES BETTER. The whole interval is above zero.",
  "better-size-unsure": "B PROBABLY DOES BETTER, but the gain may be below the useful minimum.",
  worse: "B DOES WORSE. The whole interval is below zero.",
  "no-useful-effect": "NO USEFUL EFFECT. The difference, if there is one, is smaller than the useful minimum.",
  unsure: "UNCERTAIN. The data are compatible with a gain as well as a loss. That is not “no effect”.",
};

function main() {
  const get = (k) => (process.argv.includes(`--${k}`) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : undefined);
  const group = (s) => { const [x, n] = String(s).split("/").map(Number); return { x, n }; };
  const num = (k) => (get(k) === undefined ? undefined : Number(get(k)));
  if (get("plan") && get("min")) {
    const need = plan({ base: num("plan"), min: num("min"), split: num("split"), confidence: num("confidence") });
    const people = (x) => Math.ceil(x).toLocaleString("en-US");
    console.log(`To detect, 8 times out of 10, a difference of ${(100 * num("min")).toFixed(2)} point: ${people(need.a)} people in A, ${people(need.b)} in B, ${people(need.total)} in all.`);
    if (get("per-week")) {
      const weeks = Math.ceil(need.total / num("per-week"));
      console.log(`At ${people(num("per-week"))} people a week: ${weeks} week(s).${weeks > 8 ? " Too long: a stronger change, a more frequent step, or watching people instead." : ""}`);
    }
    return;
  }
  if (!get("a") || !get("b")) {
    console.error("Usage\n  before: node readout.mjs --plan 0.034 --min 0.005 [--per-week 12000]\n  after:  node readout.mjs --a 412/12000 --b 470/12000 [--split 0.5] [--min 0.005]");
    process.exit(2);
  }
  const r = readout({ a: group(get("a")), b: group(get("b")), split: num("split"), min: num("min"), confidence: num("confidence") });
  const pct = (x, sign) => `${sign && x > 0 ? "+" : ""}${(100 * x).toFixed(2)}`;
  console.log(SAY[r.verdict]);
  console.log(`A ${pct(r.pa)}%   B ${pct(r.pb)}%   difference ${pct(r.diff, true)} point, interval from ${pct(r.low, true)} to ${pct(r.high, true)}`);
  const chance = (x) => (x < 0.001 ? "p < 0.001" : `p = ${x.toFixed(3)}`);
  console.log(`Split: ${r.srm < 0.001 ? "abnormal" : "as planned"} (${chance(r.srm)}). Difference: ${chance(r.p)}.`);
  console.log(`This test could detect, 8 times out of 10, a difference of at least ${pct(r.detectable)} point(s).`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
