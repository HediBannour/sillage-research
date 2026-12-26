import assert from "node:assert/strict";
import { landed } from "../browser.mjs";

/** Les kits branchés sur un serveur qui refuse une fois chaque demande. Scènes dans apps/showcase/cases/kits.tsx. */
const wide = { viewport: { width: 1280, height: 860 } };
/** Dans la page : l'attente du moteur ne dure qu'un instant, et une machine chargée la verrait trop tard. */
const connecting = () => new MutationObserver(() => { if (document.body?.textContent.includes("Connexion au moteur…")) window.connecting = true; }).observe(document, { subtree: true, childList: true });
const seen = (page, text) => page.getByText(text).first().waitFor({ state: "visible" });
const focused = (page) => landed(page).then(() => page.evaluate(() => document.activeElement?.tagName));

export const cases = [
  ["Kit régie : il attend le moteur, ouvre ce qui presse, et un accord refusé peut être redonné", "kit-regie", async ({ page, told }) => {
    await seen(page, "Virer 1 200 €");
    assert.equal(await page.evaluate(() => window.connecting), true, "l'attente du moteur ne se dit pas");
    const yes = page.getByRole("button", { name: "Approuver", exact: true });
    await yes.click();
    await seen(page, /La réponse n’est pas partie/);
    await yes.click();
    await page.getByRole("button", { name: "Arrêter" }).waitFor();
    assert.deepEqual(await told(), ["resume", "resume"]);
    assert.notEqual(await focused(page), "BODY", "le clavier ne repart pas d'en haut");
  }, { ...wide, init: connecting }],
  ["Kit régie : un refus du moteur s'affiche avec ses mots, et la demande se refait", "kit-regie", async ({ page }) => {
    await page.getByRole("button", { name: "Refuser" }).click();
    await page.getByRole("button", { name: "Refuser et transmettre" }).click();
    await seen(page, "Rien n’a été payé.");
    await page.getByRole("button", { name: "Nouvelle tâche" }).click();
    await page.locator("textarea").fill("Relever le courrier");
    await page.keyboard.press("Enter");
    // Le premier envoi échoue : le texte revient dans le champ.
    await page.waitForFunction(() => document.querySelector("textarea")?.value === "Relever le courrier");
    await page.locator("textarea").press("Enter");
    await page.getByRole("heading", { name: "Relever le courrier" }).waitFor();
    await page.getByRole("button", { name: "Arrêter" }).click();
    await page.getByRole("alert").getByText("Trop tard, le virement est parti").waitFor();
    await page.getByRole("button", { name: "Arrêter" }).click();
    await seen(page, "Arrêté.");
  }, wide],

  ["Kit établi : deux échecs d'envoi se disent, rien n'est perdu, et tout part à la fin", "kit-etabli", async ({ page, told, soon }) => {
    await page.locator("textarea").first().click();
    await page.keyboard.press("End");
    // Deux frappes collées : tapées une à une sur une machine chargée, elles dépasseraient d'elles-mêmes l'attente avant l'envoi.
    await page.keyboard.insertText(" com");
    await page.keyboard.insertText("plet");
    await seen(page, "Pas enregistré");
    await page.getByRole("button", { name: "Réessayer" }).click();
    await soon(async () => assert.equal((await told()).length, 3), 9000);
    await seen(page, "Enregistré à l’instant");
    assert.deepEqual(await told(), ["1 write Pain complet", "2 write Pain complet", "3 write Pain complet"], "une ligne, un seul changement");
  }, wide],
  ["Kit établi : les changements des autres arrivent, sans repartir au serveur", "kit-etabli", async ({ page, told, wait }) => {
    await seen(page, "Zoé a fait les courses");
    const task = page.getByRole("article").getByRole("checkbox", { name: "Lait entier" });
    assert.equal(await task.isChecked(), true);
    await wait(900);
    assert.deepEqual(await told(), []);
  }, wide],
  ["Kit établi : au téléphone, le chemin et le menu ne se recouvrent pas", "kit-etabli", async ({ page, box }) => {
    const path = await box(page.getByRole("navigation"));
    const menu = await box(page.getByRole("button", { name: /Actions/ }));
    assert.ok(path.x + path.width <= menu.x + 1, `${path.x + path.width} puis ${menu.x}`);
    assert.ok(path.width > 150, `${path.width} px pour le chemin`);
  }, { viewport: { width: 390, height: 800 } }],

  ["Kit relais : une clé refusée le dit, la suivante va dans la documentation, et la couper l'en retire", "kit-relais", async ({ page, told }) => {
    await page.getByRole("button", { name: "Créer une clé" }).click();
    await page.getByPlaceholder("Boutique").fill("Caisse");
    await page.getByRole("button", { name: "Créer la clé" }).click();
    await page.getByRole("alert").getByText("Quota de clés atteint").waitFor();
    await page.getByRole("button", { name: "Créer la clé" }).click();
    await seen(page, "Copiez votre clé maintenant");
    await page.getByRole("button", { name: "Fermer sans copier" }).click();
    await page.getByRole("button", { name: "Documentation" }).click();
    const example = page.getByRole("region", { name: "Exemple d’appel" });
    assert.match(await example.innerText(), /relais_test_secretwxyz/);
    await page.getByRole("button", { name: "Clés" }).click();
    await page.getByRole("button", { name: "Révoquer" }).click();
    await page.getByRole("button", { name: "Révoquer la clé" }).click();
    await page.getByRole("alert").getByText("Révocation refusée").waitFor();
    await page.getByRole("button", { name: "Révoquer la clé" }).click();
    await seen(page, "Votre premier appel est à deux minutes");
    await page.getByRole("button", { name: "Documentation" }).click();
    assert.match(await example.innerText(), /VOTRE_CLE/, "une clé coupée ne se propose plus");
    assert.deepEqual(await told(), ["createKey", "createKey", "revokeKey", "revokeKey"]);
  }, wide],
  ["Kit relais : un appel reçu compte dans l'usage du mois, et une offre refusée ne change rien", "kit-relais", async ({ page, text }) => {
    await page.getByRole("button", { name: "Journal" }).click();
    await seen(page, /tracking\/1/);
    await page.getByRole("button", { name: "Usage et facture" }).click();
    await seen(page, /2\s001/);
    assert.match(await text(), /février/);
    assert.match(await text(), /jusqu’au 1er mars/);
    await page.getByRole("button", { name: "Passer à Atelier" }).first().click();
    await page.getByRole("alert").getByText("Carte expirée").waitFor();
    assert.match(await text(), /Forfait Essai/);
    await page.getByRole("button", { name: "Passer à Atelier" }).first().click();
    await seen(page, "Forfait Atelier");
  }, wide],

  ["Kit cadence : votre source répond aux filtres, et l'export porte chaque indicateur", "kit-cadence", async ({ page, told }) => {
    await seen(page, "Ma période");
    await page.getByRole("button", { name: "Annuel" }).click();
    await page.waitForFunction(() => window.told.at(-1) === "load 90 year");
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exporter la période" }).click();
    const stream = await (await file).createReadStream();
    let csv = "";
    for await (const part of stream) csv += part;
    assert.equal(csv.split("\r\n")[0].slice(1), "À partir du;Revenu encaissé;Nouveaux abonnés;Essais convertis;Résiliations");
    assert.equal(csv.split("\r\n")[1], "1 janv.;11,11;3;12;1", "virgule décimale");
    assert.ok((await told()).length >= 2);
  }, wide],

  ["Kit réglages : un rôle refusé ne change rien à l'écran, dit pourquoi, et se redemande", "kit-reglages", async ({ page, told, soon }) => {
    await page.getByRole("link", { name: "Membres" }).click();
    const role = page.getByLabel("Rôle\u00a0: Cléo Petit");
    await role.focus();
    await role.selectOption("viewer");
    assert.equal(await role.inputValue(), "editor", "rien ne change avant la réponse");
    const go = page.getByRole("button", { name: "Changer le rôle" });
    await go.click();
    await page.getByRole("dialog").getByText("Serveur occupé").waitFor();
    assert.equal(await role.inputValue(), "editor");
    await go.click();
    await soon(async () => assert.equal(await role.inputValue(), "viewer"));
    assert.deepEqual(await told(), ["role cleo viewer", "role cleo viewer"]);
    await soon(async () => assert.equal(await focused(page), "SELECT", "le clavier revient au rôle"));
  }, wide],
  ["Kit réglages : retirer quelqu'un donne ses pages à qui l'on veut, et le clavier reste dans la liste", "kit-reglages", async ({ page, told, soon }) => {
    await page.getByRole("link", { name: "Membres" }).click();
    await page.getByRole("button", { name: "Retirer Cléo Petit" }).click();
    await page.getByLabel("Qui reprend sa page\u00a0?").selectOption("bo");
    const go = page.getByRole("dialog").getByRole("button", { name: "Retirer Cléo" });
    await go.click();
    await page.getByRole("dialog").getByText("Serveur occupé").waitFor();
    await go.click();
    await page.getByText("cleo@quai.example").waitFor({ state: "detached" });
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.id), "people/list"));
    assert.deepEqual(await told(), ["remove cleo bo", "remove cleo bo"]);
  }, wide],
  ["Kit réglages : une adresse tapée sans Entrée part quand même, et un bouton pressé trop tôt dit ce qui manque", "kit-reglages", async ({ page, told }) => {
    await page.getByRole("link", { name: "Membres" }).click();
    await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
    await seen(page, "Il manque une adresse.");
    assert.equal(await focused(page), "INPUT");
    await page.keyboard.type("dan@quai.example");
    // Seize jours sur trente et un : 8 € × 16 / 31.
    await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
    await seen(page, "Serveur occupé");
    await seen(page, /dont 4,13\s€ d’ici à la prochaine facture/);
    await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
    await seen(page, "Invitation envoyée à dan@quai.example.");
    assert.deepEqual(await told(), ["invite dan@quai.example editor", "invite dan@quai.example editor"]);
  }, wide],
  ["Kit réglages : deux alertes changées coup sur coup partent toutes les deux", "kit-reglages", async ({ page, told, soon }) => {
    await page.getByRole("link", { name: "Alertes" }).click();
    const [mail, app] = [page.getByLabel("On vous cite, mail"), page.getByLabel("On vous cite, application")];
    await mail.click();
    await app.click();
    await seen(page, "Serveur occupé");
    await soon(async () => assert.deepEqual([await mail.isChecked(), await app.isChecked()], [false, true], "refusées, elles reviennent"));
    await mail.click();
    await app.click();
    await soon(async () => assert.equal((await told()).length, 4));
    await soon(async () => assert.deepEqual([await mail.isChecked(), await app.isChecked()], [true, false]));
  }, wide],
  ["Kit réglages : l'espace transmis, l'écran le dit et ses commandes s'en vont", "kit-reglages", async ({ page, told, soon }) => {
    await page.getByRole("link", { name: "Quitter" }).click();
    await page.getByRole("button", { name: "Transmettre" }).click();
    const go = page.getByRole("dialog").getByRole("button", { name: "Transmettre" });
    await go.click();
    await page.getByRole("dialog").getByText("Serveur occupé").waitFor();
    await go.click();
    await seen(page, "Bo est propriétaire de l’espace. Ana, vous en avez l’administration.");
    assert.equal(await page.getByLabel("Nom de l’espace à fermer").count(), 0);
    await soon(async () => assert.notEqual(await focused(page), "BODY"));
    await page.getByRole("link", { name: "Offre et factures" }).click();
    await seen(page, "Les factures sont réservées");
    assert.deepEqual(await told(), ["role bo owner", "role bo owner"]);
  }, wide],
  ["Kit réglages : fermer demande le nom, donne une date, et un bouton l'annule", "kit-reglages", async ({ page, told, soon }) => {
    await page.getByRole("link", { name: "Quitter" }).click();
    const end = page.getByRole("region", { name: "Fermer l’espace" });
    await page.getByLabel("Nom de l’espace à fermer").fill("Quai 5");
    await end.getByRole("button").click();
    await seen(page, /Ce n’est pas le nom de l’espace/);
    await page.getByLabel("Nom de l’espace à fermer").fill("quai 4");
    await end.getByRole("button").click();
    const go = page.getByRole("dialog").getByRole("button", { name: "Fermer l’espace" });
    await go.click();
    await page.getByRole("dialog").getByText("Serveur occupé").waitFor();
    await go.click();
    await seen(page, /L’espace ferme le 30 mars/);
    const back = page.getByRole("button", { name: "Annuler la fermeture" });
    await back.click();
    await seen(page, "Serveur occupé");
    await back.click();
    await page.getByLabel("Nom de l’espace à fermer").waitFor();
    assert.equal(await back.count(), 0);
    await soon(async () => assert.notEqual(await focused(page), "BODY"));
    assert.deepEqual(await told(), ["close", "close", "reopen", "reopen"]);
  }, wide],
  ["Kit réglages : qui n'a pas le droit ne voit pas de commande morte, et sait à qui demander", "kit-reglages-membre", async ({ page, told }) => {
    for (const name of ["Général", "Membres"]) {
      await page.getByRole("link", { name }).click();
      await page.getByRole("heading", { level: 1, name }).waitFor();
      await seen(page, "Pour changer ces réglages, demandez à Ana ou Bo.");
      assert.equal(await page.locator("main select, main button, main input").filter({ visible: true }).count(), 0, name);
    }
    await page.getByRole("link", { name: "Offre et factures" }).click();
    const ask = page.getByRole("button", { name: "Demander à Ana" });
    await ask.click();
    await seen(page, "Ça n’a pas marché. Vous pouvez réessayer.");
    await ask.click();
    await seen(page, "Demande envoyée à Ana");
    assert.deepEqual(await told(), ["askFor pay", "askFor pay"]);
  }, wide],

  ["Kit premier jour : le code sert une fois ; si la mise en ligne échoue ensuite, on ne redemande rien", "kit-escale", async ({ page, told, soon }) => {
    const go = page.getByRole("button", { name: "Mettre ma page en ligne" });
    await page.getByRole("link", { name: "J’ai déjà une page" }).waitFor();
    await go.click();
    assert.equal(await focused(page), "INPUT", "le champ attend déjà la frappe");
    await page.keyboard.type("ana@salon.example");
    await page.keyboard.press("Enter");
    const code = page.getByLabel(/Code à/);
    await code.pressSequentially("111111");
    await seen(page, "Ce code n’est plus bon.");
    await code.fill("222222");
    await seen(page, "Serveur occupé");
    await seen(page, "Votre compte est ouvert");
    assert.equal(await page.getByLabel("Nom de la page").inputValue(), "Salon Ruiz");
    await go.click();
    await page.getByRole("heading", { level: 1, name: "Salon Ruiz est en ligne" }).waitFor();
    // L'adresse voulue était prise : c'est celle du serveur qui s'affiche.
    await seen(page, "rdv.example/salon-ruiz-2");
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Salon Ruiz est en ligne"));
    assert.deepEqual(await told(), ["code ana@salon.example", "enter ana@salon.example 111111", "enter ana@salon.example 222222", "publish Salon Ruiz", "publish Salon Ruiz"]);
  }, wide],
  ["Kit premier jour : repartir de zéro ne perd rien, même ce que l'on venait d'ajouter au brouillon", "kit-escale", async ({ page, told }) => {
    await seen(page, "Voici votre brouillon, là où vous l’aviez laissé.");
    const [name, service] = [page.getByLabel("Nom de la page"), page.getByLabel("Ce que l’on réserve")];
    await service.fill("une coupe courte");
    await page.getByRole("button", { name: "Repartir de zéro" }).click();
    assert.deepEqual([await name.inputValue(), await service.inputValue()], ["", ""]);
    await page.getByRole("button", { name: "Mettre ma page en ligne" }).click();
    await seen(page, "Donnez un nom à votre page.");
    await page.getByRole("button", { name: "Reprendre mon brouillon" }).click();
    assert.deepEqual([await name.inputValue(), await service.inputValue()], ["Salon Ruiz", "une coupe courte"]);
    assert.deepEqual(await told(), ["draft Salon Ruiz/une coupe courte", "draft /", "draft Salon Ruiz/une coupe courte"]);
  }, wide],
  ["Kit premier jour : un créneau pris entre-temps se dit sans perdre le prénom, et l'essai coche son étape", "kit-escale-en-ligne", async ({ page, told, soon }) => {
    // Neuf heures est passé, dix heures est libre.
    assert.equal(await page.getByRole("list", { name: /Heures libres/ }).getByRole("button").first().innerText(), "10:00");
    await page.getByRole("button", { name: "Essayer la page" }).click();
    await seen(page, "Choisissez une heure, comme le ferait un client.");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Réserver", exact: true }).click();
    await seen(page, "Il manque votre prénom.");
    await page.getByLabel("Votre prénom").fill("Ana");
    await page.keyboard.press("Enter");
    await seen(page, "Quelqu’un vient de prendre ce créneau.");
    assert.equal(await page.getByLabel("Votre prénom").inputValue(), "Ana");
    await page.keyboard.press("Enter");
    await seen(page, "C’est réservé, Ana.");
    await seen(page, "2 sur 4");
    await soon(async () => assert.match(await page.evaluate(() => document.activeElement?.textContent), /C’est réservé/));
    assert.deepEqual(await told(), ["book 2027-03-01T10:00 Ana", "book 2027-03-01T10:00 Ana"]);
  }, wide],
  ["Kit premier jour : une page en ligne ne change qu'une fois enregistrée, et dit ce qui tombe à côté", "kit-escale-en-ligne", async ({ page, told }) => {
    await page.getByRole("button", { name: "Modifier la page" }).click();
    await page.getByRole("checkbox", { name: "jeudi" }).uncheck();
    await seen(page, /Un rendez-vous déjà pris tombe hors de ces horaires/);
    await page.getByRole("button", { name: "Ne rien changer" }).click();
    await page.getByRole("button", { name: "jeudi 4 mars" }).waitFor();
    await page.getByRole("button", { name: "Modifier la page" }).click();
    // Ouvrir à onze heures et demie ne laisse plus la place d'une heure avant midi : la fermeture recule.
    await page.getByLabel("Ouverture", { exact: true }).selectOption("690");
    assert.equal(await page.getByLabel("Fermeture").inputValue(), "750");
    const save = page.getByRole("button", { name: "Enregistrer" });
    await save.click();
    await seen(page, "Serveur occupé");
    await save.click();
    await page.getByRole("button", { name: "Modifier la page" }).waitFor();
    assert.deepEqual(await told(), ["save 14 690-750", "save 14 690-750"]);
  }, wide],
  ["Kit premier jour : un rendez-vous que le serveur refuse d'annuler revient avec sa raison", "kit-escale-en-ligne", async ({ page, told, soon }) => {
    const drop = page.getByRole("button", { name: "Décommander\u00a0: Bo" });
    await drop.click();
    await seen(page, "Rendez-vous décommandé. Bo recevra un message.");
    assert.deepEqual(await told(), [], "rien n'est parti");
    await page.keyboard.press("Escape");
    await seen(page, "Serveur occupé");
    await drop.click();
    await page.getByRole("button", { name: "Annuler" }).press("Escape");
    await seen(page, "Personne pour l’instant");
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.id), "bookings"));
    assert.deepEqual(await told(), ["cancel bo", "cancel bo"]);
  }, wide],
  ["Kit premier jour : l'agenda relié retire ce qui est pris, et la liste finie se range sans perdre le clavier", "kit-escale-en-ligne", async ({ page, soon }) => {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Relier votre agenda" }).click();
    const link = page.getByRole("button", { name: "Relier l’agenda" });
    await link.click();
    await seen(page, "Serveur occupé");
    await link.click();
    // Dix heures trente est pris un quart d'heure : dix heures s'en va, onze heures reste.
    await soon(async () => assert.deepEqual(await page.getByRole("list", { name: /Heures libres/ }).getByRole("button").allInnerTexts(), ["11:00"]));
    await page.getByRole("button", { name: "11:00" }).click();
    await page.keyboard.type("Ana");
    await page.keyboard.press("Enter");
    await seen(page, "Quelqu’un vient de prendre ce créneau.");
    await page.keyboard.press("Enter");
    const copy = page.getByRole("button", { name: "Copier le lien", exact: true });
    await copy.click();
    await seen(page, "Serveur occupé");
    await copy.click();
    await seen(page, "Tout est prêt.");
    const tidy = page.getByRole("button", { name: "Ranger cette liste" });
    await tidy.click();
    await seen(page, "Serveur occupé");
    await tidy.click();
    await page.getByText("Vos premiers pas").waitFor({ state: "detached" });
    await soon(async () => assert.equal(await page.evaluate(() => document.activeElement?.id), "bookings"));
  }, wide],

  ["Kit étalon : l'offre et la facturation choisies partent avec l'adresse, et un refus se corrige", "kit-etalon", async ({ page, told }) => {
    await page.getByText("Au mois", { exact: true }).click();
    await page.getByRole("button", { name: "Choisir Parc" }).click();
    await seen(page, /Avec l’application Parc/);
    await page.getByLabel("Adresse e-mail").fill("non@exemple.fr");
    await page.getByRole("button", { name: "Réserver", exact: true }).click();
    await page.getByRole("alert").getByText("Cette adresse n’existe pas").waitFor();
    await page.getByLabel("Adresse e-mail").fill("oui@exemple.fr");
    await page.getByRole("button", { name: "Réserver", exact: true }).click();
    await seen(page, "C’est noté");
    const [first, second] = (await told()).map((t) => JSON.parse(t));
    assert.deepEqual(second, { email: "oui@exemple.fr", plan: { id: "fleet", period: "month" }, waiting: false });
    assert.equal(first.email, "non@exemple.fr");
  }, wide],
];
