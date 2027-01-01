import assert from "node:assert/strict";
import { test } from "node:test";
import { luck, quantile, runsNeeded, wilson } from "./runs-needed.mjs";

const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} au lieu de ${b}`);

test("quantiles connus de la loi normale", () => {
  near(quantile(0.975), 1.959964, 1e-5);
  near(quantile(0.5), 0, 1e-9);
  near(quantile(0.999), 3.090232, 1e-5);
});
test("intervalle de Wilson, valeurs de référence pour 10 sur 100", () => {
  const [low, high] = wilson(10, 100);
  near(low, 0.0552, 1e-4);
  near(high, 0.1744, 1e-4);
  assert.equal(wilson(0, 20)[0], 0);
});
test("un test resté cassé passe la preuve moins de 5 fois sur 100, quel que soit son vrai taux", () => {
  /** Chances de voir `k` échecs en `n` passages, d'un `k` au suivant pour ne jamais former de grands nombres. */
  const seen = (rate, n) => {
    const all = [(1 - rate) ** n];
    for (let k = 1; k <= n; k++) all.push((all[k - 1] * (n - k + 1) * rate) / (k * (1 - rate)));
    return all;
  };
  /** L'étape 1 : 50 passages, le double tant qu'il y a moins de 3 échecs, 400 au plus. */
  const fooled = (rate) => {
    let total = 0, reach = 1;
    for (const n of [50, 100, 200, 400]) {
      const all = seen(rate, n);
      for (let k = n === 400 ? 1 : 3; k <= n; k++) if (all[k] > 1e-9) total += reach * all[k] * (1 - rate) ** runsNeeded(k, n);
      reach *= all[0] + all[1] + all[2];
    }
    return total;
  };
  for (const rate of [0.002, 0.005, 0.01, 0.014, 0.02, 0.03, 0.05, 0.1, 0.2, 0.35, 0.5]) assert.ok(fooled(rate) < 0.05, `${rate} : ${fooled(rate)}`);
});
test("les chiffres cités dans SKILL.md sont justes", () => {
  assert.equal(runsNeeded(3, 50), 119);
  assert.equal(runsNeeded(25, 50), 6);
  assert.equal(runsNeeded(4, 200), 301);
  near(luck(0.05, 10), 0.6, 0.01);
  near(luck(0.05, 3), 0.86, 0.005);
});
test("bords : tout échoue, ou une confiance plus haute", () => {
  assert.equal(runsNeeded(50, 50), 1);
  assert.ok(runsNeeded(3, 50, 0.99) > runsNeeded(3, 50));
});
