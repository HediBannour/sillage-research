/** Ce qui entoure les pièces : images de partage, réglages gardés dans l'adresse, données rangées sur l'appareil. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { config, filesIn, readComponents, readEngines, readKits, readPages, readTransitions, root } from "../lib-catalog.mjs";
import { siteNames } from "../lib-sites.mjs";
import { load } from "./load-component.mjs";

const text = (path) => readFileSync(join(root, path), "utf8");
const names = (list, before = "") => list.map(({ name }) => before + name);

for (const [langue, lang] of [["français", ""], ["anglais", "en"]]) test(`partage, en ${langue} : chaque page a son image, en 1200 × 630, et aucune image ne traîne`, async () => {
  const folder = join(root, "apps/showcase/public/share", lang);
  const wanted = ["home", ...Object.keys(config.categories), ...names(readComponents()), ...names(readTransitions()), ...names(readEngines(), "engine-"), ...names(readKits(), "kit-"), ...names(readPages(), "page-"), ...siteNames().map((name) => `saas-${name}`), ...Object.keys(config.domains).map((d) => `skills-${d}`)];
  const there = readdirSync(folder).filter((f) => f !== "en").map((f) => f.replace(/\.jpg$/, ""));
  const missing = wanted.filter((name) => !there.includes(name));
  assert.deepEqual(missing, [], `node scripts/make-share.mjs --langue=${lang || "fr"} ${missing.join(" ")}`);
  assert.deepEqual(there.filter((name) => !wanted.includes(name)), [], "images sans page");
  for (const name of wanted) {
    const { width, height, format } = await sharp(join(folder, `${name}.jpg`)).metadata();
    assert.deepEqual([width, height, format], [1200, 630, "jpeg"], name);
  }
});
test("icônes : chaque fichier annoncé existe, à la taille annoncée", async () => {
  const { icons } = JSON.parse(text("apps/showcase/public/site.webmanifest"));
  assert.ok(icons.length > 0);
  for (const { src, sizes } of icons.filter(({ sizes }) => sizes !== "any")) {
    const { width, height } = await sharp(join(root, "apps/showcase/public", src)).metadata();
    assert.equal(`${width}x${height}`, sizes, src);
  }
  for (const [, href] of text("apps/showcase/index.html").matchAll(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*href="([^"]+)"/g)) assert.ok(existsSync(join(root, "apps/showcase/public", href)), href);
});
test("mentions : tout ce que le site range sur l'appareil y est déclaré, et rien d'autre", () => {
  const legal = "apps/showcase/src/pages/legal.tsx";
  const found = new Set();
  for (const file of ["apps/showcase/index.html", ...filesIn("apps/showcase/src", ".ts"), ...filesIn("apps/showcase/src", ".tsx"), ...filesIn("packages/telemetry/src", ".ts")]) {
    if (file === legal || file.includes("generated")) continue;
    const source = text(file);
    assert.doesNotMatch(source, /sessionStorage|indexedDB|document\.cookie/, `${file} range quelque chose ailleurs que dans le stockage local`);
    if (/localStorage|lib\/store"/.test(source)) for (const [, key] of source.matchAll(/"(sillage-[a-z-]+)"/g)) found.add(key);
  }
  const declared = [...text(legal).matchAll(/^ {2}\["(sillage-[a-z-]+)"/gm)].map(([, key]) => key);
  assert.ok(found.size >= 5, "les clés du site n'ont pas été trouvées");
  assert.deepEqual([...found].sort(), declared.sort());
});

const { fromAddress, settle, toAddress } = await load("apps/showcase/src/lib/demo.ts");
const demo = {
  controls: {
    tone: { kind: "select", label: "Teinte", options: ["ember", "ice"], value: "ember" },
    size: { kind: "range", label: "Taille", min: 10, max: 40, step: 5, value: 20 },
    loop: { kind: "toggle", label: "En boucle", value: true },
  },
};
const start = { tone: "ember", size: 20, loop: true };

test("adresse : seuls les réglages changés y sont écrits, et ils se relisent à l'identique", () => {
  assert.equal(toAddress(demo, start, start, ""), "");
  assert.equal(toAddress(demo, start, { ...start, size: 35 }, ""), "?size=35");
  for (const values of [{ tone: "ice", size: 10, loop: false }, { ...start, loop: false }, { ...start, tone: "ice" }]) assert.deepEqual({ ...start, ...fromAddress(demo, toAddress(demo, start, values, "")) }, values);
});
test("adresse : revenir au réglage de départ l'efface, et le reste de l'adresse ne bouge pas", () => {
  assert.equal(toAddress(demo, start, { ...start, tone: "ice" }, "?all=1&size=35"), "?all=1&tone=ice");
  assert.equal(toAddress(demo, start, start, "?size=35"), "");
});
test("adresse : une valeur écrite à la main ne casse rien", () => {
  assert.deepEqual(fromAddress(demo, "?tone=violet&size=abc&loop=peut-etre&inconnu=1"), {});
  assert.deepEqual(fromAddress(demo, "?size=&tone="), {});
  assert.deepEqual(fromAddress(demo, "?size=9999"), { size: 40 }, "ramené à la borne");
  assert.deepEqual(fromAddress(demo, "?size=-Infinity&loop=false"), { loop: false });
  assert.deepEqual(fromAddress(demo, "?constructor=1&__proto__=2"), {});
});
test("sélection : un réglage gardé dans l'autre langue, ou par une version plus ancienne, revient au départ", () => {
  assert.deepEqual(settle(demo, { tone: "glace", size: 35, loop: false, partie: 3 }), { size: 35, loop: false });
  assert.deepEqual(settle(demo), {});
});
