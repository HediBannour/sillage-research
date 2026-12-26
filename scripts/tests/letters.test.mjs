/** Les calculs derrière les effets de texte : chiffres qui roulent, lettres qui glissent. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { lettersIn } from "../../packages/ui/lib/letters.ts";
import { load } from "./load-component.mjs";

const { partsOf, rollsOf } = await load("packages/ui/effects/rolling-number.tsx");
const { matchOf } = await load("packages/ui/effects/word-morph.tsx");

const french = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const keys = (value, writer = french) => partsOf(writer, value).map((p) => p.key);

test("nombre : un rang garde sa clé quand le nombre s'allonge", () => {
  assert.deepEqual(keys(7), ["i0", "decimal1", "f0", "f1", "literal1", "currency1"]);
  assert.deepEqual(keys(1234.5), ["i3", "g3", "i2", "i1", "i0", "decimal1", "f0", "f1", "literal1", "currency1"]);
  const million = partsOf(new Intl.NumberFormat("en-US"), 1234567);
  assert.equal(million.map((p) => p.text).join(""), "1,234,567");
  assert.equal(new Set(million.map((p) => p.key)).size, million.length);
});

test("nombre : les chiffres arabes et indiens sont reconnus", () => {
  assert.deepEqual(partsOf(new Intl.NumberFormat("ar-EG"), 305).map((p) => p.digit), [3, 0, 5]);
  assert.deepEqual(partsOf(new Intl.NumberFormat("hi-IN-u-nu-deva"), 42).map((p) => p.digit), [4, 2]);
  assert.deepEqual(partsOf(new Intl.NumberFormat("fr-FR"), Number.NaN).map((p) => p.digit), [-1]);
});

test("nombre : en montant on ne revient jamais en arrière, en descendant non plus", () => {
  const parts = (n) => partsOf(new Intl.NumberFormat("fr-FR"), n);
  const at = (n) => new Map(parts(n).filter((p) => p.digit >= 0).map((p) => [p.key, p.digit]));
  assert.deepEqual([...rollsOf(at(9), parts(10), true)], [["i1", { from: 0, to: 1 }], ["i0", { from: 9, to: 10 }]]);
  assert.deepEqual([...rollsOf(at(10), parts(9), false)], [["i0", { from: 0, to: -1 }]]);
  assert.equal(rollsOf(at(42), parts(42), true).size, 0);
  for (let i = 0; i < 200; i++) {
    const [a, b] = [(i * 7919) % 1000, (i * 104729) % 1000];
    for (const { from, to } of rollsOf(at(a), parts(b), b >= a).values()) assert.ok(b >= a ? to > from && to - from < 10 : to < from && from - to < 10, `${a} vers ${b}`);
  }
});

test("nombre : interrompu en route, le chiffre repart de là où il est", () => {
  const parts = partsOf(new Intl.NumberFormat("fr-FR"), 7);
  assert.deepEqual(rollsOf(new Map([["i0", 4.4]]), parts, true).get("i0"), { from: 4.4, to: 7 });
  assert.deepEqual(rollsOf(new Map([["i0", 7.6]]), parts, true).get("i0"), { from: 7.6, to: 17 });
  assert.deepEqual(rollsOf(new Map([["i0", 12.5]]), parts, false).get("i0"), { from: 12.5, to: 7 });
});

test("mot : les lettres gardées restent dans l'ordre", () => {
  const match = (a, b) => matchOf([...a], [...b]);
  assert.deepEqual(match("envoyer", "envoyé"), [0, 1, 2, 3, 4, -1]);
  assert.deepEqual(match("abc", "abc"), [0, 1, 2]);
  assert.deepEqual(match("abc", "xyz"), [-1, -1, -1]);
  assert.deepEqual(match("", "ab"), [-1, -1]);
  assert.deepEqual(match("Vend", "revend"), [-1, -1, 0, 1, 2, 3], "une majuscule reste la même lettre");
  const kept = match("comprendre la question", "prendre la bonne décision").filter((i) => i >= 0);
  assert.deepEqual(kept, [...kept].sort((a, b) => a - b));
});

test("lettres : un accent composé, un emoji ou un mot arabe restent d'un seul tenant", () => {
  assert.deepEqual(lettersIn("e\u0301a"), ["e\u0301", "a"]);
  assert.deepEqual(lettersIn("👩‍🍳!"), ["👩‍🍳", "!"]);
  assert.deepEqual(lettersIn("يكتب نص"), ["يكتب", " ", "نص"]);
});
