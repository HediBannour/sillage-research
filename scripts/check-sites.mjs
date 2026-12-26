#!/usr/bin/env node
/**
 * Ouvre chaque site de packages/saas-sites sur ordinateur, sur tablette couchée, sur téléphone et à 320 px, puis au clavier et en mouvement réduit.
 * Rien ne déborde, les neuf sections sont là, rien de visible n'est recouvert, le menu du téléphone s'ouvre, la démonstration répond, les questions se déplient,
 * aucun titre n'a deux lignes qui se touchent, de 320 à 1 920 px, et tout s'arrête quand on le demande.
 * Usage : node scripts/check-sites.mjs [--only=nom,nom] [--part=1/2]   (site construit et ouvert, BASE pour changer d'adresse)
 * --langue=en : sur le site anglais, ce qu'une autre longueur de mots peut casser.
 * --lecture : écran après écran, si un texte en cache un autre ou se perd sur son fond. Plus long : à lancer quand une page ou une brique change.
 * --safari : les téléphones seulement, dans WebKit, si Playwright l'a déjà téléchargé.
 * GPU=1 : mesure en plus la fluidité des sites qui dessinent une scène.
 * --fluidite : cette mesure seule. --sans-fluidite : tout sauf elle. Elle n'est juste que si rien d'autre ne tourne : le contrôle complet la garde pour la fin.
 */
import { engine, lanes, launch, patience, why } from "./browser.mjs";
import { PARTS, readSites } from "./lib-sites.mjs";
import { keyboard, legible, loose, rest, sound, spy } from "./seen.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const gpu = process.env.GPU === "1";
const flag = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const at = flag("langue") === "en" ? "/en" : "";
const only = flag("only")?.split(",");
const [turn, turns] = (flag("part") ?? "1/1").split("/").map(Number);
const reading = process.argv.includes("--lecture");
const safari = process.argv.includes("--safari");
const [alone, without] = ["--fluidite", "--sans-fluidite"].map((name) => process.argv.includes(name));
if (alone && !gpu) throw new Error("La fluidité se mesure avec la carte graphique : GPU=1.");
const names = readSites().map((site) => site.name).filter((name, i) => (!only || only.includes(name)) && i % turns === turn - 1);
const browser = safari ? await engine("webkit") : await launch({ gpu });
if (typeof browser === "string") {
  console.log(`ABSENT WebKit : ${browser}. Rien n'a été vérifié.`);
  process.exit();
}
const results = [];
/** Images par seconde sous lesquelles une scène n'est plus fluide. L'écran de mesure en affiche 60. */
const SMOOTH = 50;

async function open(name, { width = 1440, height = 900, still = false }, ...acts) {
  const where = `${at.slice(1)}${at && " "}${name}, ${width} px${still ? ", mouvement réduit" : ""}`;
  const phone = width < 900;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone, reducedMotion: still ? "reduce" : "no-preference", locale: at ? "en-US" : "fr-FR" });
  const page = await context.newPage();
  page.setDefaultTimeout(15000 * patience);
  const expect = (label, ok, got) => results.push({ where, label, ok: Boolean(ok), got });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(base) && errors.push(`requête externe ${r.url()}`));
  await page.addInitScript(spy);
  try {
    await page.goto(`${base}${at}/preview/saas/${name}?bare`, { waitUntil: "load", timeout: 45000 });
    await page.locator("h1").first().waitFor({ state: "attached", timeout: 30000 });
    await page.evaluate((high) => { globalThis.shortest = high; }, height);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(300);
    for (const act of acts) await act(page, expect);
  } catch (e) {
    expect("la page s'ouvre", false, why(e));
  }
  expect("aucune erreur de page", errors.length === 0, errors[0]);
  await context.close();
}

/** Les sections que tout visiteur cherche. */
async function complete(page, expect) {
  const found = await page.evaluate(() => [...document.querySelectorAll("[data-part]")].filter((el) => el.checkVisibility()).map((el) => el.dataset.part));
  const missing = PARTS.filter((part) => !found.includes(part));
  expect("toutes ses sections sont là", !missing.length, missing.join(", "));
}

/** Un paragraphe écrasé dans une colonne trop étroite : un ou deux mots par ligne. Rien ne déborde, et pourtant la page est cassée. */
async function roomy(page, expect) {
  const tight = await page.evaluate(() => [...document.querySelectorAll("p, li, dd, dt, h1, h2, h3, td, th")]
    .filter((el) => el.checkVisibility() && !el.closest("[aria-hidden=true], .sr-only, svg"))
    .map((el) => ({ el, words: [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join("").trim(), wide: el.clientWidth || el.getBoundingClientRect().width, size: parseFloat(getComputedStyle(el).fontSize) }))
    .filter(({ words, wide, size }) => words.length > 60 && wide > 0 && wide < Math.min(size, 26) * 8.5)
    .map(({ words, wide }) => `« ${words.slice(0, 40)}… » dans ${Math.round(wide)} px`)[0]);
  expect("chaque paragraphe a la place de se lire", !tight, tight);
}

/** Un bouton ou un texte coupé par le bord d'un cadre qui cache ce qui dépasse : la page ne s'élargit pas, et la commande, ou les mots, sont perdus. */
async function uncut(page, expect) {
  const cut = await page.evaluate(() => {
    /** Le cadre qui rogne cet élément. Un cadre qui défile laisse aller chercher le reste. */
    const clip = (el, box) => {
      for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
        const { overflowX, position } = getComputedStyle(up);
        if (overflowX === "auto" || overflowX === "scroll") return null;
        const edge = up.getBoundingClientRect();
        // Un texte réservé aux lecteurs d'écran tient dans un pixel.
        if (edge.width < 2) return null;
        if ((overflowX === "hidden" || overflowX === "clip") && (box.right > edge.right + 3 || box.left < edge.left - 3) && box.right > edge.left && box.left < edge.right) return edge;
        if (position === "fixed") return null;
      }
      return null;
    };
    /** Un battant ouvert, une carte retournée : vus de biais, ils peuvent sortir du dessin. */
    const turned = (el) => { for (let up = el; up && up !== document.body; up = up.parentElement) if (getComputedStyle(up).transform.startsWith("matrix3d")) return true; return false; };
    const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[aria-hidden=true], [inert], .sr-only, svg, [data-part=proof] ul") && !turned(el);
    const said = [];
    for (const el of document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, summary, label")) {
      const box = el.getBoundingClientRect();
      if (box.width < 2 || !shown(el) || (el.matches("input") && getComputedStyle(el).opacity === "0")) continue;
      const edge = clip(el, box);
      // Une forme peut sortir du dessin, s'il en reste de quoi la prendre. Ses mots, eux, se jugent plus bas.
      if (edge && !el.matches("input, select, textarea") && Math.min(box.right, edge.right) - Math.max(box.left, edge.left) >= 44) continue;
      if (edge) said.push(`${el.tagName.toLowerCase()} « ${(el.innerText || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim().slice(0, 40)} » dépasse de ${Math.round(Math.max(box.right - edge.right, edge.left - box.left))} px`);
    }
    const range = document.createRange();
    for (const el of document.querySelectorAll("p, li, dd, dt, h1, h2, h3, td, th, figcaption, span, b, code, a, button, label, summary")) {
      const words = [...el.childNodes].find((n) => n.nodeType === 3 && n.data.trim().length > 3);
      if (!words || !shown(el) || getComputedStyle(el).textOverflow === "ellipsis") continue;
      range.selectNodeContents(words);
      const box = range.getBoundingClientRect();
      if (box.width < 2) continue;
      const edge = clip(el, box);
      if (edge) said.push(`« ${words.data.trim().slice(0, 40)} » dépasse de ${Math.round(Math.max(box.right - edge.right, edge.left - box.left))} px`);
    }
    return said;
  });
  expect("rien n'est coupé par le bord d'un cadre", !cut.length, cut.slice(0, 3).join(" ; "));
}

/** Un lien visible que quelque chose recouvre, même de transparent : le doigt et la souris n'atteignent que ce qui est dessus. */
async function reachable(page, expect) {
  const lost = await page.evaluate(() => {
    const said = [];
    for (const el of document.querySelectorAll("a[href], button:not([disabled]), input:not([type=hidden], [disabled]), select, textarea, summary")) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("[aria-hidden=true], [inert], .sr-only")) continue;
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      // Un lien coupé en deux lignes n'a rien au milieu de son cadre : on vise sa première ligne.
      const box = el.getClientRects()[0];
      if (!box || box.width < 4 || box.height < 4) continue;
      const frame = globalThis.frameOf(el);
      const [l, r, t, b] = [Math.max(box.left, frame.l), Math.min(box.right, frame.r), Math.max(box.top, frame.t), Math.min(box.bottom, frame.b)];
      if (r - l < 4 || b - t < 4) continue;
      // Deux formes d'un dessin peuvent se chevaucher : il suffit qu'un quart de celle-ci réponde.
      const over = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) => [0.15, 0.5, 0.85].map((y) => document.elementFromPoint(l + (r - l) * x, t + (b - t) * y)));
      const met = over.filter((one) => one && (el.contains(one) || one.closest("label")?.control === el));
      if (met.length * 4 >= over.length) continue;
      const top = over[7] ?? el;
      const name = (one) => `${one.tagName.toLowerCase()} « ${(one.getAttribute("aria-label") || one.textContent || "").trim().replace(/\s+/g, " ").slice(0, 34)} »`;
      said.push(`${name(el)} sous ${name(top)} .${(top.getAttribute("class") ?? "").slice(0, 50)}`);
    }
    scrollTo({ top: 0, behavior: "instant" });
    return said;
  });
  expect("ce qui se voit se touche", !lost.length, `${lost.length} : ${lost.slice(0, 3).join(" ; ")}`);
}

/** Ce qui attend d'être à moitié à l'écran pour partir ne partira jamais s'il est deux fois plus haut que lui. */
async function starts(page, expect) {
  const late = await page.evaluate(() => globalThis.watched
    .filter(({ el, part }) => el.isConnected && el.getBoundingClientRect().height * part > innerHeight * 0.9)
    .map(({ el, part }) => `${Math.round(el.getBoundingClientRect().height)} px de haut, ${Math.round(part * 100)} % attendus pour un écran de ${innerHeight} px`));
  expect("tout ce qui attend d'être vu peut partir", !late.length, late[0]);
}

/** Ce qui se touche dans la démonstration, dans l'ordre où on le rencontre. */
const CONTROLS = "button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [role=slider], [contenteditable=true]";
/** Une empreinte de la démonstration, sans la commande touchée ni ses voisines : son propre état allumé ne prouve rien. */
const trace = (part, i) => {
  const control = [...part.querySelectorAll("[data-touched]")][0] ?? null;
  const group = control?.closest("fieldset, [role=tablist], [role=radiogroup], label");
  const apart = group && group !== part && group.textContent.length < part.textContent.length / 2 ? group : control;
  let sum = `${globalThis.drawn}`;
  const visit = (el) => {
    if (el === apart) return;
    sum += `${el.tagName}|${el.getAttribute("class")}|${el.getAttribute("style")}|${el.getAttribute("d")}|${el.getAttribute("transform")}|${el.getAttribute("aria-label")}|${el.value ?? ""}`;
    for (const child of el.childNodes) if (child.nodeType === 3) sum += child.data; else if (child.nodeType === 1) visit(child);
  };
  visit(part);
  return `${i}${sum}`;
};
/** La démonstration répond : un geste sur une de ses commandes change autre chose que la commande. */
async function answers(page, expect) {
  const part = page.locator("[data-part=demo]").first();
  await part.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const total = await part.locator(CONTROLS).count();
  let moved = false;
  for (let i = 0; i < Math.min(total, 10) && !moved; i++) {
    const control = part.locator(CONTROLS).nth(i);
    if (!(await control.isVisible().catch(() => false))) continue;
    await control.evaluate((el) => { for (const one of document.querySelectorAll("[data-touched]")) one.removeAttribute("data-touched"); el.setAttribute("data-touched", ""); });
    const before = await part.evaluate(trace, 0);
    const [tag, type, role, chosen] = await control.evaluate((el) => [el.tagName, el.getAttribute("type"), el.getAttribute("role"), el.checked === true || el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-pressed") === "true"]);
    // Ce qui est déjà choisi ne changera rien.
    if (chosen && type !== "checkbox") continue;
    await control.scrollIntoViewIfNeeded();
    if (type === "range") await control.press(await control.evaluate((el) => (el.valueAsNumber >= Number(el.max) ? "Home" : "End")));
    else if (role === "slider") {
      const full = await control.evaluate((el) => Number(el.getAttribute("aria-valuenow")) >= Number(el.getAttribute("aria-valuemax")));
      for (let n = 0; n < 4; n++) await control.press(full ? "ArrowLeft" : "ArrowRight");
    }
    else if (tag === "SELECT") await control.selectOption({ index: await control.evaluate((el) => (el.selectedIndex ? 0 : 1)) });
    else if (tag === "TEXTAREA" || (tag === "INPUT" && !/radio|checkbox/.test(type ?? "")) || (await control.evaluate((el) => el.isContentEditable))) await control.pressSequentially("ab 2");
    else await control.click({ force: /radio|checkbox/.test(type ?? "") });
    for (let wait = 0; wait < 6 * patience && !moved; wait++) {
      await page.waitForTimeout(150);
      moved = (await part.evaluate(trace, 0)) !== before;
    }
  }
  // Une feuille à dessin, une salle où l'on marche : pas un bouton, une scène qui écoute le clavier.
  const scene = part.locator("xpath=descendant-or-self::*[@role='application']").first();
  if (!moved && (await scene.count())) {
    const before = await part.evaluate(trace, 0);
    await scene.focus();
    for (const key of [" ", "ArrowRight", "ArrowRight", "ArrowDown", " "]) await page.keyboard.press(key, { delay: 60 });
    // Sans carte graphique, une image de la salle peut prendre une seconde.
    for (let wait = 0; wait < 2 * patience && !moved; wait++) {
      await page.waitForTimeout(150);
      moved = (await part.evaluate(trace, 0)) !== before;
    }
  }
  expect("la démonstration répond", moved, `${total} commandes essayées`);
}

/** Les questions : repliées, elles s'ouvrent ; en conversation, la réponse change ; ouvertes, elles sont là. */
async function questions(page, expect) {
  const part = page.locator("[data-part=faq]").first();
  await part.scrollIntoViewIfNeeded();
  const words = () => part.evaluate((el) => el.innerText.length);
  const folded = part.locator("details:not([open]) > summary").first();
  const spoken = part.locator("button[aria-pressed=false]").first();
  const total = await part.locator("summary, dt, button[aria-pressed]").count();
  expect("trois questions au moins", total >= 3, `${total}`);
  if (await folded.count()) {
    const before = await words();
    await folded.click();
    await page.waitForTimeout(250);
    expect("une question se déplie", (await words()) > before + 20, `${await words()} caractères, ${before} avant`);
  } else if (await spoken.count()) {
    const heard = part.locator("[aria-live]");
    const before = await heard.innerText();
    await spoken.click();
    await page.waitForTimeout(250);
    expect("une question reçoit sa réponse", (await heard.innerText()) !== before);
  }
}

/** Une bande qui défile sans fin s'arrête d'un bouton : le survol ne sert ni au doigt ni au clavier. */
async function halts(page, expect) {
  const part = page.locator("[data-part=proof]").first();
  const running = () => part.evaluate((el) => el.getAnimations({ subtree: true }).filter((one) => one.effect.getTiming().iterations === Infinity && one.playState === "running").length);
  await part.scrollIntoViewIfNeeded();
  if (!(await running())) return;
  await part.getByRole("button").last().click();
  expect("la bande s'arrête d'un bouton", (await running()) === 0);
}

/** Le menu du téléphone : il s'ouvre, ses liens tiennent à l'écran et mènent quelque part. Couché, il s'atteint en entier, et Échap le referme. */
async function menu(page, expect) {
  const lid = page.locator("[data-part=nav] summary, header summary").first();
  if (!(await lid.count()) || !(await lid.isVisible())) return;
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await lid.click();
  await page.waitForTimeout(300);
  const links = await lid.evaluate((el) => {
    const all = [...el.closest("details").querySelectorAll("a[href]")].filter((a) => a.checkVisibility());
    return { total: all.length, out: all.filter((a) => { const box = a.getBoundingClientRect(); return box.left < -1 || box.right > innerWidth + 1; }).length };
  });
  expect("le menu s'ouvre", links.total >= 3 && !links.out, `${links.total} liens, ${links.out} hors de l'écran`);
  await page.locator("[data-part=nav] details a[href], header details a[href]").first().click();
  await page.waitForTimeout(300);
  const shut = () => lid.evaluate((el) => !el.closest("details").open);
  expect("et se referme une fois le lien suivi", await shut());
  // Le plus petit iPhone, couché, barre du navigateur ouverte.
  await page.setViewportSize({ width: 667, height: 331 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await lid.click();
  let lost;
  for (const link of await page.locator("[data-part=nav] details a[href], header details a[href]").all()) {
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    if (!box || box.y < -1 || box.y + box.height > 332) lost ??= `« ${await link.innerText()} » à ${Math.round(box?.y ?? -1)} px`;
  }
  expect("couché, le menu s'atteint en entier", !lost, lost);
  await page.keyboard.press("Escape");
  expect("Échap le referme et rend le clavier à son bouton", (await shut()) && (await lid.evaluate((el) => el === document.activeElement)));
}

/** Safari agrandit la page quand on touche un champ écrit en moins de 16 px. */
async function fields(page, expect) {
  const small = await page.evaluate(() => [...document.querySelectorAll("input, textarea, select, [contenteditable=true]")]
    .filter((el) => !/range|checkbox|radio|hidden|button|submit|color/.test(el.getAttribute("type") ?? "") && el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 16)
    .map((el) => `${el.outerHTML.slice(0, 90)} ${getComputedStyle(el).fontSize}`)[0]);
  expect("aucun champ sous 16 px", !small, small);
}

/** Les images par seconde de la scène d'ouverture. Lente, elle est reprise : trop lourde, elle le reste ; gênée par un autre programme, non. */
async function pace(page, expect) {
  if (!(await page.locator("canvas").count())) return;
  await page.locator("canvas").first().scrollIntoViewIfNeeded();
  let fps = 0;
  for (let tries = 0; tries < 6 && fps < SMOOTH; tries++) {
    await page.waitForTimeout(600 + tries * 1500);
    fps = Math.max(fps, await page.evaluate(() => new Promise((done) => {
      const from = performance.now();
      let frames = 0;
      const next = (now) => (frames++, now - from > 1200 ? done(Math.round(frames / ((now - from) / 1000))) : requestAnimationFrame(next));
      requestAnimationFrame(next);
    })));
  }
  expect(`tient ${SMOOTH} images par seconde`, fps >= SMOOTH, `${fps}`);
}

const DESK = {};
/** Entre l'ordinateur et la tablette : les colonnes sont déjà côte à côte, et serrées. */
const LAID = { width: 1024, height: 768 };
const HAND = { width: 390, height: 844 };
const SMALL = { width: 320, height: 640 };
const PASSES = {
  whole: (name) => [
    () => open(name, DESK, sound(), complete, roomy, uncut, halts),
    () => open(name, LAID, sound(), roomy, uncut),
    () => open(name, HAND, sound(), roomy, uncut, fields, starts, reachable, menu),
    () => open(name, SMALL, sound(), roomy, uncut, starts),
    () => open(name, { ...DESK, still: true }, rest, keyboard, reachable, answers, questions),
    () => open(name, { ...DESK, still: true }, loose),
  ],
  // Le même code, d'autres mots : seule la mise en page peut changer.
  english: (name) => [() => open(name, DESK, sound(), complete, roomy, uncut), () => open(name, LAID, sound(), roomy, uncut), () => open(name, HAND, sound(), roomy, uncut, menu), () => open(name, SMALL, sound(), roomy, uncut), () => open(name, { ...DESK, still: true }, loose)],
  // Sur le bureau de Capharnaüm, une fenêtre en couvre une autre : c'est le désordre qu'on range, et chacune se prend par sa barre.
  reading: (name) => [DESK, LAID, { width: 820, height: 1180 }, HAND].map((size) => () => open(name, { ...size, still: true }, legible({ weigh: true, every: true, redraws: name === "capharnaum" }))),
  safari: (name) => [() => open(name, HAND, sound(), fields, menu), () => open(name, SMALL, sound())],
};
const pass = reading ? "reading" : safari ? "safari" : at ? "english" : "whole";
const jobs = alone ? [] : names.flatMap(PASSES[pass]);
const paced = gpu && pass === "whole" && !without;
await Promise.all(Array.from({ length: lanes(gpu ? 3 : 4) }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
if (paced) for (const name of names) await open(name, DESK, pace);
await browser.close();

const wrong = results.filter((r) => !r.ok);
for (const r of wrong) console.error(`NON  ${r.where} : ${r.label}${r.got === undefined ? "" : ` (${r.got})`}`);
console.log(`${alone ? "Fluidité des sites" : "Sites SaaS"} : ${results.length - wrong.length} sur ${results.length} vérifications, ${names.length} sites${safari ? `, dans WebKit ${browser.version()}` : paced || pass !== "whole" ? "" : `, fluidité non mesurée${without ? "" : " (GPU=1)"}`}.`);
process.exit(wrong.length ? 1 : 0);
