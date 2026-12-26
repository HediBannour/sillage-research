import assert from "node:assert/strict";

/** Le bout de la section : son bas touche le bas de la fenêtre. */
const toEnd = (page) => page.evaluate(() => {
  const box = document.querySelector("#scene section").getBoundingClientRect();
  scrollTo(0, scrollY + box.bottom - innerHeight);
});
const readVar = (page, name) => page.locator("#scene section").first().evaluate((el, key) => Number(getComputedStyle(el).getPropertyValue(key)), name);
const calm = { reducedMotion: "reduce" };

export const cases = [
  ["Rangée de côté : au clavier, le dernier lien vient dans le cadre", "story-track", async ({ page, soon, box }) => {
    await page.waitForTimeout(300);
    await page.locator("li a").last().focus();
    await soon(async () => {
      const panel = await box(page.locator("li").last());
      assert.ok(panel.x >= -1 && panel.x + panel.width <= 901 && panel.y >= 0, JSON.stringify(panel));
    });
    assert.equal(await page.locator("section > div").evaluate((el) => el.scrollLeft), 0);
  }],
  ["Rangée de côté : de droite à gauche aussi", "story-track", async ({ page, soon, box }) => {
    await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await page.waitForTimeout(400);
    await page.locator("li a").last().focus();
    await soon(async () => {
      const panel = await box(page.locator("li").last());
      assert.ok(panel.x >= -1 && panel.x + panel.width <= 901 && panel.y >= 0, JSON.stringify(panel));
    });
  }],
  ["Rangée de côté : à la fin de la section, le dernier panneau est entier", "story-track", async ({ page, soon, box }) => {
    await page.waitForTimeout(300);
    await toEnd(page);
    await soon(async () => {
      const last = await box(page.locator("li").last());
      assert.ok(last.x >= 0 && last.x + last.width <= 900, JSON.stringify(last));
    });
  }],
  ["Rangée de côté : en mouvement réduit, elle défile elle-même et s'atteint au clavier", "story-track", async ({ page }) => {
    const row = page.getByRole("group", { name: "Six étapes" });
    assert.ok(await row.evaluate((el) => el.scrollWidth > el.clientWidth + 100));
    await row.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(500);
    assert.ok(await row.evaluate((el) => el.scrollLeft > 0));
  }, calm],
  ["Fenêtre dans le titre : une seule phrase pour qui l'écoute, ouverte à la fin", "story-zoom", async ({ page, soon }) => {
    assert.equal(await page.getByRole("heading").evaluate((el) => el.textContent), "Au-dessus des crêtes, la nuit");
    assert.equal(await readVar(page, "--open"), 0);
    await toEnd(page);
    await soon(async () => assert.equal(await readVar(page, "--open"), 1));
    await soon(async () => assert.equal(await readVar(page, "--told"), 1));
  }],
  ["Fenêtre dans le titre : en mouvement réduit, rien n'est retenu et la phrase est là", "story-zoom", async ({ page, box }) => {
    assert.ok((await box("section")).height < 1400);
    assert.ok(await page.locator("#told").isVisible());
  }, calm],
  ["Couches : une seule est nommée en chemin, aucune au bout", "story-exploded", async ({ page, soon }) => {
    const current = page.locator("[aria-current=step]");
    assert.equal(await current.count(), 0);
    await page.evaluate(() => scrollTo(0, (document.querySelector("section").offsetHeight - innerHeight) * 0.5));
    await soon(async () => assert.equal(await current.count(), 1));
    await toEnd(page);
    await soon(async () => assert.equal(await current.count(), 0));
    assert.deepEqual(await page.getByRole("heading", { level: 3 }).allInnerTexts(), ["Un", "Deux", "Trois", "Quatre"]);
  }],
  ["Couches : en mouvement réduit, tout se lit d'un coup, même sur un téléphone", "story-exploded", async ({ page }) => {
    const heights = await page.locator("li p").evaluateAll((all) => all.map((p) => p.clientHeight));
    assert.ok(heights.every((h) => h > 15), String(heights));
  }, { ...calm, viewport: { width: 390, height: 800 } }],
  ["Lecture : un paragraphe sans mots collés, éteint au début, allumé à la fin", "story-reading", async ({ page, soon }) => {
    assert.equal(await page.locator("section p").evaluate((el) => el.textContent.replace(/\s+/g, " ").trim()), "La nuit tombe. Le ciel d’abord, puis les toits.");
    const inks = () => page.locator("section p > span:not(:has(span))").evaluateAll((all) => all.map((el) => getComputedStyle(el).color));
    await page.waitForTimeout(200);
    const [first, last] = [(await inks())[0], (await inks()).at(-1)];
    assert.equal(first, last);
    await toEnd(page);
    await soon(async () => {
      const lit = await inks();
      assert.equal(new Set(lit).size, 1);
      assert.notEqual(lit[0], first);
    });
  }],
  ["Lecture : en mouvement réduit, tout est allumé et la page n'est pas retenue", "story-reading", async ({ page, soon, box }) => {
    assert.ok((await box("section")).height < 700);
    await soon(async () => assert.ok((await readVar(page, "--read")) > 10));
  }, calm],
  ["Feuilles : chacune laisse voir la tranche de la précédente", "story-stack", async ({ page, soon }) => {
    await toEnd(page);
    // La dernière se pose une marge plus loin.
    await page.evaluate(() => scrollBy(0, 24));
    await soon(async () => {
      const tops = await page.locator("section li").evaluateAll((all) => all.map((li) => Math.round(li.getBoundingClientRect().top)));
      assert.deepEqual([tops[1] - tops[0], tops[2] - tops[1]], [14, 14]);
    });
    await soon(async () => assert.ok(Number(await page.locator("section li").first().evaluate((el) => el.style.getPropertyValue("--covered"))) > 0.98));
  }],
  ["Rideau : le dessous attend en place, puis se découvre en entier", "story-curtain", async ({ page, soon, box }) => {
    await page.evaluate(() => scrollTo(0, 400));
    await page.waitForTimeout(200);
    const under = await box("#under");
    assert.ok(under.y + under.height <= 801 && under.y > 400, JSON.stringify(under));
    await page.evaluate(() => scrollTo(0, 9999));
    await soon(async () => assert.equal(await readVar(page, "--shown"), 1));
  }],
  ["Rideau : un dessous plus haut que l'écran se lit jusqu'au bout", "story-curtain-tall", async ({ page, soon }) => {
    await soon(async () => assert.equal(await page.locator("[data-held]").getAttribute("data-held"), "false"));
    const first = page.getByText("Ligne 1", { exact: true });
    await first.scrollIntoViewIfNeeded();
    const topmost = (locator) => locator.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + 4, box.top + box.height / 2);
      return hit === el || el.contains(hit);
    });
    await soon(async () => assert.ok(await topmost(first)));
    await page.locator("#last").scrollIntoViewIfNeeded();
    await soon(async () => assert.ok(await topmost(page.locator("#last"))));
  }],
  ["Plans : le décor ne prend pas les clics, même devant le titre", "story-depth", async ({ page, soon, told }) => {
    await page.getByRole("button", { name: "Réserver" }).click();
    assert.deepEqual(await told(), ["réservé"]);
    await page.mouse.move(850, 300);
    await soon(async () => assert.ok((await readVar(page, "--lean-x")) > 0.5));
  }],
  ["Plans : en mouvement réduit, rien ne bouge", "story-depth", async ({ page }) => {
    await page.mouse.move(850, 300);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(500);
    assert.equal(await readVar(page, "--lean-x"), 0);
    assert.equal(await readVar(page, "--sink"), 0);
  }, calm],
  ["Écran montré : une image décrite, et le clavier passe à côté", "story-screen", async ({ page }) => {
    assert.equal(await page.getByRole("img", { name: "Le site, sur un écran" }).count(), 1);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "next");
  }],
  ["Écran montré : la page descend jusqu'à sa dernière ligne", "story-screen", async ({ page, soon }) => {
    await toEnd(page);
    await soon(async () => {
      const [link, screen] = await page.evaluate(() => {
        const inside = document.querySelector("#inside");
        return [inside.getBoundingClientRect().bottom, inside.closest("[class*=container-type]").getBoundingClientRect().bottom];
      });
      assert.ok(link <= screen + 1 && link > screen - 90, `${link} ${screen}`);
    });
  }],
  ["Panneaux : au clavier, celui que l'on atteint s'ouvre, une seule fois", "panels", async ({ page, soon, told }) => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await soon(async () => assert.equal(await page.getByRole("button", { expanded: true }).count(), 1));
    assert.match(await page.getByRole("button", { expanded: true }).innerText(), /Trois/);
    assert.deepEqual(await told(), ["n1", "n2"]);
  }],
  ["Panneaux : le texte tient dans le panneau ouvert, à toutes les largeurs", "panels", async ({ page }) => {
    for (const width of [340, 520, 700, 760, 900, 1300]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(900);
      const over = await page.getByRole("button", { expanded: true }).evaluate((el) => {
        const [text, box] = [el.querySelector("span > span:nth-child(2)").getBoundingClientRect(), el.getBoundingClientRect()];
        return Math.round(text.right - box.right);
      });
      assert.ok(over <= 0, `${width} px : ${over}`);
    }
  }],
  ["Panneaux : au doigt, un appui ouvre", "panels", async ({ page, soon }) => {
    await page.getByRole("button", { name: /Quatre/ }).tap();
    await soon(async () => assert.match(await page.getByRole("button", { expanded: true }).innerText(), /Quatre/));
  }, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } }],
  ["Rayons X : la lentille suit, puis se referme quand on part", "xray", async ({ page, soon }) => {
    const radius = () => page.getByRole("img").evaluate((el) => parseFloat(el.style.getPropertyValue("--r")));
    await page.mouse.move(200, 200);
    await page.mouse.move(260, 220);
    await soon(async () => assert.equal(await radius(), 110));
    await page.mouse.move(890, 790);
    await soon(async () => assert.equal(await radius(), 0));
  }],
  ["Rayons X : le bouton découvre tout, au clavier", "xray", async ({ page, soon }) => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await soon(async () => assert.equal(await page.getByRole("button", { name: "Refermer" }).getAttribute("aria-pressed"), "true"));
    await soon(async () => assert.ok(await page.getByRole("img").evaluate((el) => parseFloat(el.style.getPropertyValue("--r")) >= Math.hypot(el.clientWidth, el.clientHeight) / 2)));
  }],
  ["Paquet : boutons et flèches font le tour, seule la carte du dessus se lit", "deck", async ({ page, soon, text, told }) => {
    await page.getByRole("button", { name: "Carte suivante" }).click();
    await soon(async () => assert.match(await text(), /2 sur 5/));
    await page.keyboard.press("ArrowLeft");
    await soon(async () => assert.match(await text(), /1 sur 5/));
    await page.keyboard.press("ArrowLeft");
    await soon(async () => assert.match(await text(), /5 sur 5/));
    assert.deepEqual(await told(), ["n1", "n0", "n4"]);
    assert.equal(await page.locator("section > div > div:not([inert])").count(), 1);
  }],
  ["Paquet : un glissé vif écarte la carte, un petit déplacement la rend", "deck", async ({ page, soon, text, box }) => {
    const card = await box("section > div > div:not([inert])");
    const [x, y] = [card.x + card.width / 2, card.y + 60];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 24, y, { steps: 3 });
    await page.waitForTimeout(400);
    await page.mouse.move(x + 25, y);
    await page.mouse.up();
    await page.waitForTimeout(400);
    assert.match(await text(), /1 sur 5/);
    // Partie vite, arrêtée, puis lâchée sans bouger : la carte revient aussi.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 3 });
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(400);
    assert.match(await text(), /1 sur 5/);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 220, y, { steps: 5 });
    await page.mouse.up();
    await soon(async () => assert.match(await text(), /2 sur 5/));
  }],
  ["Paquet : la liste raccourcit, une carte reste dessus", "deck-cut", async ({ page, soon, text }) => {
    for (const at of [2, 3, 4]) {
      await page.getByRole("button", { name: "Carte suivante" }).click();
      await soon(async () => assert.match(await text(), new RegExp(`${at} sur 5`)));
    }
    await page.click("#cut");
    await soon(async () => assert.match(await text(), /2 sur 2/));
    assert.equal(await page.locator("section > div > div:not([inert])").count(), 1);
  }],
  ["Index : l'image suit la main, reste dans la liste, et s'efface en partant", "index", async ({ page, soon, box }) => {
    const [nav, row] = [await box("nav"), await box("nav a >> nth=2")];
    await page.mouse.move(row.x + 20, row.y + 20);
    await page.mouse.move(nav.x + nav.width - 4, row.y + 24);
    const frame = page.locator("nav > div");
    await soon(async () => {
      const image = await box(frame);
      assert.ok(image.x + image.width <= nav.x + nav.width + 8, JSON.stringify([image, nav]));
      assert.equal(await frame.locator("> div").evaluate((el) => getComputedStyle(el).opacity), "1");
    });
    await page.mouse.move(2, 2);
    await soon(async () => assert.equal(await frame.locator("> div").evaluate((el) => getComputedStyle(el).opacity), "0"));
  }],
  ["Index : au clavier, chaque lien atteint montre son image", "index", async ({ page, soon }) => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await soon(async () => assert.match(await page.locator("nav > div > div > div").evaluate((el) => el.style.translate), /-100%/));
    assert.equal(await page.getByRole("link").count(), 6);
  }],
  ["Lecteur : il enchaîne seul, et la pause l'arrête vraiment", "reel", async ({ page, soon, told }) => {
    await soon(async () => assert.ok((await told()).length >= 2));
    await page.getByRole("button", { name: "Mettre en pause" }).click();
    await page.waitForTimeout(200);
    const before = (await told()).length;
    await page.waitForTimeout(1500);
    assert.equal((await told()).length, before);
    assert.equal(await page.locator("section").evaluate((el) => el.style.getPropertyValue("--reel")), "paused");
  }],
  ["Lecteur : en mouvement réduit, il ne part pas seul, et part si on le demande", "reel", async ({ page, soon, told }) => {
    await page.waitForTimeout(1500);
    assert.deepEqual(await told(), []);
    await page.getByRole("button", { name: "Lire" }).click();
    await soon(async () => assert.ok((await told()).length >= 1));
  }, calm],
  ["Lecteur : hors de l'écran, il attend", "reel", async ({ page, soon, told }) => {
    await soon(async () => assert.ok((await told()).length >= 1));
    await page.evaluate(() => {
      document.body.style.minHeight = "4000px";
      scrollTo(0, 3000);
    });
    await page.waitForTimeout(400);
    const before = (await told()).length;
    await page.waitForTimeout(1500);
    assert.equal((await told()).length, before);
  }],
  ["Lecteur : la liste raccourcit, un chapitre reste à l'écran", "reel-cut", async ({ page, soon, text }) => {
    await page.getByRole("button", { name: /Cinq, 5 sur 5/ }).click();
    await soon(async () => assert.match(await text(), /Cinq/));
    await page.click("#cut");
    await soon(async () => assert.match(await text(), /Deux/));
    assert.equal(await page.locator("section [aria-current=true]").count(), 1);
  }],
  ["Mur : chaque travail se lit une seule fois, et le clavier l'amène dans le cadre", "wall", async ({ page, soon, box }) => {
    assert.equal(await page.getByRole("link").count(), 6);
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press("Tab");
      await soon(async () => {
        const [tile, wall] = [await box("li:not([aria-hidden]) [data-held=true]"), await box("section")];
        const [x, y] = [tile.x + tile.width / 2, tile.y + tile.height / 2];
        assert.ok(x > wall.x && x < wall.x + wall.width && y > wall.y && y < wall.y + wall.height, JSON.stringify([i, tile, wall]));
      });
    }
  }, { viewport: { width: 1200, height: 800 } }],
  ["Mur : le bouton l'arrête", "wall", async ({ page, soon }) => {
    const states = () => page.locator("section ul").evaluateAll((all) => all.map((ul) => getComputedStyle(ul).animationPlayState));
    await page.mouse.move(2, 2);
    assert.ok((await states()).every((s) => s === "running"));
    await page.getByRole("button", { name: "Arrêter le mur" }).focus();
    await page.keyboard.press("Enter");
    await soon(async () => assert.ok((await states()).every((s) => s === "paused")));
  }],
  ["Mur : deux travaux seulement, aucune colonne vide", "wall-few", async ({ page }) => {
    const counts = await page.locator("section ul").evaluateAll((all) => all.map((ul) => ul.children.length));
    assert.equal(counts.length, 2);
    assert.ok(counts.every((n) => n >= 8), String(counts));
  }],
];
