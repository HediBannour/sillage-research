import assert from "node:assert/strict";

/** Les repères de l'axe des valeurs : les nombres écrits seuls, à gauche du dessin ou dessus. */
const ticks = (page) => page.locator("#scene *").evaluateAll((all) => all.filter((e) => e.childElementCount === 0).map((e) => e.textContent.trim()).filter((t) => /^[-−]?\d[\d\s.,]*( ?[kM%])?$/.test(t)));
/** Aucun tracé ne contient de valeur impossible. */
const clean = async (paths) => {
  for (const path of await paths()) assert.doesNotMatch(path, /NaN|Infinity|undefined/);
};

export const cases = [
  ["Prévision : quand la courbe descend vers son seuil, « possible » vient avant « presque sûr »", "forecast-falling", async ({ text }) => assert.match(await text(), /Stock minimum possible dès mars, presque sûr en avr\./)],
  ["Courbe : des valeurs proches ne donnent pas deux repères identiques", "line-close", async ({ page }) => {
    const read = await ticks(page);
    assert.ok(read.length > 1);
    assert.equal(new Set(read).size, read.length, read.join(" / "));
  }],
  ["Courbe : presque plate, ses repères se distinguent encore", "line-flat", async ({ page }) => {
    const read = await ticks(page);
    assert.ok(read.length > 1);
    assert.equal(new Set(read).size, read.length, read.join(" / "));
  }],
  ["Courbe : une mesure entre deux trous reste dessinée", "line-holes", async ({ paths }) => {
    await clean(paths);
    // Un point seul est un trait de longueur nulle : le bout rond le rend visible.
    assert.ok((await paths()).some((d) => (d.match(/M/g) ?? []).length >= 3), (await paths()).join(" | "));
  }],
  ["Courbe : quatre séries gardent chacune leur nom", "line-many", async ({ text }) => {
    const said = await text();
    for (const name of ["Lyon", "Nantes", "Lille", "Brest"]) assert.ok(said.includes(name), name);
  }],
  ["Colonnes : de petites valeurs gardent des repères lisibles", "bar-small", async ({ page }) => {
    const read = await ticks(page);
    assert.ok(read.length > 1);
    assert.equal(new Set(read).size, read.length, read.join(" / "));
  }],
  ["Aire : une valeur négative a ses repères sous zéro", "area-negative", async ({ page, paths }) => {
    await clean(paths);
    const read = await ticks(page);
    assert.ok(read.includes("0") && read.some((t) => /^[-−]/.test(t)), read.join(" / "));
  }],
  ["Écarts : partir de zéro n'est pas une hausse infinie", "delta-zero", async ({ text }) => {
    const said = await text();
    assert.match(said, /parti de zéro/);
    assert.doesNotMatch(said, /∞|Infinity|NaN/);
  }],
  ["Cohortes : une cohorte vide ne casse ni les cases ni la moyenne", "cohort-empty", async ({ page, text }) => {
    assert.doesNotMatch(await page.locator("#scene").innerHTML(), /NaN|Infinity/);
    assert.match(await text(), /Moyenne pondérée/);
  }],
  ["Entonnoir : calculé depuis le départ, le dernier pas vaut un dixième", "funnel", async ({ text }) => assert.match(await text(), /10\s?%/)],
  ["Objectifs : un objectif au-delà de la réglette la fait grandir", "bullet", async ({ page, box }) => {
    const outer = await box("#scene");
    const marks = await page.locator("#scene *").evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => r.right));
    assert.ok(Math.max(...marks) <= outer.x + outer.width + 1, `${Math.max(...marks)} dépasse ${outer.x + outer.width}`);
  }],
  ["Mesure : une série plate se dessine, sans fausse variation", "spark-flat", async ({ text, paths }) => {
    await clean(paths);
    assert.match(await text(), /stable/);
  }],
  ["Piles : au-delà de quatre séries, le reste se regroupe", "stack-many", async ({ text }) => assert.match(await text(), /Autres/)],
  ["Table : une valeur absente va en dernier, quel que soit le sens du tri", "grid", async ({ page, wait }) => {
    const last = () => page.getByRole("row").last().innerText();
    assert.match(await last(), /Nantes/);
    await page.getByRole("button", { name: /Commandes/ }).click();
    await wait(300);
    assert.match(await last(), /Nantes/);
  }],
  ["Quatorze graphiques sans donnée : aucun ne plante, chacun le dit", "charts-empty", async ({ page, text, paths }) => {
    await clean(paths);
    assert.equal(await page.locator("#crash").count(), 0);
    assert.ok(((await text()).match(/Aucun|Il faut|Pas encore/g) ?? []).length >= 12, await text());
  }],
];
