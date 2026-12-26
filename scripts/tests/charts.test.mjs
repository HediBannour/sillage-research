/** Les calculs derrière les parts, la jauge, la répartition et le nuage de points. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { logScaleOf } from "../../packages/ui/lib/plot.ts";
import { load } from "./load-component.mjs";

const { sharesOf } = await load("packages/ui/charts/share-bar.tsx");
const { stateOf } = await load("packages/ui/charts/gauge-meter.tsx");
const { quantileOf, countUnder, roundLimit } = await load("packages/ui/charts/spread-chart.tsx");
const { frontierOf, sideOf } = await load("packages/ui/charts/scatter-chart.tsx");

test("parts : la somme fait toujours 100, et l'ordre des tailles est gardé", () => {
  assert.deepEqual(sharesOf([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(sharesOf([0, 0]), [0, 0]);
  for (let n = 1; n < 60; n++) {
    const values = Array.from({ length: (n % 9) + 1 }, (_, i) => ((i + 3) * n * 7919) % 997).sort((a, b) => b - a);
    const shares = sharesOf(values);
    if (values.some(Boolean)) assert.equal(shares.reduce((a, b) => a + b, 0), 100, String(values));
    shares.forEach((s, i) => assert.ok(i === 0 || s <= shares[i - 1], `${values} : ${shares}`));
  }
});

test("jauge : l'état suit les seuils, dans les deux sens", () => {
  assert.deepEqual([69, 70, 89, 90].map((v) => stateOf(v, 70, 90)), ["calm", "warn", "warn", "bad"]);
  assert.deepEqual([31, 30, 15].map((v) => stateOf(v, 30, 15, "higher")), ["calm", "warn", "bad"]);
  assert.equal(stateOf(99), "calm");
});

test("répartition : quantiles et comptes, même avec des valeurs répétées", () => {
  const hundred = Array.from({ length: 100 }, (_, i) => i + 1);
  assert.deepEqual([0, 0.5, 0.95, 0.99, 1].map((q) => quantileOf(hundred, q)), [1, 50, 95, 99, 100]);
  assert.equal(quantileOf([7], 0.5), 7);
  assert.equal(quantileOf([], 0.5), 0);
  assert.deepEqual([0, 1, 1.5, 2, 9].map((v) => countUnder([1, 1, 2, 2, 2, 3], v)), [0, 2, 2, 5, 6]);
});

test("limite : deux chiffres, à toutes les échelles", () => assert.deepEqual([0, 0.01234, 7.77, 123, 9960].map(roundLimit), [0, 0.012, 7.8, 120, 10000]));

test("points : la limite écarte ce qui est battu, dans les quatre sens", () => {
  const spots = [[1, 1], [2, 3], [2, 2], [3, 3], [4, 5]].map(([x, y]) => ({ x, y }));
  assert.deepEqual(frontierOf(spots, "lower", "higher"), [0, 1, 4]);
  assert.deepEqual(frontierOf(spots, "higher", "lower"), [4, 3, 2, 0]);
  assert.deepEqual(frontierOf(spots, "lower", "lower"), [0]);
  assert.deepEqual(frontierOf(spots, "higher", "higher"), [4]);
  assert.deepEqual(frontierOf([], "lower", "lower"), []);
});

test("points : un nom ne touche ni un autre nom, ni un point, ni le bord", () => {
  assert.deepEqual(sideOf([[50, 50]], [{ at: 0, width: 40 }], 200, 100), ["end"]);
  // Au bord droit, il passe à gauche ; pris entre deux voisins, au-dessus.
  assert.deepEqual(sideOf([[190, 50]], [{ at: 0, width: 40 }], 200, 100), ["start"]);
  assert.deepEqual(sideOf([[100, 50], [120, 50], [80, 50]], [{ at: 0, width: 40 }], 200, 100), ["top"]);
  // Aucune place : on le dit, on ne superpose pas.
  const crowd = Array.from({ length: 81 }, (_, i) => [(i % 9) * 12, Math.floor(i / 9) * 12]);
  assert.deepEqual(sideOf(crowd, [{ at: 40, width: 60 }], 100, 100), [null]);
});

test("échelle qui multiplie : elle couvre les valeurs, sans répéter une graduation", () => {
  for (const values of [[0.1, 75], [120, 9100], [80, 95], [3, 3], [1, 1e6], [10, 100]]) {
    const { low, high, marks } = logScaleOf(values, "fr-FR");
    assert.ok(low <= Math.log10(Math.min(...values)) + 1e-9 && high >= Math.log10(Math.max(...values)) - 1e-9, String(values));
    assert.ok(marks.length >= 2 && marks.length <= 8, `${values} : ${marks.length}`);
    assert.equal(new Set(marks.map((m) => m.text)).size, marks.length);
  }
});
