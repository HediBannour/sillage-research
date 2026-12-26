import assert from "node:assert/strict";
import { test } from "node:test";
import { cdf, plan, readout } from "./readout.mjs";

const near = (a, b, e) => assert.ok(Math.abs(a - b) < e, `${a} au lieu de ${b}`);

test("répartition normale", () => {
  near(cdf(1.959964), 0.975, 1e-6);
  near(cdf(-1), 0.158655, 1e-6);
});
test("intervalle de Newcombe : exemple publié 56/70 contre 48/80", () => {
  // Newcombe (1998), méthode 10 : écart 0,20, de 0,0524 à 0,3339.
  const r = readout({ a: { x: 48, n: 80 }, b: { x: 56, n: 70 }, split: 80 / 150 });
  near(r.low, 0.0524, 1e-4);
  near(r.high, 0.3339, 1e-4);
});
test("les cinq verdicts", () => {
  const v = (a, b, o) => readout({ a: { x: a[0], n: a[1] }, b: { x: b[0], n: b[1] }, ...o }).verdict;
  assert.equal(v([410, 12000], [470, 12000]), "better");
  assert.equal(v([410, 12000], [470, 12000], { min: 0.005 }), "better-size-unsure");
  assert.equal(v([40, 1000], [45, 1000]), "unsure");
  assert.equal(v([5000, 100000], [5010, 100000], { min: 0.005 }), "no-useful-effect");
  assert.equal(v([600, 5000], [500, 5000]), "worse");
  assert.equal(v([410, 12000], [470, 11000]), "invalid");
  assert.equal(v([3, 200], [9, 200]), "too-few");
});
test("effectif : exemple publié de power.prop.test (R)", () => {
  // Documentation de R : power.prop.test(p1 = .50, p2 = .75, power = .90) donne n = 76.7 par groupe.
  near(plan({ base: 0.5, min: 0.25, power: 0.9 }).a, 76.7, 0.05);
});
test("effectif : partage inégal et lecture se répondent", () => {
  const equal = plan({ base: 0.034, min: 0.005 }), uneven = plan({ base: 0.034, min: 0.005, split: 0.8 });
  assert.equal(Math.round(equal.a), Math.round(equal.b));
  near(uneven.a / uneven.total, 0.8, 1e-9);
  assert.ok(uneven.total > equal.total * 1.4, "un partage 80/20 coûte plus de monde");
  // L'effectif demandé pour 0,5 point permet bien de repérer 0,5 point.
  const n = Math.ceil(equal.a);
  near(readout({ a: { x: Math.round(n * 0.034), n }, b: { x: Math.round(n * 0.034), n } }).detectable, 0.005, 2e-4);
});
test("entrée fausse", () => {
  assert.throws(() => plan({ base: 4, min: 0.4 }), /entre 0 et 1/);
  assert.throws(() => readout({ a: { x: 5, n: 0 }, b: { x: 1, n: 2 } }), /Groupe A/);
});
