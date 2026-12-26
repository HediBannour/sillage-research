import assert from "node:assert/strict";

const flat = (text) => text.replace(/\s+/g, " ");

export const cases = [
  // --- Parts ---
  ["Parts : trois tiers et une miette font 100, et la miette n'est pas « 0 % »", "share", async ({ text }) => assert.match(await text(), /Marche 34 % 1 000 Train 33 % 1 000 Vélo 33 % 1 000 Bus < 1 % 2/)],
  ["Parts : comparées, elles gardent leur longueur au pixel près", "share", async ({ page, wait }) => {
    const widths = () => page.locator("[data-piece]").evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().width)));
    const before = await widths();
    await page.getByRole("radio", { name: "Comparer" }).check({ force: true });
    await wait(700);
    const after = await widths();
    assert.equal(after.length, 4);
    after.forEach((w, i) => assert.ok(Math.abs(w - before[i]) <= 1, `${before} puis ${after}`));
    const starts = await page.locator("[data-piece]").evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().left))).size);
    assert.equal(starts, 1);
  }],
  ["Parts : au-delà du nombre de lignes, le reste est nommé", "share-many", async ({ text }) => assert.match(await text(), /Autres \(3\) quatre, cinq, six/)],
  // --- Jauge ---
  ["Jauge : les repères restent aux extrêmes, puis reviennent sur la valeur", "gauge", async ({ page, text, soon }) => {
    assert.doesNotMatch(await text(), /De \d/);
    await page.locator("#next").click();
    await page.locator("#next").click();
    await soon(async () => assert.match(await text(), /50 Normal De 40 à 80/));
    await page.getByRole("button", { name: /Ramener/ }).click();
    await soon(async () => assert.doesNotMatch(await text(), /De \d/));
  }],
  ["Jauge : seul un changement d'état est annoncé", "gauge", async ({ page, soon }) => {
    const said = page.getByRole("status");
    assert.equal(await said.innerText(), "");
    await page.locator("#next").click();
    await soon(async () => assert.equal(flat(await said.textContent()), "Charge : À surveiller"));
  }],
  ["Jauge : une réserve est critique quand elle est basse", "gauge-reserve", async ({ page }) => assert.equal(flat(await page.getByRole("meter").getAttribute("aria-valuetext")), "12, Critique. De 8 à 100")],
  // --- Répartition ---
  ["Répartition : la part sous la limite est juste", "spread", async ({ text }) => {
    const said = await text();
    assert.match(said, /90 % restent sous 900 100 appels au-delà/);
    assert.match(said, /50 % sous 500 95 % sous 950 99 % sous 990/);
  }],
  ["Répartition : la limite se tire à la souris", "spread", async ({ page, value, text }) => {
    const handle = page.getByRole("slider", { name: "Limite" });
    const { x, y, width, height } = await handle.boundingBox();
    const plot = await page.getByRole("slider", { name: /Parcourir/ }).boundingBox();
    await page.mouse.move(x + width / 2, y + height - 10);
    await page.mouse.down();
    await page.mouse.move(plot.x + plot.width / 2, y + height - 10, { steps: 8 });
    await page.mouse.up();
    assert.equal(await value(), "500");
    assert.match(await text(), /50 % restent sous 500/);
  }],
  ["Répartition : la limite se règle au clavier, jusqu'aux bouts", "spread", async ({ page, value }) => {
    const handle = page.getByRole("slider", { name: "Limite" });
    await handle.focus();
    await page.keyboard.press("ArrowLeft");
    assert.ok(Number(await value()) < 900);
    await page.keyboard.press("End");
    assert.equal(await value(), "1000");
    assert.match(flat(await handle.getAttribute("aria-valuetext")), /100 % restent sous/);
  }],
  ["Répartition : dix mesures géantes n'écrasent pas les autres", "spread-giant", async ({ page, text }) => {
    const plot = page.getByRole("slider", { name: /Parcourir/ });
    await plot.focus();
    await page.keyboard.press("End");
    assert.match(flat(await plot.getAttribute("aria-valuetext")), /et plus : 1\d appels/);
    assert.doesNotMatch(await text(), /60 000/);
  }],
  // --- Points ---
  ["Points : ceux que rien ne bat sont nommés, et l'on sait qui bat les autres", "scatter", async ({ page, text }) => {
    assert.match(await text(), /3 sur 5 valent la peine/);
    const plot = page.getByRole("slider");
    const { x, y, width, height } = await plot.boundingBox();
    // « Battu » : 60 sur 100 en bas, 20 sur 100 en hauteur.
    await page.mouse.move(x + width * 0.6, y + height * 0.8);
    assert.match(await text(), /Battu ?60 ?20 ?Milieu fait mieux des deux côtés/);
  }],
  ["Points : au clavier, haut et bas suivent la hauteur, Entrée choisit", "scatter", async ({ page, told }) => {
    const plot = page.getByRole("slider");
    await plot.focus();
    await page.keyboard.press("Home");
    assert.match(await plot.getAttribute("aria-valuetext"), /^Bas prix/);
    await page.keyboard.press("ArrowUp");
    assert.match(await plot.getAttribute("aria-valuetext"), /^Battu/);
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), ["Battu"]);
  }],
  ["Points : sans la limite, tous reviennent", "scatter", async ({ page, text }) => {
    await page.getByRole("checkbox").uncheck();
    assert.doesNotMatch(await text(), /valent la peine/);
  }],
  ["Graphiques sans donnée utile : aucun ne plante, chacun le dit", "plots-empty", async ({ page, text, paths }) => {
    assert.equal(await page.locator("#crash").count(), 0);
    for (const path of await paths()) assert.doesNotMatch(path, /NaN|undefined/);
    assert.equal(((await text()).match(/Rien à partager|Aucune mesure|Aucun point|Aucun trajet|Aucun jour mesuré/g) ?? []).length, 5);
  }],
  // --- Disponibilité ---
  ["Disponibilité : aux flèches, chaque jour dit sa durée et sa raison, et le résumé revient", "uptime", async ({ page, text }) => {
    // Neuf jours mesurés sur dix, quatre-vingt-dix minutes d'arrêt.
    assert.match(flat(await text()), /99,30 % de disponibilité, 9 jours Encore 40 min avant de passer sous 99 %/);
    const plot = page.getByRole("slider", { name: /Parcourir les jours/ });
    await plot.focus();
    await page.keyboard.press("Home");
    assert.match(flat(await plot.getAttribute("aria-valuetext")), /1 mars : Aucune mesure/);
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    assert.match(flat(await plot.getAttribute("aria-valuetext")), /jeudi 5 mars : 1 h 30 min d’arrêt\. La banque ne répondait plus/);
    assert.match(flat(await text()), /1 h 30 min d’arrêt/);
    await page.keyboard.press("Escape");
    assert.match(flat(await text()), /99,30 % de disponibilité/);
  }],
  ["Disponibilité : la promesse est déjà manquée, et l'on sait de combien", "uptime-broken", async ({ text }) => {
    assert.match(flat(await text()), /1 h 29 min de trop pour tenir 99,99 %/);
  }],
  // --- Trajets ---
  ["Trajets : on suit le plus gros ruban aux flèches, et chaque étape dit ce qui entre et ce qui sort", "flows", async ({ page, text }) => {
    const steps = page.locator("[data-node]");
    assert.equal(await steps.count(), 5);
    assert.equal(await page.locator('[data-node][tabindex="0"]').count(), 1, "une seule étape de tabulation");
    await page.getByRole("button", { name: /^Recherche/ }).focus();
    await page.keyboard.press("ArrowRight");
    const here = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
    assert.match(flat(await here()), /^Site : 800\. Vient de Recherche 600, Lettre 200\. Part vers Payées 500$/);
    assert.match(flat(await text()), /300 s’arrêtent ici/);
    await page.keyboard.press("ArrowRight");
    assert.match(await here(), /^Payées/);
    await page.keyboard.press("ArrowLeft");
    assert.match(await here(), /^Site/);
    await page.keyboard.press("ArrowDown");
    assert.match(await here(), /^Téléphone/);
    assert.match(await page.locator('[data-node][aria-current="true"]').getAttribute("aria-label"), /^Téléphone/);
  }],
  ["Trajets : à l'étroit, un tableau remplace le dessin", "flows-narrow", async ({ page, text }) => {
    assert.equal(await page.locator("[data-node]").first().isVisible(), false);
    assert.equal(await page.getByRole("row").count(), 6);
    assert.match(await text(), /Recherche Site 600/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  }],
];
