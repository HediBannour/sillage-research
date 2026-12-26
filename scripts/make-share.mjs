#!/usr/bin/env node
/**
 * Photographie les images de partage : 1200 × 630, une par page du site, avec la vraie pièce en marche.
 * Dessine aussi les icônes du site, à partir de favicon.svg, et les vignettes des effets que l'accueil propose.
 *
 *   node scripts/make-share.mjs                   toutes, dans les deux langues
 *   node scripts/make-share.mjs border-beam kits  celles-ci
 *   node scripts/make-share.mjs --langue=en       une seule langue
 *   node scripts/make-share.mjs vignettes         les effets de l'accueil seulement
 *
 * Il faut le site construit et ouvert (pnpm build, puis pnpm preview) : en développement, une seule langue est servie.
 * GPU=1 : obligatoire pour les effets en volume.
 * Les noms viennent de src/lib/head.ts ; scripts/tests/pages.test.mjs vérifie qu'il n'en manque aucun.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { EFFECTS } from "../apps/showcase/src/lib/stage.ts";
import { lanes, launch, why } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4174";
const root = fileURLToPath(new URL("..", import.meta.url));
const folder = process.env.OUT ?? `${root}apps/showcase/public/share/`;
const catalog = JSON.parse(readFileSync(`${root}apps/showcase/src/generated/catalog.json`, "utf8"));
/** Le site dans chaque langue, et où vont ses images. */
const TONGUES = { fr: { at: "", into: folder, locale: "fr-FR" }, en: { at: "/en", into: `${folder}en/`, locale: "en-US" } };

const all = [
  "home",
  ...Object.keys(catalog.categories),
  ...catalog.components.map((c) => c.name),
  ...catalog.transitions.map((t) => t.name),
  ...catalog.engines.map((e) => `engine-${e.name}`),
  ...catalog.kits.map((k) => `kit-${k.name}`),
  ...catalog.pages.map((p) => `page-${p.name}`),
  ...catalog.saas.map((s) => `saas-${s.name}`),
  ...Object.keys(catalog.domains).map((d) => `skills-${d}`),
];
/** L'attente avant la photo, en millisecondes : le temps que les entrées soient jouées. La vague, elle, se prend au vol, et le studio avant qu'une goutte ne passe sur son titre. */
const MOMENT = { "wave-transition": 2450, "page-motion-studio": 1100 };
const only = process.argv.find((arg) => arg.startsWith("--langue="))?.slice(9);
if (only && !TONGUES[only]) throw new Error(`Langue inconnue : ${only}. Au choix : ${Object.keys(TONGUES).join(", ")}.`);
const asked = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const unknown = asked.filter((name) => name !== "vignettes" && !all.includes(name));
if (unknown.length) throw new Error(`Aucune image ne porte ce nom : ${unknown.join(", ")}.`);
const names = asked.length ? asked.filter((name) => name !== "vignettes") : all;

/** Un téléphone rogne l'icône en rond ou en carré arrondi : le signe garde ses distances avec le bord. */
async function icons() {
  const sign = readFileSync(`${root}apps/showcase/public/favicon.svg`, "utf8").replace(/<style>.*<\/style>/s, "<style>.b{fill:#f5f5f7}.l{fill:none;stroke:#050505;stroke-width:2.2}</style>");
  for (const [file, size] of [["apple-touch-icon", 180], ["icon-192", 192], ["icon-512", 512]]) {
    const inner = Math.round(size * 0.68);
    const input = await sharp(Buffer.from(sign), { density: 72 * (inner / 32) }).resize(inner, inner).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 3, background: "#050505" } }).composite([{ input }]).png({ palette: true }).toFile(`${root}apps/showcase/public/${file}.png`);
  }
}
if (!asked.length && !only) await icons();

const browser = await launch();
/** Les effets que l'accueil propose, en petit. La liste est celle du site. */
async function thumbs() {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 }, colorScheme: "dark" });
  for (const name of EFFECTS) {
    await page.goto(`${base}/preview/components/${name}`);
    await page.locator("canvas").first().waitFor();
    await page.waitForTimeout(2600);
    await sharp(await page.screenshot()).resize(400).webp({ quality: 82 }).toFile(`${root}apps/showcase/public/renders/effect-${name}.webp`);
  }
  await page.close();
}
if (asked.includes("vignettes") || (!asked.length && !only)) await thumbs();
const failed = [];
let weight = 0;
for (const { into } of Object.values(TONGUES)) mkdirSync(into, { recursive: true });
const spoken = Object.keys(TONGUES).filter((lang) => !only || lang === only);
const queue = Object.fromEntries(spoken.map((lang) => [lang, [...names]]));
const count = spoken.length * names.length;
async function lane(lang) {
  const { at, into, locale } = TONGUES[lang];
  const context = await browser.newContext({ viewport: { width: 800, height: 420 }, deviceScaleFactor: 1.5, colorScheme: "dark", locale });
  const page = await context.newPage();
  let errors = [];
  page.on("pageerror", (error) => errors.push(error.message.split("\n")[0]));
  for (let name = queue[lang].shift(); name; name = queue[lang].shift()) {
    errors = [];
    try {
      await page.goto(`${base}${at}/preview/card/${name}`);
      // La première : une pièce peut employer le même repère pour ses propres cartes.
      await page.locator("[data-card]").first().waitFor();
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
      await page.waitForTimeout(MOMENT[name] ?? 2600);
      const { size } = await sharp(await page.screenshot({ type: "png" })).jpeg({ quality: 82, mozjpeg: true }).toFile(`${into}${name}.jpg`);
      weight += size;
      if (errors.length) failed.push(`${at}/${name} : ${errors[0]}`);
    } catch (error) {
      failed.push(`${at}/${name} : ${why(error)}`);
    }
  }
  await context.close();
}
// Chaque couloir garde sa langue, puis passe à l'autre quand la sienne est finie.
await Promise.all(Array.from({ length: lanes(4) }, async (_, i) => {
  for (const lang of i % 2 ? spoken.toReversed() : spoken) await lane(lang);
}));
await browser.close();
for (const line of failed) console.log(`NON  ${line}`);
if (count) console.log(`${count - failed.length} images sur ${count}, ${Math.round(weight / 1024 / count)} Ko en moyenne.`);
process.exit(failed.length ? 1 : 0);
