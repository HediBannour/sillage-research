#!/usr/bin/env node
/**
 * Ouvre chaque kit de packages/saas-kits dans toutes ses situations, sur ordinateur et sur téléphone, puis y rejoue un parcours complet.
 * Usage : node scripts/check-kits.mjs [--only=nom]   (serveur lancé, BASE pour changer d'adresse)
 * --langue=en : les mêmes situations sur le site anglais, sans le parcours, qui se lit en français.
 */
import { clip, keepCopies, lanes, launch, why } from "./browser.mjs";
import { readKits } from "./lib-catalog.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const at = process.argv.includes("--langue=en") ? "/en" : "";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const kits = readKits().filter((k) => !only || k.name === only);
const results = [];
const browser = await launch();

async function open(kit, { state = "live", phone = false, light = false, still = false, height }, act) {
  const where = `${at.slice(1)}${at && " "}${kit}?state=${state}${phone ? ", téléphone" : ""}${light ? ", clair" : ""}${still ? ", mouvement réduit" : ""}`;
  const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: height ?? 850 }, hasTouch: phone, isMobile: phone, permissions: ["clipboard-read", "clipboard-write"] });
  await context.addInitScript(([mode, motion]) => localStorage.setItem("sillage-view", JSON.stringify({ mode, motion })), [light ? "light" : "dark", still ? "reduce" : "full"]);
  await context.addInitScript(keepCopies);
  const page = await context.newPage();
  // Large : une machine chargée est lente, le kit n'y est pour rien.
  page.setDefaultTimeout(15000);
  const expect = (label, ok, got) => results.push({ where, label, ok: Boolean(ok), got });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  try {
    await page.goto(`${base}${at}/preview/kits/${kit}?state=${state}`, { waitUntil: "load", timeout: 20000 });
    await page.locator("h1, h2").first().waitFor({ state: "attached" });
    await page.waitForTimeout(500);
    await act(page, expect);
  } catch (e) {
    expect("parcours", false, why(e));
  }
  expect("aucune erreur de page", errors.length === 0, errors[0]);
  await context.close();
}
/** Ce que toute situation doit respecter. */
async function sound(page, expect) {
  const seen = await page.evaluate((width) => {
    const named = (el) => el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.textContent.trim() || el.labels?.length || el.title;
    return {
      // Pas `innerWidth` : au téléphone, il s'élargit avec ce qui dépasse.
      wide: document.documentElement.scrollWidth - width,
      mute: [...document.querySelectorAll("button, input, textarea, a")].filter((el) => el.checkVisibility() && el.ariaHidden !== "true" && !named(el)).map((el) => el.outerHTML.slice(0, 90)),
      words: document.body.innerText.trim().length,
    };
  }, page.viewportSize().width);
  expect("ne déborde pas en largeur", seen.wide <= 0, `${seen.wide} px`);
  expect("chaque commande a un nom", seen.mute.length === 0, seen.mute[0]);
  expect("dit quelque chose", seen.words > 60, `${seen.words} caractères`);
}
const sees = (page, text) => page.getByText(text).first().waitFor({ state: "visible" }).then(() => true, () => false);

const JOURNEYS = {
  "agent-control-room": async (page, expect) => {
    const hold = page.getByRole("button", { name: /Maintenir/ });
    const box = await hold.boundingBox();
    await page.mouse.move(box.x + 30, box.y + 15);
    await page.mouse.down();
    expect("l’accord maintenu relance la tâche", await sees(page, /Trois relances envoyées/));
    await page.mouse.up();
    await page.getByRole("button", { name: /bibliothèque de dates/ }).click();
    await page.getByRole("button", { name: "Laisser l’agent corriger" }).click();
    expect("la panne reprise repart", await sees(page, /Correction de l’arrondi/));
    await page.getByRole("button", { name: "Nouvelle tâche" }).click();
    await page.locator("textarea").fill("Relire les contrats de janvier");
    await page.keyboard.press("Enter");
    expect("une tâche donnée apparaît", await page.getByRole("heading", { name: "Relire les contrats de janvier" }).waitFor().then(() => true, () => false));
  },
  "analytics-metrics": async (page, expect) => {
    const money = page.getByText(/€/).first();
    await money.waitFor();
    const before = await money.innerText();
    await page.getByRole("button", { name: "Publicité" }).click();
    await page.waitForFunction((old) => !document.body.innerText.includes(old), before);
    expect("un filtre recalcule les mesures", (await money.innerText()) !== before);
    await page.getByRole("button", { name: "Clubs" }).click();
    await page.getByRole("button", { name: /Sans sortie/ }).click();
    const file = page.waitForEvent("download");
    await page.getByRole("button", { name: /Exporter 3 lignes/ }).click();
    expect("l’export porte sur les lignes visibles", (await file).suggestedFilename() === "clubs.csv");
  },
  "collaborative-workspace": async (page, expect) => {
    const list = page.getByRole("region", { name: "Tâches" });
    await page.locator("textarea").first().click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("[] Prévenir le gardien");
    expect("une tâche écrite rejoint la liste", await list.getByText("Prévenir le gardien").waitFor().then(() => true, () => false));
    await list.getByRole("checkbox", { name: "Prévenir le gardien" }).check();
    expect("cochée dans la liste, elle l’est dans la page", await page.getByRole("article").getByRole("checkbox", { name: "Prévenir le gardien" }).isChecked());
    await page.getByRole("button", { name: /Actions/ }).click();
    await page.getByRole("menuitem", { name: "Supprimer la page" }).click();
    await page.getByRole("button", { name: "Annuler" }).click();
    expect("une page supprimée revient entière", (await page.getByLabel("Titre de la page").inputValue()) === "Soirée d’ouverture" && (await list.getByText("Prévenir le gardien").isVisible()));
    await page.keyboard.press("Control+k");
    await page.keyboard.type("budget");
    await page.keyboard.press("Enter");
    expect("la palette ouvre une page", (await page.getByLabel("Titre de la page").inputValue()) === "Budget");
  },
  "developer-platform": async (page, expect) => {
    await page.getByRole("button", { name: "Clés" }).click();
    await page.getByRole("button", { name: "Créer une clé" }).click();
    await page.getByPlaceholder("Boutique").fill("boutique");
    expect("deux clés ne portent pas le même nom", await page.getByRole("alert").isVisible());
    await page.getByPlaceholder("Boutique").fill("Caisse");
    await page.getByRole("button", { name: "Créer la clé" }).click();
    const secret = await page.locator("dialog code").innerText();
    expect("la clé a la forme annoncée", /^relais_test_[A-Za-z0-9]{28}$/.test(secret), secret.length);
    await page.locator("dialog").getByRole("button", { name: "Copier", exact: true }).click();
    await page.getByRole("button", { name: "Terminé" }).click();
    expect("elle n’est plus lisible ensuite", !(await page.locator("body").innerText()).includes(secret));
    await page.getByRole("button", { name: "Documentation" }).click();
    expect("la documentation la contient", (await page.getByRole("region", { name: "Exemple d’appel" }).innerText()).includes(secret));
    await page.getByRole("button", { name: "Usage et facture" }).click();
    await page.getByRole("button", { name: "Passer à Quai" }).first().click();
    expect("changer d’offre change la facture", await sees(page, "149 €"));
  },
  "launch-landing": async (page, expect) => {
    await page.evaluate(() => scrollTo(0, document.querySelector("#principle").offsetTop + innerHeight * 3.4));
    expect("le défilement mène au dernier moment", await sees(page, "Les deux couleurs n’en font plus qu’une"));
    await page.getByRole("button", { name: "Choisir Studio" }).click();
    await page.getByLabel("Adresse e-mail").fill("vous@exemple.fr");
    await page.getByRole("button", { name: "Réserver", exact: true }).click();
    expect("la réservation est confirmée", await sees(page, "C’est noté"));
  },
  "customer-onboarding": async (page, expect) => {
    const go = page.getByRole("button", { name: "Mettre ma page en ligne" });
    await go.click();
    expect("pressé trop tôt, le bouton mène au mot qui manque", (await sees(page, "Donnez un nom à votre page.")) && (await page.getByLabel("Nom de la page").evaluate((el) => el === document.activeElement)));
    await page.keyboard.type("Les Vélos d’Élise");
    expect("l’adresse s’écrit avec le nom", await sees(page, "escale.example/les-velos-d-elise"));
    await page.getByLabel("Ce que l’on réserve").fill("un réglage de freins");
    await page.getByRole("checkbox", { name: "mardi" }).uncheck();
    await page.getByLabel("Durée d’un rendez-vous").selectOption("60");
    expect("la phrase dit ce qu’elle change", await sees(page, /36 créneaux par semaine. Le premier\s: mercredi 6 janvier, à 0?9:00/));
    await go.click();
    await page.getByLabel("Adresse mail").fill("elise@velos.example");
    await page.keyboard.press("Enter");
    await page.getByLabel(/Code à/).pressSequentially("482913");
    expect("le code suffit à mettre en ligne", await page.getByRole("heading", { level: 1, name: "Les Vélos d’Élise est en ligne" }).waitFor().then(() => true, () => false));
    await page.getByRole("button", { name: "Essayer la page" }).click();
    await page.keyboard.press("Enter");
    await page.keyboard.type("Élise");
    await page.keyboard.press("Enter");
    expect("l’essai montre ce que voit le client", await sees(page, "C’est réservé, Élise."));
    expect("et ce que reçoit l’atelier", (await sees(page, "(votre essai)")) && (await sees(page, "2 sur 4")));
    await page.getByRole("button", { name: "Copier le lien", exact: true }).click();
    expect("le lien copié est complet", await sees(page, "3 sur 4") && (await clip(page)) === "https://escale.example/les-velos-d-elise");
    await page.getByRole("button", { name: "Relier l’agenda" }).click();
    expect("tout est prêt", await sees(page, "Tout est prêt."));
    await page.getByRole("button", { name: "Ranger cette liste" }).click();
    expect("la liste finie se range", await page.getByText("Vos premiers pas").waitFor({ state: "detached" }).then(() => true, () => false));
  },
  "workspace-settings": async (page, expect) => {
    await page.keyboard.press("Control+k");
    await page.keyboard.type("résilier");
    await page.keyboard.press("Enter");
    const end = page.getByRole("region", { name: "Fermer l’espace" });
    await end.waitFor();
    expect("chercher « résilier » mène à la fermeture", await page.waitForFunction(() => document.activeElement?.id === "close/end").then(() => true, () => false));
    await page.getByRole("link", { name: "Membres" }).click();
    await page.getByLabel("Adresses mail").fill("zoe@caldera.example, nora@caldera.example");
    expect("un membre ne s’invite pas deux fois", await sees(page, "Nora Lemaire est déjà membre."));
    await page.getByLabel("Adresses mail").fill("");
    expect("le prix d’une place se lit avant d’inviter", await sees(page, /8\s€ de plus par mois, dont 2,58\s€ d’ici à la prochaine facture/));
    await page.getByRole("button", { name: "Envoyer l’invitation" }).click();
    expect("l’invitation part", await sees(page, "Invitation envoyée à zoe@caldera.example."));
    await page.getByLabel("Rôle : Leo Garnier").selectOption("viewer");
    expect("un rôle dit ce qu’il retire", await sees(page, "Leo ne pourra plus modifier les pages."));
    await page.getByRole("button", { name: "Changer le rôle" }).click();
    expect("la place n’est plus payée", await sees(page, /6 personnes, 4 places payées/));
    await page.getByRole("button", { name: "Retirer Tom Vasseur" }).click();
    await page.getByLabel("Qui reprend ses 58 pages ?").selectOption("ines");
    await page.getByRole("button", { name: "Retirer Tom", exact: true }).click();
    expect("la personne retirée quitte la liste", await page.getByText("tom@caldera.example").waitFor({ state: "detached" }).then(() => true, () => false));
    await page.getByRole("link", { name: "Offre et factures" }).click();
    expect("la facture suit", await sees(page, "3 places à 8 €. Carte terminant par 4242."));
    await page.getByRole("link", { name: "Quitter" }).click();
    await page.getByLabel("Nom de l’espace à fermer").fill("caldera");
    await end.getByRole("button", { name: "Fermer l’espace" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Fermer l’espace" }).click();
    expect("la fermeture a une date", await sees(page, /L’espace ferme le 5 janvier/));
    await page.getByRole("button", { name: "Annuler la fermeture" }).click();
    expect("et s’annule", await page.getByText(/L’espace ferme le 5 janvier/).waitFor({ state: "detached" }).then(() => true, () => false));
  },
};

const jobs = kits.flatMap((k) => [
  ...k.states.flatMap(({ id }) => [{ state: id }, { state: id, phone: true, light: true }]).map((view) => () => open(k.name, view, sound)),
  () => open(k.name, { still: true }, sound),
  ...(at ? [] : [() => open(k.name, { state: k.states[0].id }, JOURNEYS[k.name] ?? ((_, expect) => expect("un parcours est écrit", false, k.name)))]),
]);
await Promise.all(Array.from({ length: lanes(4) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
await browser.close();

const wrong = results.filter((r) => !r.ok);
for (const r of wrong) console.error(`NON  ${r.where} : ${r.label}${r.got === undefined ? "" : ` (${r.got})`}`);
console.log(`Kits : ${results.length - wrong.length} sur ${results.length} vérifications, ${kits.length} kits.`);
process.exit(wrong.length ? 1 : 0);
