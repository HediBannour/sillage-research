import assert from "node:assert/strict";
import { landed } from "../browser.mjs";

const button = (page, name) => page.getByRole("button", { name });
/** Ce qui a le focus : son nom, ou son texte. */
const focused = (page) => landed(page).then(() => page.evaluate(() => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "").trim()));
/** Le navigateur écrit l'image quand il a un moment : machine chargée, il peut prendre plusieurs secondes. */
const WRITTEN = 12000;
/** Le premier texte affiché pendant l'attente, noté par la page elle-même : lu d'ici, il aurait pu changer sur une machine chargée. */
const watchWait = async (page) => {
  await page.evaluate(() => {
    const scene = document.querySelector("#scene");
    new MutationObserver(() => {
      if (scene.querySelector("[aria-busy=true]")) window.__waiting ??= scene.innerText;
    }).observe(scene, { subtree: true, childList: true, attributes: true });
  });
  return () => page.evaluate(() => window.__waiting ?? "");
};
const middle = ({ x, y, width, height }) => [x + width / 2, y + height / 2];
/** Dans la page : fait de Chrome un navigateur qui, comme Safari, rend du PNG quand on lui demande du WebP. */
const noWebp = () => {
  const real = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function toBlob(done, type, quality) {
    return real.call(this, done, type === "image/webp" ? "image/png" : type, quality);
  };
};

export const cases = [
  // --- Question d'un agent ---
  ["Question : un chiffre répond, la suivante prend la place et le focus, et tout part une seule fois", "ask", async ({ page, told, soon, box, wait }) => {
    const before = await box("section");
    await page.getByText("Garder les vôtres").click();
    await page.keyboard.press("2");
    assert.equal(await page.getByRole("radio", { name: /Prendre les nouveaux/ }).isChecked(), true);
    await page.keyboard.press("Enter");
    // Le champ de la question, et lui seul : la page entière contient aussi ces mots.
    assert.match(await page.evaluate(() => document.activeElement?.closest("fieldset")?.textContent ?? ""), /Quoi reprendre/, "le focus n'a pas suivi");
    assert.equal((await box("section")).height, before.height, "la carte change de hauteur d'une question à l'autre");
    await page.keyboard.press("3");
    await page.keyboard.press("1");
    await button(page, "Envoyer").dblclick();
    await soon(async () => assert.match(await page.locator("section").innerText(), /Vous avez répondu/));
    await wait(120);
    assert.deepEqual(await told(), ['{"twins":{"picks":["replace"],"own":""},"columns":{"picks":["names","sizes"],"own":""}}']);
    assert.match(await focused(page), /Vous avez répondu/);
  }],
  ["Question : sans réponse, elle le dit et ne part pas ; le choix de l'agent n'est pas coché d'avance", "ask", async ({ page, text, told }) => {
    assert.equal(await page.getByRole("radio", { checked: true }).count(), 0);
    await button(page, "Continuer").click();
    assert.match(await text(), /Choisissez une réponse, ou écrivez la vôtre/);
    assert.match(await text(), /1 sur 2/);
    assert.deepEqual(await told(), []);
  }],
  ["Question : un chiffre tapé dans sa propre réponse s'écrit, il ne coche rien", "ask", async ({ page, told, soon }) => {
    const own = page.getByRole("textbox", { name: "Votre réponse" }).first();
    await own.click();
    await page.keyboard.type("2 sur 3 à garder");
    assert.equal(await own.inputValue(), "2 sur 3 à garder");
    assert.equal(await page.getByRole("radio", { name: "Autre réponse" }).first().isChecked(), true);
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.evaluate(() => document.activeElement?.closest("fieldset")?.textContent ?? ""), /Quoi reprendre/));
    await button(page, "Retour").click();
    // Changer d'avis garde le texte, mais ne l'envoie plus.
    await page.getByText("Garder les vôtres").click();
    assert.equal(await own.inputValue(), "2 sur 3 à garder");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await page.evaluate(() => document.activeElement?.closest("fieldset")?.textContent ?? ""), /Quoi reprendre/));
    await page.keyboard.press("2");
    await page.keyboard.press("Enter");
    await soon(async () => assert.equal((await told()).length, 1));
    assert.deepEqual(JSON.parse((await told())[0]), { twins: { picks: ["keep"], own: "" }, columns: { picks: ["photos"], own: "" } });
  }],
  ["Question : l'envoi échoue, les réponses restent et repartent", "ask-refused", async ({ page, text, told, soon }) => {
    await page.getByText("Prendre les nouveaux").click();
    await page.keyboard.press("Enter");
    await page.getByText("Photos").click();
    await button(page, "Envoyer").click();
    await soon(async () => assert.match(await text(), /n’est pas partie/));
    assert.equal(await page.getByRole("checkbox", { name: "Photos" }).isChecked(), true);
    await button(page, "Envoyer").click();
    await soon(async () => assert.match(await text(), /Vous avez répondu/));
    assert.equal((await told()).length, 2);
  }],
  ["Question : laisser l'agent choisir montre ce qu'il prendra", "ask", async ({ page, text, told, soon }) => {
    await button(page, "Laisser l’agent choisir").click();
    await soon(async () => assert.match(await text(), /Vous avez laissé Léo choisir.*Garder les vôtres/));
    assert.deepEqual(await told(), ["à lui"]);
  }],
  ["Question : la même carte reçoit une autre question, et repart de zéro", "ask-next", async ({ page, text, told, soon }) => {
    await page.getByText("Demander à chaque fois").click();
    await page.keyboard.press("Enter");
    await page.getByText("Poids").click();
    await button(page, "Envoyer").click();
    await soon(async () => assert.match(await text(), /Et quand/));
    assert.equal(await page.getByRole("radio", { checked: true }).count(), 0);
    await page.getByText("Demain").click();
    await button(page, "Envoyer").click();
    await soon(async () => assert.equal((await told()).length, 2, "la seconde réponse est restée bloquée"));
  }],

  // --- Mémoire ---
  ["Mémoire : « Oublié » ne se dit qu'une fois l'effacement confirmé, et la ligne revient à sa place", "memory", async ({ page, value, told, soon }) => {
    const row = page.getByRole("listitem").filter({ hasText: "Votre atelier" });
    const waiting = await watchWait(page);
    await row.getByRole("button", { name: "Oublier" }).click();
    assert.match(await waiting(), /Votre atelier/, "rien n'a été noté pendant l'attente");
    assert.doesNotMatch(await waiting(), /Oublié/, "dit avant d'être fait");
    await soon(async () => assert.match(await row.innerText(), /Oublié/));
    assert.equal(await focused(page), "Remettre", "le focus s'est perdu avec le bouton");
    // Une seconde ligne s'en va : chacune garde son rang.
    await page.getByRole("listitem").first().getByRole("button", { name: "Oublier" }).click();
    await soon(async () => assert.equal(await value(), "noon"));
    const order = await page.getByRole("listitem").allInnerTexts();
    assert.deepEqual(order.map((t) => t.split("\n")[0]), ["Vous tutoyez les clients.", "Vos devis partent avant midi.", "Votre atelier est à Lyon."]);
    await row.getByRole("button", { name: "Remettre" }).click();
    await soon(async () => assert.equal(await value(), "noon place"));
    assert.deepEqual(await told(), ["oublier place", "oublier tone", "remettre place"]);
  }],
  ["Mémoire : l'effacement échoue, la phrase est toujours là et c'est dit", "memory-refused", async ({ page, value, soon }) => {
    const row = page.getByRole("listitem").first();
    await row.getByRole("button", { name: "Oublier" }).click();
    await soon(async () => assert.match(await row.innerText(), /toujours retenu/));
    assert.equal(await row.locator(".line-through").count(), 0);
    assert.equal(await value(), "tone noon place");
    assert.equal(await focused(page), "Corriger");
  }],
  ["Mémoire : corriger garde l'accent, Échap rend la phrase, une phrase vidée n'efface rien", "memory", async ({ page, told, soon, text }) => {
    const row = page.getByRole("listitem").first();
    await row.getByRole("button", { name: "Corriger" }).click();
    await page.keyboard.type(" Même pressés.");
    await page.keyboard.press("Escape");
    assert.match(await text(), /Vous tutoyez les clients\. Dit/);
    await row.getByRole("button", { name: "Corriger" }).click();
    await page.getByLabel("La phrase retenue").fill("   ");
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), [], "une phrase vide est partie");
    await row.getByRole("button", { name: "Corriger" }).click();
    await page.keyboard.type(" Même pressés.");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /Même pressés\./));
    assert.deepEqual(await told(), ["corriger tone : Vous tutoyez les clients. Même pressés."]);
  }],
  ["Mémoire : une déduction confirmée cesse de demander", "memory", async ({ page, text, soon }) => {
    assert.match(await text(), /Déduit, jamais dit/);
    await button(page, "C’est juste").click();
    await soon(async () => assert.doesNotMatch(await text(), /Déduit, jamais dit/));
    assert.equal(await focused(page), "Corriger");
  }],
  ["Mémoire : en pause, elle ne le dit qu'une fois que c'est vrai", "memory", async ({ page, text, told, soon }) => {
    const learn = page.getByRole("switch", { name: "Retenir de nouvelles choses" });
    const waiting = await watchWait(page);
    await learn.dblclick();
    assert.equal(await learn.getAttribute("aria-checked"), "false", "l'interrupteur suit le doigt");
    assert.match(await waiting(), /Votre atelier/, "rien n'a été noté pendant l'attente");
    assert.doesNotMatch(await waiting(), /En pause/, "dit avant d'être fait");
    await soon(async () => assert.match(await text(), /En pause/));
    assert.deepEqual(await told(), ["pause"], "un double clic part deux fois");
  }],
  ["Mémoire : la pause refusée revient, et la liste le dit", "memory-refused", async ({ page, text, soon }) => {
    const learn = page.getByRole("switch", { name: "Retenir de nouvelles choses" });
    await learn.click();
    await soon(async () => assert.match(await text(), /Rien n’a changé/));
    assert.equal(await learn.getAttribute("aria-checked"), "true");
    assert.doesNotMatch(await text(), /En pause/);
  }],

  // --- Texte corrigé sur place ---
  ["Sur place : le curseur tombe sur la lettre visée, et rien ne bouge autour", "name", async ({ page, box }) => {
    const spot = await page.evaluate(() => {
      const text = document.querySelector("h2 button span").firstChild;
      const range = document.createRange();
      range.setStart(text, 13);
      range.setEnd(text, 14);
      const { left, top, height } = range.getBoundingClientRect();
      return [left + 1, top + height / 2];
    });
    const [under, height] = [(await box("#under")).y, (await box("h2")).height];
    await page.mouse.click(...spot);
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), "TEXTAREA");
    assert.equal(await page.evaluate(() => document.activeElement.selectionStart), 13);
    assert.equal((await box("#under")).y, under, "la page a bougé");
    assert.equal((await box("h2")).height, height);
  }],
  ["Sur place : un titre long se replie pareil, lu ou écrit", "name-long", async ({ page, box }) => {
    const under = (await box("#under")).y;
    assert.ok((await box("h2")).height > 70, "le titre devrait tenir sur plusieurs lignes");
    await page.getByRole("button", { name: /Modifier/ }).click();
    assert.equal((await box("#under")).y, under);
    const { hidden, shown } = await page.evaluate(() => ({ hidden: document.activeElement.scrollHeight, shown: document.activeElement.clientHeight }));
    assert.ok(hidden <= shown + 1, `une ligne est cachée : ${hidden} dans ${shown}`);
  }],
  ["Sur place : le crayon suit la dernière lettre, même sur la deuxième ligne", "name-long", async ({ page }) => {
    await page.locator("h2 button").hover();
    const { last, pencil } = await page.evaluate(() => {
      const text = document.querySelector("h2 button span").firstChild;
      const range = document.createRange();
      range.setStart(text, text.length - 1);
      range.setEnd(text, text.length);
      const place = (el) => (({ left, right, top, bottom }) => ({ left, right, top, bottom }))(el.getBoundingClientRect());
      return { last: place(range), pencil: place(document.querySelector("h2 button svg")) };
    });
    assert.ok(pencil.left >= last.right && pencil.left < last.right + 16, `le crayon commence à ${pencil.left}, la lettre finit à ${last.right}`);
    assert.ok(pencil.top >= last.top && pencil.bottom <= last.bottom, `le crayon va de ${pencil.top} à ${pencil.bottom}, la ligne de ${last.top} à ${last.bottom}`);
  }],
  ["Sur place : au clavier tout est pris, Entrée enregistre une fois et rend le focus", "name", async ({ page, value, told, soon, text }) => {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Collection de printemps");
    await page.keyboard.press("Enter");
    assert.match(await page.locator("h2").innerText(), /Collection de printemps/, "le texte doit s'afficher sans attendre");
    await soon(async () => assert.equal(await value(), "Collection de printemps"));
    await soon(async () => assert.match(await text(), /Enregistré/));
    assert.deepEqual(await told(), ["Collection de printemps"]);
    assert.match(await focused(page), /Modifier/);
  }],
  ["Sur place : Échap rend le texte, cliquer ailleurs l'enregistre, et un texte inchangé ne part pas", "name", async ({ page, value, told, soon }) => {
    await button(page, /Modifier/).click();
    await page.keyboard.type("xyz");
    await page.keyboard.press("Escape");
    assert.equal(await value(), "Collection de printemp");
    await soon(async () => assert.match(await focused(page), /Modifier/));
    await button(page, /Modifier/).click();
    await page.getByLabel("Ailleurs").click();
    assert.deepEqual(await told(), []);
    await button(page, /Modifier/).click();
    await page.keyboard.press("End");
    await page.keyboard.type("s");
    await page.getByLabel("Ailleurs").click();
    await soon(async () => assert.equal(await value(), "Collection de printemps"));
    assert.equal(await focused(page), "Ailleurs", "le focus a été repris");
  }],
  ["Sur place : refusé, le texte tapé revient ; mais pas le focus, si l'on écrit déjà ailleurs", "name-refused", async ({ page, value, soon, text }) => {
    await button(page, /Modifier/).click();
    await page.keyboard.press("Control+a");
    await page.keyboard.type("Automne");
    await page.getByLabel("Ailleurs").click();
    await page.keyboard.type("je suis là");
    await soon(async () => assert.match(await text(), /Non enregistré/));
    assert.equal(await page.getByLabel("Nom").inputValue(), "Automne");
    assert.equal(await value(), "Collection de printemp");
    await page.keyboard.type(" encore");
    assert.equal(await page.getByLabel("Ailleurs").inputValue(), "je suis là encore");
  }],
  ["Sur place : une valeur refusée par la règle garde le champ ouvert", "name-check", async ({ page, told, text }) => {
    await button(page, /Modifier/).click();
    await page.keyboard.press("Control+a");
    await page.keyboard.type("Collection de printemps et d'été");
    await page.keyboard.press("Enter");
    assert.match(await text(), /Trente lettres au plus/);
    assert.equal(await page.getByLabel("Nom").getAttribute("aria-invalid"), "true");
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Enter");
    assert.match(await text(), /Il faut au moins un mot/);
    assert.deepEqual(await told(), []);
  }],
  ["Sur place : sur une ligne, un texte collé perd ses retours ; sur plusieurs, Entrée en ajoute", "note", async ({ page, told, soon }) => {
    await button(page, /Modifier/).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await page.keyboard.press("Control+End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Prix lundi.");
    assert.deepEqual(await told(), [], "Entrée a enregistré");
    await page.keyboard.press("Control+Enter");
    await soon(async () => assert.deepEqual(await told(), ["Douze pièces.\nPhotos jeudi.\nPrix lundi."]));
  }],
  ["Sur place : un nom collé sur deux lignes n'en fait qu'une", "name", async ({ page, told, soon }) => {
    await button(page, /Modifier/).focus();
    await page.keyboard.press("Enter");
    await page.evaluate(() => document.execCommand("insertText", false, "Automne\n  hiver"));
    assert.equal(await page.getByLabel("Nom").inputValue(), "Automne hiver");
    await page.keyboard.press("Enter");
    await soon(async () => assert.deepEqual(await told(), ["Automne hiver"]));
  }],

  // --- Photo à cadrer ---
  ["Cadrer : sans rien toucher, le milieu de la photo, jamais agrandi", "crop", async ({ page, told, soon }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    assert.deepEqual(await told(), ["image/png 200,0 400x400 tour 0", "100x100 rouge bleu bleu bleu"]);
  }],
  ["Cadrer : la photo suit la main, et le cadre reste plein même si l'on tire trop loin", "crop", async ({ page, told, soon, box, wait }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    const stage = page.getByRole("application");
    const [x, y] = middle(await box(stage));
    const frame = (await box(stage)).width * 0.86;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + frame / 4, y, { steps: 5 });
    await page.mouse.up();
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    const left = Number((await told())[0].match(/(\d+),0/)[1]);
    assert.ok(Math.abs(left - 100) <= 2, `un quart de cadre fait 100 pixels de photo, pas ${200 - left}`);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + frame * 2, y + 200, { steps: 8 });
    await page.mouse.up();
    await wait(700);
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 4), WRITTEN);
    assert.deepEqual((await told()).slice(2), ["image/png 0,0 400x400 tour 0", "100x100 rouge rouge rouge rouge"]);
  }],
  ["Cadrer : un quart de tour met la gauche en haut, et la photo rendue tourne avec", "crop", async ({ page, told, soon }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await button(page, "Tourner d’un quart de tour").click();
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    // Tournée, la photo fait 400 sur 800 : son rouge est en haut, son bleu en bas.
    assert.deepEqual(await told(), ["image/png 0,200 400x400 tour 1", "100x100 bleu bleu rouge bleu"]);
  }],
  ["Cadrer : tout se fait au clavier, et la molette ne retient la page qu'une fois la photo touchée", "crop", async ({ page, told, soon, box, wait }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    const stage = page.getByRole("application");
    const [x, y] = middle(await box(stage));
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -200);
    await wait(100);
    assert.equal(await page.getByRole("slider").inputValue(), "0", "la molette a grossi la photo sans qu'on l'ait touchée");
    await stage.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await wait(600);
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    assert.match((await told())[0], /168,0 400x400/, "deux flèches font huit centièmes de cadre");
    await stage.focus();
    await page.keyboard.press("+");
    await wait(600);
    assert.notEqual(await page.getByRole("slider").inputValue(), "0");
    const before = Number(await page.getByRole("slider").inputValue());
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -200);
    await wait(100);
    assert.ok(Number(await page.getByRole("slider").inputValue()) > before, "la photo a le focus : la molette grossit");
  }],
  ["Cadrer : deux doigts grossissent autour de leur milieu", "crop", async ({ page, told, soon, box, fingers, wait }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    const [x, y] = middle(await box(page.getByRole("application")));
    const hand = await fingers();
    await hand.down([x - 40, y], [x + 40, y]);
    for (const spread of [50, 60, 70, 80]) await hand.move([x - spread, y], [x + spread, y]);
    await hand.up();
    await wait(600);
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    const [, left, top, width] = (await told())[0].match(/(\d+),(\d+) (\d+)x/).map(Number);
    assert.ok(Math.abs(width - 200) <= 4, `deux fois plus d'écart, deux fois plus gros : ${width}`);
    assert.ok(Math.abs(left - 300) <= 4 && Math.abs(top - 100) <= 4, `le milieu a bougé : ${left}, ${top}`);
  }, { hasTouch: true }],
  ["Cadrer : une photo trop petite est signalée avant l'envoi", "crop-small", async ({ text, soon }) => {
    await soon(async () => assert.match(await text(), /Il reste 400 pixels de large sur les 1 000 demandés/));
  }],
  ["Cadrer : un fichier choisi s'ouvre comme une adresse", "crop-file", async ({ page, told, soon }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told())[0], "image/png 200,0 400x400 tour 0"), WRITTEN);
  }],
  ["Cadrer : un envoi raté garde le cadrage et peut recommencer", "crop-refused", async ({ page, text, told, soon, wait }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await page.getByRole("application").focus();
    await page.keyboard.press("Shift+ArrowRight");
    await wait(500);
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.match(await text(), /Votre cadrage est toujours là/));
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 4), WRITTEN);
    const all = await told();
    assert.equal(all[0], all[2]);
    await soon(async () => assert.doesNotMatch(await text(), /toujours là/));
  }],
  ["Cadrer : une photo illisible le dit, et rien ne peut partir", "crop-broken", async ({ page, text, soon }) => {
    await soon(async () => assert.match(await text(), /ne s’ouvre pas/));
    assert.equal(await button(page, "Utiliser cette photo").isDisabled(), true);
  }],

  ["Cadrer : un navigateur sans WebP, comme Safari, rend un JPEG et non un PNG très lourd", "crop-webp", async ({ page, told, soon }) => {
    const finish = async () => {
      const before = (await told()).length;
      await button(page, "Utiliser cette photo").click();
      await soon(async () => assert.equal((await told()).length, before + 2), WRITTEN);
      return (await told())[before].split(" ")[0];
    };
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    assert.equal(await finish(), "image/webp");
    await page.evaluate(noWebp);
    assert.equal(await finish(), "image/jpeg");
  }],
  ["Cadrer : sans WebP, une photo qui a du transparent reste en PNG", "crop-webp-hole", async ({ page, told, soon }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await page.evaluate(noWebp);
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    assert.match((await told())[0], /^image\/png/);
  }],
  ["Cadrer : en JPEG, le transparent devient blanc et non noir", "crop-jpeg-hole", async ({ page, told, soon }) => {
    await soon(async () => assert.equal(await button(page, "Utiliser cette photo").isEnabled(), true));
    await button(page, "Utiliser cette photo").click();
    await soon(async () => assert.equal((await told()).length, 2), WRITTEN);
    assert.match((await told())[0], /^image\/jpeg/);
    assert.match((await told())[1], /^100x100 blanc bleu/);
  }],

  // --- Sélection au cadre ---
  ["Sélection : un cadre prend ce qu'il touche ; avec Contrôle il inverse, avec Majuscule il ajoute", "photos", async ({ page, value, box }) => {
    const option = (n) => page.getByRole("option").nth(n - 1);
    const stroke = async (from, to) => {
      const [a, b] = [await box(option(from)), await box(option(to))];
      await page.mouse.move(...middle(a));
      await page.mouse.down();
      await page.mouse.move(...middle(b), { steps: 6 });
      await page.mouse.up();
    };
    await stroke(1, 6);
    assert.equal(await value(), "1 2 5 6");
    await page.keyboard.down("Control");
    await stroke(6, 7);
    await page.keyboard.up("Control");
    assert.equal(await value(), "1 2 5 7");
    await page.keyboard.down("Shift");
    await stroke(12, 11);
    await page.keyboard.up("Shift");
    assert.equal(await value(), "1 2 5 7 11 12");
    await stroke(4, 4);
    assert.equal(await value(), "4", "un simple clic ne garde que celui-là");
  }],
  ["Sélection : Échap pendant le tracé rend la sélection d'avant", "photos", async ({ page, value, box }) => {
    await page.getByRole("option").nth(8).click();
    const [a, b] = [await box(page.getByRole("option").first()), await box(page.getByRole("option").nth(6))];
    await page.keyboard.down("Shift");
    await page.mouse.move(...middle(a));
    await page.mouse.down();
    await page.mouse.move(...middle(b), { steps: 4 });
    assert.equal(await value(), "1 2 3 5 6 7 9");
    await page.keyboard.press("Escape");
    assert.equal(await value(), "9");
    await page.mouse.move(b.x + 5, b.y + 5);
    await page.mouse.up();
    await page.keyboard.up("Shift");
    assert.equal(await value(), "9", "le tracé abandonné a continué");
  }],
  ["Sélection : flèches, Majuscule, Espace, tout prendre et tout lâcher, sans la souris", "photos", async ({ page, value }) => {
    await page.getByRole("option").first().focus();
    for (const key of ["Space", "ArrowRight", "ArrowDown", "Shift+ArrowDown"]) await page.keyboard.press(key);
    assert.equal(await value(), "6 7 8 9 10", "de la sixième à la dixième");
    assert.equal(await focused(page), "Aube 10");
    await page.keyboard.press("Space");
    assert.equal(await value(), "6 7 8 9");
    await page.keyboard.press("Control+a");
    assert.equal((await value()).split(" ").length, 12);
    await page.keyboard.press("Escape");
    assert.equal(await value(), "rien");
    await page.keyboard.type("br");
    assert.equal(await focused(page), "Brume 2");
    assert.equal(await page.locator('[role="option"][tabindex="0"]').count(), 1, "une seule étape de tabulation");
  }],
  ["Sélection : clic, Majuscule et Contrôle comme dans un dossier", "photos", async ({ page, value }) => {
    const option = (n) => page.getByRole("option").nth(n - 1);
    await option(3).click();
    await option(6).click({ modifiers: ["Shift"] });
    assert.equal(await value(), "3 4 5 6");
    await option(5).click({ modifiers: ["Control"] });
    assert.equal(await value(), "3 4 6");
    await option(9).click();
    assert.equal(await value(), "9");
    await button(page, "Tout prendre").count();
    await button(page, "Ne rien prendre").click();
    assert.equal(await value(), "rien");
  }],
  ["Sélection : au doigt, un appui prend ou lâche, un glissement ne prend rien", "photos", async ({ page, value, box, fingers }) => {
    const [a, b] = [middle(await box(page.getByRole("option").first())), middle(await box(page.getByRole("option").nth(1)))];
    await page.touchscreen.tap(...a);
    await page.touchscreen.tap(...b);
    assert.equal(await value(), "1 2");
    await page.touchscreen.tap(...a);
    assert.equal(await value(), "2");
    const hand = await fingers();
    await hand.down(a);
    for (const by of [20, 60, 100]) await hand.move([a[0] + by, a[1]]);
    await hand.up();
    assert.equal(await value(), "2", "un glissement de côté a pris une vignette");
  }, { hasTouch: true }],
  ["Sélection : près du bord, la page défile et le cadre continue", "photos-long", async ({ page, value, box, wait }) => {
    await page.mouse.move(...middle(await box(page.getByRole("option").first())));
    await page.mouse.down();
    await page.mouse.move(120, 700, { steps: 5 });
    await page.mouse.move(120, 795, { steps: 3 });
    await wait(900);
    await page.mouse.up();
    assert.ok(await page.evaluate(() => scrollY) > 100, "la page n'a pas défilé");
    const picks = (await value()).split(" ").map(Number);
    assert.ok(picks.length > 9 && picks[0] === 1 && picks.every((n) => n % 4 === 1), `première colonne seulement : ${picks}`);
  }],

  // --- Couleur ---
  ["Couleur : six chiffres suffisent, avec ou sans dièse ; trois attendent la fin", "color", async ({ page, value, text }) => {
    const field = page.getByRole("textbox", { name: "Liens" });
    await field.fill("1F5FD6");
    assert.equal(await value(), "#1f5fd6");
    await field.fill("#abc");
    assert.equal(await value(), "#1f5fd6", "trois chiffres sont peut-être le début de six");
    await page.keyboard.press("Enter");
    assert.equal(await value(), "#aabbcc");
    assert.equal(await field.inputValue(), "#aabbcc");
    await field.fill("#12345z");
    assert.match(await text(), /six chiffres/);
    assert.equal(await field.getAttribute("aria-invalid"), "true");
    assert.equal(await value(), "#aabbcc");
  }],
  ["Couleur : passer par le noir ne fait pas perdre la teinte", "color", async ({ page, value, box, soon }) => {
    const area = page.getByRole("slider", { name: /Saturation/ });
    const { x, y, width, height } = await box(area);
    await page.mouse.move(x + width * 0.8, y + height * 0.2);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.8, y + height + 30, { steps: 4 });
    await soon(async () => assert.equal(await value(), "#000000"));
    await page.mouse.move(x + width * 0.8, y + height * 0.2, { steps: 4 });
    await page.mouse.up();
    await soon(async () => assert.notEqual(await value(), "#000000"));
    const [r, g, b] = (await value()).match(/[0-9a-f]{2}/g).map((v) => parseInt(v, 16));
    assert.ok(r > g && g > b, `l'ocre est devenu ${await value()}`);
  }],
  ["Couleur : « Corriger » donne une nuance qui passe, et le bouton s'efface", "color", async ({ page, text, value }) => {
    assert.match(await text(), /Se lit mal sur la page/);
    await button(page, "Corriger").click();
    assert.match(await text(), /Se lit sur la page/);
    const [r, g, b] = (await value()).match(/[0-9a-f]{2}/g).map((v) => parseInt(v, 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const contrast = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
    assert.ok(contrast >= 4.5 && contrast < 5, `contraste ${contrast.toFixed(2)}`);
    assert.equal(await button(page, "Corriger").count(), 0);
  }],
  ["Couleur : aux flèches, et le nuancier fermé par Échap rend le focus", "color-float", async ({ page, value }) => {
    await button(page, /Ouvrir le nuancier/).click();
    const area = page.getByRole("slider", { name: /Saturation/ });
    await area.focus();
    const before = await value();
    await page.keyboard.press("ArrowDown");
    assert.notEqual(await value(), before);
    assert.match(await area.getAttribute("aria-valuetext"), /éclat 87/);
    await page.keyboard.press("Escape");
    assert.equal(await area.count(), 0);
    assert.match(await focused(page), /Ouvrir le nuancier/);
  }],
];
