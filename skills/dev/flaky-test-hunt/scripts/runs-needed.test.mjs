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
test("les chiffres cités dans SKILL.md sont justes", () => {
  assert.equal(runsNeeded(2 / 100), 149);
  near(luck(0.05, 10), 0.6, 0.01);
  near(luck(0.05, 3), 0.86, 0.005);
  assert.equal(runsNeeded(31 / 80), 7);
});
