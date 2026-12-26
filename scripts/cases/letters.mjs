import assert from "node:assert/strict";

/** Ce que montrent les chiffres visibles, dans l'ordre de l'écran. */
const seen = (page) => page.locator("#number [data-part]").evaluateAll((all) => all.map((e) => (e.querySelector("[data-strip]") ? "~" : e.textContent)).join(""));

export const cases = [
  // --- Nombre qui roule ---
  ["Nombre : une fois posé, il ne reste qu'un nœud par chiffre, et il se lit en clair", "count", async ({ page, soon }) => {
    assert.equal(await seen(page), "98");
    await page.locator("#next").click();
    assert.match(await seen(page), /~/);
    await soon(async () => assert.equal((await seen(page)).replace(/\s/g, " "), "1 204"));
    assert.equal((await page.getByRole("status").textContent()).replace(/\s/g, " "), "1 204");
  }],
  ["Nombre : bousculé cinq fois en route, il arrive juste", "count", async ({ page, soon, wait }) => {
    for (let i = 0; i < 5; i++) {
      await page.locator("#next").click();
      await wait(90);
    }
    await soon(async () => assert.equal(await seen(page), "7"));
  }],
  ["Nombre : il reste posé sur la ligne du texte", "count", async ({ page }) => {
    // La base du chiffre et celle du mot voisin : même bas de boîte de texte, au pixel près.
    const gap = await page.evaluate(() => {
      const [p, digit] = [document.querySelector("#scene p"), document.querySelector("#number [data-part]")];
      const range = document.createRange();
      range.selectNodeContents(p.firstChild);
      const inner = document.createRange();
      inner.selectNodeContents(digit);
      return Math.abs(range.getBoundingClientRect().bottom - inner.getBoundingClientRect().bottom);
    });
    assert.ok(gap <= 1, `${gap} px`);
  }],
  ["Nombre : les chiffres arabes roulent aussi", "count-arabic", async ({ page, soon }) => {
    assert.equal(await page.getByRole("status").textContent(), "١٬٢٣٤");
    await page.locator("#next").click();
    assert.match(await seen(page), /~/);
    await soon(async () => assert.equal(await seen(page), "١٬٢٣٩"));
  }],
  ["Nombre : la monnaie suit quand le nombre grandit", "count-euro", async ({ page, soon }) => {
    await page.locator("#next").click();
    await soon(async () => assert.equal((await seen(page)).replace(/\s/g, " "), "1 250,00 €"));
  }],
  // --- Mot qui se transforme ---
  ["Mot : le vrai texte change tout de suite, les copies s'en vont après", "words", async ({ page, soon }) => {
    await page.locator("#next").click();
    assert.equal(await page.locator("#word > span").first().textContent(), "reprend");
    assert.ok((await page.locator("#word [aria-hidden] > span").count()) >= 7);
    await soon(async () => assert.equal(await page.locator("#word [aria-hidden] > span").count(), 0));
    assert.equal(await page.locator("#word > span").first().evaluate((e) => e.style.color), "");
  }],
  ["Mot : les lettres copiées arrivent exactement sur les vraies", "words", async ({ page }) => {
    await page.locator("#next").click();
    const gaps = await page.evaluate(() => {
      document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 479; });
      const text = document.querySelector("#word > span").firstChild;
      return [...document.querySelectorAll("#word [data-kept]")].map((el, i) => {
        const range = document.createRange();
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        return Math.abs(range.getBoundingClientRect().left - el.getBoundingClientRect().left);
      });
    });
    assert.equal(gaps.length, 7);
    assert.ok(Math.max(...gaps) < 1, String(gaps));
  }],
  ["Mot : vers rien, puis depuis rien, sans rien laisser derrière", "words", async ({ page, wait, soon, text }) => {
    for (let i = 0; i < 3; i++) {
      await page.locator("#next").click();
      await wait(120);
    }
    await soon(async () => assert.equal(await page.locator("#word [aria-hidden] > span").count(), 0));
    assert.match(await text(), /Il répond ?, dit-on/);
  }],
  ["Mot : une écriture liée passe d'une pièce, jamais lettre à lettre", "words-arabic", async ({ page }) => {
    // Lues dès qu'elles paraissent : une machine lente ne les verrait plus après le clic.
    const pieces = await page.evaluate(() => new Promise((done) => {
      const read = () => {
        const copies = [...document.querySelectorAll("#word [aria-hidden] > span")];
        if (copies.length) done(copies.map((e) => e.textContent));
      };
      new MutationObserver(read).observe(document.body, { childList: true, subtree: true });
      document.querySelector("#next").click();
    }));
    assert.deepEqual(pieces, ["يقرأ", "يكتب"]);
  }],
  // --- Graisse ---
  ["Graisse : sous le pointeur les lettres s'épaississent, et aucune ne bouge", "weight", async ({ page, soon, box }) => {
    const places = () => page.evaluate(() => {
      const host = document.querySelector("#weight");
      const copies = [...host.querySelectorAll("[aria-hidden] > span")];
      return { box: [host.offsetWidth, host.offsetHeight], weights: copies.map((e) => Number(getComputedStyle(e).fontWeight)), rights: copies.map((e) => Math.round(e.getBoundingClientRect().right)) };
    });
    const before = await places();
    assert.equal(before.weights.length, 0, "au repos, aucune copie");
    const { x, y } = await box("#weight");
    await page.mouse.move(x + 20, y + 30);
    const start = await places();
    await soon(async () => assert.ok(Math.max(...(await places()).weights) > 700));
    const after = await places();
    assert.deepEqual(after.box, before.box);
    after.rights.forEach((r, i) => assert.ok(Math.abs(r - start.rights[i]) <= 2, `lettre ${i} : ${start.rights[i]} puis ${r}`));
    await page.mouse.move(5, 5);
    await soon(async () => assert.equal((await places()).weights.length, 0));
  }],
  ["Graisse : la vague passe une fois, puis tout s'arrête", "weight-sweep", async ({ page, soon }) => {
    const copies = page.locator("#weight [aria-hidden] > span");
    await soon(async () => assert.ok((await copies.count()) > 0));
    await soon(async () => assert.equal(await copies.count(), 0));
  }],
  ["Graisse : en mouvement réduit, rien", "weight", async ({ page, box, wait }) => {
    const { x, y } = await box("#weight");
    await page.mouse.move(x + 20, y + 30);
    await wait(300);
    assert.equal(await page.locator("#weight [aria-hidden] > span").count(), 0);
  }, { reducedMotion: "reduce" }],
];
