/** L'outil de typographie écrit dans les fichiers : il ne doit jamais toucher à du code. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { typeset } from "../lib-typo.mjs";

const set = (source) => typeset("essai.tsx", source);
test("espaces insécables et apostrophes, écrites comme chaque place le permet", () => {
  assert.equal(set("const a = <p>Prêt ? L'écran dit « oui »</p>;"), "const a = <p>Prêt&nbsp;? L’écran dit «&nbsp;oui&nbsp;»</p>;");
  assert.equal(set('const a = "L\'an dernier : douze";'), 'const a = "L’an dernier\\u00a0: douze";');
  assert.equal(set("const a = `Il reste ${n} jours !`;"), "const a = `Il reste ${n} jours\\u00a0!`;");
  assert.equal(set('const a = <X label="Quoi ?" />;'), 'const a = <X label="Quoi&nbsp;?" />;');
  assert.equal(set("const a = `Le compte d'${nom}`;"), "const a = `Le compte d’${nom}`;");
});
test("un signe ou une unité juste après une valeur ne passe pas seul à la ligne", () => {
  assert.equal(set("const a = <p>Bonjour {nom} ! « {mot} » vous attend</p>;"), "const a = <p>Bonjour {nom}&nbsp;! «&nbsp;{mot}&nbsp;» vous attend</p>;");
  assert.equal(typeset("packages/saas-sites/essai/page.tsx", "const a = <p>{part} % de la marge</p>;"), "const a = <p>{part}&nbsp;% de la marge</p>;");
});
test("un shader, une police, une classe et du code montré restent tels quels", () => {
  for (const source of [
    // Coupé par une valeur, le second morceau n'a plus rien d'un shader : « a > 0. ? b : c » y perdrait ses espaces.
    "const glsl = `uniform float t; void main() { ${noise} float a = t > .5 ? 1. : 0.; }`;",
    "const glsl = `#include <common>\n${lights}\nx = y ? z : w;`;",
    "ctx.font = `${size}px 'Sofia Sans'`;",
    "const a = <p className=\"sm:hover:px-4 before:content-['']\" />;",
    'const demo = { usage: () => "Prêt ? L\'exemple copié garde ses espaces" };',
    'const line = "const a = b ? c : d";',
    "const sql = \"where etat = 'prête'\";",
  ]) assert.equal(set(source), source);
});
test("un texte déjà repris ne change plus", () => {
  const once = set("const a = <p>Prêt ? L'écran « oui »</p>;");
  assert.equal(set(once), once);
});
