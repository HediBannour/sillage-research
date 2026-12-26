/** Ce qui sort du dépôt : où les fichiers arrivent, et ce qu'ils apportent au projet qui les reçoit. */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "../lib-catalog.mjs";
import { convertClasses, importOf, placeOf, published, sideOf, tokenRules, usedTokens } from "../lib-standalone.mjs";

const { items } = JSON.parse(readFileSync(join(root, "registry/index.json"), "utf8"));
const cards = items.map(({ name }) => JSON.parse(readFileSync(join(root, `registry/r/${name}.json`), "utf8")));
const pieces = cards.filter((c) => ["sections", "cta", "effects", "agent-ui", "charts", "interactions", "pages", "kits", "engines"].includes(c.meta?.family));
const codeOf = (card) => (card.files ?? []).filter((f) => /\.tsx?$/.test(f.path));
/** Toutes les variables qu'un bloc « css » déclare, à toute profondeur. */
const declared = (css, found = new Set()) => {
  for (const [key, value] of Object.entries(css ?? {})) {
    if (key.startsWith("--")) found.add(key);
    else if (value && typeof value === "object") declared(value, found);
  }
  return found;
};

test("mode : chaque côté d'une couleur se lit seul, même imbriquée", () => {
  assert.equal(sideOf("light-dark(#fff, #000)", false), "#fff");
  assert.equal(sideOf("light-dark(#fff, #000)", true), "#000");
  assert.equal(sideOf("light-dark(rgb(0 0 0 / 0.1), rgb(255, 255, 255, 0.2))", true), "rgb(255, 255, 255, 0.2)");
  assert.equal(sideOf("0 1px 2px light-dark(red, blue), 0 8px 9px light-dark(tan, navy)", true), "0 1px 2px blue, 0 8px 9px navy");
  assert.equal(sideOf("14px", true), "14px");
});
test("places : tout arrive dans un dossier « sillage », rien n'écrase un fichier du projet", () => {
  assert.equal(placeOf("packages/ui/charts/bar-chart.tsx"), "components/sillage/charts/bar-chart.tsx");
  assert.equal(placeOf("packages/ui/hooks/use-probe.ts"), "hooks/sillage/use-probe.ts");
  assert.equal(placeOf("packages/saas-kits/launch-landing/src/app.tsx"), "components/sillage/kits/launch-landing/app.tsx");
  assert.equal(placeOf("packages/pages/watch-atelier/page.tsx"), "components/sillage/pages/watch-atelier.tsx");
  assert.equal(placeOf("packages/pages/lib/studio.ts"), "lib/sillage/pages/studio.ts");
  assert.equal(importOf("packages/ui/lib/plot.ts"), "@/lib/sillage/plot");
  assert.throws(() => placeOf("scripts/check-all.mjs"));
  // Un skill a sa propre place : le dossier que lit Claude Code, un sous-dossier par skill.
  for (const card of cards) for (const file of card.files ?? []) assert.match(file.target ?? "", card.meta?.family === "skills" ? new RegExp(`^~/\\.claude/skills/${card.name}/`) : /(^|\/)sillage\//, `${card.name} : ${file.path} va dans ${file.target}`);
});
test("fichier installé : ses imports visent les places d'arrivée, ses classes sont du Tailwind standard", () => {
  const source = 'import { useProbe } from "../hooks/use-probe";\nimport { useState } from "react";\nexport const A = () => <p className="bg-surface hover:text-ink-2">{useState(useProbe)}</p>;\n';
  const out = published("packages/ui/charts/essai.tsx", source);
  assert.ok(out.includes('from "@/hooks/sillage/use-probe"') && out.includes('from "react"'));
  assert.ok(out.includes('"bg-(--sr-surface) hover:text-(--sr-ink-2)"'), out);
});
test("classes : une valeur de départ sans poids le reste une fois convertie", () => {
  assert.equal(convertClasses("[:where(&)]:relative [:where(&)]:w-[min(27rem,calc(100%-2rem))]"), "[:where(&)]:relative [:where(&)]:w-[min(27rem,calc(100%-2rem))]");
  assert.equal(convertClasses("[:where(&)]:bg-surface"), "[:where(&)]:bg-(--sr-surface)");
});
test("variables : chaque mode a ses valeurs écrites, et le projet garde la main", () => {
  const base = tokenRules("var(--sr-ink) var(--sr-dur-slow)")["@layer base"];
  assert.ok(Object.keys(base).filter((k) => !k.startsWith("@") && !k.startsWith("[data-motion")).every((k) => k.startsWith(":where(")), Object.keys(base).join(" "));
  assert.ok(!JSON.stringify(base).includes("light-dark("), "light-dark() ne survit pas à tous les outils");
  const [light, dark] = [base[':where(.light, [data-mode="light"])'], base[':where(.dark, [data-mode="dark"])']];
  assert.deepEqual(Object.keys(light), Object.keys(dark));
  assert.notEqual(light["--sr-ink"], dark["--sr-ink"]);
  assert.deepEqual(Object.keys(base["@media (prefers-reduced-motion: reduce)"]), ["html"], "« html » l'emporte sur :where(:root) quel que soit l'ordre");
});
test("fiches : la directive ouvre chaque composant, et aucune classe du thème ne reste", () => {
  // « bg-surface » ne veut rien dire dans un autre projet : la classe serait ignorée, sans erreur.
  const ours = /(?<![\w-])(?:bg|text|border|outline|fill|stroke|ring|rounded|ease|font)-(?:surface|paper|card|lift|ink|ink-2|ink-3|mark|on-mark|rule|rule-strong|edge|panel|control|inner|enter|exit|move|code|good|bad|warn)(?![\w-])/;
  for (const card of pieces)
    for (const file of codeOf(card)) {
      if (/^export function [A-Z]/m.test(file.content) && file.path.startsWith("packages/ui")) assert.ok(file.content.startsWith('"use client";'), `${card.name} : ${file.path}`);
      assert.doesNotMatch(file.content, ours, `${card.name} : ${file.path}`);
      assert.doesNotMatch(file.content, /from "(?:\.\.\/|@\/(?!components\/sillage|lib\/sillage|hooks\/sillage))/, `${card.name} : ${file.path} importe hors de sa place`);
    }
});
test("fiches : chaque variable employée est fournie par la fiche, et chaque import aussi", () => {
  const targets = new Map(cards.map((c) => [c.name, new Set((c.files ?? []).map((f) => f.target.replace(/^[@~]\/?/, "").replace(/\.tsx?$/, "")))]));
  for (const card of pieces) {
    const given = declared(card.css);
    const needs = (card.registryDependencies ?? []).map((address) => address.split("/").at(-1));
    for (const name of needs) for (const key of declared(cards.find((c) => c.name === name)?.css)) given.add(key);
    const text = codeOf(card).map((f) => f.content).join("\n");
    for (const key of usedTokens(text)) assert.ok(given.has(key), `${card.name} emploie ${key} sans l'apporter`);
    const here = new Set([card.name, ...needs].flatMap((name) => [...(targets.get(name) ?? [])]));
    for (const [, from] of text.matchAll(/from "@\/([^"]+)"/g)) assert.ok(here.has(from), `${card.name} importe @/${from}, qu'aucun fichier n'apporte`);
  }
});
test("pont vers shadcn : il ne pose que des variables qui existent", () => {
  const known = new Set(usedTokens(readFileSync(join(root, "craft/tokens.css"), "utf8")));
  const bridge = [...declared(cards.find((c) => c.name === "sillage-shadcn").css)];
  assert.ok(bridge.length > 12);
  for (const key of bridge) assert.ok(known.has(key), key);
});
test("transitions : la structure HTML attendue part avec la feuille", () => {
  const folder = join(root, "craft/transitions");
  for (const name of readdirSync(folder).filter((f) => existsSync(join(folder, f, "markup.html")))) {
    const card = cards.find((c) => c.name === name || c.name.endsWith(`-${name}`) || c.files?.some((f) => f.path.includes(`/${name}/`)));
    assert.ok(card?.files.some((f) => f.content.includes("HTML attendu")), name);
  }
});
