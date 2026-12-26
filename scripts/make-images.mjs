#!/usr/bin/env node
/**
 * Refait les images du README, dans docs/images : neuf pièces en marche, une page de pièce et douze pages futuristes, dans les deux langues, puis l'image de partage du dépôt.
 *
 *   node scripts/make-images.mjs                 toutes
 *   node scripts/make-images.mjs pieces studio   celles-ci
 *
 * La planche des pages se monte avec le mur de l'accueil : après « make-films », et avec ffmpeg.
 * Il faut le site construit et ouvert (pnpm build, puis pnpm preview). GPU=1 : obligatoire, les effets en volume tournent.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { launch } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4174";
const folder = process.env.OUT ?? fileURLToPath(new URL("../docs/images/", import.meta.url));
const asked = process.argv.slice(2);
const wanted = (name) => !asked.length || asked.includes(name);
const browser = await launch();
const said = (name, { size, width, height }) => console.log(`${name} : ${width} × ${height}, ${Math.round(size / 1024)} Ko`);

async function opened(path, viewport, scale = 1, locale = "fr-FR") {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: "dark", locale });
  const page = await context.newPage();
  await page.goto(base + path);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Ce que l'écran montre pendant `seconds`, à pas réguliers. L'écran est lu tel quel : aucune pièce ne sait qu'on la filme. */
async function filmed(page, seconds, rate) {
  const cdp = await page.context().newCDPSession(page);
  const shots = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    shots.push({ at: metadata.timestamp, image: Buffer.from(data, "base64") });
    void cdp.send("Page.screencastFrameAck", { sessionId });
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await page.waitForTimeout((seconds + 0.5) * 1000);
  await cdp.send("Page.stopScreencast");
  const [first] = shots;
  return Array.from({ length: Math.round(seconds * rate) }, (_, i) => shots.findLast((s) => s.at <= first.at + i / rate).image);
}

/** Une image animée, et celle qui la remplace quand la personne demande moins de mouvement. */
async function moving(name, mark, frames, rate, quality) {
  said(`${name}${mark}.webp`, await sharp(frames, { join: { animated: true } }).webp({ quality, effort: 6, loop: 0, delay: frames.map(() => Math.round(1000 / rate)) }).toFile(`${folder}${name}${mark}.webp`));
  said(`${name}-still${mark}.webp`, await sharp(frames[0]).webp({ quality: 80 }).toFile(`${folder}${name}-still${mark}.webp`));
}

/** Le français porte le nom simple, l'anglais son « .en », comme les README. */
const TONGUES = [
  { at: "", mark: "", locale: "fr-FR" },
  { at: "/en", mark: ".en", locale: "en-US" },
];

if (wanted("pieces"))
  for (const { at, mark, locale } of TONGUES) {
    const [seconds, rate] = [5, 12];
    const page = await opened(`${at}/preview/card/wall`, { width: 1264, height: 940 }, 1, locale);
    await page.locator("[data-card]").waitFor();
    await page.waitForTimeout(3000);
    const frames = await Promise.all((await filmed(page, seconds, rate)).map((image) => sharp(image).resize(1080).png().toBuffer()));
    await moving("pieces", mark, frames, rate, 74);
    await page.context().close();
  }

if (wanted("studio"))
  for (const { at, mark, locale } of TONGUES) {
    const page = await opened(`${at}/effects/liquid-chrome-sphere`, { width: 1600, height: 1000 }, 1.5, locale);
    await page.waitForTimeout(3000);
    // Le menu et ses comptes vieillissent à chaque ajout : l'image ne garde que la page.
    const { x, width } = await page.locator("#content").boundingBox();
    const shot = await page.screenshot({ clip: { x, y: 0, width, height: 1000 } });
    said(`studio${mark}.webp`, await sharp(shot).resize(1600).webp({ quality: 82 }).toFile(`${folder}studio${mark}.webp`));
    await page.context().close();
  }

/** Douze pages aux couleurs éloignées, quatre par rangée, découpées dans le mur : il boucle déjà sans couture. */
const SHEET = "product-teardown climate-observatory watch-atelier digital-fashion hypercar-configurator music-label night-exhibition quant-fund modular-synth architecture-monograph drone-launch data-documentary".split(" ");
if (wanted("pages"))
  for (const { at, mark } of TONGUES) {
    const [across, gap, rate] = [4, 8, 10];
    const { pages: wall } = JSON.parse(readFileSync(new URL("../apps/showcase/src/lib/wall.json", import.meta.url), "utf8"));
    const { width, height } = wall;
    const work = mkdtempSync(join(tmpdir(), "planche-"));
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", fileURLToPath(new URL(`../apps/showcase/public/renders${at}/wall.webm`, import.meta.url)), "-vf", `fps=${rate}`, join(work, "%03d.png")]);
    const span = (count, side) => count * (side + gap) - gap;
    const size = { width: span(across, width), height: span(Math.ceil(SHEET.length / across), height), channels: 4, background: "#0000" };
    const frames = [];
    for (const file of readdirSync(work).sort()) {
      const tiles = await Promise.all(SHEET.map(async (name, i) => {
        const rank = wall.names.indexOf(name);
        const input = await sharp(join(work, file)).extract({ left: (rank % wall.across) * width, top: Math.floor(rank / wall.across) * height, width, height }).png().toBuffer();
        return { input, left: (i % across) * (width + gap), top: Math.floor(i / across) * (height + gap) };
      }));
      frames.push(await sharp({ create: size }).composite(tiles).png().toBuffer());
    }
    rmSync(work, { recursive: true });
    await moving("pages", mark, frames, rate, 62);
  }

if (wanted("social")) {
  const page = await opened("/preview/card/cover", { width: 1280, height: 640 });
  await page.locator("[data-card]").waitFor();
  await page.waitForTimeout(3500);
  said("social.jpg", await sharp(await page.screenshot()).jpeg({ quality: 88, mozjpeg: true }).toFile(`${folder}social.jpg`));
  await page.context().close();
}
await browser.close();
