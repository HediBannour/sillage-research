#!/usr/bin/env node
/**
 * Firefox et WebKit (le moteur de Safari), si Playwright les a déjà téléchargés : chaque page s'ouvre sans erreur ni débordement,
 * et les gestes principaux marchent. Usage : node scripts/check-engines.mjs [firefox | webkit]   (serveur lancé, BASE pour changer d'adresse)
 * Un seul moteur à la fois demande moitié moins de mémoire.
 */
import { readFileSync } from "node:fs";
import { engine } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const catalog = JSON.parse(readFileSync(new URL("../apps/showcase/src/generated/catalog.json", import.meta.url), "utf8"));
const paths = [
  "/", "/en/", "/mcp", "/legal", "/open-ui", "/selection", "/guides/installer", "/skills", "/principles", "/skills/interface-from-subject", "/skills/cohort-retention-read",
  ...Object.keys(catalog.categories).filter((id) => id !== "skills").map((id) => `/${id}`),
  ...[...catalog.components, ...catalog.transitions].map((c) => `/${c.category}/${c.name}`),
  ...catalog.demos.map((d) => `/demos/${d.name}`),
  ...catalog.kits.map((k) => `/kits/${k.name}`),
  ...catalog.pages.map((p) => `/pages/${p.name}`),
  ...catalog.saas.map((s) => `/saas/${s.name}`),
  ...catalog.engines.map((e) => `/engines/${e.name}`),
  // Les pages, les sites et les kits en plein écran, avec leur scène : la fiche n'en montre qu'une image.
  ...catalog.pages.map((p) => `/preview/pages/${p.name}?bare`),
  ...catalog.saas.map((s) => `/preview/saas/${s.name}?bare`),
  ...catalog.kits.map((k) => `/preview/kits/${k.name}`),
];
let wrong = 0;
await Promise.all(
  ["Firefox", "WebKit"].filter((name) => !process.argv[2] || name.toLowerCase() === process.argv[2]).map(async (name) => {
    const browser = await engine(name.toLowerCase());
    if (typeof browser === "string") return console.log(`ABSENT ${name} : ${browser}. Rien n'a été vérifié.`);
    const bad = [];
    const visit = async (share) => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
      let errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      // « juggler » est le pilote de Firefox : ses propres erreurs ne disent rien de la page.
      page.on("console", (m) => m.type() === "error" && !m.text().includes("chrome://juggler") && errors.push(m.text()));
      for (const path of share) {
        // Quitter une page interrompt ses téléchargements, et WebKit s'en plaint : on sort d'abord, on écoute ensuite.
        await page.goto("about:blank");
        errors = [];
        try {
          await page.goto(base + path, { waitUntil: "load", timeout: 20000 });
          await page.locator("h1").first().waitFor({ timeout: 10000 });
          await page.waitForTimeout(500);
          // Le canvas n'arrive qu'avec le code de la scène, et reste transparent tant qu'elle n'a rien à montrer.
          if (path.startsWith("/preview/pages/")) await page.waitForFunction(() => { const all = [...document.querySelectorAll("canvas")]; return all.length > 0 && all.every((c) => c.checkVisibility({ checkOpacity: true })); }, null, { timeout: 30000 }).catch(() => bad.push(`${path} : la scène ne démarre pas`));
          const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (over > 0) bad.push(`${path} déborde de ${over} px`);
          if (/introuvable/i.test(await page.title())) bad.push(`${path} : page introuvable`);
          if (await page.getByText("n’a pas pu s’afficher").count()) bad.push(`${path} : une pièce ne s'affiche pas`);
        } catch (e) {
          bad.push(`${path} : ${e.message.split("\n")[0]}`);
        }
        if (errors.length) bad.push(`${path} : ${errors[0].slice(0, 200)}`);
      }
      await page.close();
    };
    await Promise.all([0, 1, 2].map((n) => visit(paths.filter((_, i) => i % 3 === n))));

    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    const step = async (label, act) => {
      try {
        if ((await act()) === false) bad.push(label);
      } catch (e) {
        bad.push(`${label} : ${e.message.split("\n")[0]}`);
      }
    };
    const side = page.getByRole("navigation", { name: "Catalogue" });
    await page.goto(`${base}/#catalog`);
    await step("le filtre", async () => {
      await page.getByRole("radiogroup", { name: "Catégorie" }).getByRole("radio", { name: /^(Charts|Graphiques)/ }).click();
      const charts = catalog.components.filter((c) => c.category === "charts").length;
      await page.waitForFunction((n) => document.querySelectorAll("#catalog .plate").length === n, charts, { timeout: 5000 });
    });
    await step("ouvrir une pièce depuis le catalogue", async () => {
      await page.locator("#catalog").getByRole("link", { name: "Delta Bar Chart" }).click();
      await page.getByRole("heading", { level: 1, name: "Delta Bar Chart" }).waitFor({ timeout: 5000 });
    });
    await step("Copy Code", async () => {
      await page.locator("header [data-copy]").first().click();
      await page.waitForFunction(() => document.querySelector("article header [data-copy]")?.dataset.copy === "done", null, { timeout: 4000 });
    });
    await step("Ctrl K, puis Entrée", async () => {
      await page.keyboard.press("Control+k");
      await page.keyboard.type("wave trans");
      await side.getByRole("link", { name: "Wave Transition" }).first().waitFor({ timeout: 3000 });
      await page.keyboard.press("Enter");
      await page.getByRole("heading", { level: 1, name: "Wave Transition" }).waitFor({ timeout: 5000 });
    });
    await step("la vague va au bout", async () => {
      const stage = page.locator(".piece-stage");
      await stage.getByRole("button", { name: "Envoyer le virement" }).click();
      await stage.getByRole("button", { name: "Faire un autre virement" }).waitFor({ timeout: 5000 });
      await page.waitForFunction(() => !document.querySelector(".piece-stage [inert]"), null, { timeout: 5000 });
    });
    await step("un réglage du Studio", async () => {
      await page.goto(`${base}/effects/border-beam`);
      const slider = page.getByRole("region", { name: "Studio" }).getByRole("slider").first();
      await slider.focus();
      await page.keyboard.press("End");
      return (await slider.inputValue()) === (await slider.getAttribute("max"));
    });
    await step("passer en clair", async () => {
      await page.getByRole("button", { name: "Passer en clair" }).click();
      return page.evaluate(() => getComputedStyle(document.documentElement).colorScheme === "light");
    });
    await step("le tiroir du téléphone", async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: /menu/i }).first().click();
      await page.locator("dialog[open]").waitFor({ timeout: 3000 });
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("dialog[open]"), null, { timeout: 3000 });
    });
    console.log(`${bad.length ? "ROUGE" : "VERT "} ${name} ${browser.version()} : ${paths.length} pages, 8 gestes${bad.map((b) => `\n  ✗ ${b}`).join("")}`);
    wrong += bad.length;
    await browser.close();
  }),
);
process.exit(wrong ? 1 : 0);
