import assert from "node:assert/strict";

const tag = (page) => page.evaluate(() => document.activeElement?.tagName);
const day = (page, date) => page.locator(`[data-day="${date}"]`);
/** Le prochain lundi, vu du navigateur d'essai. */
const nextMonday = () => {
  const now = new Date();
  const at = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  at.setUTCDate(at.getUTCDate() + (((8 - at.getUTCDay()) % 7) || 7));
  return at.toISOString().slice(0, 10);
};

export const cases = [
  // --- Champ de texte ---
  ["Champ : l'erreur attend que l'on ait fini, suit la correction, et s'en va avec elle", "field-check", async ({ page, text }) => {
    const field = page.getByLabel("Mot de passe", { exact: true });
    await field.pressSequentially("soleil");
    assert.match(await text(), /Douze au moins\./, "jugé pendant la frappe");
    await field.blur();
    assert.match(await text(), /Encore 6\./);
    assert.equal(await field.getAttribute("aria-invalid"), "true");
    await field.focus();
    await page.keyboard.press("End");
    await page.keyboard.type("123");
    assert.match(await text(), /Encore 3\./);
    await page.keyboard.type("456");
    assert.match(await text(), /Douze au moins\./, "l'erreur est restée");
    await page.keyboard.press("Backspace");
    assert.match(await text(), /Douze au moins\./, "le reproche suivant doit attendre la sortie");
  }],
  ["Champ : traverser un champ vide ne le met pas en faute", "field-form", async ({ page, text }) => {
    await page.getByLabel("Nom").focus();
    await page.keyboard.press("Tab");
    assert.doesNotMatch(await text(), /À remplir/);
  }],
  ["Champ : un formulaire refusé dit quoi, et mène au premier champ en faute", "field-form", async ({ page, text, told }) => {
    await page.locator("#send").click();
    assert.equal((await text()).split("À remplir.").length - 1, 2);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "nom");
    await page.getByLabel("Nom").fill("Odile");
    await page.getByLabel("Mot de passe", { exact: true }).fill("court");
    await page.locator("#send").click();
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "passe");
    assert.deepEqual(await told(), []);
    await page.getByLabel("Mot de passe", { exact: true }).fill("assez-long-cette-fois");
    await page.locator("#send").click();
    assert.deepEqual(await told(), ["nom=Odile&passe=assez-long-cette-fois"]);
  }],
  ["Champ : le début fixe d'une adresse collée n'est pas doublé", "field-before", async ({ page, value }) => {
    await page.getByLabel("Site").fill("https://exemple.fr/atelier");
    assert.equal(await value(), "exemple.fr/atelier");
  }],
  ["Champ : une adresse mal tapée se corrige d'un clic, le focus revient au champ", "field-mail", async ({ page, value }) => {
    await page.getByLabel("Adresse").fill("lea@gmial.com");
    await page.getByLabel("Adresse").blur();
    await page.getByRole("button", { name: /lea@gmail\.com/ }).click();
    assert.equal(await value(), "lea@gmail.com");
    assert.equal(await tag(page), "INPUT");
  }],
  ["Champ : montrer le mot de passe garde le curseur", "field-check", async ({ page }) => {
    const field = page.getByLabel("Mot de passe", { exact: true });
    await field.fill("soleil levant");
    await field.evaluate((el) => el.setSelectionRange(3, 3));
    await page.getByRole("button", { name: /^Voir/ }).click();
    await page.keyboard.type("X");
    assert.equal(await field.inputValue(), "solXeil levant");
    assert.equal(await field.getAttribute("type"), "text");
  }],
  ["Champ : le refus du serveur s'efface à la première frappe", "field-server", async ({ page, text }) => {
    assert.match(await text(), /Déjà pris/);
    await page.getByLabel("Nom").press("End");
    await page.keyboard.type("x");
    assert.doesNotMatch(await text(), /Déjà pris/);
  }],
  ["Champ : trop long, le texte est gardé entier et cela se dit", "field-long", async ({ page, value, text }) => {
    await page.getByLabel("Mot").fill("bien plus de dix");
    assert.equal(await value(), "bien plus de dix");
    assert.match(await text(), /10 caractères au plus/);
    assert.match(await text(), /16 \/ 10/);
  }],

  // --- Cases à cocher ---
  ["Cases : glisser coche au passage, revenir rend leur état aux lignes quittées", "list-several", async ({ page, box, value, wait }) => {
    const at = async (name) => {
      const { x, y, height } = await box(page.locator("label[data-row]", { hasText: name }));
      return [x + 60, y + height / 2];
    };
    await page.mouse.move(...(await at("Un")));
    await page.mouse.down();
    await page.mouse.move(...(await at("Cinq")), { steps: 8 });
    assert.equal(await value(), "1 2 4 5", "la ligne désactivée doit rester vide");
    await page.mouse.move(...(await at("Deux")), { steps: 8 });
    assert.equal(await value(), "1 2");
    await page.mouse.up();
    await wait(100);
    assert.equal(await value(), "1 2", "le relâchement a rebasculé une case");
  }],
  ["Cases : au doigt, la colonne des cases se parcourt", "list-several", async ({ page, box, fingers, value }) => {
    const first = await box(page.locator('[data-row="3"] [data-tick]'));
    const end = await box(page.locator('[data-row="5"] [data-tick]'));
    const x = first.x + first.width / 2;
    const hand = await fingers();
    await hand.down([x, first.y + 10]);
    for (let y = first.y + 10; y < end.y + 20; y += 12) await hand.move([x, y]);
    await hand.up();
    assert.equal(await value(), "4 5 6");
  }, { hasTouch: true }],
  ["Cases : Majuscule prend tout entre deux lignes", "list-several", async ({ page, value }) => {
    await page.locator("label[data-row]", { hasText: "Deux" }).click();
    await page.locator("label[data-row]", { hasText: "Six" }).click({ modifiers: ["Shift"] });
    assert.equal(await value(), "2 4 5 6");
  }],
  ["Cases : « Tout cocher » ne touche pas une ligne désactivée, et le formulaire part avec les choix", "list-several", async ({ page, value, told }) => {
    await page.getByRole("checkbox", { name: "Tout cocher" }).focus();
    await page.keyboard.press("Space");
    assert.equal(await value(), "1 2 4 5 6");
    await page.keyboard.press("Space");
    assert.equal(await value(), "");
    await page.getByRole("checkbox", { name: "Un", exact: true }).focus();
    await page.keyboard.press("Space");
    assert.equal(await page.getByRole("checkbox", { name: "Tout cocher" }).evaluate((el) => el.indeterminate), true);
    await page.keyboard.press("Shift+ArrowDown");
    await page.locator("#send").click();
    assert.deepEqual(await told(), ["lignes=1&lignes=2"]);
  }],
  ["Cases : la limite atteinte se dit, et ne change rien", "list-max", async ({ page, value, text }) => {
    for (const name of ["Un", "Deux", "Quatre"]) await page.locator("label[data-row]", { hasText: name }).click();
    assert.equal(await value(), "1 2");
    assert.match(await text(), /Pas plus de 2/);
  }],

  // --- Choix qui s'ouvre ---
  ["Choix : ce qui a été écrit dans une carte y reste, mais ne part que si elle est choisie", "cards-more", async ({ page, told }) => {
    await page.getByText("Coursier").click();
    await page.getByLabel("Adresse").fill("12, quai de la Fosse");
    await page.getByText("Poste").click();
    await page.locator("#send").click();
    await page.getByText("Coursier").click();
    assert.equal(await page.getByLabel("Adresse").inputValue(), "12, quai de la Fosse");
    await page.locator("#send").click();
    assert.deepEqual((await told()).map(decodeURIComponent), ["mode=poste", "mode=velo&adresse=12,+quai+de+la+Fosse"]);
  }],

  // --- Calendrier ---
  ["Calendrier : « lundi » puis Entrée prend le prochain lundi", "day-field", async ({ page, value, told }) => {
    const field = page.getByRole("combobox");
    await field.fill("lundi");
    await page.keyboard.press("Enter");
    assert.equal(await value(), nextMonday());
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page.locator("#send").click();
    assert.deepEqual(await told(), [`jour=${nextMonday()}`]);
  }],
  ["Calendrier : ce qui n'est pas compris reste dans le champ, et le champ le dit", "day-field", async ({ page, value, text, told }) => {
    const field = page.getByRole("combobox");
    await field.fill("32 mars");
    await page.keyboard.press("Tab");
    await page.locator("#send").focus();
    assert.equal(await field.inputValue(), "32 mars");
    assert.match(await text(), /n’est pas un jour/);
    assert.equal(await value(), "rien");
    await page.locator("#send").click();
    assert.deepEqual(await told(), [], "le formulaire est parti avec une date incomprise");
  }],
  ["Calendrier : tout se fait au clavier, et le focus revient au champ", "day-bounds", async ({ page, value, soon }) => {
    await page.getByRole("combobox").focus();
    await page.keyboard.press("ArrowDown");
    const here = () => page.evaluate(() => document.activeElement?.getAttribute("data-day"));
    await soon(async () => assert.equal(await here(), "2027-03-10"));
    for (const [key, want] of [["ArrowRight", "2027-03-11"], ["ArrowDown", "2027-03-18"], ["ArrowDown", "2027-03-20"], ["PageUp", "2027-03-05"], ["End", "2027-03-07"]]) {
      await page.keyboard.press(key);
      await soon(async () => assert.equal(await here(), want, key));
    }
    await page.keyboard.press("Enter");
    assert.equal(await value(), "2027-03-07");
    assert.equal(await tag(page), "INPUT");
  }],
  ["Calendrier : une période ne traverse pas un jour fermé, et dit lequel", "day-range", async ({ page, value, text }) => {
    await day(page, "2027-03-17").click();
    assert.match(await text(), /15 mars coupe cette période : Fermé/);
    assert.equal(await value(), "2027-03-09");
    await day(page, "2027-03-12").click();
    assert.equal(await value(), "2027-03-09 2027-03-12");
  }],
  ["Calendrier : le second jour peut venir avant le premier", "day-range", async ({ page, value }) => {
    await day(page, "2027-03-14").click();
    await day(page, "2027-03-13").click();
    await day(page, "2027-03-11").click();
    assert.equal(await value(), "2027-03-11 2027-03-13");
  }],
  ["Calendrier : changer de mois trois fois de suite ne laisse aucun trou", "day-range", async ({ page, wait, box }) => {
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Mois suivant" }).click();
    await wait(120);
    const grid = await box(page.getByRole("grid"));
    const seen = await page.locator("[data-day]").evaluateAll((all, { top, bottom }) => all.map((d) => d.getBoundingClientRect()).filter((r) => r.top >= top + 28 && r.bottom <= bottom).length, { top: grid.y, bottom: grid.y + grid.height });
    assert.ok(seen >= 35, `${seen} jours visibles pendant le défilement`);
    await wait(700);
    assert.equal(await page.getByRole("grid").getAttribute("aria-label"), "juin 2027");
  }],
  ["Calendrier : Échap le ferme et rend le focus au champ", "day-field", async ({ page, soon }) => {
    await page.getByRole("button", { name: "Ouvrir le calendrier" }).click();
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-day")), true));
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await tag(page), "INPUT");
  }],
];
