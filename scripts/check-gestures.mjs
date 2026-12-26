#!/usr/bin/env node
/**
 * Les gestes et les commandes du catalogue, au clavier d'abord : chaque pièce seule dans un navigateur.
 * Complète check-interactions.mjs. Usage : node scripts/check-gestures.mjs   (serveur lancé, BASE pour changer d'adresse)
 */
import { focused, has, report, scene, until } from "./scene.mjs";

const press = async (page, ...keys) => {
  for (const key of keys) await page.keyboard.press(key);
};
/** Glisse du centre d'un élément, d'un écart donné. */
async function drag(page, locator, [dx, dy], { steps = 8, hold = 0 } = {}) {
  const box = await locator.boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps });
  await page.waitForTimeout(hold);
  await page.mouse.up();
}
/** Un curseur de graphique : les flèches disent une valeur différente. */
const reads = (name) =>
  scene(name, async (page, expect) => {
    const slider = page.getByRole("slider").first();
    await slider.focus();
    const say = () => slider.getAttribute("aria-valuetext");
    await press(page, "End");
    const last = await until(say, Boolean);
    await press(page, "Home");
    const first = await until(say, (t) => t !== last);
    expect("Début et Fin lisent deux valeurs", first && last && first !== last, `${first} / ${last}`);
    await press(page, "ArrowRight");
    expect("une flèche avance d'un cran", (await until(say, (t) => t !== first)) !== first);
  });

await Promise.all([
  // --- Agents ---
  scene("agent-inbox", async (page, expect) => {
    const waiting = () => page.getByRole("region").locator("p").first().innerText();
    const before = await waiting();
    await page.getByRole("button", { name: "Émettre l’avoir" }).click();
    expect("répondre retire l'agent de l'attente", (await until(waiting, (t) => t !== before)) !== before, await waiting());
    expect("le focus passe au message suivant", (await until(() => focused(page), (t) => t.length > 0)).length > 0, await focused(page));
  }),
  scene("reasoning-steps", async (page, expect) => {
    const head = page.getByRole("button").first();
    expect("la durée s'affiche une fois fini", await until(() => has(page, "Réflexion de"), Boolean, 14000));
    const open = await head.getAttribute("aria-expanded");
    await head.click();
    expect("les étapes se replient et se rouvrent", (await head.getAttribute("aria-expanded")) !== open);
  }),
  scene("model-picker", async (page, expect) => {
    const radios = page.getByRole("radio");
    await radios.first().focus();
    await press(page, "ArrowDown");
    expect("les flèches changent de modèle", await radios.nth(1).isChecked());
  }),
  scene("log-stream", async (page, expect) => {
    const lines = page.getByRole("log").locator("p");
    const all = await lines.count();
    await page.getByRole("searchbox").fill("refunds");
    const some = await until(() => lines.count(), (n) => n < all);
    expect("le filtre réduit le journal", some > 0 && some < all, `${some} sur ${all}`);
    await page.getByRole("searchbox").fill("");
    const errors = page.getByRole("button", { name: /^Erreurs/ });
    await errors.click();
    expect("le niveau se choisit", (await errors.getAttribute("aria-pressed")) === "true" && (await until(() => lines.count(), (n) => n < all)) < all);
  }),
  scene("diff-review", async (page, expect) => {
    const keep = page.getByRole("button", { name: /^Garder/ }).last();
    await keep.click();
    expect("tout relu, le compte le dit", await until(() => page.getByText(/gardés? sur/).isVisible(), Boolean));
  }),
  scene("run-compare", async (page, expect) => {
    const named = () => page.getByRole("heading", { name: "Consigne avec contexte" }).count();
    expect("à l'aveugle, les noms sont cachés", (await named()) === 0);
    await page.getByRole("button", { name: "Retenir celle-ci" }).last().click();
    expect("le choix se voit", (await until(() => page.getByRole("button", { name: "Retenir celle-ci" }).count(), (n) => n === 1)) === 1);
    expect("et les noms apparaissent", (await until(named, (n) => n === 1)) === 1);
  }),
  scene("context-window-meter", async (page, expect) => {
    const total = () => page.getByRole("region").locator("p").first().innerText();
    const full = await total();
    await page.getByRole("button", { name: /Retirer/ }).click();
    const lighter = await until(total, (t) => t !== full);
    expect("retirer une part libère sa place", lighter !== full, lighter);
    const at = () => page.evaluate(() => document.activeElement?.tagName);
    expect("la ligne partie, le focus reste dans le panneau", (await until(at, (t) => t === "SECTION")) === "SECTION", await at());
    await page.getByRole("button", { name: "Résumer maintenant" }).click();
    expect("résumer allège la conversation", (await until(total, (t) => t !== lighter)) !== lighter, await total());
  }),
  scene("handoff-timeline", async (page, expect) => {
    const last = page.getByRole("button").last();
    await last.focus();
    await press(page, "Enter");
    expect("un passage montre son motif", (await last.getAttribute("aria-pressed")) === "true" && (await has(page, "Avoir accordé")));
    await page.getByRole("button").first().focus();
    await press(page, "Enter");
    expect("le premier dit qui commence", await has(page, "Triage commence"));
  }),
  scene("voice-composer", async (page, expect) => {
    await page.getByRole("button", { name: "Terminer" }).click();
    expect("terminer rend un texte à relire", await until(() => page.getByRole("textbox").count(), Boolean, 5000));
  }),

  // --- Graphiques ---
  scene("skill-benchmark-chart", async (page, expect) => {
    const score = () => page.locator("[aria-live=polite]").first().innerText();
    const without = await score();
    await page.getByRole("radio").first().focus();
    await press(page, "ArrowRight");
    expect("la flèche passe à « avec », et le total suit", (await until(score, (t) => t !== without)) !== without, await score());
    const lines = page.getByRole("listitem");
    expect("chaque ligne dit son écart", (await lines.filter({ hasText: /pts|inchangé/ }).count()) === (await lines.count()));
  }),
  ...["bar-chart", "area-chart", "line-chart", "stacked-bar-chart", "forecast-chart"].map(reads),
  scene("radar-chart", async (page, expect) => {
    const button = page.getByRole("columnheader", { name: "Vélin" }).getByRole("button");
    const before = await page.locator("figure svg").first().innerHTML();
    await button.click();
    expect("une série passe devant", (await until(() => page.locator("figure svg").first().innerHTML(), (h) => h !== before)) !== before);
  }),
  scene("data-grid", async (page, expect) => {
    const first = () => page.getByRole("row").nth(1).innerText();
    const header = page.getByRole("columnheader", { name: "Client" });
    const button = header.getByRole("button");
    await button.click();
    const up = [await header.getAttribute("aria-sort"), await first()];
    await button.click();
    const down = [await header.getAttribute("aria-sort"), await first()];
    expect("trier est annoncé, dans les deux sens", up[0] === "ascending" && down[0] === "descending", `${up[0]}, ${down[0]}`);
    expect("et change l'ordre", up[1] !== down[1]);
    await button.click();
    expect("le troisième clic rend l'ordre d'origine", (await header.getAttribute("aria-sort")) === "none");
    await page.getByRole("checkbox", { name: "Tout choisir" }).check();
    const boxes = page.getByRole("checkbox");
    expect("« Tout choisir » coche tout", await boxes.evaluateAll((l) => l.every((b) => b.checked)));
    expect("le pied additionne", await has(page, "choisies"));
  }),
  scene("activity-heatmap", async (page, expect) => {
    const cell = page.locator('[data-date][tabindex="0"]');
    await cell.focus();
    const before = await cell.getAttribute("data-date");
    await press(page, "ArrowLeft");
    const after = await page.evaluate(() => document.activeElement.dataset.date);
    expect("flèche gauche : une semaine avant", (Date.parse(before) - Date.parse(after)) / 864e5 === 7, `${before} → ${after}`);
  }),
  scene("live-globe", async (page, expect) => {
    expect("les lieux se lisent sans le dessin", (await page.getByRole("listitem").count()) === 8);
    const shot = async () => (await page.locator("canvas").screenshot()).toString("base64");
    const before = await shot();
    await drag(page, page.getByRole("group"), [220, 0]);
    expect("il tourne sous la main", (await shot()) !== before);
  }, { query: "?spin=0&rate=0" }),
  scene("live-globe", async (page, expect) => {
    const shot = async () => (await page.locator("canvas").screenshot()).toString("base64");
    const before = await shot();
    await page.waitForTimeout(700);
    expect("mouvement réduit : il ne tourne pas seul", (await shot()) === before);
  }, { query: "?motion=reduce&rate=0&spin=20" }),

  // --- Commandes ---
  scene("state-button", async (page, expect) => {
    const button = page.getByRole("button").first();
    const wide = (await button.boundingBox()).width;
    await button.click();
    expect("l'attente est annoncée", await until(() => page.getByRole("status").innerText().then((t) => t.length > 0), Boolean));
    expect("puis le résultat, avec un retour possible", await until(() => page.getByRole("button", { name: /Annuler|Reprendre|Défaire/ }).count(), Boolean, 6000));
    expect("le bouton ne saute pas de taille", Math.abs((await button.boundingBox()).width - wide) < 160);
  }),
  scene("snap-range-slider", async (page, expect) => {
    const [low, high] = [page.getByRole("slider").first(), page.getByRole("slider").last()];
    await low.focus();
    await press(page, "End");
    expect("le minimum ne dépasse jamais le maximum", Number(await low.inputValue()) <= Number(await high.inputValue()), `${await low.inputValue()} / ${await high.inputValue()}`);
    await press(page, "Home");
    expect("Début ramène au plus bas", (await low.inputValue()) === (await low.getAttribute("min")));
  }),
  scene("tag-token-input", async (page, expect) => {
    const field = page.getByRole("combobox");
    const tokens = page.getByRole("button", { name: /^Retirer/ });
    const start = await tokens.count();
    await field.focus();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData("text/plain", "nadia@moulin.example; odile@moulin.example, samir");
      document.activeElement.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    expect("coller une liste fait plusieurs adresses", (await until(() => tokens.count(), (n) => n >= start + 2)) >= start + 2, await tokens.count());
    const full = await tokens.count();
    await field.fill("");
    await press(page, "Backspace", "Backspace");
    expect("Retour arrière retire la dernière", (await until(() => tokens.count(), (n) => n < full)) < full);
  }),
  scene("filter-chips", async (page, expect) => {
    const chip = page.getByRole("button", { name: /^Matériel fourni/ });
    const list = () => page.locator("p").last().innerText();
    const before = await list();
    await chip.click();
    expect("un filtre se coche et change la liste", (await chip.getAttribute("aria-pressed")) === "true" && (await until(list, (t) => t !== before)) !== before);
    await page.getByRole("button", { name: "Tout effacer" }).click();
    expect("tout s'efface d'un coup", (await until(() => page.locator('[aria-pressed="true"]').count(), (n) => n === 0)) === 0);
  }),
  scene("pill-nav", async (page, expect) => {
    const button = page.getByRole("button", { name: "Produit" });
    await button.focus();
    await press(page, "Enter");
    expect("le sous-menu s'ouvre au clavier", (await until(() => button.getAttribute("aria-expanded"), (v) => v === "true")) === "true");
    await press(page, "Escape");
    expect("Échap ferme et garde le focus", (await until(() => button.getAttribute("aria-expanded"), (v) => v === "false")) === "false" && (await focused(page)).startsWith("Produit"), await focused(page));
  }),
  scene("sheet-drawer", async (page, expect) => {
    const handle = page.getByRole("button", { name: /Changer la hauteur/ });
    const top = () => page.locator("[data-detent]").evaluate((e) => Math.round(e.getBoundingClientRect().top));
    await page.waitForTimeout(600);
    const before = await top();
    await handle.focus();
    await press(page, "ArrowUp");
    const up = await until(top, (v) => v < before - 40);
    expect("flèche haut : la feuille monte", up < before - 40, `${before} → ${up}`);
    await page.waitForTimeout(600);
    const high = await top();
    await drag(page, handle, [0, 200], { steps: 20, hold: 250 });
    expect("tirée vers le bas, elle redescend d'un cran", (await until(top, (v) => Math.abs(v - before) < 3)) - before < 3 && before > high, `${high} → ${await top()}`);
  }),
  scene("modal-dialog", async (page, expect) => {
    const opener = page.getByRole("button", { name: /Clore l/ });
    await opener.click();
    const dialog = page.getByRole("dialog");
    expect("elle s'ouvre, le focus dedans", (await until(() => dialog.count(), Boolean)) === 1 && (await until(() => page.evaluate(() => !!document.activeElement.closest("dialog, [role=dialog]")), Boolean)));
    await press(page, "Escape");
    expect("Échap la ferme et rend le focus", (await until(() => dialog.count(), (n) => n === 0)) === 0 && (await until(() => focused(page), (t) => t.startsWith("Clore"))).startsWith("Clore"));
  }),
  scene("fluid-accordion", async (page, expect) => {
    const items = page.locator("details");
    await items.nth(1).locator("summary").focus();
    await press(page, "Enter");
    expect("ouvrir une question ferme l'autre", await until(() => items.evaluateAll((l) => !l[0].open && l[1].open), Boolean));
    await press(page, "Enter");
    expect("Entrée la referme", await until(() => items.evaluateAll((l) => l.every((one) => !one.open)), Boolean));
  }),
  scene("bento-grid", async (page, expect) => {
    for (const width of [900, 620, 340]) {
      await page.setViewportSize({ width, height: 900 });
      // Les cases et leurs écarts couvrent toute la grille : ni trou, ni case sur une autre.
      const missing = () =>
        page.getByRole("list").first().evaluate((el) => {
          const area = (box) => (box.width + 12) * (box.height + 12);
          const all = [...el.children].map((c) => c.getBoundingClientRect());
          return Math.abs(1 - all.reduce((n, c) => n + area(c), 0) / area(el.getBoundingClientRect()));
        });
      expect(`aucun trou à ${width} px`, (await until(missing, (n) => n < 0.005)) < 0.005, await missing());
    }
  }),
  scene("morphing-breadcrumb", async (page, expect) => {
    await page.getByRole("button", { name: "Devis", exact: true }).click();
    const crumbs = page.getByRole("navigation").getByRole("listitem");
    expect("descendre ajoute un niveau", (await until(() => crumbs.count(), (n) => n === 4)) === 4);
    await page.getByRole("button", { name: "Atelier", exact: true }).click();
    expect("remonter en retire", (await until(() => crumbs.count(), (n) => n === 1)) === 1);
  }),
  scene("split-view", async (page, expect) => {
    const bar = page.getByRole("separator");
    const before = Number(await bar.getAttribute("aria-valuenow"));
    await bar.focus();
    await press(page, "ArrowRight");
    const after = Number(await bar.getAttribute("aria-valuenow"));
    expect("les flèches déplacent la séparation", after > before, `${before} → ${after}`);
    await drag(page, bar, [-90, 0]);
    expect("la souris aussi", Number(await bar.getAttribute("aria-valuenow")) < after);
  }),
  scene("expanding-card", async (page, expect) => {
    const card = page.getByRole("button").first();
    await card.click();
    expect("elle s'ouvre en grand", await until(() => page.getByRole("dialog").isVisible().catch(() => false), Boolean));
    await press(page, "Escape");
    expect("Échap la rend à sa place", (await until(() => page.getByRole("dialog").count(), (n) => n === 0)) === 0);
  }),
  scene("picker-carousel", async (page, expect) => {
    await page.getByRole("radio", { name: "Pédagogue" }).focus();
    const text = () => page.locator("p").last().innerText();
    const before = await text();
    await press(page, "ArrowRight");
    expect("la flèche passe au ton suivant", await until(() => page.getByRole("radio", { name: "Direct" }).isChecked(), Boolean));
    expect("et sa description suit", (await until(text, (t) => t !== before)) !== before);
  }),
  scene("theme-switcher", async (page, expect) => {
    const slider = page.getByRole("slider", { name: "Arrondi" });
    await slider.focus();
    await press(page, "End");
    expect("l'arrondi se règle et se lit", (await slider.getAttribute("aria-valuetext")) === "20 px");
    await page.getByRole("radio", { name: "Clair" }).focus();
    await press(page, "Space");
    expect("la lumière change", await page.getByRole("radio", { name: "Clair" }).isChecked());
  }),
  scene("undo-bar", async (page, expect) => {
    const actions = page.getByRole("button", { name: "Archiver" });
    const items = page.getByRole("listitem");
    const all = await actions.count();
    await actions.first().click();
    const undo = page.getByRole("button", { name: /Annuler/ });
    expect("l'élément laisse sa place au retour en arrière", await until(() => undo.count(), Boolean));
    await undo.click();
    expect("Annuler le rend", (await until(() => actions.count(), (n) => n === all)) === all);
    await actions.first().click();
    await page.mouse.move(5, 5); // au survol, le délai attend : on s'éloigne
    expect("sans réponse, il part pour de bon", (await until(() => items.count(), (n) => n === all - 1, 6000)) === all - 1, await items.count());
  }, { query: "?duration=1500" }),
  scene("before-after", async (page, expect) => {
    const button = page.getByRole("button", { name: "Après", exact: true });
    await button.click();
    expect("une version à la fois", (await until(() => button.getAttribute("aria-pressed"), (v) => v === "true")) === "true");
    const limit = page.getByRole("slider");
    expect("la limite est au bord", (await until(() => limit.getAttribute("aria-valuenow"), (v) => v === "0")) === "0");
    await limit.focus();
    await press(page, "ArrowRight");
    expect("les flèches la déplacent", (await limit.getAttribute("aria-valuenow")) === "5");
  }),
  scene("media-lightbox", async (page, expect) => {
    const first = page.getByRole("button", { name: /^Agrandir/ }).first();
    await first.click();
    const dialog = page.getByRole("dialog");
    expect("l'image s'ouvre en grand", await until(() => dialog.isVisible().catch(() => false), Boolean));
    const seen = () => dialog.innerText();
    const before = await seen();
    await drag(page, dialog, [-60, 0], { steps: 3, hold: 400 });
    await page.waitForTimeout(700);
    expect("un geste vif, arrêté puis lâché, garde l'image", (await seen()) === before);
    await press(page, "ArrowRight");
    expect("flèche droite : l'image suivante", (await until(seen, (t) => t !== before)) !== before);
    await press(page, "Escape");
    expect("Échap ferme", (await until(() => dialog.count(), (n) => n === 0)) === 0);
  }),
  scene("scroll-story", async (page, expect) => {
    const last = page.getByRole("navigation", { name: "Moments" }).getByRole("button").last();
    await last.click();
    expect("un moment s'atteint au clavier", (await until(() => last.getAttribute("aria-current"), Boolean)) !== null);
  }),
  scene("pricing-switcher", async (page, expect) => {
    const price = () => page.getByRole("listitem").filter({ hasText: "Atelier" }).first().innerText();
    const before = await price();
    await page.getByRole("radio", { name: "Au mois" }).focus();
    await press(page, "Space");
    expect("les prix suivent la période", (await until(price, (t) => t !== before)) !== before);
  }),
  scene("quote-ticker", async (page, expect) => {
    const count = () => page.getByText(/^\d sur 3$/).innerText();
    const before = await count();
    await page.getByRole("button", { name: "Suivante" }).click();
    const after = await until(count, (t) => t !== before);
    expect("Suivante avance", after !== before, after);
    expect("les autres citations ne se lisent pas", (await page.locator("figure[inert]").count()) === 2);
  }),
  scene("number-stepper", async (page, expect) => {
    const field = page.getByRole("spinbutton", { name: "Voyageurs" });
    await field.focus();
    await press(page, "ArrowUp");
    expect("flèche haut : un de plus", (await field.inputValue()) === "3", await field.inputValue());
    for (let i = 0; i < 40; i++) await press(page, "ArrowUp");
    const most = Number(await field.getAttribute("aria-valuemax"));
    expect("il s'arrête au maximum", !most || Number(await field.inputValue()) === most, `${await field.inputValue()} sur ${most}`);
  }),
  scene("toggle-switch", async (page, expect) => {
    const first = page.getByRole("switch").first();
    await first.focus();
    await press(page, "Space");
    expect("Espace bascule", !(await first.isChecked()));
    expect("l'interrupteur coupé ne répond pas", await page.getByRole("switch").last().isDisabled());
  }),
  scene("hint-tooltip", async (page, expect) => {
    await page.getByRole("button", { name: "Centrer" }).focus();
    await press(page, "Tab", "Shift+Tab");
    expect("l'aide vient aussi au clavier", await until(() => page.getByRole("tooltip").first().isVisible().catch(() => false), Boolean));
    await press(page, "Escape");
    expect("Échap la retire", await until(() => page.getByRole("tooltip").first().isVisible().then((v) => !v, () => true), Boolean));
  }),
  scene("action-menu", async (page, expect) => {
    const opener = page.getByRole("button").first();
    await opener.focus();
    await press(page, "Enter");
    const items = page.getByRole("menuitem");
    expect("le menu s'ouvre, le focus dessus", (await until(() => items.count(), Boolean)) > 1 && (await until(() => page.evaluate(() => document.activeElement.getAttribute("role")), (role) => role === "menuitem")) === "menuitem");
    const first = await focused(page);
    await press(page, "ArrowDown");
    expect("les flèches parcourent", (await focused(page)) !== first);
    await press(page, "Escape");
    expect("Échap rend le focus au bouton", await until(() => opener.evaluate((e) => e === document.activeElement), Boolean));
  }),
  scene("combo-box", async (page, expect) => {
    const field = page.getByRole("combobox");
    await field.fill("mou");
    const options = page.getByRole("option");
    const some = await until(() => options.count(), Boolean);
    expect("la frappe réduit la liste", some > 0, some);
    await press(page, "ArrowDown", "Enter");
    expect("Entrée choisit et referme", (await field.inputValue()).toLowerCase().includes("mou") && (await until(() => field.getAttribute("aria-expanded"), (v) => v === "false")) === "false", await field.inputValue());
  }),
  scene("swipe-row", async (page, expect) => {
    const rows = page.getByRole("listitem");
    const all = await rows.count();
    const text = await rows.first().innerText();
    // Partie vite, la main s'arrête avant de lâcher : elle n'a plus d'élan, et la ligne revient.
    await drag(page, rows.first(), [100, 0], { steps: 2, hold: 400 });
    await page.waitForTimeout(700);
    expect("un geste vif, arrêté puis lâché, n'agit pas", (await rows.count()) === all && (await rows.first().innerText()) === text);
    await drag(page, rows.first(), [320, 0]);
    expect("glisser agit sur la ligne", await until(async () => (await rows.count()) < all || (await rows.first().innerText()) !== text, Boolean));
  }),
  scene("swipe-row", async (page, expect) => {
    const rows = page.getByRole("listitem");
    const text = await rows.first().innerText();
    await page.getByRole("button", { name: /^Retirer/ }).first().focus();
    await press(page, "Enter");
    expect("la même action existe au clavier", await until(async () => (await rows.first().innerText()) !== text, Boolean));
  }, { query: "?clavier=1" }),
  scene("reorder-list", async (page, expect) => {
    const order = () => page.getByRole("listitem").allInnerTexts();
    const before = (await order()).join("|");
    const handle = page.getByRole("button", { name: /^Déplacer/ }).first();
    await handle.focus();
    await press(page, "Space", "ArrowDown", "Space");
    let after = await until(async () => (await order()).join("|"), (t) => t !== before);
    if (after === before) {
      await press(page, "ArrowDown");
      after = await until(async () => (await order()).join("|"), (t) => t !== before);
    }
    expect("l'ordre change au clavier", after !== before);
    expect("et le nouvel ordre est annoncé", (await page.getByRole("status").innerText()).length > 0);
  }),
  scene("file-tree", async (page, expect) => {
    const items = page.getByRole("treeitem");
    const all = await items.count();
    await items.first().focus();
    await press(page, "ArrowLeft");
    expect("flèche gauche replie un dossier", (await until(() => items.count(), (n) => n < all)) < all);
    await press(page, "ArrowRight");
    expect("flèche droite le rouvre", (await until(() => items.count(), (n) => n === all)) === all);
  }),
  scene("skeleton-reveal", async (page, expect) => {
    const place = page.locator("article").first();
    const before = await place.boundingBox();
    await until(() => page.getByRole("status").innerText().then((t) => t.trim()), (t) => t === "", 6000);
    await page.waitForTimeout(700);
    const after = await place.boundingBox();
    expect("rien ne bouge quand le contenu arrive", Math.abs(after.y - before.y) < 1 && Math.abs(after.height - before.height) < 24, `${before.height} → ${after.height}`);
  }),
  scene("pixel-noise-dissolve", async (page, expect) => {
    const text = () => page.locator("article").first().innerText();
    const before = await text();
    await page.getByRole("button", { name: "Voir la version finale" }).click();
    expect("la seconde version prend la place", (await until(text, (t) => t !== before, 5000)) !== before);
  }),
  scene("model-stage", async (page, expect) => {
    const canvas = page.locator("canvas").first();
    await until(() => canvas.count(), Boolean, 8000);
    await page.waitForTimeout(1500);
    const shot = async () => (await canvas.screenshot()).toString("base64");
    const before = await shot();
    await page.getByRole("img").focus();
    await press(page, "ArrowRight", "ArrowRight", "ArrowRight");
    expect("les flèches tournent autour du modèle", (await until(shot, (s) => s !== before)) !== before);
  }),
]);

await report("gestes conformes");
