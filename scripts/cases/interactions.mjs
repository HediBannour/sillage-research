import assert from "node:assert/strict";

const touch = { hasTouch: true };
const open = (page) => page.click("#open");
const dialogOpen = (page) => page.evaluate(() => document.querySelector("dialog")?.open ?? false);

/** Où sont l'onglet ouvert, la rangée, et l'ouverture que le contour lui fait. */
const tabsAt = (page) =>
  page.evaluate(() => {
    const strip = document.querySelector('[role="tablist"]');
    const [tab, row, box] = [strip.querySelector('[aria-selected="true"]'), strip, document.querySelector("#scene svg")].map((el) => el.getBoundingClientRect());
    const d = document.querySelector("#scene svg path").getAttribute("d");
    const [, a] = d.match(/H[\d.]+Q([\d.]+) 44 /).map(Number);
    const [, b] = d.match(/ 0\.00H[\d.]+Q([\d.]+) 0\.00 /)?.map(Number) ?? [0, NaN];
    return { left: tab.left - box.left, right: tab.right - box.left, start: row.left - box.left, end: row.right - box.left, a, b, cut: [...strip.children].filter((t) => t.scrollWidth > t.clientWidth).map((t) => t.textContent) };
  });
const near = (seen, wanted) => assert.ok(Math.abs(seen - wanted) < 1.5, `${seen} au lieu de ${wanted}`);

export const cases = [
  // --- Onglets ---
  ...["tabs-narrow", "tabs-narrow-rtl"].map((scene) => [`Onglets : à l'étroit (${scene}), aucun nom n'est coupé et le contour suit la rangée`, scene, async ({ page, wait, soon }) => {
    assert.deepEqual((await tabsAt(page)).cut, []);
    await page.locator('[aria-selected="true"]').focus();
    await page.keyboard.press("End");
    await soon(async () => {
      const at = await tabsAt(page);
      assert.ok(at.left >= at.start - 1 && at.right <= at.end + 1, "le dernier onglet est entier");
      near(at.a, at.left);
      near(at.b, at.right);
    });
    assert.match(await page.locator('[aria-selected="true"]').innerText(), /Cursor/);
    // Le doigt ramène la rangée au début : l'onglet ouvert sort, son contour se referme sans pointe.
    await page.evaluate(() => document.querySelector('[role="tablist"]').scrollTo({ left: 0, behavior: "instant" }));
    await wait(120);
    const path = await page.locator("#scene svg path").getAttribute("d");
    assert.ok(!/NaN/.test(path) && !/ 0\.00H/.test(path), path);
  }]),
  // --- Feuille ---
  ["Feuille : elle se ferme même si la page se redessine sans cesse", "sheet-redraw", async ({ page, wait, soon }) => {
    await open(page);
    await wait(900);
    assert.equal(await dialogOpen(page), true);
    await page.keyboard.press("Escape");
    await soon(async () => assert.equal(await dialogOpen(page), false));
    await page.click("#open");
  }],
  ["Feuille : à mi-hauteur, la dernière ligne d'un long contenu reste atteignable", "sheet-long", async ({ page, soon }) => {
    await open(page);
    await soon(async () => {
      const { bottom, screen } = await page.evaluate(() => {
        const last = document.querySelector("#last");
        const pane = last.closest(".overflow-y-auto");
        pane.scrollTop = pane.scrollHeight;
        return { bottom: last.getBoundingClientRect().bottom, screen: innerHeight };
      });
      assert.ok(bottom <= screen + 1, `bas de la ligne à ${bottom}, écran de ${screen}`);
    });
  }],
  ["Feuille : un clic sur la poignée change sa hauteur", "sheet-long", async ({ page, wait }) => {
    await open(page);
    await wait(900);
    const at = () => page.locator("[data-detent]").getAttribute("data-detent");
    const before = await at();
    await page.getByRole("button", { name: /hauteur/ }).click();
    await wait(700);
    assert.notEqual(await at(), before);
  }],
  ["Feuille : pendant qu'elle descend, un second appui ne refait pas le choix, et on ne la retient plus", "sheet-answer", async ({ page, wait, told, soon, box }) => {
    await open(page);
    await wait(900);
    await page.locator("#yes").dblclick();
    assert.deepEqual(await told(), ["choisi"]);
    await soon(async () => assert.equal(await dialogOpen(page), false));
    assert.equal(await page.evaluate(() => document.activeElement?.id), "open");
    // Rattrapée par la poignée en pleine descente, elle resterait à l'écran alors que la page la croit fermée.
    await open(page);
    await wait(900);
    const grip = await box("dialog button");
    await page.keyboard.press("Escape");
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 30);
    await page.mouse.down();
    await wait(500);
    await page.mouse.up();
    await soon(async () => assert.equal(await dialogOpen(page), false, "restée à l'écran"));
  }],

  // --- Annuler ---
  ["Annulation : quitter la page exécute ce qui attendait", "undo-leave", async ({ page, wait, told }) => {
    await page.click("#archive");
    await wait(300);
    await page.click("#leave");
    await wait(300);
    assert.deepEqual(await told(), ["archivé"]);
  }],

  // --- Glisser une ligne ---
  ["Ligne : un geste repris par le système n'agit pas", "swipe", async ({ wait, told, fingers, box }) => {
    const { x, y, height } = await box("#scene p");
    const hand = await fingers();
    await hand.down([x + 40, y + height / 2]);
    for (let dx = 0; dx <= 340; dx += 20) {
      await hand.move([x + 40 + dx, y + height / 2]);
      await wait(12);
    }
    await wait(120);
    await hand.cancel();
    await wait(700);
    assert.deepEqual(await told(), []);
    assert.equal(Math.round((await box("#scene p")).x), Math.round(x));
  }, touch],
  ["Ligne : un appui bref pendant son retour ne la fige pas en route", "swipe", async ({ page, wait, box }) => {
    const { x, y, height } = await box("#scene p");
    const line = y + height / 2;
    await page.mouse.move(x + 40, line);
    await page.mouse.down();
    await page.mouse.move(x + 160, line, { steps: 10 });
    await wait(120);
    await page.mouse.up();
    await wait(50);
    await page.mouse.down();
    await page.mouse.up();
    await wait(900);
    assert.equal(Math.round((await box("#scene p")).x), Math.round(x));
  }],
  ["Ligne : un contenu cliquable se glisse aussi, sans ouvrir le lien", "swipe-link", async ({ page, wait, told, box }) => {
    const { x, y, height } = await box("#scene a");
    await page.mouse.move(x + 40, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + 430, y + height / 2, { steps: 20 });
    await page.mouse.up();
    await wait(700);
    assert.deepEqual(await told(), ["archivé"]);
    assert.ok(!page.url().endsWith("ailleurs"));
  }],

  // --- Fenêtres ---
  ["Fenêtre : la largeur demandée par « className » l'emporte", "dialog-wide", async ({ page, soon, box }) => {
    await open(page);
    await soon(async () => assert.equal(Math.round((await box("dialog")).width), 700));
  }],
  ["Fenêtre : annuler le choix d'un fichier ne la ferme pas", "dialog-file", async ({ page, wait }) => {
    await open(page);
    await wait(400);
    await page.locator("#file").evaluate((input) => input.dispatchEvent(new Event("cancel", { bubbles: true })));
    await wait(300);
    assert.equal(await dialogOpen(page), true);
  }],
  ["Fenêtre : Échap ferme la liste, pas la fenêtre", "dialog-combo", async ({ page, wait }) => {
    await open(page);
    await wait(400);
    await page.getByRole("combobox").click();
    await page.getByRole("listbox").waitFor({ timeout: 2000 });
    await page.keyboard.press("Escape");
    await wait(300);
    assert.equal(await page.getByRole("listbox").count(), 0);
    assert.equal(await dialogOpen(page), true);
    await page.keyboard.press("Escape");
    await wait(500);
    assert.equal(await dialogOpen(page), false);
  }],
  ["Fenêtre : Échap ferme le menu, pas la fenêtre", "dialog-menu", async ({ page, wait }) => {
    await open(page);
    await wait(400);
    await page.getByRole("button", { name: "Actions" }).click();
    await page.getByRole("menu").waitFor({ timeout: 2000 });
    await page.keyboard.press("Escape");
    await wait(300);
    assert.equal(await page.getByRole("menu").count(), 0);
    assert.equal(await dialogOpen(page), true);
  }],
  ["Fenêtre : un choix segmenté se place sous la bonne option", "dialog-segment", async ({ page, wait, box }) => {
    await open(page);
    await wait(900);
    const group = page.getByRole("radiogroup");
    const [outer, option] = [await box(group), await box(page.getByRole("radio", { name: "Mois entier" }))];
    const [start, end] = await group.evaluate((g) => ["--seg-start", "--seg-end"].map((name) => parseFloat(g.style.getPropertyValue(name))));
    assert.ok(Math.abs(option.x - outer.x - start) < 2, `début à ${start}, voulu ${option.x - outer.x}`);
    assert.ok(Math.abs(outer.x + outer.width - option.x - option.width - end) < 2, `fin à ${end}`);
  }],
  ["Fenêtre : un bouton à états garde la largeur de son texte", "dialog-state", async ({ page, wait }) => {
    await open(page);
    await wait(900);
    const { width, text } = await page.locator("[data-phase]").evaluate((b) => ({ width: b.offsetWidth, text: b.querySelector("span").scrollWidth }));
    assert.ok(width >= text, `bouton de ${width}, texte de ${text}`);
  }],

  // --- Champs ---
  ["Liste : Entrée sans avoir bougé garde le choix", "combo", async ({ page, wait, value }) => {
    await page.getByRole("combobox").click();
    await wait(150);
    await page.keyboard.press("Enter");
    await wait(150);
    assert.equal(await value(), "zola");
  }],
  ["Liste : vider le champ puis sortir vide la valeur", "combo", async ({ page, wait, value }) => {
    await page.getByRole("combobox").click();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Tab");
    await wait(250);
    assert.equal(await page.getByRole("combobox").inputValue(), "");
    assert.equal(await value(), "null");
  }],
  ["Liste : Entrée pendant une composition (japonais, chinois) ne choisit rien", "combo-create", async ({ page, wait, told }) => {
    await page.getByRole("combobox").click();
    await page.getByRole("combobox").evaluate((input) => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true })));
    await wait(150);
    assert.deepEqual(await told(), []);
  }],
  ["Fenêtre : le bouton d'origine parti, une seconde Entrée ne refait pas le geste pendant le fondu", "dialog-gone", async ({ page, wait, told }) => {
    await open(page);
    await wait(500);
    await page.locator("#yes").focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await wait(400);
    assert.deepEqual(await told(), ["retiré"]);
  }],
  ["Palette : Entrée pendant une composition ne lance rien", "palette", async ({ page, wait, told }) => {
    await wait(300);
    await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true })));
    await wait(150);
    assert.deepEqual(await told(), []);
  }],
  ["Segments : appuyer, sortir, relâcher dehors : le choix suivant marche encore", "segment", async ({ page, wait, value, box }) => {
    const { x, y, height } = await box(page.getByRole("radio", { name: "Semaine" }));
    const line = y + height / 2;
    await page.mouse.move(x + 20, line);
    await page.mouse.down();
    await page.mouse.move(x + 20, line + 120, { steps: 8 });
    await page.mouse.up();
    await page.mouse.move(x + 20, line, { steps: 8 });
    await page.getByRole("radio", { name: "Mois entier" }).click();
    await wait(200);
    assert.equal(await value(), "month");
  }],
  ["Carrousel : après un clic sur la carte centrale, faire défiler choisit toujours", "picker", async ({ page, wait, value, box }) => {
    await page.getByRole("radio", { name: "Carte 1" }).click();
    await wait(300);
    const group = page.getByRole("radiogroup");
    const step = (await box(page.getByRole("radio", { name: "Carte 2" }))).x - (await box(page.getByRole("radio", { name: "Carte 1" }))).x;
    await group.evaluate((g, left) => g.scrollTo({ left, behavior: "instant" }), step * 2);
    await wait(600);
    assert.equal(await value(), "3");
  }],
  ["Carrousel : une valeur changée ailleurs ramène la bonne carte au centre exact", "picker", async ({ page, soon, value }) => {
    const group = page.getByRole("radiogroup");
    await group.evaluate((g) => g.scrollTo({ left: 9999, behavior: "instant" }));
    await soon(async () => assert.equal(await value(), "5"));
    await page.click("#reset");
    await soon(async () => assert.ok((await group.evaluate((g) => g.scrollLeft)) < 1, `décalée de ${await group.evaluate((g) => g.scrollLeft)}`));
    assert.equal(await value(), "1");
  }],
  ["Compteur : deux doigts posés puis levés ne le font pas filer", "stepper", async ({ page, wait, value, fingers, box }) => {
    const { x, y, height } = await box(page.getByRole("button", { name: /Augmenter/ }));
    const hand = await fingers();
    await hand.down([x + 10, y + height / 2]);
    await wait(30);
    await hand.down([x + 10, y + height / 2], [x + 28, y + height / 2]);
    await wait(60);
    await hand.up();
    await wait(100);
    const after = await value();
    await wait(1200);
    assert.equal(await value(), after);
  }, touch],
  ["Compteur : la limite du parent est suivie, un moins suffit pour redescendre", "stepper-cap", async ({ page, wait, value }) => {
    for (let i = 0; i < 7; i++) await page.getByRole("button", { name: /Augmenter/ }).click();
    assert.equal(await value(), "5");
    await page.getByRole("button", { name: /Diminuer/ }).click();
    await wait(80);
    assert.equal(await value(), "4");
  }],
  ["Code : corriger un chiffre ne vérifie pas un code incomplet", "otp", async ({ page, wait, told }) => {
    const field = page.locator("#scene input").first();
    await field.click();
    await page.keyboard.type("123456");
    await wait(100);
    assert.deepEqual(await told(), ["123456"]);
    await page.keyboard.press("Backspace");
    await wait(100);
    assert.deepEqual(await told(), ["123456"]);
    await page.keyboard.type("9");
    await wait(100);
    assert.deepEqual(await told(), ["123456", "123459"]);
  }],
  ["Curseur : un clic sur la piste déplace le bouton le plus proche", "slider", async ({ page, wait, value, box }) => {
    const { x, y, width, height } = await box('input[type="range"]');
    await page.mouse.click(x + width * 0.75, y + height / 2);
    await wait(150);
    const [low, high] = (await value()).split("-").map(Number);
    assert.equal(low, 80);
    assert.ok(Math.abs(high - 300) < 20, String(high));
  }],
  ["Curseur : aux flèches, un repère ne retient pas le bouton", "slider-snap", async ({ page, value }) => {
    await page.locator('input[type="range"]').focus();
    const seen = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("ArrowRight");
      seen.push(Number(await value()));
    }
    assert.ok(seen.every((v, i) => i === 0 || v > seen[i - 1]), seen.join(" "));
  }],
  ["Interrupteur : son aide est lue, sans entrer dans son nom", "toggle", async ({ fingers }) => {
    const { cdp } = await fingers();
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const node = nodes.find((n) => n.role?.value === "switch");
    assert.equal(node.name.value, "Sauvegarde");
    assert.equal(node.description?.value, "Garde une copie chaque nuit");
  }],
  ["Thèmes : deux réglages sur une page gardent chacun leur choix", "themes", async ({ page }) => {
    const radios = await page.locator('input[type="radio"]').evaluateAll((all) => all.map((r) => [r.name, r.checked]));
    assert.equal(new Set(radios.map(([name]) => name)).size, 4);
    assert.equal(radios.filter(([, on]) => on).length, 4);
  }],
  ["Dépôt : un texte glissé puis ressorti laisse le message d'accueil", "dropzone", async ({ page, wait }) => {
    const said = page.locator("#scene p[aria-live]");
    const before = await said.innerText();
    await said.evaluate((p) => {
      const data = new DataTransfer();
      data.setData("text/plain", "bonjour");
      for (const type of ["dragenter", "dragleave"]) p.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }));
    });
    await wait(400);
    assert.equal(await said.innerText(), before);
  }],

  // --- Retours ---
  ["Bouton : il redevient prêt même si la page se redessine", "state-undo", async ({ page, wait }) => {
    await page.locator("[data-phase]").click();
    await wait(3600);
    assert.equal(await page.locator("[data-phase]").getAttribute("data-phase"), "idle");
  }],
  ["Messages : recouvert par un second, le premier repasse devant le temps d'être lu", "toasts", async ({ page, wait, soon }) => {
    const front = () => page.getByRole("region", { name: "Notifications" }).locator("li").evaluateAll((all) => all.filter((li) => !li.inert && Number(li.style.opacity) === 1 && Number(li.firstElementChild.style.opacity) === 1).map((li) => li.innerText.trim()).join());
    await page.click("#one");
    await page.mouse.move(10, 300);
    await wait(900);
    await page.locator("#two").evaluate((b) => b.click());
    await soon(async () => assert.equal(await front(), "Second message"));
    await soon(async () => assert.equal(await front(), "Premier message"));
    await wait(1500);
    assert.equal(await front(), "Premier message");
  }],
  ["Messages : fermer le dernier au clavier ne fige pas les suivants", "toasts", async ({ page, wait, value }) => {
    await page.click("#one");
    await page.mouse.move(10, 300);
    await wait(300);
    await page.getByRole("region", { name: /Notifications/ }).getByRole("button").first().focus();
    await page.keyboard.press("Enter");
    await wait(500);
    assert.equal(await value(), "");
    await page.locator("#two").evaluate((b) => b.click());
    await wait(4200);
    assert.equal(await value(), "");
  }],
  ["Squelette : aucun texte ne se lit avant l'heure, quelle que soit la balise", "skeleton", async ({ page, wait }) => {
    await wait(400);
    const shown = await page.locator("#scene :is(h3, td, li, div)").evaluateAll((all) => all.filter((e) => e.children.length === 0 && e.textContent.trim()).filter((e) => !/, 0\)$|transparent/.test(getComputedStyle(e).color)).map((e) => e.textContent));
    assert.deepEqual(shown, []);
  }],
  ["Présence : une sauvegarde d'il y a trois jours dit sa date, pas seulement l'heure", "presence", async ({ text }) => assert.match(await text(), /le \d{1,2} \S+ à \d\d:\d\d/)],

  // --- Contenu ---
  ["Arbre : des dossiers reçus plus tard s'ouvrent comme les premiers", "tree-late", async ({ page, wait }) => {
    await wait(500);
    assert.equal(await page.getByRole("treeitem", { name: /src/ }).first().getAttribute("aria-expanded"), "true");
    assert.equal(await page.getByRole("treeitem").count(), 2);
  }],
  ...[
    ["page simple", ""],
    ["body { overflow-x: hidden }", "body{overflow-x:hidden}"],
    ["html { overflow-y: scroll }", "html{overflow-y:scroll}"],
    ["les deux", "html{overflow-y:scroll}body{overflow-x:hidden}"],
  ].map(([name, css]) => [`Récit : il suit le défilement, ${name}`, "story", async ({ page, wait }) => {
    // La règle est là avant la pièce, comme dans une vraie feuille de style.
    if (css) await page.addInitScript((content) => addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: content }))), css);
    await page.reload();
    await page.locator("#place").waitFor();
    await wait(300);
    const before = await page.locator("#place").innerText();
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 1500);
    await wait(500);
    assert.notEqual(await page.locator("#place").innerText(), before);
  }]),
  ["Tarifs : en anglais, aucun mot français, et pas de remise annoncée quand il n'y en a pas", "pricing", async ({ text }) => {
    const said = await text();
    assert.match(said, /\$24/);
    assert.doesNotMatch(said, /−0|-0|économ/i);
  }],
  ["Témoignages : la barre d'avancement avance vraiment", "quotes", async ({ page, wait }) => {
    await page.mouse.move(880, 780);
    const width = () => page.locator("#scene span.origin-left").first().evaluate((b) => b.getBoundingClientRect().width);
    await wait(800);
    const early = await width();
    await wait(1200);
    assert.ok((await width()) > early + 1, `${early} puis ${await width()}`);
  }],
  ["Avant et après : un bouton du contenu se clique, un texte se sélectionne", "compare", async ({ page, wait, told, box }) => {
    const { x, y } = await box("#inside");
    await page.mouse.click(x + 8, y + 8, { delay: 40 });
    await wait(150);
    assert.deepEqual(await told(), ["bouton"]);
    assert.notEqual(await page.locator("#words").evaluate((p) => getComputedStyle(p).userSelect), "none");
  }],
  ["Galerie : la dernière photo atteinte, les flèches marchent encore", "gallery", async ({ page, wait }) => {
    await page.locator("#scene button").first().click();
    await wait(600);
    const next = page.getByRole("button", { name: "Suivante" });
    const at = () => page.locator("dialog p[aria-live]").innerText();
    await next.focus();
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Enter");
      await wait(700);
    }
    const last = await at();
    assert.match(last, /3/);
    await page.keyboard.press("ArrowLeft");
    await wait(700);
    assert.notEqual(await at(), last);
  }],
  ["Aide : elle s'ajoute à la description déjà présente, et Échap la retire", "hint", async ({ page, wait }) => {
    assert.match(await page.locator("#target").getAttribute("aria-describedby"), /\balready\b/);
    await page.hover("#target");
    await wait(700);
    const shown = () => page.getByRole("tooltip", { includeHidden: true }).evaluateAll((all) => all.some((t) => t.checkVisibility({ opacityProperty: true })));
    assert.equal(await shown(), true);
    await page.keyboard.press("Escape");
    await wait(300);
    assert.equal(await shown(), false);
  }],
  ["Police : un raccourci de menu prend celle de la page", "hint-font", async ({ page }) => {
    assert.match(await page.locator("kbd").first().evaluate((k) => getComputedStyle(k).fontFamily), /Georgia/);
  }],
];
