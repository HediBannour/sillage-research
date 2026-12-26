#!/usr/bin/env node
/**
 * Le portail, vérifié dans un navigateur (serveur lancé) :
 * parcours principaux, puis chaque page en 1440, 390 et 320 px (titre, débordement, erreurs, liens, requêtes externes).
 * Usage : node scripts/check-portal.mjs [parcours | pages [1/2]] [--langue=en]
 * La fraction ne visite qu'une part des pages : deux moitiés tournent côte à côte.
 * --langue=en : les pages du site anglais, sur téléphone seulement. Ce sont les mêmes pages : seule la longueur des mots change.
 */
import { readFileSync } from "node:fs";
import { clip, keepCopies, lanes, launch, patience } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const [only, portion = "1/1"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const abroad = process.argv.includes("--langue=en");
const catalog = JSON.parse(readFileSync(new URL(`../apps/showcase/src/generated/${abroad ? "en/" : ""}catalog.json`, import.meta.url), "utf8"));
/** Tout ce que le dépôt sait installer. */
const shelf = new Set(JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8")).items.map((item) => item.name));
/**
 * Les pièces que demande une commande d'installation, dans l'ordre. Sans dépôt inscrit, ce sont des fiches servies par le site ;
 * ensuite, des noms que shadcn lit dans le dépôt. Un nom que le registre n'a pas ne compte pas.
 */
const installs = (text) =>
  (/shadcn@latest add ([^\n`]+)/.exec(text)?.[1].trim().split(/\s+/) ?? [])
    .map((one) => (one.startsWith(`${catalog.githubRepo}/`) ? one.slice(catalog.githubRepo.length + 1) : /\/registry\/r\/(\S+)\.json$/.exec(one)?.[1]))
    .filter((name) => shelf.has(name));
const browser = await launch();
const results = [];

/** `quiet` : l'erreur que ce parcours provoque exprès, une page absente par exemple. */
async function scene(name, act, { width = 1440, height = 900, path = "/", quiet, ...options } = {}) {
  if (process.env.SCENE && !name.includes(process.env.SCENE)) return;
  const context = await browser.newContext({ viewport: { width, height }, permissions: ["clipboard-read", "clipboard-write"], ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000 * patience);
  await page.addInitScript(keepCopies);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !quiet?.test(m.text()) && errors.push(m.text()));
  const expect = (label, ok, got) => results.push({ name, label, ok: Boolean(ok), got });
  try {
    await page.goto(base + path, { waitUntil: "load", timeout: 20000 * patience });
    await page.locator("h1").first().waitFor({ timeout: 10000 * patience });
    await act(page, expect);
  } catch (e) {
    expect("parcours", false, e.message.split("\n")[0]);
  }
  expect("aucune erreur", errors.length === 0, errors[0]);
  await context.close();
}
/** Attend qu'une condition soit vraie, sans parier sur un délai. */
const until = async (read, wanted, ms = 6000) => {
  const end = Date.now() + ms * patience;
  let value = await read();
  while (!wanted(value) && Date.now() < end) {
    await new Promise((r) => setTimeout(r, 50));
    value = await read();
  }
  return value;
};
const at = (page) => new URL(page.url()).pathname;
const root = (page, key) => page.evaluate((k) => document.documentElement.dataset[k], key);

const pieces = [...catalog.components, ...catalog.transitions];
const familyOf = (id) => (id === "transitions" ? catalog.transitions : catalog.components.filter((c) => c.category === id));
/** Le nom court de la famille des graphiques, dans le filtre du catalogue. */
const CHARTS = /^(Charts|Graphiques)/;
const plates = (page) => page.locator("#catalog .plate");

const parcours = [
  () =>
    scene("accueil : la grande scène", async (page, expect) => {
      const show = page.getByRole("region", { name: "Pièce en démonstration" });
      // Une page entière ouvre la marche : son affiche, puis la vraie page, que le curseur fait défiler.
      const frame = show.locator("iframe");
      await frame.waitFor({ state: "attached", timeout: 20000 * patience });
      const rail = show.getByRole("slider", { name: "Défiler" });
      await rail.press("End");
      const gone = await until(() => frame.evaluate((f) => f.contentWindow?.scrollY ?? 0), (y) => y > 1000, 15000);
      expect("la vraie page défile sous le curseur", gone > 1000, gone);
      await show.getByRole("button", { name: "Copy Code" }).click();
      const whole = await until(() => clip(page), Boolean);
      expect("Copy Code donne la page en un fichier", /export (default )?function \w+\(/.test(whole) && whole.includes("Verrane"), whole.slice(0, 160));
      const open = await show.getByRole("link", { name: "Plein écran" }).getAttribute("href");
      expect("et son adresse en plein écran", open === "/preview/pages/product-teardown", open);
      // Puis un effet, avec ses réglages.
      await show.getByTitle("Liquid Chrome Sphere", { exact: true }).click();
      await show.locator("canvas").waitFor();
      expect("un effet vit au centre", (await show.locator("canvas").count()) === 1 && (await frame.count()) === 0);
      const preset = show.getByRole("group", { name: "Réglages prêts" }).getByRole("button").nth(1);
      await preset.click();
      expect("un réglage prêt se marque comme choisi", (await until(() => preset.getAttribute("aria-pressed"), (v) => v === "true")) === "true");
      await show.getByRole("button", { name: "Copy Code" }).click();
      const code = await until(() => clip(page), (t) => t !== whole);
      expect("Copy Code donne un fichier complet, à ce réglage", /export default function Example\(\)/.test(code) && /<LiquidChromeSphere\b/.test(code) && code.includes("const Tokens"), code.slice(0, 200));
      await show.getByTitle("Optical Glass Prism", { exact: true }).click();
      await until(() => show.getByRole("link", { name: "Ouvrir le Studio" }).getAttribute("href"), (h) => h === "/effects/optical-glass-prism");
      await show.getByRole("button", { name: "Copy Prompt" }).click();
      const prompt = await until(() => clip(page), (t) => t.startsWith("Ajoute"));
      expect("Copy Prompt suit la pièce montrée", prompt.startsWith("Ajoute le composant OpticalGlassPrism"), prompt.slice(0, 80));
      await show.getByRole("link", { name: "Ouvrir le Studio" }).click();
      await page.getByRole("heading", { level: 1, name: "Optical Glass Prism" }).waitFor();
      expect("le Studio s'ouvre", at(page) === "/effects/optical-glass-prism");
    }),
  () =>
    scene("accueil : le sommaire, les affiches, les gestes et les questions", async (page, expect) => {
      const contents = page.getByRole("region", { name: "Sommaire" });
      const sections = await contents.getByRole("heading", { level: 3 }).getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
      expect("le sommaire mène à chaque catégorie", Object.keys(catalog.categories).every((id) => sections.includes(`/${id}`)), sections.join(" "));
      const wall = page.getByRole("region", { name: /pages futuristes$/ });
      const posters = await wall.getByRole("listitem").getByRole("img").evaluateAll((all) => all.map((i) => i.getAttribute("alt")));
      expect("chaque page a son affiche, qui dit son nom", catalog.pages.every((p) => posters.includes(p.title)) && posters.length === catalog.pages.length, posters.length);
      const last = catalog.pages.at(-1);
      await wall.getByRole("listitem").last().hover();
      expect("l'affiche désignée se présente", await until(() => wall.getByText(`${last.line}.`).isVisible(), Boolean), last.line);
      const mosaic = page.getByRole("region", { name: /sites SaaS$/ });
      // Un raccourci pour la souris : les liens du mur ne sont pas dans l'ordre du clavier.
      const doors = await mosaic.locator("li a").evaluateAll((all) => all.map((a) => [a.getAttribute("href"), a.tabIndex]));
      expect("le mur ouvre chaque site", doors.length === catalog.saas.length && catalog.saas.every((s, i) => doors[i]?.[0] === `/saas/${s.name}` && doors[i][1] === -1), doors.length);
      const cell = mosaic.locator("li").nth(47);
      const small = (await cell.boundingBox())?.width ?? 0;
      await cell.hover();
      expect("le site où l'on s'arrête sort du mur", (await until(async () => (await cell.boundingBox())?.width ?? 0, (now) => now > small * 2)) > small * 2);
      expect("et dit son nom", await until(() => mosaic.getByText(catalog.saas[47].title, { exact: true }).last().isVisible(), Boolean), catalog.saas[47].title);
      const gesture = page.getByRole("region", { name: "Un bon geste, et pourquoi il marche" });
      const reasons = () => gesture.getByRole("list").innerText();
      const before = await reasons();
      await gesture.getByRole("radio").nth(1).press(" ");
      expect("un autre geste, d'autres raisons", (await until(reasons, (t) => t !== before)) !== before);
      const versus = page.getByRole("table");
      expect("le comparatif cite ses sources", (await versus.getByRole("link").count()) === 3 && (await versus.getByRole("row").count()) === 6);
      const faq = page.getByRole("region", { name: "Questions fréquentes" });
      const asked = await faq.getByRole("heading", { level: 3 }).count();
      expect("chaque question a sa réponse", asked >= 6 && (await faq.getByRole("paragraph").count()) === asked, asked);
      await contents.getByRole("link", { name: "Récits" }).click();
      await until(() => at(page), (path) => path === "/pages");
      const near = () => page.locator("#pages-stories").evaluate((e) => Math.abs(e.getBoundingClientRect().top)).catch(() => Infinity);
      expect("un sous-groupe s'ouvre à sa place", (await until(near, (top) => top < 160)) < 160, await near());
    }),
  () =>
    scene("accueil : une partie d'une autre page, sur une connexion lente", async (page, expect) => {
      // Tout ce qui se demande après l'ouverture met une seconde : la page arrive bien après son adresse.
      await page.route("**/assets/*.js", (route) => setTimeout(() => void route.continue(), 1000));
      await page.getByRole("region", { name: "Sommaire" }).getByRole("link", { name: "Récits" }).click();
      await page.getByRole("heading", { level: 1, name: catalog.categories.pages.label }).waitFor({ timeout: 20000 * patience });
      const near = () => page.locator("#pages-stories").evaluate((e) => Math.abs(e.getBoundingClientRect().top)).catch(() => Infinity);
      expect("on arrive à sa hauteur, même en retard", (await until(near, (top) => top < 160)) < 160, await near());
    }),
  () =>
    scene(
      "accueil : au téléphone",
      async (page, expect) => {
        const show = page.getByRole("region", { name: "Pièce en démonstration" });
        await page.waitForTimeout(3000);
        expect("la page entière reste une affiche, qui l'ouvre", (await show.locator("iframe").count()) === 0 && (await show.locator('a[href="/preview/pages/product-teardown"]').count()) === 2);
        const top = async (at) => (await at.boundingBox()).y;
        expect("le choix suit la scène, avant le texte", (await top(show.getByRole("group", { name: "Pièce montrée" }))) < (await top(show.getByRole("link", { name: "Scroll-Scrubbed Product Teardown" }))));
        const table = page.locator("#compare [tabindex]");
        expect("le comparatif tient sans défiler de côté", await table.evaluate((e) => e.scrollWidth <= e.clientWidth));
      },
      { width: 390, height: 844, hasTouch: true, isMobile: true },
    ),
  () =>
    scene("accueil : le catalogue", async (page, expect) => {
      const all = plates(page);
      const some15 = await all.count();
      await page.locator("#catalog").getByRole("button", { name: /^Afficher les \d+ autres$/ }).click();
      expect("le catalogue s'ouvre en entier à la demande", some15 < pieces.length && (await until(() => all.count(), (n) => n === pieces.length)) === pieces.length, some15);
      expect("chaque pièce a sa carte", (await all.count()) === pieces.length, await all.count());
      const shown = await all.locator("h3").allInnerTexts();
      const missing = pieces.filter((c) => !shown.map((t) => t.replaceAll("\u00a0", " ")).includes(c.title));
      expect("aucune n'est oubliée", missing.length === 0, missing.map((c) => c.title).join(", "));
      expect("les aperçus ne prennent ni clavier ni lecteur d'écran", (await page.locator("#catalog [data-plate]:not([inert][aria-hidden])").count()) === 0);
      const first = all.first();
      await first.scrollIntoViewIfNeeded();
      expect("le premier aperçu est monté", (await until(() => first.locator("[data-plate] > *").count(), Boolean)) === 1);
      await first.getByRole("button", { name: /^Copier le code de/ }).click();
      const code = await until(() => clip(page), Boolean);
      expect("copier depuis une carte ne quitte pas la page", at(page) === "/" && code.includes("export default function Example()"), code.slice(0, 80));

      const family = page.getByRole("radiogroup", { name: "Catégorie" });
      const short = await family.getByRole("radio").allInnerTexts();
      expect("un filtre par famille, et « Tout »", short.length === new Set(catalog.components.map((c) => c.category)).size + 2, short.join(", ")); // Les transitions en plus.
      const pick = family.getByRole("radio", { name: CHARTS });
      await pick.click();
      const charts = familyOf("charts").length;
      expect("le filtre ne garde que la catégorie", (await until(() => all.count(), (n) => n === charts)) === charts);
      expect("le filtre est dans l'adresse, à côté du reste", new URL(page.url()).searchParams.get("family") === "charts" && new URL(page.url()).searchParams.get("all") === "1", page.url());
      const titles = page.locator("#catalog section h3");
      expect("la famille se range par groupes", (await titles.allInnerTexts()).filter((t) => /\d+$/.test(t)).length === Object.keys(catalog.groups.charts).length, (await titles.allInnerTexts()).join(", "));
      const tag = page.getByRole("group", { name: "Groupes" }).getByRole("button").first();
      await tag.click();
      const some = await until(() => all.count(), (n) => n < charts);
      expect("un groupe affine encore", some > 0 && some < charts && (await tag.getAttribute("aria-pressed")) === "true", some);
      await tag.click();
      await until(() => all.count(), (n) => n === charts);
      await page.waitForTimeout(500);
      await page.locator("#catalog").getByRole("link", { name: "Delta Bar Chart" }).click();
      await page.getByRole("heading", { level: 1, name: "Delta Bar Chart" }).waitFor();
      await page.goBack();
      expect("le retour arrière rend le filtre", (await until(() => all.count(), (n) => n === charts)) === charts && (await pick.isChecked()));
    }),
  () =>
    scene(
      "Studio : les réglages et les copies",
      async (page, expect) => {
        const studio = page.getByRole("region", { name: "Studio" });
        const reset = studio.getByRole("button", { name: "Reset" });
        const code = page.getByRole("region", { name: /fichier complet/ });
        expect("au départ, Reset n'a rien à faire", await reset.isDisabled());
        const before = await code.innerText();
        await page.getByRole("button", { name: "Copy Code" }).click();
        const start = await until(() => clip(page), Boolean);
        expect("le code montré est le code copié", start.replace(/\s/g, "") === before.replace(/\s/g, ""), `${start.length} / ${before.length} signes`);

        await studio.getByRole("group", { name: "Réglages prêts" }).getByRole("button").nth(1).click();
        const slider = studio.getByRole("slider").first();
        await slider.focus();
        await page.keyboard.press("End");
        const value = await slider.inputValue();
        expect("un réglage change le code à l'écran", (await until(() => code.innerText(), (t) => t !== before)) !== before);
        await page.getByRole("button", { name: "Copy Code" }).click();
        const tuned = await until(() => clip(page), (t) => t !== start);
        expect("le code copié porte ce réglage", tuned.includes(`{${value}}`), value);
        await page.getByRole("button", { name: "Copy Prompt" }).click();
        const prompt = await until(() => clip(page), (t) => t.startsWith("Ajoute"));
        const wanted = ["Ajoute le composant BorderBeam", "## Réglages choisis dans le Studio", `: ${value}`, "## Props de BorderBeam", "## Emploi exact", tuned.trim().slice(-200)];
        const absent = wanted.filter((w) => !prompt.includes(w));
        expect("le prompt porte le nom, les props, les réglages et le code", absent.length === 0, absent.join(" | "));

        await page.getByRole("tab", { name: "Prompt" }).click();
        expect("l'onglet Prompt montre ce prompt", (await page.getByRole("region", { name: /Prompt pour l/ }).textContent()) === prompt);
        await page.getByRole("tab", { name: "Install" }).click();
        const install = await page.getByRole("tabpanel").innerText();
        expect("l'onglet Install donne la commande et le chemin", install.includes("npx shadcn@latest add") && install.includes("packages/ui/effects/border-beam.tsx"));
        const url = /https?:\/\/\S+\.json/.exec(install)?.[0];
        const sheet = url && (await page.request.get(url));
        expect("la fiche à installer existe", installs(install)[0] === "border-beam" && (!url || (sheet.ok() && (await sheet.json()).name === "border-beam")), install.slice(0, 200));

        await reset.click();
        await page.getByRole("tab", { name: "Code" }).click();
        await until(() => code.innerText(), (t) => t === before);
        expect("Reset rend le code de départ", (await code.innerText()) === before && (await reset.isDisabled()));

        const copy = page.locator("header [data-copy]").first();
        await copy.click();
        await page.waitForTimeout(1500);
        await copy.click();
        await page.waitForTimeout(900);
        expect("une seconde copie garde sa confirmation entière", (await copy.getAttribute("data-copy")) === "done");
      },
      { path: "/effects/border-beam" },
    ),
  () =>
    scene(
      "Studio : lumière, mouvement, largeur",
      async (page, expect) => {
        const studio = page.getByRole("region", { name: "Studio" });
        const stage = page.locator(".piece-stage");
        await studio.getByText("Fond clair", { exact: true }).click();
        const scheme = (selector) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).colorScheme, selector);
        expect("le clair ne touche que l'aperçu", (await scheme(".piece-stage")) === "light" && (await scheme("html")) === "dark", `${await scheme(".piece-stage")} / ${await scheme("html")}`);
        await page.getByRole("button", { name: "Copy Code" }).click();
        expect("le code copié suit la lumière choisie", (await until(() => clip(page), Boolean)).includes("scheme-light"));
        await studio.getByText("Mouvement réduit", { exact: true }).click();
        expect("mouvement réduit posé sur l'aperçu", (await stage.getAttribute("data-motion")) === "reduce" && (await stage.evaluate((e) => getComputedStyle(e).getPropertyValue("--sr-travel").trim())) === "0");
        await studio.getByText("Droite à gauche", { exact: true }).click();
        expect("le sens de lecture s'inverse dans l'aperçu seul", (await stage.evaluate((e) => getComputedStyle(e).direction)) === "rtl" && (await page.evaluate(() => getComputedStyle(document.body).direction)) === "ltr");
        await studio.getByText("Droite à gauche", { exact: true }).click();
        const edge = page.getByRole("separator", { name: /Largeur de l’aperçu/ });
        await edge.focus();
        await page.keyboard.press("Home");
        await page.waitForTimeout(100);
        expect("le bord se règle au clavier", (await edge.getAttribute("aria-valuenow")) === "280" && (await stage.evaluate((e) => e.clientWidth)) === 280);
        await page.keyboard.press("End");
        await studio.getByRole("button", { name: "Rejouer" }).click();
        expect("Rejouer remonte la pièce", await until(() => stage.getByRole("button").first().isVisible(), Boolean));
      },
      { path: "/agent-ui/tool-call-card" },
    ),
  () =>
    scene(
      "Studio : un lien d'exemple",
      async (page, expect) => {
        const from = page.url();
        await page.locator(".piece-stage").getByRole("link").first().click();
        await page.waitForTimeout(400);
        expect("il ne quitte pas la fiche", page.url() === from && (await page.locator(".piece-stage").isVisible()), page.url());
      },
      { path: "/cta/download-cta" },
    ),
  () =>
    scene(
      "Studio : une transition CSS",
      async (page, expect) => {
        const studio = page.getByRole("region", { name: "Studio" });
        await page.getByRole("button", { name: "Copy Code" }).click();
        const start = await until(() => clip(page), Boolean);
        const file = readFileSync(new URL("../craft/transitions/accordion-unfold/transition.css", import.meta.url), "utf8");
        expect("sans réglage, le CSS copié est celui du dépôt", start.startsWith(file.trim()), start.slice(0, 60));
        const slider = studio.getByRole("slider").first();
        await slider.focus();
        await page.keyboard.press("End");
        const value = await slider.inputValue();
        await page.getByRole("button", { name: "Copy Code" }).click();
        const tuned = await until(() => clip(page), (t) => t !== start);
        expect("le réglage est écrit dans les variables", tuned.includes(value) && tuned !== start, value);
        expect("le CSS garde son repli en mouvement réduit", tuned.includes("prefers-reduced-motion"));
        const set = await studio.locator(".piece-stage > div").first().getAttribute("style");
        expect("la scène suit la même variable", set?.includes(value), set);
      },
      { path: "/transitions/accordion-unfold" },
    ),
  () =>
    scene(
      "passer d'une pièce à l'autre",
      async (page, expect) => {
        const order = await page.evaluate(() => fetch("/registry/index.json").then((r) => r.json()).then((r) => r.items.length));
        // En plus du catalogue : les ensembles, les variables complètes et le pont vers shadcn.
        expect("le site sert son manifeste", order === pieces.length + ["saas", "pages", "demos", "kits", "engines", "skills"].reduce((n, id) => n + catalog.counts[id], 0) + catalog.sets.length + 2, order);
        const title = () => page.getByRole("heading", { level: 1 }).innerText();
        await page.getByRole("link", { name: /^Suivante/ }).click();
        await until(title, (t) => t !== "Thinking Orb");
        const next = await title();
        expect("« Suivante » mène ailleurs, en haut de page", next !== "Thinking Orb" && (await page.evaluate(() => scrollY)) === 0, next);
        await page.getByRole("link", { name: /^Précédente/ }).click();
        expect("« Précédente » y ramène", (await until(title, (t) => t === "Thinking Orb")) === "Thinking Orb");
        const near = page.getByRole("navigation", { name: "Pièces voisines" });
        expect("deux voisines en aperçu", (await near.locator(".plate").count()) === 2);
        const text = await page.request.get(`${base}/llms/thinking-orb.md`);
        expect("la fiche pour agent existe, accents compris", text.ok() && (await text.text()).startsWith("# Thinking Orb") && /charset=utf-8/i.test(text.headers()["content-type"]), text.headers()["content-type"]);
        await page.getByRole("navigation", { name: "Fil d’Ariane" }).getByRole("link").click();
        await page.getByRole("heading", { level: 1, name: catalog.categories.effects.label }).waitFor();
        expect("le fil ramène à la catégorie", at(page) === "/effects" && (await page.locator(".plate").count()) === familyOf("effects").length);
      },
      { path: "/effects/thinking-orb" },
    ),
  () =>
    scene(
      "principes : une valeur se copie, les variables partent dans trois formes",
      async (page, expect) => {
        const copy = async (button, wanted) => (await button.click(), until(() => clip(page), wanted));
        const page0 = await copy(page.getByRole("button", { name: /^Copier #\w+, La page$/ }), Boolean);
        expect("un clic copie la couleur du mode affiché", page0 === "#050505", page0);
        const css = await copy(page.getByRole("button", { name: "Copy CSS, toutes les variables" }), (t) => t.length > 1000);
        expect("la feuille CSS entière, ses deux modes compris", css.includes("--sr-paper: light-dark(") && css.includes("prefers-reduced-motion"), css.slice(0, 80));
        const tabs = page.getByRole("tablist", { name: "Emporter les variables" });
        // Un instant après un clic, le bouton dit « Copié ».
        const again = page.locator("section").filter({ has: tabs }).getByRole("button", { name: /^Copi/ }).first();
        await tabs.getByRole("tab", { name: "Tailwind" }).click();
        const theme = await copy(again, (t) => t.includes("@theme"));
        expect("pour Tailwind, les variables puis leur pont", theme.startsWith("/* À coller après @import") && theme.indexOf("--sr-paper") < theme.indexOf("@theme"), theme.slice(0, 120));
        await tabs.getByRole("tab", { name: "JSON" }).click();
        await page.getByRole("radiogroup", { name: "Mode" }).getByRole("radio", { name: "Clair" }).click();
        const json = await copy(again, (t) => t.startsWith("{"));
        const served = await page.request.get(`${base}/craft/light.tokens.json`);
        expect("le JSON suit le mode choisi, et le site publie le même", JSON.parse(json).color.paper.$value.hex === "#ffffff" && (await served.text()) === json, json.slice(0, 120));
        await tabs.getByRole("tab", { name: "Install" }).click();
        const install = await page.getByRole("tabpanel").innerText();
        expect("une commande installe tout", /shadcn@latest add \S+sillage-tokens/.test(install), install.slice(0, 160));
      },
      { path: "/principles" },
    ),
  () =>
    scene(
      "catalogue sur téléphone",
      async (page, expect) => {
        await page.locator("#catalog").getByRole("button", { name: /^Afficher les \d+ autres$/ }).click();
        const frames = page.locator("[data-plate]");
        const count = await frames.count();
        const cut = [];
        for (let i = 0; i < count; i++) {
          const plate = frames.nth(i);
          await plate.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
          await plate.locator("> *").first().waitFor({ timeout: 8000 * patience }).catch(() => cut.push(`${i}, jamais montée`));
          await page.waitForTimeout(60);
          // Les scènes qui remplissent le cadre débordent exprès ; les autres doivent y tenir en largeur.
          const over = await plate.evaluate((e) => {
            if (e.className.includes("items-center") === false) return 0;
            const [frame, inner] = [e.getBoundingClientRect(), e.firstElementChild.firstElementChild?.getBoundingClientRect() ?? e.firstElementChild.getBoundingClientRect()];
            return Math.round(Math.max(frame.left - inner.left, inner.right - frame.right));
          });
          if (over > 0) cut.push(`${await plate.getAttribute("data-plate")} de ${over} px`);
        }
        expect("aucun aperçu n'est rogné en largeur", count === pieces.length && cut.length === 0, cut.join(", "));
      },
      { width: 390, height: 844 },
    ),
  () =>
    scene(
      "skill : la preuve",
      async (page, expect) => {
        const line = page.getByRole("slider", { name: /Position du trait/ });
        await line.waitFor();
        await page.locator(".wipe").evaluate((e) => scrollBy(0, e.getBoundingClientRect().top - 160));
        expect("elle s'ouvre sur les deux versions", (await line.getAttribute("aria-valuenow")) === "50");
        const box = await page.locator(".wipe iframe").first().evaluate((f) => f.parentElement.getBoundingClientRect().toJSON());
        expect("elle est assez large pour se lire", box.width > 600, box.width);
        const choose = page.getByRole("radiogroup", { name: "Version montrée" });
        await choose.getByRole("radio", { name: "Avec skill" }).click();
        expect("« Avec skill » pousse le trait à gauche", (await until(() => line.getAttribute("aria-valuenow"), (v) => v === "0")) === "0");
        await line.focus();
        await page.keyboard.press("End");
        expect("au clavier, Fin montre « sans » seul", (await line.getAttribute("aria-valuetext")) === "Sans skill seul" && (await choose.getByRole("radio", { name: "Sans skill" }).isChecked()));
        const y = box.top + 200;
        await page.mouse.move(box.left + box.width - 4, y);
        await page.mouse.down();
        await page.mouse.move(box.left + box.width * 0.3, y, { steps: 6 });
        await page.mouse.up();
        const now = Number(await line.getAttribute("aria-valuenow"));
        expect("glisser déplace le trait", now >= 29 && now <= 31 && (await choose.getByRole("radio", { name: "Les deux" }).isChecked()), now);
        const first = await page.getByRole("region", { name: "Verdicts" }).innerText();
        await page.getByRole("radio", { name: "Essai 2" }).click();
        expect("les autres essais sont montrés aussi", (await until(() => page.getByRole("region", { name: "Verdicts" }).innerText(), (t) => t !== first)) !== first);
      },
      { path: "/skills/interface-from-subject" },
    ),
  () =>
    scene(
      "skill : la réponse et le fichier",
      async (page, expect) => {
        const { domain, name } = catalog.skills.find((s) => s.name === "cohort-retention-read");
        const source = readFileSync(new URL(`../skills/${domain}/${name}/SKILL.md`, import.meta.url), "utf8");
        await page.getByRole("button", { name: "Copy SKILL.md" }).click();
        expect("le SKILL.md copié est le fichier du dépôt", (await until(() => clip(page), Boolean)) === source);
        await page.getByRole("button", { name: "Copy Prompt" }).click();
        const prompt = await until(() => clip(page), (t) => t !== source);
        expect("le prompt emporte le skill entier et son script", prompt.includes(source.trim()) && /scripts\/[\w.-]+\n````/.test(prompt));
        const answer = page.getByRole("region", { name: "Réponse complète" });
        const withSkill = await answer.innerText();
        await page.getByRole("radio", { name: "Sans skill" }).click();
        expect("la réponse change avec la version", (await until(() => answer.innerText(), (t) => t !== withSkill)) !== withSkill);
        expect("le compte suit", /sur 5/.test(await page.getByText("critères satisfaits").innerText()));
      },
      { path: "/skills/cohort-retention-read" },
    ),
  () =>
    scene("barre latérale : les comptes et la recherche", async (page, expect) => {
      const side = page.getByRole("navigation", { name: "Catalogue" });
      const registry = await page.evaluate(() => fetch("/registry/index.json").then((r) => r.json()));
      const real = (id) => registry.items.filter((i) => i.meta?.family === id).length;
      const wrong = [];
      for (const [id, { label }] of Object.entries(catalog.categories)) {
        const seen = await side.getByRole("link", { name: new RegExp(`^${label.replace(/[&/]/g, "\\$&")}\\s*\\d+$`) }).innerText();
        if (Number(seen.match(/(\d+)\s*$/)?.[1]) !== real(id)) wrong.push(`${label} : ${seen} contre ${real(id)}`);
      }
      expect("chaque compte est celui du registre", wrong.length === 0, wrong.join(" ; "));
      const hero = await page.getByRole("list", { name: "Ce que contient le dépôt" }).getByRole("link").allInnerTexts();
      const parts = ["sections", "cta", "effects", "agent-ui", "charts", "interactions"].reduce((n, id) => n + real(id), 0);
      expect("les chiffres de l'accueil aussi", Number(hero[0].match(/\d+/)[0]) === parts && Number(hero.at(-1).match(/\d+/)[0]) === real("skills"), hero.join(" "));

      await side.getByRole("button", { name: "Déplier Skills" }).click();
      const fold = side.getByRole("button", { name: "Replier Skills" });
      const branch = side.locator(`[id="${await fold.getAttribute("aria-controls")}"]`);
      expect("une section se déplie", (await branch.getByRole("link").count()) === real("skills"));
      await fold.click();
      expect("et se replie", (await branch.count()) === 0);

      await page.keyboard.press("/");
      const field = page.getByRole("searchbox", { name: "Chercher dans le catalogue" });
      expect("la touche / mène à la recherche", await field.evaluate((e) => e === document.activeElement));
      await page.keyboard.type("orb");
      const first = () => side.getByRole("link").first().innerText();
      await until(first, (t) => t.startsWith("Thinking Orb"));
      const kept = await side.getByRole("link").count();
      expect("la liste se réduit à la frappe, la plus proche d'abord", kept < 20 && (await first()).startsWith("Thinking Orb"), `${kept}, ${await first()}`);
      expect("chaque réponse dit ce qu'elle est et d'où elle vient", /Effet/.test(await first()) && (await first()).split("\n").length >= 3, await first());
      await field.fill("un graphiqe");
      expect("une faute de frappe est lue, et c'est dit", await until(() => side.getByText(/Résultats pour/).isVisible(), Boolean));
      await field.fill("zeppelin code");
      expect("un mot inconnu est annoncé, le reste répond quand même", (await until(() => side.getByText(/Rien pour «\s*zeppelin\s*»/).isVisible(), Boolean)) && (await side.getByRole("link").count()) > 0);
      await field.fill("zzzz");
      expect("sans résultat, un conseil", await until(() => side.getByText(/Rien pour/).isVisible(), Boolean));
      await page.keyboard.press("Escape");
      expect("Échap efface", (await field.inputValue()) === "");
      await page.keyboard.press("Control+k");
      await page.keyboard.type("liquid chrome");
      await until(() => side.getByRole("link", { name: /^Liquid Chrome Sphere/ }).count(), (n) => n > 0);
      await page.keyboard.press("Enter");
      await page.getByRole("heading", { level: 1, name: "Liquid Chrome Sphere" }).waitFor();
      expect("Ctrl K, deux mots, Entrée : on y est", at(page) === "/effects/liquid-chrome-sphere");
      await field.fill("");
      expect("la page ouverte est marquée dans la liste", await until(() => side.locator('[aria-current="page"]').first().isVisible(), Boolean));
    }),
  () =>
    scene("aller et retour", async (page, expect) => {
      const far = plates(page).last().getByRole("link");
      await far.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const left = await page.evaluate(() => scrollY);
      await far.click();
      await page.getByRole("region", { name: "Studio" }).waitFor();
      expect("une nouvelle page s'ouvre en haut", (await page.evaluate(() => scrollY)) === 0);
      await page.goBack();
      await page.getByRole("heading", { level: 2, name: "Le catalogue" }).waitFor();
      const back = await until(() => page.evaluate(() => scrollY), (y) => Math.abs(y - left) < 80, 3000);
      expect("le retour rend la position quittée", Math.abs(back - left) < 80, `${left} puis ${back}`);
    }),
  () =>
    scene(
      "globe en direct",
      async (page, expect) => {
        const live = page.getByRole("region", { name: "En direct" });
        expect("un lien vers la section y mène dès l'ouverture", await until(() => live.evaluate((e) => Math.abs(e.getBoundingClientRect().top) < 120), Boolean));
        expect("sans compteur branché, « Demo Mode » le dit", await live.getByText("Demo Mode", { exact: true }).isVisible());
        expect("et la phrase aussi", await live.getByText(/exemple\. Personne n’est compté/).isVisible());
        expect("trois chiffres", (await live.locator("dd").allInnerTexts()).every((v) => /^\d+$/.test(v)) && (await live.locator("dt").count()) === 3);
        const globe = live.getByRole("group", { name: /Globe/ });
        expect("les lieux se lisent sans le dessin", (await globe.getByRole("listitem").count()) === 8);
        const shot = async () => (await globe.locator("canvas").screenshot()).toString("base64");
        const before = await shot();
        const box = await globe.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2, { steps: 5 });
        await page.mouse.up();
        expect("le globe tourne sous la main", (await shot()) !== before);
      },
      { path: "/#live" },
    ),
  () =>
    scene(
      "démo commentée",
      async (page, expect) => {
        const card = page.getByRole("complementary", { name: "Fiche UX" });
        const text = await card.innerText();
        expect("la fiche dit l'inspiration, pourquoi, quand et quand pas", ["Inspiration", "Pourquoi", "À utiliser", "À éviter"].every((w) => text.toLowerCase().includes(w.toLowerCase())), text.slice(0, 120));
        const slider = page.getByRole("region", { name: "Studio" }).getByRole("slider").first();
        if (await slider.count()) {
          await slider.focus();
          await page.keyboard.press("End");
        }
        await page.getByRole("button", { name: "Copy Prompt" }).first().click();
        const prompt = await until(() => clip(page), Boolean);
        expect("le prompt porte les raisons du geste", /Principes UX à garder/.test(prompt) && /À éviter/.test(prompt), prompt.slice(0, 160));
      },
      { path: "/demos/spring-sheet-drawer" },
    ),
  () =>
    scene(
      "moteurs : la matrice et une recette",
      async (page, expect) => {
        expect("quatorze moteurs", (await page.locator('main a[href^="/engines/"]').evaluateAll((l) => new Set(l.map((a) => a.getAttribute("href"))).size)) === catalog.counts.engines);
        const answer = () => page.getByRole("region", { name: /Quel outil choisir/ }).innerText();
        const before = await answer();
        await page.getByRole("radiogroup", { name: /Quel outil choisir/ }).locator("label").nth(3).click();
        expect("un autre besoin, un autre conseil", (await until(answer, (t) => t !== before)) !== before);
        await page.locator('main a[href="/engines/konva"]').first().click();
        await page.getByRole("heading", { level: 1, name: /Konva/ }).waitFor();
        const stage = page.getByRole("region", { name: "Recettes" });
        expect("la recette tourne dans la page", await until(() => stage.locator("canvas").count(), (n) => n > 0, 8000));
        await page.getByRole("button", { name: "Copy Prompt" }).click();
        const prompt = await until(() => clip(page), Boolean);
        expect("le prompt dit la licence et la recette", /MIT/.test(prompt) && !/\{\{/.test(prompt), prompt.slice(0, 120));
      },
      { path: "/engines" },
    ),
  () =>
    scene(
      "page futuriste : le code n'arrive que si l'on s'en approche",
      async (page, expect) => {
        const asked = [];
        page.on("request", (r) => /code\.watch-atelier/.test(r.url()) && asked.push(r.url()));
        const take = page.getByRole("region", { name: "watch-atelier.tsx" });
        await page.waitForTimeout(600);
        expect("la fiche s'ouvre sans lui", (await take.count()) === 0 && asked.length === 0, asked.length);
        const tall = () => page.evaluate(() => document.documentElement.scrollHeight);
        const before = await tall();
        await page.getByRole("button", { name: "Copy Code" }).first().click();
        const code = await until(() => clip(page), Boolean);
        expect("Copy Code donne quand même le fichier entier", code.startsWith('"use client";') && /export function \w+\(/.test(code) && /[;}]\n$/.test(code), `${code.slice(0, 60)} … ${code.slice(-40)}`);
        await page.getByRole("tab", { name: "Prompt" }).scrollIntoViewIfNeeded();
        await take.waitFor();
        expect("il prend la place gardée pour lui", (await tall()) === before, `${before} puis ${await tall()}`);
        expect("le code affiché est celui que l'on copie", (await take.innerText()).trim() === code.trim());
        await page.getByRole("tab", { name: "Prompt" }).click();
        const prompt = page.getByRole("region", { name: "Prompt pour l’agent" });
        await prompt.waitFor();
        expect("le prompt porte le code", (await prompt.innerText()).includes(code.trim().slice(-300)));
      },
      { path: "/pages/watch-atelier" },
    ),
  () =>
    scene(
      "cent sites : les filtres, la copie, la souris",
      async (page, expect) => {
        const list = await page.evaluate(() => fetch("/registry/index.json").then((r) => r.json())).then(({ items }) => items.filter((i) => i.meta?.family === "saas"));
        const cards = page.locator("main .plate");
        const count = async (wanted) => (await until(() => cards.count(), (n) => n === wanted)) === wanted;
        expect("tous les sites y sont, et la section les compte", list.length === catalog.counts.saas && (await count(list.length)), `${await cards.count()} cartes, ${list.length} au registre`);
        const pick = (group, name) => page.getByRole("group", { name: group }).getByRole("button", { name, exact: true }).click();
        const dark = list.filter((i) => i.meta.moods.includes("Dark"));
        await pick("Ambiance", "Dark");
        expect("une ambiance réduit la liste", dark.length > 5 && (await count(dark.length)), `${await cards.count()} pour ${dark.length}`);
        const both = dark.filter((i) => i.meta.hero === "Terminal");
        await pick("Hero", "Terminal");
        expect("un hero la réduit encore, et l'adresse le garde", (await count(both.length)) && /mood=dark/.test(page.url()) && /hero=terminal/.test(page.url()), `${await cards.count()} pour ${both.length}, ${page.url()}`);
        await page.getByRole("button", { name: "Effacer les filtres" }).click();
        expect("tout revient d'un geste", await count(list.length));
        const card = cards.first();
        const [site] = catalog.saas;
        /** Les scripts demandés par la page, ou par le cadre qu'on lui passe. */
        const scripts = (place) => place.evaluate((el) => (el?.contentWindow ?? window).performance.getEntriesByType("resource").map((r) => r.name).filter((name) => /\.js(\?|$)/.test(name)));
        const early = await scripts(page);
        await card.getByRole("button", { name: `Copy Code, ${site.title}` }).click();
        const code = await until(() => clip(page), Boolean);
        // Une phrase du site : elle se retrouve telle quelle dans le script qui le porte.
        const phrase = code.match(/title="([^"\\&{}\u00a0]{20,})"/)?.[1];
        const carriers = (files) => page.evaluate(async ([all, text]) => (await Promise.all(all.map((file) => fetch(file).then((r) => r.text())))).filter((body) => body.includes(text)).length, [files, phrase]);
        expect("la galerie n'a chargé le code d'aucun site", phrase && early.length > 0 && (await carriers(early)) === 0, `${early.length} scripts, « ${phrase} »`);
        expect("le code se copie sans ouvrir la fiche", code.startsWith('"use client";') && /export function \w+Page\(/.test(code), code.slice(0, 80));
        await card.getByRole("button", { name: `Copy Prompt, ${site.title}` }).click();
        const prompt = await until(() => clip(page), (t) => t !== code);
        expect("le prompt porte la demande et le code", prompt.includes(code.trim()) && prompt.length > code.length + 1500, prompt.slice(0, 120));
        await card.hover({ position: { x: 40, y: 40 } });
        const frame = page.locator("main iframe");
        const src = await until(async () => ((await frame.count()) === 1 ? frame.getAttribute("src") : ""), Boolean);
        expect("la souris ouvre le vrai site dans sa carte", src?.endsWith(`/preview/saas/${site.name}`), src);
        await until(() => frame.evaluate((f) => f.contentDocument?.querySelectorAll("[data-part]").length ?? 0), (n) => n > 8, 15000);
        expect("et lui seul apporte son code", (await carriers(await scripts(frame))) === 1);
        await page.mouse.move(4, 4);
        expect("et le referme en partant", (await until(() => frame.count(), (n) => n === 0)) === 0);
      },
      { path: "/saas" },
    ),
  () =>
    scene(
      "un site : l'analyse conduit l'aperçu",
      async (page, expect) => {
        const [first, second] = catalog.saas;
        const panel = page.getByRole("complementary", { name: "Breakdown" });
        const link = panel.locator('a[target="_blank"]');
        expect("l'analyse dit d'où vient le site", /^https:\/\//.test(await link.getAttribute("href")) && (await link.getAttribute("rel")).includes("noreferrer"));
        const reference = (await link.innerText()).split(",")[0];
        const titles = await panel.getByRole("heading", { level: 3 }).allInnerTexts();
        expect("pourquoi il fonctionne, de quoi il est fait, pour qui", titles.length === 3, titles.join(", "));
        const frame = page.getByRole("region", { name: "Aperçu" }).locator("iframe");
        const inside = (read) => frame.evaluate(read);
        await until(() => inside((f) => f.contentDocument.querySelectorAll("[data-part]").length), (n) => n > 8, 15000);
        const top = () => inside((f) => f.contentWindow.scrollY);
        const reasons = panel.locator('a[href*="?part="]');
        expect("trois principes, chacun mène à une section", (await reasons.count()) === 3);
        await reasons.last().click();
        expect("en cliquer un conduit l'aperçu", (await until(top, (y) => y > 200)) > 200 && at(page) === `/saas/${first.name}`, await top());
        const strip = page.getByRole("navigation", { name: "Sections du site" });
        await strip.getByRole("link", { name: "Tarifs" }).click();
        expect("la section montrée est marquée", await until(() => strip.getByRole("link", { name: "Tarifs" }).getAttribute("aria-current").then((v) => v === "true"), Boolean));
        await panel.getByRole("button", { name: "Copy Prompt" }).click();
        const prompt = await until(() => clip(page), Boolean);
        expect("le prompt donne la structure, les couleurs, le mouvement et le code", ["## Structure", "## Réglages", "## Mouvement", '"use client";'].every((part) => prompt.includes(part)), prompt.slice(0, 200));
        const fold = page.getByRole("button", { name: "Breakdown" });
        await fold.click();
        expect("l'analyse se replie", (await panel.count()) === 0 && (await fold.getAttribute("aria-expanded")) === "false");
        await page.getByRole("link", { name: `Suivante\u00a0: ${second.title}` }).click();
        await page.getByRole("heading", { level: 1, name: second.title }).waitFor();
        expect("le site suivant la garde repliée", (await panel.count()) === 0);
        await page.keyboard.press("Control+k");
        await page.keyboard.type(reference);
        const found = page.getByRole("navigation", { name: "Catalogue" }).getByRole("link", { name: new RegExp(`^${first.title}`) });
        expect("la recherche le trouve par le nom de sa référence", (await until(() => found.count(), (n) => n > 0)) > 0);
      },
      { path: `/saas/${catalog.saas[0].name}` },
    ),
  () =>
    scene(
      "kit : situations, fichiers, copies",
      async (page, expect) => {
        const frame = page.getByRole("region", { name: "Aperçu" }).locator("iframe");
        const first = await frame.getAttribute("src");
        await page.getByRole("radiogroup", { name: "Situation" }).getByRole("radio").nth(1).click();
        const next = await until(() => frame.getAttribute("src"), (s) => s !== first);
        expect("une situation change l'aperçu", next !== first && /state=/.test(next), next);
        await page.getByRole("radiogroup", { name: "Largeur" }).getByRole("radio", { name: /Téléphone/ }).click();
        expect("en largeur de téléphone", (await until(() => frame.evaluate((f) => f.contentWindow.innerWidth), (w) => w === 390)) === 390);
        const tree = page.getByRole("tree", { name: "Fichiers du kit" });
        expect("l'arborescence montre les fichiers", (await tree.getByRole("treeitem").count()) >= 4);
        await page.getByRole("button", { name: "Copy Prompt" }).click();
        expect("le prompt est rempli", !/\{\{/.test(await until(() => clip(page), Boolean)));
      },
      { path: "/kits/agent-control-room" },
    ),
  () =>
    scene(
      "le tiroir, sur téléphone",
      async (page, expect) => {
        expect("la barre latérale est rangée", !(await page.getByRole("complementary", { name: "Navigation" }).isVisible()));
        await page.getByRole("button", { name: "Ouvrir le menu" }).click();
        const menu = page.getByRole("dialog", { name: "Menu" });
        await menu.waitFor();
        await page.waitForTimeout(400);
        const wide = await menu.evaluate((e) => e.getBoundingClientRect().toJSON());
        expect("il laisse voir la page", wide.left === 0 && wide.width < 390 * 0.9, wide.width);
        const small = await menu.getByRole("link").evaluateAll((l) => l.filter((a) => a.getBoundingClientRect().height > 0 && a.getBoundingClientRect().height < 32).length);
        expect("les lignes se touchent du doigt", small === 0, small);
        await menu.getByRole("link", { name: /^Skills/ }).click();
        await page.getByRole("heading", { level: 1, name: "Skills" }).waitFor();
        expect("il se ferme en changeant de page", at(page) === "/skills" && (await page.locator("dialog[open]").count()) === 0);
        await page.getByRole("button", { name: "Chercher" }).click();
        const field = menu.getByRole("searchbox");
        expect("la loupe mène droit au champ", await until(() => field.evaluate((e) => e === document.activeElement), Boolean));
        await page.keyboard.type("tiroir");
        await menu.getByRole("link", { name: /Sheet Drawer/ }).first().click();
        const there = await until(() => at(page), (path) => /sheet/.test(path));
        expect("une réponse ouvre sa page et referme le menu", (await until(() => menu.count(), (n) => n === 0)) === 0 && /sheet/.test(there), there);
      },
      { width: 390, height: 844, hasTouch: true, isMobile: true },
    ),
  () =>
    scene(
      "fiche : ce qu'elle demande, et où aller à la place",
      async (page, expect) => {
        const facts = page.locator("section", { has: page.getByRole("heading", { name: "Ce qu’elle demande" }) }).last();
        const text = await facts.innerText();
        expect("le poids, les navigateurs et les vérifications y sont", /\d\sKo compressés/.test(text) && /Firefox 128/.test(text) && /\d+, jouées/.test(text), text.replace(/\s+/g, " "));
        expect("un besoin dit ce qui se passe sans lui", /Sinon\s?: il garde sa hauteur/.test(text));
        expect("les types cités par les props se lisent", await page.getByRole("region", { name: "Types cités par les props" }).isVisible());
        await page.getByRole("main").getByRole("link", { name: "Combo Box", exact: true }).click();
        await page.getByRole("heading", { level: 1, name: "Combo Box" }).waitFor();
        expect("« Éviter » mène à la pièce qui convient", at(page) === "/interactions/combo-box");
      },
      { path: "/interactions/text-field" },
    ),
  () =>
    scene(
      "skills : un domaine à la fois",
      async (page, expect) => {
        const rows = () => page.locator('main a[href^="/skills/"]').count();
        const all = await rows();
        const pick = page.getByRole("group", { name: "Domaines" }).getByRole("button").first();
        await pick.click();
        const some = await until(rows, (n) => n < all);
        expect("un domaine réduit la liste, et l'adresse le garde", some > 0 && some < all && new URL(page.url()).searchParams.has("domain"), `${all} puis ${some}`);
      },
      { path: "/skills" },
    ),
  () =>
    scene("clair, sombre, mouvement", async (page, expect) => {
      expect("le site s'ouvre en noir, même sur un système en clair", (await root(page, "mode")) === "dark" && (await page.evaluate(() => getComputedStyle(document.body.firstElementChild.firstElementChild).backgroundColor)) === "rgb(5, 5, 5)");
      await page.getByRole("button", { name: "Passer en clair" }).click();
      await page.getByRole("button", { name: "Reduced Motion" }).click();
      await page.reload({ waitUntil: "load" });
      expect("les deux choix survivent au rechargement", (await root(page, "mode")) === "light" && (await root(page, "motion")) === "reduce");
      await page.getByRole("button", { name: "Passer en sombre" }).click();
      expect("et se défont", (await root(page, "mode")) === "dark");
    }),
  () =>
    scene("clavier", async (page, expect) => {
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Aller au contenu" });
      expect("premier Tab : lien d'évitement visible", (await skip.evaluate((e) => e === document.activeElement && e.getBoundingClientRect().top >= 0)) === true);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(100);
      expect("il mène au contenu", await page.evaluate(() => document.activeElement?.id === "content"));
      const link = page.getByRole("navigation", { name: "Catalogue" }).getByRole("link", { name: /^Skills/ });
      await link.focus();
      await page.keyboard.press("Enter");
      await page.getByRole("heading", { level: 1, name: "Skills" }).waitFor();
      await page.waitForTimeout(300);
      expect("après navigation, le focus est au contenu", await page.evaluate(() => document.activeElement?.id === "content"));
      expect("la rubrique est annoncée", (await link.getAttribute("aria-current")) === "page");
    }),
  () =>
    scene(
      "mouvement réduit du système",
      async (page, expect) => {
        const show = page.getByRole("region", { name: "Pièce en démonstration" });
        await page.waitForTimeout(3000);
        expect("la page entière reste une affiche", (await show.locator("iframe").count()) === 0 && (await show.getByRole("slider").count()) === 0);
        await show.getByTitle("Liquid Chrome Sphere", { exact: true }).click();
        await show.getByRole("link", { name: "Ouvrir le Studio" }).waitFor();
        await page.waitForTimeout(400);
        const shot = async () => (await show.locator("> div").first().screenshot()).toString("base64");
        const first = await shot();
        await page.waitForTimeout(900);
        expect("la grande scène est une image fixe", (await shot()) === first && first.length > 6000, first.length);
        await page.locator("#catalog").scrollIntoViewIfNeeded();
        const step = () => plates(page).nth(3).locator("[data-plate]").innerText();
        // L'aperçu se charge à l'approche : le comparer avant qu'il soit là ne dirait rien.
        await until(step, (text) => text.trim());
        await page.waitForTimeout(600);
        const text = await step();
        await page.waitForTimeout(2600);
        expect("les aperçus aussi", (await step()) === text, `${text} puis ${await step()}`);
      },
      { colorScheme: "dark", reducedMotion: "reduce" },
    ),
  () =>
    scene(
      "votre marque : une couleur, partout",
      async (page, expect) => {
        const panel = page.getByRole("dialog", { name: "Votre marque" });
        const opener = page.getByRole("button", { name: "Votre marque" });
        const code = panel.getByRole("textbox", { name: "Couleur", exact: true });
        const day = page.locator('.piece-stage [role="gridcell"] span[class*="bg-mark font-medium"]').first();
        const back = (at) => at.evaluate((el) => getComputedStyle(el).backgroundColor);
        await day.waitFor();
        const plain = await back(day);
        await opener.click();
        await code.fill("bleu");
        expect("un mot n'est pas une couleur : le champ le dit", (await panel.getByText("Un code à trois ou six signes").count()) === 1 && (await back(day)) === plain);
        await code.fill("2563eb");
        expect("la pièce prend la couleur aussitôt", (await until(() => back(day), (c) => c === "rgb(37, 99, 235)")) === "rgb(37, 99, 235)", await back(day));
        expect("le site garde les siennes", (await back(page.getByRole("button", { name: "Copy Code" }).first())) !== "rgb(37, 99, 235)");
        await panel.getByRole("slider", { name: "Arrondi" }).fill("16");
        expect("l'arrondi aussi", (await page.locator(".piece-stage").evaluate((el) => getComputedStyle(el).getPropertyValue("--sr-radius-control").trim())) === "16px");
        await panel.getByRole("button", { name: "Copier les variables" }).click();
        const css = await until(() => clip(page), (t) => t.includes(":root"));
        expect("les variables se posent telles quelles, une valeur par mode", /:root \{[^}]*--sr-mark: #2563eb;[^}]*--sr-radius-control: 16px;/.test(css) && /\.dark,[^{]*\{[^}]*--sr-mark: #/.test(css), css);
        await page.keyboard.press("Escape");
        expect("Échap referme et rend le focus au bouton", !(await panel.isVisible()) && (await opener.evaluate((el) => el === document.activeElement)));
        await page.getByRole("button", { name: "Copy Code" }).first().click();
        const file = await until(() => clip(page), (t) => t.includes("use client"));
        expect("le fichier copié porte la marque", file.includes("--sr-mark: light-dark(#2563eb, #2563eb);") && file.includes("--sr-radius-control: 16px;"), file.match(/--sr-mark: .+/)?.[0]);
        expect("le code affiché aussi", (await page.getByRole("region", { name: /fichier complet/ }).innerText()).includes("--sr-mark: light-dark(#2563eb, #2563eb);"));
        await page.getByRole("button", { name: "Copy Prompt" }).first().click();
        const prompt = await until(() => clip(page), (t) => t.startsWith("Ajoute"));
        expect("le prompt dit de la poser une seule fois", prompt.includes("## Marque") && prompt.includes("--sr-mark: #2563eb;"));
        await page.goto(`${base}/preview/kits/agent-control-room`);
        const own = () => page.locator(".branded").first().evaluate((el) => getComputedStyle(el).getPropertyValue("--sr-mark").trim());
        expect("un kit la reprend, et elle survit au rechargement", (await until(own, Boolean)).includes("#2563eb"), await own());
        await page.goto(`${base}/interactions/calendar-picker`);
        await day.waitFor();
        await opener.click();
        await panel.getByRole("button", { name: "Effacer" }).click();
        expect("Effacer rend le noir et blanc", (await until(() => back(day), (c) => c === plain)) === plain);
      },
      { path: "/interactions/calendar-picker" },
    ),
  () =>
    scene(
      "textes anglais : ce que l'on copie, et rien d'autre",
      async (page, expect) => {
        const copy = async (name, ready) => {
          await page.getByRole("button", { name }).first().click();
          return until(() => clip(page), ready);
        };
        const shown = page.getByRole("region", { name: /fichier complet/ });
        await shown.waitFor();
        expect("en français au départ", (await shown.innerText()).includes('approve: "Approuver"'));
        await page.getByRole("radio", { name: "Anglais" }).check({ force: true });
        expect("le code affiché change", (await until(() => shown.innerText(), (t) => t.includes("Approve"))).includes('approve: "Approve"'));
        const code = await copy("Copy Code", (t) => t.includes("use client"));
        expect("le fichier copié est celui que l'on voit", code.includes('approve: "Approve"') && !code.includes('"Approuver"'));
        const prompt = await copy("Copy Prompt", (t) => t.startsWith("Ajoute"));
        expect("l'agent sait dans quelle langue écrire", prompt.includes('approve: "Approve"') && prompt.includes("Les textes d'interface de ces pièces sont en anglais."));
        await page.getByRole("tab", { name: "Install" }).click();
        const line = page.getByText(/shadcn@latest add/).first();
        expect("la commande installe la version anglaise", installs(await line.innerText())[0] === "en/approval-card", await line.innerText());
        expect("l'aperçu garde les textes du site", (await page.locator(".piece-stage").innerText()).includes("Refuser"));
        await page.goto(`${base}/transitions/toast-glide`);
        await page.getByRole("tab", { name: "Install" }).click();
        expect("une transition n'a pas de texte : ni choix, ni autre adresse", (await page.getByRole("radio", { name: "Anglais" }).count()) === 0 && !(await line.innerText()).includes("/en/"), await line.innerText());
        await page.goto(`${base}/agent-ui/approval-card`);
        await page.getByRole("radio", { name: "Français" }).check({ force: true });
        expect("et le retour au français est entier", (await until(() => shown.innerText(), (t) => t.includes("Approuver"))).includes('approve: "Approuver"'));
      },
      { path: "/agent-ui/approval-card" },
    ),
  () =>
    scene(
      "sélection : plusieurs pièces, un seul prompt",
      async (page, expect) => {
        const bar = page.getByRole("status").filter({ hasText: "Ouvrir la sélection" });
        await page.getByRole("button", { name: /^Sélection\s?: Approval Card$/ }).click();
        expect("une carte s'ajoute sans quitter le catalogue", (await until(() => bar.innerText().catch(() => ""), Boolean)).startsWith("1 pièce") && at(page) === "/agent-ui");
        await page.goto(`${base}/interactions/calendar-picker`);
        const add = page.getByRole("button", { name: "Sélection", exact: true });
        await add.click();
        expect("depuis sa fiche, avec ses réglages", (await add.getAttribute("aria-pressed")) === "true" && (await until(() => bar.innerText(), (t) => t.startsWith("2 pièces"))).startsWith("2 pièces"));
        const preset = page.getByRole("group", { name: "Réglages prêts" }).getByRole("button").nth(1);
        const label = await preset.innerText();
        await preset.click();
        await page.reload();
        expect("les réglages changés après suivent, et se retrouvent au retour", (await until(() => preset.getAttribute("aria-pressed"), (v) => v === "true")) === "true", label);
        await bar.getByRole("link", { name: "Ouvrir la sélection" }).click();
        await page.getByRole("heading", { name: "Votre sélection" }).waitFor();
        await page.getByRole("textbox", { name: "Ce que vous construisez" }).fill("Une page de remboursements.");
        const read = async () => {
          await page.getByRole("button", { name: "Copy Prompt" }).click();
          return until(() => clip(page), (t) => t.startsWith("Construis"));
        };
        const full = await read();
        expect("un seul prompt : le but, les deux pièces et leur code", full.includes("## Ce que je construis\nUne page de remboursements.") && full.includes("## components/approval-card.tsx") && full.includes("## components/calendar-picker.tsx") && (full.match(/const Tokens/g) ?? []).length === 2, full.slice(0, 300));
        await page.getByRole("switch", { name: "Joindre le code des pièces" }).click();
        const short = await until(read, (t) => !t.includes("const Tokens"));
        expect("sans le code : une commande installe tout", installs(short).join(" ") === "approval-card calendar-picker" && !short.includes("const Tokens") && short.includes("@/components/sillage/agent-ui/approval-card"), short.slice(0, 500));
        await page.getByRole("button", { name: "Copier le lien" }).click();
        const link = await until(() => clip(page), (t) => t.includes("/selection?p="));
        await page.getByRole("button", { name: "Tout retirer" }).click();
        expect("tout retirer vide la page", (await until(() => page.getByRole("button", { name: "Copy Prompt" }).count(), (n) => n === 0)) === 0);
        // Un ensemble qui contient déjà la carte d'accord, mais pas le calendrier : le lien n'ajoutera que lui.
        const set = catalog.sets.find((s) => s.pieces.includes("approval-card") && !s.pieces.includes("calendar-picker"));
        const kept = (count) => until(() => page.getByRole("button", { name: /^Retirer / }).count(), (n) => n === count);
        await page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: set.title, exact: true }) }).getByRole("button", { name: /^Ajouter ces / }).click();
        expect("un ensemble prêt ajoute les siennes", (await kept(set.pieces.length)) === set.pieces.length, set.title);
        await page.goto(link);
        expect("un lien partagé complète, sans doublon ni perte", (await kept(set.pieces.length + 1)) === set.pieces.length + 1 && !page.url().includes("?p="), page.url());
      },
      { path: "/agent-ui" },
    ),
  () =>
    scene(
      "sans script : la page se lit, ses liens fonctionnent",
      async (page, expect) => {
        expect("le titre est celui de la pièce", (await page.getByRole("heading", { level: 1 }).innerText()) === "Data Grid" && (await page.title()).startsWith("Data Grid, "));
        const main = await page.getByRole("main").innerText();
        expect("la fiche, les props et le code y sont", ["Éviter", "Props", "Ce qu’elle demande", "export function DataGrid"].every((w) => main.includes(w)), main.slice(0, 200));
        await page.getByRole("navigation", { name: "Fil d’Ariane" }).getByRole("link").click();
        await page.getByRole("heading", { level: 1, name: catalog.categories.charts.label }).waitFor();
        expect("le fil mène à la famille, avec toutes ses cartes", at(page) === "/charts" && (await page.locator(".plate").count()) === familyOf("charts").length);
      },
      { path: "/charts/data-grid", javaScriptEnabled: false },
    ),
  () =>
    scene("réseau lent : ce que l'on fait avant que le site soit prêt n'est pas perdu", async (page, expect) => {
      // Les scripts arrivent une seconde et demie après la page, déjà lisible.
      await page.route(/\/assets\/.*\.js/, async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await page.goto(`${base}/effects`, { waitUntil: "commit" });
      const field = page.getByRole("searchbox", { name: "Chercher dans le catalogue" });
      await field.click();
      await page.keyboard.type("orb");
      const early = await page.locator("#root[data-page]").count();
      await page.locator("#root:not([data-page])").waitFor();
      expect("la recherche commencée avant continue après", early === 1 && (await field.inputValue()) === "orb" && (await field.evaluate((e) => e === document.activeElement)), `${early}, « ${await field.inputValue()} »`);
      const first = page.getByRole("navigation", { name: "Catalogue" }).getByRole("link").first();
      expect("et elle répond", (await until(() => first.innerText(), (t) => t.startsWith("Thinking Orb"))).startsWith("Thinking Orb"));
      await page.keyboard.type("i");
      expect("les lettres suivantes s'ajoutent", (await field.inputValue()) === "orbi");
      await page.goto(`${base}/skills/search-indexing-audit`, { waitUntil: "commit" });
      await page.getByRole("button", { name: "Copy SKILL.md" }).click();
      const soon = await page.locator("#root[data-page]").count();
      await page.locator("#root:not([data-page])").waitFor();
      const method = await until(() => clip(page), (t) => t.startsWith("---"));
      expect("un bouton pressé avant fait son travail après", soon === 1 && /^name: search-indexing-audit$/m.test(method), `${soon}, « ${method.slice(0, 60)} »`);
    }),
  () =>
    scene(
      "adresse inconnue",
      async (page, expect) => {
        const answer = await page.request.get(`${base}/effects/n-existe-pas`);
        expect("la réponse le dit aux moteurs", answer.status() === 404 && (await answer.text()).includes('content="noindex"'), answer.status());
        expect("la page le dit aux personnes", (await page.getByRole("heading", { level: 1 }).count()) === 1 && (await page.title()).startsWith("Page introuvable"), await page.title());
        await page.getByRole("main").getByRole("link").first().click();
        expect("et propose une sortie", (await until(() => at(page), (path) => path !== "/effects/n-existe-pas")) !== "/effects/n-existe-pas" && !(await until(() => page.title(), (t) => !t.startsWith("Page introuvable"))).startsWith("Page introuvable"));
      },
      { path: "/effects/n-existe-pas", quiet: /404/ },
    ),
  () =>
    scene(
      "réglages dans l'adresse, et ce que dit un lien partagé",
      async (page, expect) => {
        const slider = page.getByRole("region", { name: "Studio" }).getByRole("slider", { name: "Épaisseur" });
        expect("une adresse à elle seule rouvre la pièce réglée", (await slider.inputValue()) === "3.5", await slider.inputValue());
        await slider.focus();
        await page.keyboard.press("End");
        const top = await slider.inputValue();
        const search = await until(() => new URL(page.url()).search, (s) => s.includes(`=${top}`));
        expect("un réglage changé s'y écrit", search.includes(`=${top}`), search);
        await page.reload({ waitUntil: "load" });
        expect("et survit au rechargement", (await until(() => slider.inputValue(), (v) => v === top)) === top);
        await page.getByRole("button", { name: "Reset" }).click();
        expect("au réglage de départ, l'adresse redevient courte", (await until(() => new URL(page.url()).search, (s) => s === "")) === "", page.url());

        const share = () => page.evaluate(() => [document.title, document.querySelector('meta[property="og:title"]').content, new URL(document.querySelector('meta[property="og:image"]').content).pathname]);
        const [before] = await share();
        await page.getByRole("link", { name: /^Suivante/ }).click();
        const [title, shared, image] = await until(share, ([t]) => t !== before);
        expect("titre et image suivent quand on change de page", title === shared && image === `/share/${at(page).split("/")[2]}.jpg` && (await page.request.get(base + image)).ok(), `${title}, ${shared}, ${image}`);
      },
      { path: "/effects/border-beam?thickness=3.5" },
    ),
  () =>
    scene(
      "aller et retour, catalogue ouvert en entier",
      async (page, expect) => {
        const card = plates(page).nth(60);
        await page.locator("#root:not([data-page])").waitFor();
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        const place = () => card.evaluate((e) => Math.round(e.getBoundingClientRect().top)).catch(() => Infinity);
        const left = await place();
        await card.getByRole("link").click();
        await page.getByRole("region", { name: "Studio" }).waitFor();
        await page.goBack();
        const back = await until(place, (top) => Math.abs(top - left) < 80, 4000);
        expect("la carte ouverte est encore là, à sa place", Math.abs(back - left) < 80, `${left} puis ${back}`);
      },
      { path: "/?all=1", width: 390, height: 844, hasTouch: true, isMobile: true },
    ),
  () =>
    scene(
      "version anglaise",
      async (page, expect) => {
        const studio = page.getByRole("region", { name: "Studio" });
        await page.getByRole("link", { name: "English" }).first().click();
        await page.waitForURL(/\/en\//);
        const slider = studio.getByRole("slider", { name: "Thickness" });
        expect("la même pièce s'ouvre en anglais, avec ses réglages", at(page) === "/en/effects/border-beam" && (await slider.inputValue()) === "3.5" && (await page.evaluate(() => document.documentElement.lang)) === "en", page.url());
        await page.getByRole("button", { name: "Copy Code" }).first().click();
        const code = await until(() => clip(page), Boolean);
        expect("le code copié est en anglais", /@default/.test(code) && !/[éèàùç«»]/.test(code) && code.includes("thickness={3.5}"), code.match(/.{0,40}[éèàùç«»].{0,40}/)?.[0]);
        await page.getByRole("button", { name: "Copy Prompt" }).first().click();
        const prompt = await until(() => clip(page), (t) => t !== code);
        expect("le prompt aussi, code compris", prompt.startsWith("Add the BorderBeam component") && prompt.includes("thickness={3.5}") && !/[éèàùç«»]/.test(prompt), prompt.match(/.{0,40}[éèàùç«»].{0,40}/)?.[0] ?? prompt.slice(0, 120));
        await page.getByRole("tab", { name: "Install" }).click();
        const install = await page.getByRole("tabpanel").innerText();
        expect("la commande installe la version anglaise", /shadcn@latest add \S+\/en\/border-beam\b/.test(install), install.slice(0, 160));
        await page.keyboard.press("Control+k");
        await page.getByRole("combobox").or(page.getByRole("searchbox")).first().fill("invoice");
        const found = page.getByRole("option").or(page.getByRole("navigation", { name: "Catalog" }).getByRole("link"));
        expect("la recherche comprend l'anglais", (await until(() => found.count(), Boolean)) > 0);
        await page.goto(`${base}/en/skills/search-indexing-audit`);
        await page.getByRole("button", { name: "Copy SKILL.md" }).click();
        const method = await until(() => clip(page), (t) => t.startsWith("---"));
        expect("un skill se copie en anglais", /^name: search-indexing-audit$/m.test(method) && method.includes("## When to use it"), method.slice(0, 120));
        await page.getByRole("link", { name: "Français" }).first().click();
        await page.waitForURL((url) => !url.pathname.startsWith("/en/"));
        expect("et l'on revient au français sur la même page", at(page) === "/skills/search-indexing-audit" && (await page.evaluate(() => document.documentElement.lang)) === "fr", page.url());
      },
      { path: "/effects/border-beam?thickness=3.5" },
    ),
];

const routes = [
  ["/", null],
  ...Object.entries(catalog.categories).map(([id, { label }]) => [`/${id}`, label]),
  ["/principles", abroad ? "Principles" : "Principes"],
  ["/selection", abroad ? "Your selection" : "Votre sélection"],
  ...pieces.map((c) => [`/${c.category}/${c.name}`, c.title]),
  ...catalog.demos.map((d) => [`/demos/${d.name}`, d.title]),
  ...catalog.engines.map((e) => [`/engines/${e.name}`, e.title]),
  ...catalog.kits.map((k) => [`/kits/${k.name}`, k.title]),
  ...catalog.pages.map((p) => [`/pages/${p.name}`, p.title]),
  ...catalog.saas.map((s) => [`/saas/${s.name}`, s.title]),
  ["/guides/installer", null],
  ["/guides/blender", null],
  ["/open-ui", null],
  ["/mcp", null],
  ["/legal", null],
  ...catalog.skills.map((s) => [`/skills/${s.name}`, s.title]),
];
const home = abroad ? "/en" : "";
const hrefs = routes.map(([href, title]) => [home + href, title]);
/** Chaque page mène aussi à son double dans l'autre langue. */
const known = new Set(routes.flatMap(([href]) => [href, `/en${href}`]));
/** Le site construit publie la liste de ses pages : une page absente d'ici ne serait jamais visitée. */
const sitemap = await fetch(`${base}/sitemap.xml`).then((r) => (r.headers.get("content-type")?.includes("xml") ? r.text() : ""), () => "");
const forgotten = [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map(([, path]) => path || "/").filter((path) => !known.has(path));
if (forgotten.length) results.push({ name: forgotten[0], label: "plan du site", ok: false, got: `${forgotten.length} page(s) jamais visitée(s)`, visit: true });
/** Les aperçus seuls, ouverts en plein écran depuis une fiche. */
const alone = new Set(["kits", "pages", "saas"].flatMap((id) => catalog[id].map(({ name }) => `${home}/preview/${id}/${name}`)));
/** Un lien vers un fichier : demandé une fois. Un serveur de site répond la page d'accueil à une adresse inconnue, d'où le contrôle du type. */
const asked = new Map();
const served = (path) => {
  if (!asked.has(path)) asked.set(path, fetch(base + path).then((r) => r.ok && !r.headers.get("content-type")?.includes("html"), () => false));
  return asked.get(path);
};

/** Une page par largeur et par ouvrier, réemployée : la visite complète tient en moins d'une minute. */
async function visit(width, share) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width < 600, isMobile: width < 600 });
  let errors = [];
  let outside = [];
  const fresh = async () => {
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && outside.push(r.url()));
    return page;
  };
  let page = await fresh();
  for (const [href, title] of share) {
    errors = [];
    outside = [];
    const bad = [];
    try {
      await page.goto(base + href, { waitUntil: "load", timeout: 20000 });
      await page.locator("h1").first().waitFor({ timeout: 10000 });
      await page.waitForTimeout(350);
      const seen = await page.evaluate((width) => ({
        h1: document.querySelectorAll("h1").length,
        title: document.title,
        // Comparé à la largeur demandée : sur mobile, innerWidth grandit avec le débordement.
        over: document.documentElement.scrollWidth - width,
        // Un lien d'exemple, dans une scène, ne mène nulle part : le Studio le retient, et une carte est inerte.
        links: [...document.querySelectorAll('main a[href^="/"], header a[href^="/"]')].filter((a) => !a.closest(".piece-stage, [data-plate]")).map((a) => a.getAttribute("href")),
        unnamed: [...document.querySelectorAll("button, a[href], input, select, textarea")].filter((e) => !e.closest("[aria-hidden=true]") && !(e.textContent.trim() || e.querySelector("img[alt]:not([alt=''])") || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.labels?.length || e.title)).length,
        filler: /lorem ipsum|\bitem \d/i.test(document.body.innerText) || /\bTODO\b/.test(document.body.innerText),
      }), width);
      if (seen.h1 !== 1) bad.push(`${seen.h1} titres h1`);
      if (title && !seen.title.replaceAll("\u00a0", " ").replaceAll("’", "'").startsWith(title.replaceAll("\u00a0", " ").replaceAll("’", "'"))) bad.push(`titre d'onglet « ${seen.title} »`);
      if (seen.over > 0) bad.push(`déborde de ${seen.over} px`);
      // Le plus étroit des téléphones : la page se replie encore, sans rien laisser dépasser.
      if (width < 600) {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.waitForTimeout(120);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - 320);
        if (over > 0) bad.push(`déborde de ${over} px dans 320 px`);
        await page.setViewportSize({ width, height: 844 });
      }
      if (seen.unnamed) bad.push(`${seen.unnamed} commande(s) sans nom`);
      // La page Principes cite ces mots pour les interdire.
      if (seen.filler && !href.endsWith("/principles")) bad.push("texte de remplissage");
      const dead = [];
      // L'ancre, elle, est cherchée dans la page d'arrivée par check-pages.mjs.
      for (const l of new Set(seen.links.map((l) => l.split("?")[0].replace(/(?<=[^/])#.*/, "")))) if (!known.has(l) && !alone.has(l) && !l.startsWith(`${home}/#`) && !(await served(l))) dead.push(l);
      if (dead.length) bad.push(`lien mort ${dead[0]}`);
      if (outside.length) bad.push(`requête externe ${outside[0].slice(0, 80)}`);
      if (errors.length) bad.push(errors[0].slice(0, 160));
    } catch (e) {
      bad.push(e.message.split("\n")[0]);
      // Un onglet tombé ne se relève pas : sans un neuf, toutes les pages suivantes seraient comptées fausses.
      if (/crash/i.test(e.message)) page = await fresh();
    }
    results.push({ name: href, label: `${width} px`, ok: bad.length === 0, got: bad.join(" ; "), visit: true });
  }
  await context.close();
}
/** Chaque composant seul, dans 320 px : il ne doit pas élargir la page qui l'accueille. */
async function narrow(names) {
  const context = await browser.newContext({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  for (const [kind, name] of names) {
    await page.goto(`${base}${home}/preview/${kind}/${name}`, { waitUntil: "load", timeout: 20000 });
    await page.waitForTimeout(450);
    const seen = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - 320,
      small: [...document.querySelectorAll("button, [role=radio], a[href], input:not(.sr-only)")]
        .filter((e) => !e.closest("[aria-hidden=true]") && e.tabIndex >= 0)
        // Une case se touche aussi par son libellé.
        .map((e) => [(e.labels?.[0] ?? e).textContent.trim().slice(0, 24), Math.round(Math.max(...[e, ...(e.labels ?? [])].map((x) => x.getBoundingClientRect().height)))])
        .filter(([, h]) => h > 0 && h < 24),
    }));
    const bad = [seen.over > 0 && `déborde de ${seen.over} px`, seen.small.length && `cible trop basse : ${seen.small[0].join(" ")} px`].filter(Boolean);
    results.push({ name: `${home}/preview/${kind}/${name}`, label: "320 px", ok: bad.length === 0, got: bad.join(" ; "), visit: true });
  }
  await context.close();
}
// SCENE=téléphone ne rejoue que les parcours dont le nom contient ce mot.
const [part, parts] = portion.split("/").map(Number);
const mine = (list) => list.filter((_, i) => i % parts === part - 1);
const split = (n) => Array.from({ length: n }, (_, i) => mine(hrefs).filter((_, k) => k % n === i));

const jobs = [];
if (only !== "pages" && !abroad) jobs.push(...parcours);
if (only !== "parcours") for (const width of abroad ? [390] : [1440, 390]) jobs.push(...split(6).map((share) => () => visit(width, share)));
if (only !== "parcours") {
  const bare = [...catalog.components.map((c) => ["components", c.name]), ...catalog.transitions.map((t) => ["transitions", t.name])];
  jobs.push(...[0, 1, 2].map((n) => () => narrow(mine(bare).filter((_, i) => i % 3 === n))));
}
await Promise.all(Array.from({ length: lanes(5, only === "parcours") }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await job();
}));
await browser.close();

const wrong = results.filter((r) => !r.ok);
for (const r of results.filter((r) => !r.visit)) console.log(`${r.ok ? "ok " : "NON"} ${r.name} : ${r.label}${r.ok ? "" : ` (${r.got ?? ""})`}`);
for (const r of wrong.filter((r) => r.visit)) console.log(`NON ${r.name} à ${r.label} : ${r.got}`);
console.log(`${results.filter((r) => r.visit).length} visites, ${results.filter((r) => !r.visit).length} vérifications de parcours, ${wrong.length} en défaut.`);
process.exit(wrong.length ? 1 : 0);
