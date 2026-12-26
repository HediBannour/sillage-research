/**
 * Lance chaque recette de packages/motion-hub dans une vraie page : elle démarre, réagit, et ne laisse rien derrière elle.
 * Serveur attendu (BASE, http://localhost:4173 par défaut). « --only=konva » : un seul moteur.
 * « --langue=en » : les recettes du site anglais, à l'adresse d'un site construit (BASE=http://localhost:4174).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { lanes, launch } from "./browser.mjs";
import { readEngines, root } from "./lib-catalog.mjs";

const URL_ = process.env.BASE ?? "http://localhost:4173";
const at = process.argv.includes("--langue=en") ? "/en" : "";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const engines = readEngines().filter((e) => !only || e.name === only);
const faults = [];

for (const e of engines)
  for (const r of e.recipes.filter((r) => r.film))
    for (const file of ["", "en/"].flatMap((lang) => ["mp4", "webp"].map((kind) => `${lang}${r.film}.${kind}`))) if (!existsSync(join(root, `apps/showcase/public/renders/${file}`))) faults.push(`${e.name}/${r.id} : film absent (${file})`);

const jobs = engines.flatMap((e) => e.recipes.filter((r) => r.live).map((r) => ({ engine: e.name, id: r.id })));
const total = jobs.length;
const browser = await launch({ gpu: true });
async function run({ engine, id }) {
  const name = `${engine}-${id}`;
  const fault = (text) => faults.push(`${name} : ${text}`);
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => fault(`erreur ${e.message.split("\n")[0]}`));
  page.on("console", (m) => m.type() === "error" && fault(`console ${m.text().slice(0, 200)}`));
  // Deux passages : le mouvement complet, puis réduit.
  for (const motion of ["full", "reduce"]) {
    await page.goto(`${URL_}${at}/preview/recipes/${engine}/${id}?mode=dark${motion === "reduce" ? "&motion=reduce" : ""}`);
    const stage = page.locator("[data-recipe]");
    const ready = await page.locator('[data-state="live"]').waitFor({ timeout: 20000 }).then(() => true, () => false);
    if (!ready) {
      fault(`ne démarre pas (${motion}) : ${await stage.innerText().catch(() => "page vide")}`);
      break;
    }
    await page.waitForTimeout(motion === "full" ? 1600 : 500);
    const paint = await page.evaluate(() => {
      const box = document.querySelector("[data-recipe]");
      const over = [...box.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > innerWidth + 2).length;
      return { marks: box.querySelectorAll("*").length > 1 ? 1 : 0, over };
    });
    if (paint.marks === 0) fault("ne dessine rien");
    // Une recette peut remplir le DOM sans rien montrer : on compare avec la même page, recette cachée.
    const full = await page.screenshot({ type: "png" });
    const hide = (on) => stage.evaluate((el, value) => (el.style.visibility = value), on ? "hidden" : "");
    await hide(true);
    if (full.equals(await page.screenshot({ type: "png" }))) fault("rien de visible");
    await hide(false);
    if (paint.over) fault(`${paint.over} éléments dépassent à droite`);
    if (motion === "reduce") {
      // Rien ne doit bouger seul.
      const shot = () => page.screenshot({ type: "png" });
      const [a, , b] = [await shot(), await page.waitForTimeout(500), await shot()];
      if (!a.equals(b)) fault("bouge encore en mouvement réduit");
    }
    // Sortie de l'écran : la recette doit rendre la place, et sa boucle s'arrêter.
    if (motion === "full") {
      await page.evaluate(() => {
        document.body.style.minHeight = "4000px";
        document.querySelector(".isolated").style.marginTop = "3000px";
      });
      const left = await page.waitForFunction(() => document.querySelector("[data-recipe]").dataset.state === "waiting", null, { timeout: 4000 }).then(() => true, () => false);
      const rest = await page.evaluate(() => document.querySelector("[data-recipe] > div")?.childElementCount ?? 0);
      if (!left || rest) fault(`laisse ${rest} éléments après son retrait`);
      const frames = await page.evaluate(() => new Promise((done) => {
        let n = 0;
        const real = window.requestAnimationFrame;
        window.requestAnimationFrame = (f) => ((n += 1), real.call(window, f));
        setTimeout(() => ((window.requestAnimationFrame = real), done(n)), 400);
      }));
      if (frames > 3) fault(`sa boucle tourne encore après son retrait (${frames} images en 400 ms)`);
    }
  }
  await page.close();
}
await Promise.all(Array.from({ length: lanes(4) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await run(job); }));
await browser.close();
if (faults.length) {
  console.error(faults.join("\n"));
  process.exit(1);
}
console.log(`Recettes : ${total} lancées, retirées et relancées en mouvement réduit. ${engines.flatMap((e) => e.recipes).length - total} films présents.`);
