/** Les cartes des pages, des sites, des kits et des moteurs jouent un film : chacune a le sien, avec son affiche, dans les deux langues. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { FILMS } from "../films.mjs";
import { readEngines, readKits, readPages, root } from "../lib-catalog.mjs";
import { readSites, siteNames } from "../lib-sites.mjs";

const pages = readPages().map(({ name }) => name);
/** Les trois moteurs de vidéo rendent eux-mêmes leur film, en mp4. */
const [rendered, shown] = [true, false].map((film) => readEngines().filter(({ recipes: [first] }) => Boolean(first.film) === film));
const toured = [...pages.map((name) => `page-${name}`), ...siteNames().map((name) => `saas-${name}`), ...readKits().map(({ name }) => `kit-${name}`), ...shown.map(({ name, recipes: [first] }) => `${name}-${first.id}`)];
const files = [...toured.flatMap((name) => [`${name}.webm`, `${name}.webp`]), ...rendered.flatMap(({ recipes: [{ film }] }) => [`${film}.mp4`, `${film}.webp`]), "wall.webm", "wall-saas.webm", "wall-saas.webp"];

test("films : un tour est écrit pour chaque carte, et aucun pour une carte disparue", () => {
  assert.deepEqual(Object.keys(FILMS).sort(), toured.toSorted(), "scripts/films.mjs");
});
for (const [langue, lang] of [["français", ""], ["anglais", "en"]]) test(`films, en ${langue} : chaque carte a le sien et son affiche, d'un poids raisonnable, et aucun ne traîne`, () => {
  const folder = join(root, "apps/showcase/public/renders", lang);
  const missing = files.filter((file) => !existsSync(join(folder, file)));
  assert.deepEqual(missing, [], `node scripts/make-films.mjs --langue=${lang || "fr"} ${[...new Set(missing.map((file) => file.replace(/\.\w+$/, "").replace(/^wall.*/, "mur")))].join(" ")}`);
  const heavy = files.filter((file) => statSync(join(folder, file)).size > (file.startsWith("wall") ? 1800 : 900) * 1024);
  assert.deepEqual(heavy, [], "trop lourds pour une carte");
  assert.deepEqual(readdirSync(folder).filter((file) => file.endsWith(".webm") && !files.includes(file)), [], "films sans carte");
});
test("murs : l'accueil sait où est chaque page et chaque site dans son film", () => {
  const sheets = JSON.parse(readFileSync(join(root, "apps/showcase/src/lib/wall.json"), "utf8"));
  for (const [key, there] of Object.entries({ pages, saas: readSites().map(({ name }) => name) })) {
    const { across, names } = sheets[key];
    assert.deepEqual(names, there, "node scripts/make-films.mjs mur");
    assert.equal(names.length % across, 0, `${key} : une rangée est incomplète`);
  }
});
