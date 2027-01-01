import assert from "node:assert/strict";
import { landed } from "../browser.mjs";

const button = (page, name) => page.getByRole("button", { name });
/** Ce qui a le focus : son texte, ou son nom. */
const focused = (page) => landed(page).then(() => page.evaluate(() => (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "").trim()));
const inside = (page, selector) => landed(page).then(() => page.evaluate((s) => Boolean(document.activeElement?.closest(s)), selector));

export const cases = [
  // --- Avis sur une réponse ---
  ["Avis : il part au premier clic, la raison s'ajoute après, et le focus revient au pouce", "feedback", async ({ page, told, value, soon }) => {
    await button(page, "À revoir").click();
    assert.deepEqual(await told(), ["down"], "l'avis doit partir sans attendre la raison");
    await page.getByText("Incomplet").click();
    await page.getByLabel("Autre chose à ajouter").fill("  Il manque juin.  ");
    await button(page, "Envoyer").click();
    await soon(async () => assert.equal(await page.locator("form").count(), 0, "le panneau est resté"));
    assert.deepEqual(await told(), ["down", "down partial Il manque juin."]);
    assert.equal(await value(), "down");
    assert.equal(await focused(page), "À revoir");
  }],
  ["Avis : un second clic sur le même pouce le retire", "feedback", async ({ page, told, soon, value }) => {
    await button(page, "Utile").click();
    await soon(async () => assert.equal(await value(), "up"));
    await button(page, "Utile").click();
    await soon(async () => assert.equal(await value(), "aucun"));
    assert.deepEqual(await told(), ["up", "retiré"]);
    assert.equal(await button(page, "Utile").getAttribute("aria-pressed"), "false");
  }],
  ["Avis : refusé par le serveur, il s'efface, se dit, et ce qui est écrit reste", "feedback-refused", async ({ page, text, told, soon }) => {
    await button(page, "À revoir").click();
    await page.getByLabel("Autre chose à ajouter").fill("Faux depuis lundi.");
    await soon(async () => assert.match(await text(), /n’est pas parti/));
    assert.equal(await button(page, "À revoir").getAttribute("aria-pressed"), "false");
    assert.equal(await page.getByLabel("Autre chose à ajouter").inputValue(), "Faux depuis lundi.");
    await button(page, "Envoyer").click();
    await soon(async () => assert.match(await text(), /Merci/));
    assert.deepEqual(await told(), ["down", "down Faux depuis lundi."]);
  }],
  ["Avis : trois clics rapides ne se croisent pas, seul le dernier compte", "feedback-fast", async ({ page, told, value, soon, wait }) => {
    await button(page, "Utile").click();
    await button(page, "À revoir").click();
    await button(page, "Utile").click();
    assert.equal(await button(page, "Utile").getAttribute("aria-pressed"), "true", "l'écran suit le doigt");
    await wait(1500);
    await soon(async () => assert.equal(await value(), "up"));
    await wait(100);
    assert.deepEqual(await told(), ["up", "up"], "l'avis du milieu n'avait pas à partir");
  }],

  // --- Suggestions ---
  ["Suggestions : sans trou, elle part ; à trou, elle se pose et le trou est sélectionné", "ideas", async ({ page, told }) => {
    await button(page, "Qui n’a pas payé ?").click();
    assert.deepEqual(await told(), ["parti Qui n’a pas payé ?"]);
    await button(page, /Relancer un client/).click();
    assert.equal((await told()).length, 1, "une suggestion à trou est partie");
    await page.keyboard.type("Odile");
    assert.equal(await page.getByLabel("Message").inputValue(), "Prépare une relance pour Odile, sans l’envoyer.");
  }],
  ["Suggestions : « Autres idées » fait le tour, garde le focus, et le dit", "ideas", async ({ page, text }) => {
    await button(page, "Autres idées").focus();
    await page.keyboard.press("Enter");
    assert.match(await text(), /Comparer ce mois à un autre/);
    assert.doesNotMatch(await text(), /Qui n’a pas payé/);
    assert.equal(await page.getByRole("status").innerText(), "2 autres idées");
    assert.equal(await focused(page), "Autres idées");
    await page.keyboard.press("Enter");
    assert.match(await text(), /Qui n’a pas payé/);
  }],
  ["Suggestions : pendant une réponse, elles se lisent mais ne partent pas", "ideas-busy", async ({ page, told }) => {
    assert.equal(await button(page, "Qui n’a pas payé ?").isDisabled(), true);
    await button(page, "Qui n’a pas payé ?").click({ force: true });
    assert.deepEqual(await told(), []);
  }],

  // --- Outils branchés ---
  ["Outils : on branche en lecture, écrire se demande à part", "tools", async ({ page, told, text, soon }) => {
    const line = page.locator("li", { hasText: "Agenda" });
    await line.getByRole("button", { name: "Brancher" }).click();
    await soon(async () => assert.equal(await line.getByRole("radio", { name: "Lire", exact: true }).isChecked(), true));
    assert.equal(await inside(page, "li"), true, "le focus est parti avec le bouton");
    await line.getByText("Lire et écrire").click();
    assert.match(await text(), /créer et modifier dans Agenda/);
    assert.equal(await focused(page), "Rester en lecture", "le focus doit aller à la réponse sans conséquence");
    await page.keyboard.press("Escape");
    assert.equal(await line.getByRole("radio", { name: "Lire", exact: true }).isChecked(), true);
    assert.deepEqual(await told(), ["brancher calendar"]);
    await line.getByText("Lire et écrire").click();
    await button(page, "Autoriser").click();
    await soon(async () => assert.equal(await line.getByRole("radio", { name: "Lire et écrire" }).isChecked(), true));
    // Rendre un droit ne se confirme pas.
    await line.getByText("Lire", { exact: true }).click();
    await soon(async () => assert.deepEqual(await told(), ["brancher calendar", "write calendar", "read calendar"]));
  }],
  ["Outils : débrancher dit ce qui s'arrête, et « Garder » ne touche à rien", "tools", async ({ page, told, text, soon }) => {
    const line = page.locator("li", { hasText: "Messagerie" });
    await line.getByRole("button", { name: "Débrancher" }).click();
    assert.match(await text(), /Tri et Relances s’arrêteront\./);
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), [], "Entrée a débranché");
    assert.equal(await inside(page, "li"), true);
    await line.getByRole("button", { name: "Débrancher" }).click();
    await line.getByRole("group").getByRole("button", { name: "Débrancher" }).click();
    await soon(async () => assert.equal(await line.getByRole("button", { name: "Brancher" }).count(), 1));
    assert.deepEqual(await told(), ["débrancher mail"]);
  }],
  ["Outils : un service muet ne change rien, et cela se lit", "tools-down", async ({ page, text, soon }) => {
    const line = page.locator("li", { hasText: "Comptabilité" });
    await line.getByRole("button", { name: "Rebrancher" }).click();
    await soon(async () => assert.match(await text(), /Rien n’a changé/));
    assert.match(await text(), /1 branché, 1 à rebrancher/);
    assert.equal(await line.getByRole("button", { name: "Rebrancher" }).isEnabled(), true);
  }],

  // --- Entrée ---
  ["Entrée : une adresse incomplète se dit sans rien envoyer", "door", async ({ page, told, text }) => {
    await page.getByLabel("Adresse mail").fill("lea@musee");
    await page.keyboard.press("Enter");
    assert.match(await text(), /Il manque une partie/);
    assert.deepEqual(await told(), []);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "email");
  }],
  ["Entrée : un code collé avec sa phrase part tout seul", "door", async ({ page, told, soon }) => {
    await page.getByLabel("Adresse mail").fill(" lea@musee.example ");
    await page.keyboard.press("Enter");
    const code = page.getByLabel("Code à 6 chiffres");
    await soon(async () => assert.equal(await code.evaluate((el) => el === document.activeElement), true, "le focus ne suit pas l'étape"));
    await page.keyboard.insertText("Votre code : 482 913.");
    await soon(async () => assert.deepEqual(await told(), ["mail lea@musee.example", "code 482913 lea@musee.example"]));
  }],
  ["Entrée : refusé, le code est sélectionné et se retape par-dessus", "door", async ({ page, told, text, soon }) => {
    await page.getByLabel("Adresse mail").fill("lea@musee.example");
    await page.keyboard.press("Enter");
    const code = page.getByLabel("Code à 6 chiffres");
    await code.pressSequentially("111111");
    await soon(async () => assert.match(await text(), /Mauvais code/));
    await soon(async () => assert.equal(await code.evaluate((el) => el.selectionEnd - el.selectionStart), 6));
    await page.keyboard.type("482913");
    await soon(async () => assert.equal((await told()).at(-1), "code 482913 lea@musee.example"));
    assert.equal((await told()).length, 3, "un code incomplet est parti");
    assert.doesNotMatch(await text(), /Mauvais code/);
  }],
  ["Entrée : on peut changer d'adresse, et redemander un code après l'attente", "door", async ({ page, told, text, soon }) => {
    await page.getByLabel("Adresse mail").fill("lea@musee.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /Renvoyer dans 1 s/));
    await button(page, /Renvoyer dans/).evaluate((el) => el.click());
    assert.equal((await told()).length, 1, "un second code est parti avant l'heure");
    await button(page, "Renvoyer un code").click();
    await soon(async () => assert.match(await text(), /L’ancien ne marche plus/));
    assert.equal((await told()).length, 2);
    await button(page, "Changer d’adresse").click();
    assert.equal(await page.getByLabel("Adresse mail").inputValue(), "lea@musee.example");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "email");
  }],
  ["Entrée : une panne se dit, l'adresse reste, et l'étape ne change pas", "door-down", async ({ page, text, soon }) => {
    await page.getByLabel("Adresse mail").fill("lea@musee.example");
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /pas pu joindre le serveur/));
    assert.equal(await page.getByLabel("Adresse mail").inputValue(), "lea@musee.example");
    assert.equal(await button(page, "Recevoir un code").isEnabled(), true);
  }],

  // --- Bandeau ---
  ["Bandeau : le plus grave devant ; un incident passe devant celui qu'on lisait, puis le rend en s'en allant", "notices", async ({ page, text }) => {
    assert.match(await text(), /Essai bientôt fini/);
    await button(page, "1 sur 2, message suivant").click();
    assert.match(await text(), /Coupure dimanche/);
    await page.locator("#incident").click();
    assert.match(await page.getByRole("alert").innerText(), /Carte refusée/);
    assert.equal(await button(page, "Fermer ce message").count(), 0, "un incident en cours ne se ferme pas");
    await page.locator("#fixed").click();
    assert.match(await text(), /Coupure dimanche/);
    assert.equal((await page.getByRole("alert").innerText()).trim(), "");
  }],
  ["Bandeau : fermé au clavier jusqu'au dernier, la tabulation repart de sa place", "notices", async ({ page, told }) => {
    await button(page, "Fermer ce message").focus();
    await page.keyboard.press("Enter");
    assert.equal(await focused(page), "Fermer ce message");
    await page.keyboard.press("Enter");
    assert.deepEqual(await told(), ["fermé warn", "fermé info"]);
    await page.waitForTimeout(80);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "incident", "le focus était reparti en haut de la page");
  }],
  ["Bandeau : la zone annoncée existe avant le premier message", "notices-late", async ({ page }) => {
    const zone = page.getByRole("alert");
    assert.equal(await zone.count(), 1);
    const same = await zone.evaluateHandle((el) => el);
    await page.locator("#incident").click();
    assert.match(await zone.innerText(), /Incident\s*:\s*Carte refusée/);
    assert.equal(await zone.evaluate((el, old) => el === old, same), true, "la zone a été recréée : elle ne serait pas lue");
  }],

  // --- Page vide ---
  ["Vide : le filtre qui rend le plus de lignes passe devant, et dit combien", "empty-filters", async ({ page, told }) => {
    const names = await page.getByRole("list", { name: "Enlever un filtre" }).getByRole("button").evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
    assert.deepEqual(names, ["En retard, 12 résultats sans lui", "Juin, 1 résultat sans lui", "Garage Morel, toujours rien sans lui"]);
    await button(page, /^En retard/).click();
    await button(page, "Tout effacer").click();
    assert.deepEqual(await told(), ["enlever late", "tout"]);
  }],
  ["Vide : la demande envoyée prend la place du bouton, une seule fois, sans perdre le focus", "empty-ask", async ({ page, text, soon }) => {
    await button(page, "Demander l’accès").focus();
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /Demande envoyée à Nora/));
    assert.equal(await focused(page), "Demande envoyée à Nora");
    await page.keyboard.press("Enter");
    assert.match(await text(), /Demande envoyée à Nora/);
  }],
  ["Vide : un nouvel échec se dit et laisse réessayer ; le constat est annoncé tout de suite", "empty-refused", async ({ page, text, soon }) => {
    await soon(async () => assert.equal(await page.getByRole("alert").innerText(), "Rien ne s’est chargé"));
    await button(page, "Réessayer").click();
    await soon(async () => assert.match(await text(), /Ça n’a pas marché/));
    assert.equal(await button(page, "Réessayer").getAttribute("aria-disabled"), null);
  }],

  // --- Premiers pas ---
  ["Premiers pas : l'étape faite se coche, la suivante s'ouvre, et le focus la suit jusqu'à la fin", "steps", async ({ page, text, told, soon }) => {
    const row = (name) => page.getByRole("button", { name, exact: false }).and(page.locator("[data-step]"));
    assert.equal(await row("Payer").getAttribute("aria-expanded"), "true");
    await button(page, "Brancher").focus();
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await focused(page), /^Inviter/));
    assert.match(await text(), /2 sur 4/);
    assert.equal(await row("Payer").getAttribute("aria-expanded"), "false");
    await button(page, "Envoyer l’invitation").click();
    await button(page, "Ouvrir maintenant").focus();
    await page.keyboard.press("Enter");
    await soon(async () => assert.match(await text(), /Tout est prêt\. Et maintenant, vendez\./));
    assert.equal(await inside(page, "[data-end]"), true, "le focus s'est perdu à la dernière étape");
    await button(page, "Ranger cette liste").click();
    assert.deepEqual(await told(), ["rangé"]);
  }],
  ["Premiers pas : une étape faite par un collègue ne referme pas ce qu'on lit", "steps", async ({ page, text }) => {
    const open = page.locator('[data-step="open"]');
    await open.click();
    await page.locator("#colleague").click();
    assert.match(await text(), /2 sur 4/);
    assert.equal(await open.getAttribute("aria-expanded"), "true");
  }],
  ["Premiers pas : passée, une étape sort du total ; reprise, elle y revient", "steps", async ({ page, text, soon }) => {
    const team = page.locator('[data-step="team"]');
    await team.click();
    await button(page, "Passer cette étape").click();
    assert.match(await text(), /1 sur 3/);
    await soon(async () => assert.equal(await inside(page, "[data-step]"), true, "le focus s'est perdu avec l'étape passée"));
    await team.click();
    await button(page, "Reprendre cette étape").click();
    assert.match(await text(), /1 sur 4/);
  }],

  // --- Cookies ---
  ["Cookies : rien de coché, et refuser vaut accepter : même taille, même poids, même niveau", "cookies", async ({ page, told }) => {
    assert.deepEqual(await page.getByRole("switch").evaluateAll((all) => all.map((one) => one.checked)), [false, false]);
    const look = (name) =>
      button(page, name).evaluate((el) => {
        const { width, height, top } = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return [Math.round(width), Math.round(height), Math.round(top), s.color, s.backgroundColor, s.borderColor, s.fontSize, s.fontWeight];
      });
    assert.deepEqual(await look("Tout refuser"), await look("Tout accepter"));
    await button(page, "Tout refuser").click();
    assert.deepEqual(await told(), ["rien sur audience+ads daté"]);
    assert.equal(await page.getByRole("switch").count(), 0);
  }],
  ["Cookies : au premier passage, il ne prend pas le focus et Échap ne décide de rien", "cookies", async ({ page, told }) => {
    assert.equal(await page.evaluate(() => document.activeElement === document.body), true);
    await page.getByRole("switch", { name: "Visites" }).focus();
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("switch").count(), 2);
    assert.deepEqual(await told(), []);
    await page.keyboard.press("Space");
    assert.equal(await button(page, "Tout accepter").count(), 0);
    await button(page, "Garder ce choix").click();
    assert.deepEqual(await told(), ["audience sur audience+ads daté"]);
  }],
  ["Cookies : rouvert, il montre le choix fait, prend le focus et le rend", "cookies-again", async ({ page, told }) => {
    await page.locator("#manage").focus();
    await page.keyboard.press("Enter");
    assert.equal(await focused(page), "Ce que vous acceptez, ou pas");
    assert.equal(await page.getByRole("switch", { name: "Visites" }).isChecked(), true);
    await page.getByRole("switch", { name: "Annonces" }).click();
    await page.keyboard.press("Escape");
    assert.deepEqual(await told(), [], "Échap a enregistré quelque chose");
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "manage");
    await page.keyboard.press("Enter");
    assert.equal(await page.getByRole("switch", { name: "Annonces" }).isChecked(), false, "un essai abandonné a été gardé");
  }],
];
