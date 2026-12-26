import assert from "node:assert/strict";

/** Ce que tient le clavier. */
const focused = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);

export const cases = [
  ["Bouton qui se déplie : le champ prend le clavier dans le geste, et garde tout ce que l'on tape", "unfold", async ({ page }) => {
    await page.getByRole("button", { name: "Recevoir l’accès" }).click();
    await page.keyboard.type("lea@quai.example");
    assert.equal(await page.getByLabel("Votre adresse e-mail").inputValue(), "lea@quai.example");
  }],
  ["Bouton qui se déplie : Échap referme un champ vide et rend le clavier au bouton, jamais un champ rempli", "unfold", async ({ page, soon }) => {
    const button = page.getByRole("button", { name: "Recevoir l’accès" });
    await button.click();
    await page.keyboard.press("Escape");
    await soon(async () => assert.equal(await button.getAttribute("aria-expanded"), "false"));
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "BUTTON");
    await page.keyboard.press("Enter");
    await page.keyboard.type("lea");
    await page.keyboard.press("Escape");
    assert.equal(await page.getByLabel("Votre adresse e-mail").inputValue(), "lea");
  }],
  ["Bouton qui se déplie : une adresse incomplète se dit, sans rien envoyer", "unfold", async ({ page, soon, told }) => {
    await page.getByRole("button", { name: "Recevoir l’accès" }).click();
    await page.keyboard.type("lea@quai");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("alert").innerText(), /manque quelque chose/));
    assert.equal(await page.getByLabel("Votre adresse e-mail").getAttribute("aria-invalid"), "true");
    assert.deepEqual(await told(), []);
  }],
  ["Bouton qui se déplie : un envoi raté garde l'adresse, le second passe et le dit", "unfold", async ({ page, soon, told }) => {
    await page.getByRole("button", { name: "Recevoir l’accès" }).click();
    await page.keyboard.type(" lea@quai.example ");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("alert").innerText(), /pas abouti/));
    assert.deepEqual(await told(), ["lea@quai.example"]);
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("status").innerText(), /lea@quai\.example/));
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("role")), "status"));
  }],
  ["Bouton qui se déplie : un envoi qui plante d'emblée se dit aussi", "unfold-throws", async ({ page, soon }) => {
    await page.getByRole("button", { name: "Recevoir l’accès" }).click();
    await page.keyboard.type("lea@quai.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("alert").innerText(), /pas abouti/));
    assert.equal(await page.getByRole("button", { name: "Envoyer" }).getAttribute("aria-disabled"), null);
  }],
  ["Billet : la place et la référence du serveur, écrites dans la langue", "ticket", async ({ page, soon }) => {
    await page.getByLabel("Adresse e-mail").fill("lea@quai.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match((await page.getByRole("status").innerText()).replace(/\s+/g, " "), /lea@quai\.example Place 1 214 Référence NO-7K2/));
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("role")), "status"));
  }],
  ["Billet : sans place connue, aucune n'est inventée", "ticket-bare", async ({ page, soon }) => {
    await page.getByLabel("Adresse e-mail").fill("lea@quai.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("status").innerText(), /sur la liste/));
    assert.doesNotMatch(await page.getByRole("status").innerText(), /Place|Référence/);
  }],
  ["Billet : un refus garde l'adresse, et le talon reste attaché", "ticket-lost", async ({ page, soon }) => {
    await page.getByLabel("Adresse e-mail").fill("lea@quai.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.getByRole("alert").innerText(), /pas parti/));
    assert.equal(await page.getByLabel("Adresse e-mail").inputValue(), "lea@quai.example");
    assert.equal(await page.locator("[data-torn]").getAttribute("data-torn"), "false");
  }],
  ["Rappel : il attend que le bouton soit passé, s'efface devant les prix, et revient", "sticky", async ({ page, soon }) => {
    const bar = page.locator("aside");
    const inert = () => bar.evaluate((el) => el.inert);
    assert.equal(await inert(), true);
    await page.evaluate(() => scrollTo(0, 900));
    await soon(async () => assert.equal(await inert(), false));
    await page.locator("#prices").scrollIntoViewIfNeeded();
    await soon(async () => assert.equal(await inert(), true));
    await page.evaluate(() => scrollTo(0, 900));
    await soon(async () => assert.equal(await inert(), false));
    await page.evaluate(() => scrollTo(0, 0));
    await soon(async () => assert.equal(await inert(), true));
  }],
  ["Rappel : un lien atteint au clavier n'est jamais caché dessous", "sticky", async ({ page, soon, box }) => {
    await page.evaluate(() => scrollTo(0, 500));
    await soon(async () => assert.equal(await page.locator("aside").evaluate((el) => el.inert), false));
    await page.locator("#main").evaluate((el) => el.focus({ preventScroll: true }));
    await page.keyboard.press("Tab");
    assert.equal(await focused(page), "low");
    await soon(async () => {
      const [link, bar] = [await box("#low"), await box("aside > div")];
      assert.ok(link.y >= 0 && link.y + link.height <= bar.y, JSON.stringify([link, bar]));
    });
  }],
  ["Rappel : fermé, il ne revient plus et rend sa réserve", "sticky", async ({ page, soon, told }) => {
    await page.evaluate(() => scrollTo(0, 900));
    await page.getByRole("button", { name: "Fermer ce rappel" }).click();
    await soon(async () => assert.equal(await page.locator("aside").evaluate((el) => el.inert), true));
    assert.deepEqual(await told(), ["fermé"]);
    assert.equal(await page.evaluate(() => document.documentElement.style.scrollPaddingBottom), "");
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => scrollTo(0, 900));
    await page.waitForTimeout(400);
    assert.equal(await page.locator("aside").evaluate((el) => el.inert), true);
  }],
  ["Essai : la somme du jour, les dates et la suite se suivent, et le choix part entier", "trial", async ({ page, soon, text, value }) => {
    assert.match(await text(), /0 € aujourd’hui.*5 janvier.*8 janvier.*Premier paiement : 12 €, puis chaque mois/);
    await page.getByRole("radio", { name: "Par an" }).check();
    await page.getByRole("button", { name: "Une place de plus" }).click();
    await soon(async () => assert.match(await text(), /240 €, puis chaque année/));
    await page.getByRole("button", { name: /Commencer/ }).click();
    await soon(async () => assert.deepEqual(JSON.parse(await value()), { seats: 2, period: "year", total: 240 }));
  }],
  ["Essai : le nombre de places s'arrête aux deux bouts", "trial", async ({ page, soon }) => {
    const more = page.getByRole("button", { name: "Une place de plus" });
    for (let i = 0; i < 5; i += 1) await more.click({ force: true });
    await soon(async () => assert.equal(await page.locator("output").innerText(), "3"));
    assert.equal(await more.getAttribute("aria-disabled"), "true");
  }],
  ["Essai : trop court pour un rappel, aucun n'est promis", "trial-short", async ({ text }) => assert.doesNotMatch(await text(), /On vous écrit/)],
  ["Essai : sans essai, le bouton dit la somme due et ne promet rien", "trial-none", async ({ page, text }) => {
    assert.match(await text(), /Payer 12 € aujourd’hui/);
    assert.equal(await page.locator("ol").count(), 0);
  }],
  ["Téléchargement : le système reconnu passe devant, les autres restent à côté", "download", async ({ page, soon, told }) => {
    await soon(async () => assert.match(await page.locator("a[download]").first().innerText(), /Télécharger pour Windows/));
    assert.equal(await page.getByRole("button").count(), 3);
    await page.getByRole("button", { name: "Linux" }).click();
    await soon(async () => assert.equal(await page.locator("a[download]").first().getAttribute("href"), "#linux"));
    await page.locator("a[download]").first().click();
    await soon(async () => assert.match(await page.getByRole("status").innerText(), /commence.*Relancer/s));
    assert.deepEqual(await told(), ["linux"]);
  }, { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", init: () => Object.defineProperty(navigator, "userAgentData", { value: { platform: "Windows" } }) }],
  ["Téléchargement : un système inconnu reçoit la première version, sans erreur", "download", async ({ page }) => assert.match(await page.locator("a[download]").first().innerText(), /macOS/), { userAgent: "Inconnu/1.0", init: () => Object.defineProperty(navigator, "userAgentData", { value: { platform: "" } }) }],
  ["Deux publics : la couture recule devant le côté que l'on approche, au clavier aussi", "split", async ({ page, soon }) => {
    const seam = () => page.locator("section").evaluate((el) => el.style.getPropertyValue("--seam"));
    assert.equal(await seam(), "50%");
    await page.keyboard.press("Tab");
    await soon(async () => assert.equal(await seam(), "56%"));
    await page.keyboard.press("Tab");
    await soon(async () => assert.equal(await seam(), "44%"));
    await page.keyboard.press("Tab");
    await soon(async () => assert.equal(await seam(), "50%"));
    assert.match(await page.evaluate(() => document.activeElement.textContent), /Juste regarder/);
  }],
  ["Deux publics : sur un téléphone, les deux côtés s'empilent sans déborder", "split", async ({ page, box }) => {
    const [first, second] = [await box("section a >> nth=0"), await box("section a >> nth=1")];
    assert.ok(second.y >= first.y + first.height - 1, JSON.stringify([first, second]));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, { viewport: { width: 360, height: 740 } }],
];
