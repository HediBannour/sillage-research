import assert from "node:assert/strict";

const middle = async (page, id) => {
  const { x, y, width, height } = await page.locator(`[data-card="${id}"]`).boundingBox();
  return [x + width / 3, y + height / 2];
};
/** Prend une carte à la souris et la mène au-dessus d'une autre, sans la lâcher. */
async function carry(page, from, to, below = 0) {
  const target = await middle(page, to);
  await page.mouse.move(...(await middle(page, from)));
  await page.mouse.down();
  await page.mouse.move(target[0], target[1] + below, { steps: 12 });
}

export const cases = [
  // --- Tableau de cartes ---
  ["Tableau : la carte lâchée prend le rang visé, et le serveur sait ce qui a bougé", "board-room", async ({ page, value, told }) => {
    await carry(page, "a1", "b2", 40);
    await page.mouse.up();
    assert.equal(await value(), "a2a3 b1b2a1 c1");
    assert.deepEqual(await told(), ["a1 b 2"]);
  }],
  ["Tableau : une colonne pleine le dit avant que l'on lâche, et la carte revient", "board", async ({ page, value, text, told }) => {
    await carry(page, "a1", "b1");
    assert.match(await text(), /Plein : 2 au plus/);
    await page.mouse.up();
    assert.equal(await value(), "a1a2a3 b1b2 c1");
    assert.deepEqual(await told(), []);
  }],
  ["Tableau : changer de rang dans sa colonne", "board", async ({ page, value }) => {
    await carry(page, "a1", "a3", 12);
    await page.mouse.up();
    assert.equal(await value(), "a2a3a1 b1b2 c1");
  }],
  ["Tableau : Échap pendant le geste remet tout en place", "board-room", async ({ page, value, told, wait }) => {
    await carry(page, "a1", "c1", 30);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await wait(300);
    assert.equal(await value(), "a1a2a3 b1b2 c1");
    assert.deepEqual(await told(), []);
    assert.equal(await page.locator("[popover]").count(), 0);
  }],
  ["Tableau : au clavier, une colonne pleine se saute et la poignée garde le focus", "board", async ({ page, value, wait, soon }) => {
    const handle = page.locator('[data-card="a2"] [data-handle]');
    await handle.focus();
    await page.keyboard.press("ArrowRight");
    await wait(100);
    assert.equal(await value(), "a1a3 b1b2 c1a2");
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.closest("[data-card]")?.getAttribute("data-card")), "a2"));
    await page.keyboard.press("ArrowUp");
    await wait(100);
    assert.equal(await value(), "a1a3 b1b2 a2c1");
  }],
  ["Tableau : au doigt, la poignée mène la carte dans une autre colonne", "board-room", async ({ page, box, fingers, value }) => {
    const from = await box(page.locator('[data-card="a1"] [data-handle]'));
    const [tx, ty] = await middle(page, "c1");
    const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
    const hand = await fingers();
    await hand.down([x, y]);
    for (let i = 1; i <= 10; i++) await hand.move([x + ((tx - x) * i) / 10, y + ((ty + 40 - y) * i) / 10]);
    await hand.up();
    assert.equal(await value(), "a2a3 b1b2 c1a1");
  }, { hasTouch: true }],
  ["Tableau : un geste repris par le système ne déplace rien", "board-room", async ({ page, box, fingers, value, told }) => {
    const from = await box(page.locator('[data-card="a1"] [data-handle]'));
    const [tx, ty] = await middle(page, "c1");
    const hand = await fingers();
    await hand.down([from.x + 5, from.y + 5]);
    await hand.move([(from.x + tx) / 2, ty]);
    await hand.move([tx, ty]);
    await hand.cancel();
    assert.equal(await value(), "a1a2a3 b1b2 c1");
    assert.deepEqual(await told(), []);
  }, { hasTouch: true }],

  // --- Pages ---
  ["Pages : le numéro se tape dans les points de suspension", "pages", async ({ page, value }) => {
    const [first] = await page.locator("nav input:visible").all();
    await first.fill("12");
    await page.keyboard.press("Enter");
    assert.equal(await value(), "12");
  }],
  ["Pages : un numéro trop grand mène à la dernière", "pages", async ({ page, value }) => {
    await page.locator("nav input:visible").last().fill("999");
    await page.keyboard.press("Enter");
    assert.equal(await value(), "120");
  }],
  ["Pages : « suivante » ne bouge pas d'une page à l'autre, et garde le focus au bout", "pages-end", async ({ page, value, box }) => {
    const next = page.getByRole("button", { name: "Page suivante" });
    const { x } = await box(next);
    await next.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Enter");
    assert.equal(await value(), "120");
    assert.equal((await box(next)).x, x);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Page suivante");
  }],
  ["Pages : quitter le champ pour une autre case suit cette case, pas le numéro tapé", "pages", async ({ page, value }) => {
    await page.locator("nav input:visible").first().fill("12");
    await page.getByRole("button", { name: "Page 58" }).click();
    assert.equal(await value(), "58");
  }],
  ["Pages : avec des adresses, chaque numéro est un vrai lien", "pages-links", async ({ page, value }) => {
    assert.equal(await page.getByRole("link", { name: "Page 58" }).getAttribute("href"), "?page=58");
    await page.getByRole("link", { name: "Page 58" }).click();
    assert.equal(await value(), "58");
    assert.doesNotMatch(page.url(), /page=58/, "la page s'est rechargée au lieu de prévenir le parent");
  }],
  ["Pages : étroit, le numéro et le total suffisent", "pages", async ({ page, text, value }) => {
    assert.match(await text(), /sur 120/);
    const field = page.locator("nav input:visible");
    assert.equal(await field.count(), 1);
    await field.fill("3");
    await field.blur();
    assert.equal(await value(), "3");
  }, { viewport: { width: 360, height: 640 } }],
  // --- Schéma d'agents ---
  ["Schéma : la vue suit l'étape qui travaille, et s'arrête de suivre quand on la déplace", "flow", async ({ page, box, soon, wait }) => {
    const port = await box("[role=group] > div");
    const seen = async (id) => {
      const { x, width } = await box(`[data-id="${id}"]`);
      return x >= port.x - 1 && x + width <= port.x + port.width + 1;
    };
    assert.equal(await seen("a"), true);
    for (let i = 0; i < 5; i++) await page.locator("#next").click();
    await soon(async () => assert.equal(await seen("f"), true));
    assert.equal(await page.getByRole("button", { name: "Suivre le travail" }).count(), 0);
    // On tire le schéma vers la droite : on revient voir le début.
    const y = port.y + 24;
    await page.mouse.move(port.x + 60, y);
    await page.mouse.down();
    await page.mouse.move(port.x + 660, y, { steps: 10 });
    await page.mouse.up();
    const away = (await box('[data-id="f"]')).x;
    await page.locator("#next").click();
    await wait(400);
    assert.ok(Math.abs((await box('[data-id="f"]')).x - away) < 2, "la vue a bougé seule");
    await page.getByRole("button", { name: "Suivre le travail" }).click();
    await soon(async () => assert.equal(await seen("g"), true));
  }],
  ["Schéma : tirer depuis une étape déplace la vue, sans la choisir", "flow", async ({ page, box, value }) => {
    const { x, y, width, height } = await box('[data-id="b"]');
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 - 160, y + height / 2, { steps: 8 });
    await page.mouse.up();
    assert.equal(await value(), "rien");
    assert.ok((await box('[data-id="b"]')).x < x - 100);
    await page.locator('[data-id="c"]').click();
    assert.equal(await value(), "c");
  }],
  ["Schéma : au clavier, on suit les liens et la vue vient avec", "flow", async ({ page, told, box, soon }) => {
    await page.locator('[data-id="a"]').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), ["g"]);
    const port = await box("[role=group] > div");
    await soon(async () => {
      const { x, width } = await box('[data-id="g"]');
      assert.ok(x + width <= port.x + port.width + 1);
    });
    await page.keyboard.press("Home");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.id), "a");
  }],
  ["Schéma : la molette fait défiler la page, Ctrl et molette agrandissent là où l'on vise", "flow", async ({ page, box }) => {
    const { x, y, width, height } = await box('[data-id="b"]');
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.wheel(0, 80);
    assert.equal((await box('[data-id="b"]')).width, width);
    await page.evaluate(() => scrollTo(0, 0));
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -60);
    await page.keyboard.up("Control");
    const after = await box('[data-id="b"]');
    assert.ok(after.width > width * 1.15, `${after.width}`);
    assert.ok(Math.abs(after.x + after.width / 2 - (x + width / 2)) < 2, "le point visé a glissé");
  }],
  ["Schéma : deux doigts qui s'écartent agrandissent", "flow", async ({ box, fingers }) => {
    const before = await box('[data-id="b"]');
    const [cx, cy] = [before.x + before.width / 2, before.y + before.height / 2];
    const hand = await fingers();
    await hand.down([cx - 30, cy], [cx + 30, cy]);
    for (let i = 1; i <= 6; i++) await hand.move([cx - 30 - i * 6, cy], [cx + 30 + i * 6, cy]);
    await hand.up();
    assert.ok((await box('[data-id="b"]')).width > before.width * 1.3);
  }, { hasTouch: true }],
  ["Schéma : ce qui bloque se lit en entier, et s'annonce", "flow-fork", async ({ page, text }) => {
    // Une fois dans l'étape, une fois sous le schéma.
    assert.equal(((await text()).match(/Faut-il continuer \?/g) ?? []).length, 2);
    assert.match(await page.getByRole("status").textContent(), /Bas.: Bloqué/);
    const said = await page.locator('[data-id="w"]').getAttribute("aria-label");
    assert.match(said, /Reçoit de Haut et Bas\. Transmet à Haut/);
  }],
  ["Schéma : viser une étape isole son chemin", "flow-fork", async ({ page, soon }) => {
    const faded = () => page.locator("[data-id]").evaluateAll((all) => all.filter((e) => getComputedStyle(e).opacity < 0.5).map((e) => e.dataset.id).join(""));
    await page.locator('[data-id="y"]').hover();
    await soon(async () => assert.equal(await faded(), "z"));
  }],
  ["Schéma : à l'étroit, il se lit de haut en bas", "flow-narrow", async ({ box }) => {
    const [start, end] = [await box('[data-id="x"]'), await box('[data-id="w"]')];
    assert.ok(end.y > start.y + 100);
  }],
  ["Schéma : sans étape, il le dit", "flow-none", async ({ text }) => assert.match(await text(), /Aucune étape/)],
];
