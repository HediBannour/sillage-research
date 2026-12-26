#!/usr/bin/env node
/**
 * Ouvre chaque page de packages/pages sur ordinateur, sur téléphone et à 320 px, puis au clavier et en mouvement réduit.
 * Sur un petit portable, une tablette et un téléphone, à leur vraie densité, regarde aussi, écran après écran, si un texte en cache un autre,
 * et s'il se détache de la scène qu'il a derrière lui. Les téléphones gardent la barre du navigateur : elle prend un morceau de l'écran, puis le rend.
 * Usage : node scripts/check-futures.mjs [--only=nom,nom] [--part=1/2]   (site construit et ouvert, BASE pour changer d'adresse)
 * --langue=en : les mêmes situations sur le site anglais.
 * --safari : les écrans de téléphone et de tablette seulement, dans WebKit, si Playwright l'a déjà téléchargé.
 * GPU=1 : mesure en plus la fluidité, section par section. Sans carte graphique, elle ne dirait rien.
 * --fluidite : cette mesure seule. --sans-fluidite : tout sauf elle. Elle n'est juste que si rien d'autre ne tourne : le contrôle complet la garde pour la fin.
 */
import { engine, lanes, launch, patience, why } from "./browser.mjs";
import { readPages } from "./lib-catalog.mjs";
import { keyboard, legible, rest, sound, spy } from "./seen.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const gpu = process.env.GPU === "1";
const at = process.argv.includes("--langue=en") ? "/en" : "";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const [turn, turns] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
const pages = readPages().filter((p, i) => (!only || only.includes(p.name)) && i % turns === turn - 1);
const safari = process.argv.includes("--safari");
const [alone, without] = ["--fluidite", "--sans-fluidite"].map((flag) => process.argv.includes(flag));
if (alone && !gpu) {
  console.log("ABSENT Fluidité : sans carte graphique, la mesure ne dirait rien (GPU=1).");
  process.exit();
}
const browser = safari ? await engine("webkit") : await launch({ gpu });
if (typeof browser === "string") {
  console.log(`ABSENT WebKit : ${browser}. Rien n'a été vérifié.`);
  process.exit();
}
const results = [];

/** Images par seconde sous lesquelles une page n'est plus fluide. L'écran de mesure en affiche 60. */
const SMOOTH = 50;

/** `height` est l'écran barre repliée, `bar` ce que la barre du navigateur en prend tant qu'on n'a pas fait défiler. `late` : elle arrive une fois la scène partie, qui doit se replacer. */
async function open(name, { width = 1440, height = 900, still = false, bar = 0, late = false }, act) {
  const where = `${at.slice(1)}${at && " "}${name}, ${width} px${bar ? `, barre de ${bar} px${late ? " venue après la scène" : ""}` : ""}${still ? ", mouvement réduit" : ""}`;
  const phone = width < 900;
  // La densité d'un vrai écran : une scène qui compte en points de l'écran au lieu de pixels de mise en page ne se trompe que là.
  const dense = phone ? 3 : Math.max(width, height) < 1200 ? 2 : 1;
  // WebKit n'imite pas la barre : la fenêtre prend la hauteur qu'elle laisse.
  const context = await browser.newContext({ viewport: { width, height: safari ? height - bar : height }, deviceScaleFactor: dense, hasTouch: phone, isMobile: phone, reducedMotion: still ? "reduce" : "no-preference", locale: at ? "en-US" : "fr-FR" });
  const page = await context.newPage();
  page.setDefaultTimeout(20000 * patience);
  const expect = (label, ok, got) => results.push({ where, label, ok: Boolean(ok), got });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && errors.push(`requête externe ${r.url()}`));
  await page.addInitScript(spy);
  try {
    await page.goto(`${base}${at}/preview/pages/${name}?bare`, { waitUntil: "load", timeout: 30000 * patience });
    await page.locator("h1").first().waitFor({ state: "attached" });
    // Chrome oublie ce réglage à chaque navigation : il se pose une fois la page là.
    const shorten = async () => bar && !safari && (await context.newCDPSession(page)).send("Emulation.setSmallViewportHeightDifferenceOverride", { difference: bar });
    if (!late) await shorten();
    await page.evaluate((high) => { globalThis.shortest = high; }, height - bar);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // Le canvas n'arrive qu'avec le code de la scène, et reste transparent tant qu'elle n'a rien à montrer.
    await page.waitForFunction(() => { const all = [...document.querySelectorAll("canvas")]; return all.length > 0 && all.every((c) => c.checkVisibility({ checkOpacity: true })); }, undefined, { timeout: 45000 * patience });
    if (late) await shorten();
    await page.waitForTimeout(400);
    await act(page, expect);
  } catch (e) {
    expect("la page s'ouvre", false, why(e));
  }
  expect("aucune erreur de page", errors.length === 0, errors[0]);
  await context.close();
}

/** Les adresses qu'une page peut citer : ses sources. */
const ownSound = (entry) => sound(entry.sources.map((s) => new URL(s.href).href));
/** La loupe de cette page couvre les mots, et les redessine en plus grand. */
const REDRAWS = "frontier-lab";
const read = (entry, weigh) => legible({ weigh, redraws: entry.name === REDRAWS });
/** De section en section, comme en lisant : la plus lente donne la mesure. Lente, une section est reprise : trop lourde, elle le reste ; gênée par un autre programme, non. */
async function pace(page, expect) {
  const beats = Math.max(1, await page.locator("[data-beat]").count());
  let worst = { fps: 999, beat: 0 };
  for (let beat = 0; beat < beats; beat++) {
    const measure = () => page.evaluate(async (n) => {
      const el = document.querySelectorAll("[data-beat]")[n];
      if (el) {
        const box = el.getBoundingClientRect();
        scrollTo({ top: Math.max(0, scrollY + box.top + box.height / 2 - innerHeight / 2), behavior: "instant" });
      }
      await new Promise((done) => setTimeout(done, 700));
      return new Promise((done) => {
        const from = performance.now();
        let frames = 0;
        const turn = (now) => (frames++, now - from > 1200 ? done(Math.round(frames / ((now - from) / 1000))) : requestAnimationFrame(turn));
        requestAnimationFrame(turn);
      });
    }, beat);
    let fps = 0;
    // Un autre programme gêne parfois plusieurs secondes : chaque reprise attend un peu plus que la précédente.
    for (let tries = 0; tries < 6 && fps < SMOOTH; tries++) {
      await page.waitForTimeout(tries * 1500);
      fps = Math.max(fps, await measure());
    }
    if (fps < worst.fps) worst = { fps, beat };
  }
  expect(`tient ${SMOOTH} images par seconde`, worst.fps >= SMOOTH, `${worst.fps} à la section ${worst.beat + 1}`);
}

/** L'ordinateur, le téléphone étroit, le clavier et le mouvement réduit. */
const whole = (entry) => [
  () => open(entry.name, {}, async (page, expect) => (await ownSound(entry)(page, expect), await keyboard(page, expect))),
  () => open(entry.name, { width: 390, height: 844 }, ownSound(entry)),
  () => open(entry.name, { width: 320, height: 640 }, ownSound(entry)),
  () => open(entry.name, { still: true }, async (page, expect) => (await ownSound(entry)(page, expect), await rest(page, expect), await read(entry, true)(page, expect))),
  () => open(entry.name, { width: 1366, height: 650, still: true }, read(entry, false)),
];
/** Ce qu'on tient en main, où la place manque : tout doit s'y lire. */
const held = (entry) => [
  // Une tablette couchée : la moins large des mises en page à deux colonnes.
  () => open(entry.name, { width: 1024, height: 768, still: true }, read(entry, true)),
  // Un iPhone tenu couché, entre ses deux marges, puis le plus petit : l'écran où il reste le moins de place.
  () => open(entry.name, { width: 750, height: 384, bar: 50, still: true }, read(entry, true)),
  () => open(entry.name, { width: 667, height: 375, bar: 44, late: true, still: true }, read(entry, true)),
  // Un iPhone tenu droit, puis le plus petit.
  () => open(entry.name, { width: 390, height: 746, bar: 82, still: true }, read(entry, true)),
  () => open(entry.name, { width: 375, height: 628, bar: 75, late: true, still: true }, read(entry, true)),
  // Une tablette tenue droite : la place d'un ordinateur, la composition d'un téléphone.
  () => open(entry.name, { width: 820, height: 1180, still: true }, read(entry, true)),
];
const jobs = alone ? [] : pages.flatMap((entry) => [...(safari ? [] : whole(entry)), ...held(entry)]);
await Promise.all(Array.from({ length: lanes(gpu ? 2 : 3, true) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
const paced = gpu && !safari && !without;
if (paced) for (const entry of pages) await open(entry.name, {}, pace);
await browser.close();

const wrong = results.filter((r) => !r.ok);
for (const r of wrong) console.error(`NON  ${r.where} : ${r.label}${r.got === undefined ? "" : ` (${r.got})`}`);
console.log(`${alone ? "Fluidité" : "Pages futuristes"} : ${results.length - wrong.length} sur ${results.length} vérifications, ${pages.length} pages${safari ? `, dans WebKit ${browser.version()}` : paced ? "" : `, fluidité non mesurée${gpu ? "" : " (GPU=1)"}`}.`);
process.exit(wrong.length ? 1 : 0);
