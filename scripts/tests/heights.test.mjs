/**
 * La barre du navigateur d'un téléphone se replie pendant qu'on lit : l'écran gagne quatre-vingts pixels debout, cinquante couché.
 * Un seuil de hauteur franchi à ce moment-là changerait la page sous les yeux. Un cadre en `svh`, une formule ou une requête de conteneur ne bougent pas.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { filesIn, root } from "../lib-catalog.mjs";

/** Les hauteurs que prend un téléphone, barre ouverte ou repliée, du plus petit au plus grand. Un seuil passe au large. */
const LYING = [270, 450];
const UPRIGHT = [545, 880];
const within = (value, [low, high]) => value > low && value < high;

function crossed(source) {
  return [...source.matchAll(/(\S*)\[@media\((?:max|min)-height:([\d.]+)(rem|px)\)\](\S*)/g)].flatMap(([whole, before, size, unit, after]) => {
    // Un écran large n'a pas de barre qui se replie. « max-lg: » dit le contraire.
    if (/(?<!-)\b(?:lg|xl|2xl):/.test(before)) return [];
    const value = Number(size) * (unit === "rem" ? 16 : 1);
    const turned = `${before}${after}`;
    const [lying, upright] = [!turned.includes("portrait:"), !turned.includes("landscape:")];
    return (lying && within(value, LYING)) || (upright && within(value, UPRIGHT)) ? [whole.replace(/^["'`]/, "").slice(0, 90)] : [];
  });
}

test("aucun seuil de hauteur ne tombe entre la barre ouverte et la barre repliée", () => {
  const files = ["packages/ui", "packages/pages", "packages/demos", "packages/saas-kits", "apps/showcase/src"].flatMap((folder) => filesIn(folder, ".tsx"));
  const read = files.map((path) => [path, readFileSync(join(root, path), "utf8")]);
  assert.ok(read.some(([, source]) => source.includes("[@media(max-height:")), "aucun seuil trouvé : le test ne lit plus rien");
  assert.deepEqual(read.flatMap(([path, source]) => crossed(source).map((one) => `${path} : ${one}`)), []);
});
test("chaque page équilibre ses lignes depuis sa racine, et rien d'autre ne les coupe", () => {
  // Dans Safari, `text-pretty` ajoute parfois une ligne : le bas d'un écran composé au plus juste sort du cadre.
  const pages = filesIn("packages/pages", "page.tsx");
  assert.ok(pages.length, "aucune page trouvée : le test ne lit plus rien");
  for (const path of pages) {
    const source = readFileSync(join(root, path), "utf8");
    const from = source.slice(source.search(/<div\s+ref=\{root\}/));
    assert.match(from.match(/className="([^"]*)"/)?.[1] ?? "", /(?:^| )text-balance(?: |$)/, path);
    assert.doesNotMatch(source, /text-pretty/, path);
  }
});
test("un seuil dans la mauvaise plage se voit, un écran large ou un seuil au large passe", () => {
  for (const bad of ["[@media(max-height:24rem)]:landscape:text-[1rem]", "portrait:[@media(max-height:700px)]:sr-only", "max-lg:[@media(max-height:44rem)]:pb-4", "[@media(max-height:42rem)]:portrait:pt-20"]) assert.equal(crossed(`"${bad}"`).length, 1, bad);
  for (const good of ["[@media(max-height:30rem)]:landscape:text-[1rem]", "lg:[@media(max-height:46rem)]:pb-10", "[@media(max-height:500px)]:pt-4", "landscape:[@media(max-height:620px)]:top-5", "portrait:[@container(max-height:700px)]:sr-only"]) assert.equal(crossed(`"${good}"`).length, 0, good);
});
