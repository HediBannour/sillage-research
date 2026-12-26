import assert from "node:assert/strict";
import { landed } from "../browser.mjs";

/** Un micro d'essai : la machine qui contrôle n'en a pas toujours un. */
const microphone = () => {
  navigator.mediaDevices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream;
};
/** Une voix pour le banc : sa force tremble vingt fois par seconde, puis se tait, comme des syllabes et des mots. */
const speech = () => {
  navigator.mediaDevices.getUserMedia = async () => {
    const audio = new AudioContext();
    const out = audio.createMediaStreamDestination();
    const [tone, force] = [audio.createOscillator(), audio.createGain()];
    Object.assign(tone, { type: "sawtooth" }).frequency.value = 180;
    for (let t = 0; t < 12; t += 0.05) force.gain.setValueAtTime(t % 1.6 > 1.2 ? 0 : 0.08 + 0.4 * ((t * 7.3) % 1), audio.currentTime + t);
    tone.connect(force).connect(out);
    tone.start();
    return out.stream;
  };
};
/** Ce qui tient le focus, pour vérifier qu'il n'est jamais rendu à la page. */
const focused = (page) => landed(page).then(() => page.evaluate(() => document.activeElement?.tagName));

export const cases = [
  // --- Accord ---
  ["Accord : un double clic n'approuve qu'une fois", "approve", async ({ page, wait, told }) => {
    await page.getByRole("button", { name: "Approuver", exact: true }).dblclick();
    await wait(1400);
    assert.deepEqual(await told(), ["approuvé"]);
  }],
  ["Accord : une action sans retour ne part pas sur une simple pression d'Entrée", "approve-hold", async ({ page, wait, told }) => {
    await page.getByRole("button", { name: "Maintenir pour approuver" }).focus();
    await page.keyboard.press("Enter");
    await wait(1600);
    assert.deepEqual(await told(), []);
  }],
  ["Accord : au clavier, deux appuis distincts l'approuvent", "approve-hold", async ({ page, wait, told }) => {
    await page.getByRole("button", { name: "Maintenir pour approuver" }).focus();
    await page.keyboard.press("Enter");
    await wait(900);
    await page.keyboard.press("Enter");
    await wait(300);
    assert.deepEqual(await told(), ["approuvé"]);
  }],
  ["Accord : tenir Entrée, avec ses répétitions, n'approuve rien", "approve-hold", async ({ page, wait, told }) => {
    await page.getByRole("button", { name: "Maintenir pour approuver" }).focus();
    for (let i = 0; i < 20; i++) {
      await page.keyboard.down("Enter");
      await wait(60);
    }
    await page.keyboard.up("Enter");
    assert.deepEqual(await told(), []);
  }],
  ["Accord : à la souris, l'appui tenu jusqu'au bout l'approuve, une fois", "approve-hold", async ({ page, wait, told, box }) => {
    const { x, y } = await box(page.getByRole("button", { name: "Maintenir pour approuver" }));
    await page.mouse.move(x + 20, y + 10);
    await page.mouse.down();
    await wait(1100);
    await page.mouse.up();
    await wait(300);
    assert.deepEqual(await told(), ["approuvé"]);
  }],
  ["Accord : deux doigts posés brièvement ne confirment rien", "approve-hold", async ({ page, wait, told, fingers, box }) => {
    const { x, y, width, height } = await box(page.getByRole("button", { name: "Maintenir pour approuver" }));
    const hand = await fingers();
    await hand.down([x + width / 3, y + height / 2]);
    await wait(40);
    await hand.down([x + width / 3, y + height / 2], [x + (width * 2) / 3, y + height / 2]);
    await wait(60);
    await hand.up();
    await wait(1800);
    assert.deepEqual(await told(), []);
  }, { hasTouch: true }],
  ["Accord : renoncer à refuser rend le focus à un bouton", "deny", async ({ page, wait }) => {
    await page.getByRole("button", { name: "Refuser" }).focus();
    await page.keyboard.press("Enter");
    await wait(200);
    await page.keyboard.press("Escape");
    await wait(250);
    assert.equal(await focused(page), "BUTTON");
  }],

  // --- Message ---
  ["Message : des modes reçus plus tard : celui qui s'affiche est celui qui part", "composer-late", async ({ page, wait, told }) => {
    await wait(500);
    const shown = (await page.locator("#scene").innerText()).includes("Lecture seule");
    await page.getByRole("textbox").fill("Bonjour");
    await page.keyboard.press("Enter");
    await wait(200);
    assert.equal(shown, true);
    assert.deepEqual(await told(), ["read"]);
  }],
  ["Message : le code garde ses retraits, même avec un @", "composer-code", async ({ page, wait, told }) => {
    const code = "@app.get('/')\ndef lire():\n    return 1";
    await page.getByRole("textbox").fill(code);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Envoyer" }).click();
    await wait(200);
    assert.deepEqual(await told(), [code]);
  }],
  ["Message : un envoi raté rend le texte et le dit", "composer-fails", async ({ page, wait, text }) => {
    await page.getByRole("textbox").fill("Relire le contrat");
    await page.keyboard.press("Enter");
    await wait(400);
    assert.equal(await page.getByRole("textbox").inputValue(), "Relire le contrat");
    assert.match(await text(), /n’est pas parti/);
  }],
  ["Voix : un double clic sur « Terminer » ne transcrit qu'une fois", "voice", async ({ page, wait, soon, told }) => {
    await page.getByRole("button", { name: "Parler" }).click();
    await wait(700);
    await page.getByRole("button", { name: "Terminer" }).evaluate((button) => {
      button.click();
      button.click();
    });
    await soon(async () => assert.equal(await page.getByRole("textbox").inputValue(), "bonjour"));
    await wait(700);
    assert.deepEqual(await told(), ["transcription"]);
  }, { init: microphone }],
  ["Voix : la force tremble, l'écran non : la bande glisse d'un trait et la lumière ne clignote pas", "voice", async ({ page, wait }) => {
    await page.getByRole("button", { name: "Parler" }).click();
    await wait(1500);
    const film = await page.evaluate(async () => {
      const drawn = [...document.querySelectorAll("#scene form *")];
      const belt = drawn.find((e) => e.style.transform && e.children.length);
      const lamp = drawn.find((e) => e.style.opacity);
      const frames = [];
      const props = new Set();
      const watch = new MutationObserver((list) => list.forEach((r) => (r.target === belt || r.target === lamp) && [...r.target.style].forEach((p) => props.add(p))));
      watch.observe(document.querySelector("#scene form"), { attributes: true, attributeFilter: ["style"], subtree: true });
      const until = performance.now() + 3000;
      while (performance.now() < until) {
        const at = await new Promise(requestAnimationFrame);
        frames.push([at / 1000, new DOMMatrix(belt.style.transform).e, Number(lamp.style.opacity)]);
      }
      return { frames, props: [...props].sort() };
    });
    assert.deepEqual(film.props, ["opacity", "transform"]);
    let [turns, sense, edge, high] = [0, 0, film.frames[0][2], 0];
    film.frames.slice(1).forEach(([at, x, light], i) => {
      const [was, from] = film.frames[i];
      const speed = (x - from) / Math.max(0.001, at - was);
      // Une image en retard rattrape son chemin d'un coup : c'est la vitesse qui compte, pas le pas.
      assert.ok(speed <= 0 && (at - was > 0.05 || speed > -140), `bande à ${speed.toFixed(0)} px/s`);
      high = Math.max(high, light);
      if (Math.abs(light - edge) < 0.1) return;
      const now = Math.sign(light - edge);
      if (sense && now !== sense) turns++;
      [sense, edge] = [now, light];
    });
    assert.ok(high > 0.2, `la voix se voit : lumière à ${high}`);
    // Trois éclairs par seconde, six changements de sens : la limite d'accessibilité (WCAG 2.3.1). On reste loin dessous.
    assert.ok(turns / 3 < 2, `${turns} changements de sens en trois secondes`);
  }, { init: speech }],
  ["Modèles : une liste vide le dit, sans planter", "models-none", async ({ text }) => assert.match(await text(), /Aucun modèle/)],

  // --- Plan, changements, trace ---
  ["Plan : reçu en deux fois, « Rétablir » ne le coupe pas", "plan-late", async ({ page, wait }) => {
    await wait(600);
    const restore = page.getByRole("button", { name: "Rétablir le plan proposé" });
    if (await restore.count()) await restore.click();
    await wait(400);
    assert.equal(await page.locator("[data-step]").count(), 3);
  }],
  ["Plan : renommer une étape au clavier garde le focus sur elle", "plan", async ({ page, wait }) => {
    await page.locator('[data-step="2"] button').first().focus();
    await page.keyboard.press("Enter");
    await wait(150);
    await page.keyboard.type("Lister les écarts");
    await page.keyboard.press("Enter");
    await wait(250);
    assert.match(await page.locator('[data-step="2"]').innerText(), /Lister les écarts/);
    assert.equal(await focused(page), "BUTTON");
  }],
  ["Changements : Ctrl+R recharge la page, il ne retire rien", "diff", async ({ page, wait, told }) => {
    await page.locator('[data-hunk="h1"]').focus();
    // Le navigateur d'essai ne recharge pas sur ce raccourci : seule compte la touche, que la pièce doit laisser passer.
    const kept = await page.locator('[data-hunk="h1"]').evaluate((hunk) => hunk.dispatchEvent(new KeyboardEvent("keydown", { key: "r", ctrlKey: true, bubbles: true, cancelable: true })));
    await wait(200);
    assert.equal(kept, true);
    assert.deepEqual(await told(), []);
  }],
  ["Changements : les numéros du second morceau tiennent compte du premier", "diff", async ({ page }) => assert.match(await page.locator('[data-hunk="h2"]').innerText(), /4[01]/)],
  ["Trace : une étape dont le parent manque reste visible", "trace-orphan", async ({ text }) => assert.match(await text(), /Étape orpheline/)],
  ["Réponse : une source citée trois fois a trois cartes distinctes, près de leur appel", "citation", async ({ page, wait, box }) => {
    const ids = await page.getByRole("tooltip", { includeHidden: true }).evaluateAll((all) => all.map((card) => card.id));
    assert.equal(ids.length, 3);
    assert.equal(new Set(ids).size, 3);
    const mark = page.locator(`[aria-describedby~="${ids[1]}"]`);
    await mark.hover();
    await wait(500);
    const [call, card] = [await box(mark), await box(page.locator(`[id="${ids[1]}"]`))];
    assert.ok(Math.abs(card.y + card.height - call.y) < 60 || Math.abs(card.y - call.y - call.height) < 60, `carte à ${card.y}, appel à ${call.y}`);
  }],
  ["Budget : la limite atteinte se dit, le dépassement prévu aussi", "budget", async ({ text }) => {
    const said = await text();
    assert.match(said, /Limite atteinte/);
    assert.match(said, /7 € prévus, au-delà de la limite/);
  }],

  // --- Rien à montrer ---
  ["Messages d'agents : aucun message, la pièce le dit", "inbox", async ({ text }) => assert.match(await text(), /Personne n’attend/)],
  ["Journal : aucune ligne, la pièce dit ce qu'elle attend", "log", async ({ text }) => assert.match(await text(), /En attente de la première ligne/)],
];
