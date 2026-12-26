#!/usr/bin/env node
/**
 * Chaque carte montre-t-elle toute seule ce que fait sa pièce ? Personne ne clique ici : elle doit bouger dès qu'on la voit, et son geste aller au bout.
 * Pendant qu'elles jouent, quelqu'un écrit dans un champ de la page. Elles ne lui prennent ni son focus, ni ses lettres, ni sa place dans la page,
 * ni son presse-papiers, et n'émettent ni son ni vibration. Puis la même visite en mouvement réduit : tout est immobile, et aucun film n'est téléchargé.
 * Usage : node scripts/check-alive.mjs [section…]   (site construit et ouvert, BASE pour changer d'adresse). Sans section : toutes, et l'accueil.
 * --telephone : au doigt, sur un écran étroit. --langue=en : le site anglais. --moteur=firefox ou webkit : un autre navigateur, si Playwright l'a installé.
 */
import sharp from "sharp";
import { engine, lanes, launch, why } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const at = option("langue") === "en" ? "/en" : "";
const phone = process.argv.includes("--telephone");
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const SECTIONS = ["sections", "cta", "effects", "transitions", "interactions", "agent-ui", "charts", "demos", "pages", "saas", "kits", "engines", "accueil"];
const other = option("moteur");
// Chrome change le lissage d'un texte quand son calque change : la lettre ne bouge pas, ses couleurs si. Un seul lissage, et l'image ne ment plus.
const browser = other ? await engine(other) : await launch({ more: ["--disable-lcd-text"] });
if (typeof browser === "string") {
  console.log(`ABSENT ${other} : ${browser}. Rien n'a été vérifié.`);
  process.exit();
}
/** Un écran haut montre plus de rangées à la fois. Les effets sont lourds sans carte graphique : ils gardent un écran ordinaire. */
const screenOf = (section) => (phone ? { width: 390, height: section === "effects" ? 844 : 1500 } : { width: 1440, height: section === "effects" ? 1000 : 1500 });
/** Le geste le plus long, et ce qu'une carte sans geste a pour bouger. */
const LONGEST = 40_000;
const PLENTY = 9_000;
/** La part d'une carte qui doit changer, et de combien. Un curseur de texte qui clignote ne suffit pas. */
const [ENOUGH, SHADE] = [0.0015, 36];

const results = [];
/** Tout ce qu'une carte pourrait prendre au visiteur, noté au lieu d'être fait. */
const spy = () => {
  globalThis.taken = [];
  const note = (what) => void globalThis.taken.push(what);
  const watch = (owner, name, what, done) => {
    const own = owner?.[name];
    if (typeof own !== "function") return;
    owner[name] = function (...args) {
      if (what(this, args)) note(what(this, args));
      return done ? done(this, args, own) : own.apply(this, args);
    };
  };
  const inCard = (el) => (el instanceof Element && el.closest("[data-plate]") ? el.closest("[data-plate]").dataset.plate : "");
  watch(globalThis.Clipboard?.prototype, "writeText", () => "presse-papiers", () => Promise.resolve());
  watch(globalThis.Clipboard?.prototype, "write", () => "presse-papiers", () => Promise.resolve());
  watch(Navigator.prototype, "vibrate", () => "vibration", () => true);
  watch(globalThis.AudioContext?.prototype, "resume", () => "son");
  watch(globalThis.speechSynthesis && SpeechSynthesis.prototype, "speak", () => "voix", () => undefined);
  watch(globalThis.MediaDevices?.prototype, "getUserMedia", () => "micro ou caméra", () => Promise.reject(new Error("refusé")));
  watch(HTMLDialogElement.prototype, "showModal", (el) => inCard(el) && `fenêtre par-dessus la page, ${inCard(el)}`);
  watch(HTMLElement.prototype, "showPopover", (el) => inCard(el) && `bulle par-dessus la page, ${inCard(el)}`);
  watch(HTMLMediaElement.prototype, "play", (el) => !el.muted && "film sonore");
  watch(globalThis, "open", () => "fenêtre ouverte", () => null);
};

/** Les cartes entièrement à l'écran : leur adresse, leur place, et ce que leur main en dit. */
const inView = () => {
  const boxes = [...document.querySelectorAll("[data-plate]"), ...[...document.querySelectorAll("main video, main iframe, main li canvas[data-of]")].map((el) => el.parentElement)];
  return boxes.flatMap((box) => {
    const { left, top, width, height, bottom } = box.getBoundingClientRect();
    if (width < 60 || top < 0 || bottom > innerHeight) return [];
    const pen = box.querySelector("[data-pen]");
    const film = box.querySelector("video");
    const name = box.dataset.plate ?? box.querySelector("canvas[data-of]")?.dataset.of ?? film?.dataset.film ?? "la grande scène";
    // Un Chromium sans codecs propriétaires ne lit pas le mp4 : un vrai Chrome, si.
    const mute = film?.dataset.film?.endsWith(".mp4") && !film.canPlayType('video/mp4; codecs="avc1.42E01E"');
    return mute ? [] : [{ name, x: Math.round(left), y: Math.round(top), w: Math.round(width), h: Math.round(height), round: pen ? Number(pen.dataset.round) : null, lost: pen?.dataset.lost ?? "" }];
  });
};

/** La part de la carte qui n'est plus comme au départ. */
function changed(first, now, { x, y, w, h }, width) {
  let moved = 0;
  for (let r = y; r < y + h; r += 2)
    for (let c = x; c < x + w; c += 2) {
      const k = (r * width + c) * 3;
      if (Math.abs(first[k] - now[k]) + Math.abs(first[k + 1] - now[k + 1]) + Math.abs(first[k + 2] - now[k + 2]) > SHADE) moved++;
    }
  return (moved * 4) / (w * h);
}

async function visit(section, reduced) {
  const where = `${at.slice(1)}${at && " "}${section}${phone ? ", téléphone" : ""}${reduced ? ", mouvement réduit" : ""}`;
  const expect = (label, ok, got) => results.push({ where, label, ok: Boolean(ok), got });
  const viewport = screenOf(section);
  const context = await browser.newContext({ viewport, hasTouch: phone, ...(phone && other !== "firefox" ? { isMobile: true } : {}) });
  try {
    await context.addInitScript((motion) => localStorage.setItem("sillage-view", JSON.stringify({ mode: "dark", motion })), reduced ? "reduce" : "full");
    await context.addInitScript(spy);
    const page = await context.newPage();
    const errors = [];
    const films = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
    page.on("request", (r) => /\.(webm|mp4)$/.test(r.url()) && films.push(r.url()));
    await page.goto(`${base}${at}/${section === "accueil" ? "" : section}`, { waitUntil: "load" });
    await page.locator("h1").first().waitFor();
    // La flèche de la main ne compte pas comme un mouvement : c'est la pièce qui doit répondre.
    await page.addStyleTag({ content: "[data-pen] > :not([data-sheet]) { visibility: hidden !important }" });
    const wide = (await page.evaluate(() => document.documentElement.scrollWidth)) - viewport.width;
    expect("ne déborde pas en largeur", wide <= 0, `${wide} px`);
    // Quelqu'un écrit dans la page pendant que les cartes jouent.
    await page.evaluate(() => {
      const field = Object.assign(document.createElement("input"), { id: "visitor", type: "text" });
      field.setAttribute("aria-label", "visiteur");
      field.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;z-index:99";
      document.body.append(field);
      field.focus({ preventScroll: true });
    });
    const shoot = async () => (await sharp(await page.screenshot({ scale: "css" })).removeAlpha().raw().toBuffer());
    const long = await page.evaluate(() => document.documentElement.scrollHeight);
    const seen = new Map();
    let typed = "";
    let shifted = "";
    const step = viewport.height - (/^(pages|saas|kits)$/.test(section) ? 700 : 480);
    for (let top = 0; top < long; top += step) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);
      // Une attente qui dit « Toujours en cours » au bout de trois secondes ne bouge pas : elle finit d'arriver.
      await page.waitForTimeout(reduced ? 3200 : 1200);
      const place = await page.evaluate(() => scrollY);
      const fresh = (await page.evaluate(inView)).filter(({ name }) => !seen.has(name));
      if (!fresh.length) continue;
      const first = await shoot();
      if (reduced) {
        await page.waitForTimeout(900);
        const later = await shoot();
        for (const box of fresh) seen.set(box.name, { moved: changed(first, later, box, viewport.width) });
        continue;
      }
      const started = Date.now();
      const state = new Map(fresh.map((box) => [box.name, { ...box, moved: 0 }]));
      for (;;) {
        await page.waitForTimeout(260);
        const now = await shoot();
        await page.keyboard.type("a");
        typed += "a";
        if (typed.length % 5 === 0) await page.keyboard.press("Escape");
        for (const box of await page.evaluate(inView)) {
          const one = state.get(box.name);
          if (!one) continue;
          one.lost ||= box.lost;
          one.done ||= box.round === null || box.round > one.round;
          one.round = Math.min(one.round ?? 0, box.round ?? 0);
        }
        for (const one of state.values()) one.moved = Math.max(one.moved, changed(first, now, one, viewport.width));
        const spent = Date.now() - started;
        const waiting = [...state.values()].filter((one) => one.moved < ENOUGH || !one.done);
        // Un geste sans fin ne se termine pas : on le regarde le temps qu'il fasse un tour.
        if (!waiting.length || spent > LONGEST || (spent > PLENTY * 2 && waiting.every((one) => one.moved >= ENOUGH && one.round === 0))) break;
      }
      for (const [name, one] of state) seen.set(name, one);
      const gone = (await page.evaluate(() => scrollY)) - place;
      if (gone) shifted ||= `${gone} px, à la hauteur ${top}`;
    }
    const all = [...seen];
    const short = (list) => `${list.length} sur ${all.length} : ${list.slice(0, 8).map(([name, one]) => `${name}${one.lost ? ` (${one.lost})` : ""}`).join(", ")}`;
    expect("des cartes ont été vues", all.length > 0, all.length);
    if (reduced) {
      const alive = all.filter(([, one]) => one.moved >= ENOUGH);
      expect("tout est immobile", !alive.length, short(alive));
      expect("aucun film n'est téléchargé", !films.length, films[0]);
    } else {
      const still = all.filter(([, one]) => one.moved < ENOUGH);
      const lost = all.filter(([, one]) => one.lost);
      expect(`${all.length} cartes, toutes vivantes`, !still.length, short(still));
      expect("chaque geste va au bout", !lost.length, short(lost));
      expect("la page ne se décale pas", !shifted, shifted);
      const [value, holds] = await page.evaluate(() => [document.querySelector("#visitor").value, document.activeElement?.id === "visitor"]);
      expect("celui qui écrit garde son champ", holds && value === typed, holds ? `${value.length} lettres sur ${typed.length}` : "focus perdu");
      const taken = await page.evaluate(() => [...new Set(globalThis.taken)]);
      expect("rien n'est pris au visiteur", !taken.length, taken.slice(0, 4).join(" ; "));
      expect("l'adresse n'a pas changé", new URL(page.url()).pathname.replace(/\/$/, "") === `${at}/${section === "accueil" ? "" : section}`.replace(/\/$/, ""), page.url());
    }
    expect("aucune erreur de page", !errors.length, errors[0]);
  } catch (error) {
    expect("visite", false, why(error));
  } finally {
    await context.close();
  }
}

const jobs = SECTIONS.filter((s) => !asked.length || asked.includes(s)).flatMap((s) => [() => visit(s, false), () => visit(s, true)]);
await Promise.all(Array.from({ length: lanes(3) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
await browser.close();
const wrong = results.filter((r) => !r.ok);
for (const r of wrong) console.error(`NON  ${r.where} : ${r.label}${r.got === undefined ? "" : ` (${r.got})`}`);
const cards = results.filter((r) => / cartes, toutes vivantes$/.test(r.label)).reduce((sum, r) => sum + Number.parseInt(r.label, 10), 0);
console.log(`Cartes vivantes : ${results.length - wrong.length} sur ${results.length} vérifications, ${cards} cartes regardées${other ? `, dans ${other} ${browser.version()}` : ""}.`);
process.exit(wrong.length ? 1 : 0);
