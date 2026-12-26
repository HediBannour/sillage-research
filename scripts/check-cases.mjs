#!/usr/bin/env node
/**
 * Des situations que les démos ne montrent pas : une liste vide, un geste interrompu, un parent qui se redessine sans cesse.
 * Chacune a cassé une pièce un jour. Les scènes sont dans apps/showcase/cases, les gestes et ce qu'on en attend dans scripts/cases.
 *
 * Usage : node scripts/check-cases.mjs [--lent] [1/2] [scène …]
 * La fraction n'en rejoue qu'une part. --lent retarde chaque dessin de React, comme sur une machine chargée : une pièce qui comptait sur l'image suivante se montre.
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { keepCopies, lanes, launch, patience } from "./browser.mjs";
import { root } from "./lib-catalog.mjs";
import { cases as agents } from "./cases/agents.mjs";
import { cases as answers } from "./cases/answers.mjs";
import { cases as boards } from "./cases/boards.mjs";
import { cases as charts } from "./cases/charts.mjs";
import { cases as cta } from "./cases/cta.mjs";
import { cases as edits } from "./cases/edits.mjs";
import { cases as effects } from "./cases/effects.mjs";
import { cases as forms } from "./cases/forms.mjs";
import { cases as kits } from "./cases/kits.mjs";
import { cases as letters } from "./cases/letters.mjs";
import { cases as plots } from "./cases/plots.mjs";
import { cases as interactions } from "./cases/interactions.mjs";
import { cases as sections } from "./cases/sections.mjs";
import { cases as welcome } from "./cases/welcome.mjs";

const [part, parts] = (process.argv.slice(2).find((a) => /^\d+\/\d+$/.test(a)) ?? "1/1").split("/").map(Number);
const slow = process.argv.includes("--lent");
const only = process.argv.slice(2).filter((a) => !/^\d+\/\d+$/.test(a) && a !== "--lent");
const queue = [...interactions, ...agents, ...answers, ...boards, ...charts, ...cta, ...edits, ...effects, ...forms, ...kits, ...letters, ...plots, ...sections, ...welcome].filter(([, scene]) => !only.length || only.includes(scene)).filter((_, i) => i % parts === part - 1);
if (!queue.length) throw new Error(`Aucune situation ne s'appelle ${only.join(", ")}.`);

// La version de développement de React : elle monte tout deux fois et signale ses erreurs.
const showcase = join(root, "apps/showcase");
const vite = await import(pathToFileURL(createRequire(join(showcase, "package.json")).resolve("vite")).href);
const outDir = join(showcase, "node_modules/.cases");
await vite.build({ root: showcase, configFile: join(showcase, "vite.config.ts"), mode: "development", logLevel: "error", publicDir: false, define: { "process.env.NODE_ENV": '"development"' }, build: { outDir, emptyOutDir: true, minify: false, reportCompressedSize: false, chunkSizeWarningLimit: 9000, rollupOptions: { input: join(showcase, "cases/index.html") } } });
if (!existsSync(join(outDir, "cases/index.html"))) throw new Error("La page des situations n'a pas été construite.");
const server = await vite.preview({ root: showcase, configFile: false, logLevel: "error", build: { outDir }, preview: { port: 4180 } });
const home = `${server.resolvedUrls.local[0]}cases/index.html`;

/** Dans la page : React passe par un MessageChannel pour redessiner hors d'un geste. `awaited` compte les dessins qu'il doit encore. */
function late() {
  const send = MessagePort.prototype.postMessage;
  window.awaited = 0;
  MessagePort.prototype.postMessage = function postMessage(...given) {
    window.awaited++;
    setTimeout(() => {
      send.apply(this, given);
      // Le message part, puis React dessine : le compte tombe après lui.
      setTimeout(() => window.awaited--, 20);
    }, 60);
  };
}
/** Ralenti exprès, React n'a peut-être pas fini : ce que l'on lit attend son dessin. La pièce, elle, n'attend rien. */
const drawn = (page) => slow && page.waitForFunction(() => window.awaited === 0, null, { polling: 20, timeout: 4000 }).catch(() => {});

/** Des doigts, posés, glissés, levés ou repris par le système. */
async function fingers(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  return { down: (...points) => send("touchStart", points), move: (...points) => send("touchMove", points), up: () => send("touchEnd", []), cancel: () => send("touchCancel", []), cdp };
}

/** Rejoue une attente jusqu'à ce qu'elle soit vraie. La machine peut être lente ; la pièce, elle, doit y arriver. */
async function soon(check, ms = 5000) {
  for (const end = Date.now() + ms * patience; ; await new Promise((again) => setTimeout(again, 60))) {
    try {
      return await check();
    } catch (error) {
      if (Date.now() > end) throw error;
    }
  }
}

const browser = await launch();
const problems = [];
const total = queue.length;
await Promise.all(
  Array.from({ length: Math.min(lanes(6, slow), total) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [title, scene, act, { quiet = [], init, ...options } = {}] = next;
      const context = await browser.newContext({ viewport: { width: 900, height: 800 }, locale: "fr-FR", ...options });
      const page = await context.newPage();
      page.setDefaultTimeout(8000 * patience);
      await page.addInitScript(keepCopies);
      if (init) await page.addInitScript(init);
      if (slow) await page.addInitScript(late);
      const errors = [];
      const heard = (text) => !quiet.some((q) => text.includes(q)) && errors.push(text.split("\n")[0].slice(0, 200));
      page.on("pageerror", (e) => heard(e.message));
      page.on("console", (m) => m.type() === "error" && heard(m.text()));
      try {
        await page.goto(`${home}#${scene}`);
        await page.locator("#scene, #crash").first().waitFor({ state: "attached" });
        await page.waitForTimeout(200);
        await act({
          page,
          soon,
          wait: (ms) => page.waitForTimeout(ms),
          told: async () => (await drawn(page), page.evaluate(() => window.told)),
          value: async () => (await drawn(page), page.locator("#value").innerText()),
          text: async () => (await drawn(page), (await page.locator("#scene").innerText()).replace(/\s+/g, " ")),
          paths: async () => (await drawn(page), page.locator("#scene svg path").evaluateAll((all) => all.map((p) => p.getAttribute("d") ?? ""))),
          box: (locator) => (typeof locator === "string" ? page.locator(locator) : locator).first().boundingBox(),
          fingers: () => fingers(page),
        });
        if (errors.length) throw new Error(`console : ${errors[0]}`);
      } catch (error) {
        problems.push(`${title} (${scene})\n      ${error.message.split("\n").filter(Boolean).slice(0, 8).join("\n      ")}`);
      }
      await context.close();
    }
  }),
);
await browser.close();
server.httpServer.closeAllConnections?.();
await new Promise((done) => server.httpServer.close(done));

for (const problem of problems) console.error(`NON ${problem}`);
console.log(`${total - problems.length} sur ${total} situations tenues.`);
process.exit(problems.length ? 1 : 0);
