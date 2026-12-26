/** Les variables que la page des principes donne à emporter : les mêmes que dans craft/tokens.css, dans la forme que les outils attendent. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../lib-catalog.mjs";
import { load } from "./load-component.mjs";

const { designTokens, hexOf, tokensOf } = await load("apps/showcase/src/lib/tokens.ts");
const css = readFileSync(join(root, "craft/tokens.css"), "utf8");
const tokens = tokensOf(css);
const of = (name) => tokens.find((token) => token.name === name);
const MODES = ["dark", "light"];
/** Chaque variable du format, avec son chemin : « color.ink-2 ». */
const leaves = (sheet) => Object.entries(sheet).filter(([key]) => !key.startsWith("$")).flatMap(([group, list]) => Object.entries(list).map(([name, token]) => [`${group}.${name}`, token]));

test("variables : toutes celles du fichier, une seule fois, avec leurs deux modes", () => {
  const written = [...new Set([...css.matchAll(/^\s*--sr-([\w-]+):/gm)].map((m) => m[1]))];
  assert.deepEqual(tokens.map((token) => token.name).toSorted(), written.toSorted());
  assert.ok(tokens.length > 70);
  for (const { name, light, dark } of tokens) for (const value of [light, dark]) assert.ok(value && !/light-dark|\s{2}/.test(value), `${name} : ${value}`);
  assert.notEqual(of("paper").light, of("paper").dark);
  assert.equal(of("radius-control").light, of("radius-control").dark);
});
test("variables : les deux modes d'une ombre, jusque dans ses parenthèses", () => {
  assert.equal(tokensOf(":root {\n  --sr-float: 0 0 0 1px light-dark(rgb(0 0 0 / 0.08), rgb(255 255 255 / 0.1));\n}")[0].dark, "0 0 0 1px rgb(255 255 255 / 0.1)");
  assert.ok(of("dur-tap").note, "le commentaire de la ligne suit sa variable");
});
test("couleur : une seule écriture, transparence comprise", () => {
  for (const [from, to] of [["#050505", "#050505"], ["rgb(255 255 255 / 0.18)", "#ffffff2e"], ["rgb(0 0 0 / 0.08)", "#00000014"], ["running", "running"]]) assert.equal(hexOf(from), to);
});

/** Ce que la version 2025.10 du format demande pour chaque type. */
const FITS = {
  color: (v) => v.colorSpace === "srgb" && v.components.length === 3 && v.components.every((n) => n >= 0 && n <= 1) && /^#[0-9a-f]{6}$/.test(v.hex) && (v.alpha === undefined || (v.alpha >= 0 && v.alpha < 1)),
  dimension: (v) => Number.isFinite(v.value) && ["px", "rem"].includes(v.unit),
  duration: (v) => v.value > 0 && v.unit === "ms",
  cubicBezier: (v) => v.length === 4 && v.every(Number.isFinite) && [v[0], v[2]].every((x) => x >= 0 && x <= 1),
  fontFamily: (v) => v.length > 0 && v.every((name) => name && !/["']/.test(name)),
  fontWeight: (v) => v >= 1 && v <= 1000,
  number: Number.isFinite,
  shadow: (v) => v.every((one) => FITS.color(one.color) && ["offsetX", "offsetY", "blur", "spread"].every((side) => FITS.dimension(one[side]))),
};
for (const mode of MODES)
  test(`export JSON, ${mode} : chaque valeur a la forme de son type`, () => {
    const sheet = designTokens(css, mode, "essai");
    assert.equal(Object.keys(sheet)[0], "$schema");
    const all = leaves(sheet);
    for (const [path, { $type, $value }] of all) assert.ok(FITS[$type]?.($value), `${path} : ${$type} ${JSON.stringify($value)}`);
    // Un ressort et les réglages de comportement n'ont pas d'équivalent : ils restent dans la feuille de style.
    assert.deepEqual(tokens.length - all.length, ["ease-settle", "travel", "loop", "press"].length);
  });
test("export JSON : les mêmes valeurs que la feuille de style", () => {
  for (const mode of MODES) {
    const sheet = designTokens(css, mode, "essai");
    for (const name of ["paper", "ink", "mark", "ember", "series-1"]) assert.equal(sheet.color[name].$value.hex, of(name)[mode], `${name}, ${mode}`);
    assert.equal(sheet.color.rule.$value.alpha, Number(/([\d.]+)\)$/.exec(of("rule")[mode])[1]));
    assert.deepEqual(sheet.radius.control.$value, { value: 8, unit: "px" });
    assert.deepEqual(sheet.duration.base.$value, { value: 230, unit: "ms" });
    assert.equal(sheet.shadow.float.$value.length, 2);
  }
});
test("export JSON : une taille fluide donne sa borne haute, et garde sa formule en note", () => {
  const { "3xl": big } = designTokens(css, "dark", "essai").text;
  assert.deepEqual(big.$value, { value: 5.5, unit: "rem" });
  assert.match(big.$description, /^clamp\(/);
});
