/** Le rangement d'un graphe en étages : ordre, boucles, places. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { layoutOf } from "../../packages/ui/lib/flow.ts";
import { effort } from "./load-component.mjs";

const edges = (text) => text.split(" ").filter(Boolean).map((e) => ({ from: e[0], to: e[1] }));
const layersOf = (ids, text) => Object.fromEntries([...layoutOf([...ids], edges(text)).places].map(([id, p]) => [id, p.layer]));

test("chaque nœud vient après tous ceux qui l'alimentent", () => {
  assert.deepEqual(layersOf("abcd", "ab bc ac cd"), { a: 0, b: 1, c: 2, d: 3 });
  assert.deepEqual(layersOf("abc", ""), { a: 0, b: 0, c: 0 });
});

test("un départ qui ne sert qu'à la fin se rapproche de la fin", () => assert.equal(layersOf("abcde", "ab bc cd ed").e, 2));

test("une boucle est un retour, elle ne fait pas tourner le calcul", () => {
  const { routes, places } = layoutOf([..."abc"], edges("ab bc ca"));
  assert.deepEqual(routes.map((r) => r.back), [false, false, true]);
  assert.deepEqual([..."abc"].map((id) => places.get(id).layer), [0, 1, 2]);
  // Un cercle parfait n'a pas de départ : le premier nœud donné commence.
  assert.equal(layoutOf([..."ba"], edges("ab ba")).places.get("b").layer, 0);
});

test("nœud inconnu, lien en double, lien vers soi : ignorés", () => assert.deepEqual(layoutOf([..."ab"], edges("ab ab aa az")).routes.map((r) => r.from + r.to), ["ab"]));

test("un lien long passe à chaque étage traversé", () => {
  const route = layoutOf([..."abcd"], edges("ab bc cd ad")).routes.at(-1);
  assert.deepEqual(route.through.map((p) => p.layer), [1, 2]);
});

test("l'ordre défait les croisements que l'ordre donné ferait", () => {
  const { places } = layoutOf([..."abxy"], edges("ay bx"));
  const at = (id) => places.get(id).at;
  assert.equal(at("a") < at("b"), at("y") < at("x"));
});

test("dans un étage, deux nœuds ne se touchent jamais ; un nœud se centre sur ses voisins", () => {
  const { places } = layoutOf([..."abcdefg"], edges("ab ac ad be ce de ef eg"));
  const byLayer = Map.groupBy([...places.values()], (p) => p.layer);
  for (const row of byLayer.values()) {
    const at = row.map((p) => p.at).sort((x, y) => x - y);
    at.slice(1).forEach((v, i) => assert.ok(v - at[i] >= 0.999, String(at)));
  }
  const at = (id) => places.get(id).at;
  assert.ok(Math.abs(at("a") - at("c")) < 0.05, `${at("a")} ${at("c")}`);
  assert.ok(Math.abs(at("e") - (at("f") + at("g")) / 2) < 0.05);
});

test("deux cents nœuds se rangent en moins d'une demi-seconde", () => {
  const ids = Array.from({ length: 200 }, (_, i) => String(i));
  const links = ids.slice(1).flatMap((id, i) => [{ from: String((i * 7) % (i + 1)), to: id }, { from: String((i * 13) % (i + 1)), to: id }]);
  const spent = effort(() => layoutOf(ids, links));
  assert.ok(spent < 500, `${spent} ms`);
});
