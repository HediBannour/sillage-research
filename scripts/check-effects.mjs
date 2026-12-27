#!/usr/bin/env node
/**
 * Contrat des scènes canvas, vérifié dans un navigateur (serveur de dev lancé) :
 *  - monter et démonter N fois : aucun canvas, contexte, écouteur ou image demandée ne reste ;
 *  - au repos ou hors viewport : zéro image par seconde ;
 *  - devicePixelRatio 3 : tampon plafonné à 2 ;
 *  - la fenêtre change de taille : jamais une image vide ;
 *  - l'hôte reçoit une marge intérieure : le dessin n'est pas étiré.
 */
import { lanes, launch, patience } from "./browser.mjs";

const base = process.env.BASE ?? "http://localhost:4173";
const cycles = Number(process.env.CYCLES ?? 15);
const scenes = [
  { name: "thinking-orb", busy: "state=thinking", rest: "state=idle" },
  { name: "border-beam", busy: "active=true", rest: "active=false" },
  { name: "signal-grid", busy: "", rest: "" },
  { name: "mosaic-reveal", busy: "", rest: "" },
  { name: "dither-image", busy: "", rest: "" },
  { name: "contour-field", busy: "drift=1", rest: "drift=0" },
  { name: "particle-text", busy: "playing=true", rest: "playing=false" },
  { name: "relief-globe", busy: "spin=12", rest: "spin=0" },
  { name: "voice-sonar", busy: "state=speaking", rest: "state=idle" },
  // La vague n'existe que pendant un passage : il est lancé à chaque montage, puis coupé en plein vol.
  { name: "wave-transition", busy: "duration=2400", rest: "", press: "Envoyer le virement" },
  { name: "liquid-gooey", busy: "flow=1", rest: "flow=0" },
  { name: "brushed-metal", busy: "", rest: "" },
  { name: "voice-glow", busy: "simulate=true", rest: "simulate=false" },
  { name: "liquid-chrome-sphere", busy: "speed=1", rest: "speed=0" },
  { name: "optical-glass-prism", busy: "speed=1", rest: "speed=0" },
  { name: "kinetic-dot-matrix", busy: "swell=0.8", rest: "swell=0" },
  { name: "aurora-ribbon-shader", busy: "speed=1", rest: "speed=0" },
  { name: "magnetic-field-lines", busy: "flow=1", rest: "flow=0" },
  { name: "mesh-gradient", busy: "speed=1", rest: "speed=0" },
  { name: "fluted-glass", busy: "speed=1", rest: "speed=0" },
  { name: "silk-folds", busy: "speed=1", rest: "speed=0" },
  { name: "window-light", busy: "breeze=1", rest: "breeze=0" },
  { name: "dither-gradient", busy: "speed=1", rest: "speed=0" },
  { name: "holo-card-tilt", busy: "", rest: "" },
  { name: "orbital-rings", busy: "stage=work", rest: "stage=finished" },
  // Three.js : le modèle doit rendre sa mémoire comme un simple shader.
  { name: "model-stage", busy: "turntable=6", rest: "turntable=0" },
  { name: "pixel-noise-dissolve", busy: "duration=1600", rest: "", press: "Voir la version finale", plain: "article" },
  // Pas de canvas : des visages en SVG, un écouteur de pointeur pour tout le groupe.
  { name: "bot-avatars", busy: "", rest: "", plain: "[data-bot]" },
];
const browser = await launch();
let failed = 0;

const only = process.argv.slice(2);
const queue = scenes.filter((s) => only.length === 0 || only.includes(s.name));
const total = queue.length;
const check = async ({ name, busy, rest, press, plain }) => {
    const context = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 3 });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__frames = 0;
      window.__contexts = [];
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((t) => { window.__frames++; cb(t); });
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const ctx = get.apply(this, args);
        if (ctx && args[0] === "webgl2") {
          // Référence faible : le test ne doit pas retenir lui-même ce qu'il vérifie.
          window.__contexts.push(new WeakRef(ctx));
        }
        window.__mounts = (window.__mounts ?? 0) + 1;
        for (const draw of ["drawArrays", "drawElements", "drawArraysInstanced", "fill", "fillRect", "stroke", "drawImage", "putImageData", "fillText"]) {
          const was = ctx?.[draw];
          if (was && !Object.hasOwn(ctx, draw)) ctx[draw] = (...a) => (empty.delete(this), was.apply(ctx, a));
        }
        return ctx;
      };
      // Changer la taille d'un canvas l'efface. S'il n'est pas redessiné avant l'image suivante, il clignote.
      const empty = new Set();
      window.__blank = 0;
      const width = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width");
      Object.defineProperty(HTMLCanvasElement.prototype, "width", {
        ...width,
        set(v) {
          width.set.call(this, v);
          if (this.isConnected) empty.add(this);
        },
      });
      const painted = new MessageChannel();
      painted.port1.onmessage = () => empty.forEach((c) => c.isConnected && window.__blank++);
      const look = () => {
        // Un canvas parti avant son premier tracé s'oublie, sinon c'est le test qui le garde en mémoire.
        empty.forEach((c) => c.isConnected || empty.delete(c));
        if (window.__looking) painted.port2.postMessage(0);
        raf(look);
      };
      raf(look);
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const cdp = await context.newCDPSession(page);
    const counters = async () => {
      // Deux passages : un objet retenu par une promesse ne part qu'au second.
      for (const wait of [120, 0]) {
        await cdp.send("HeapProfiler.collectGarbage");
        await page.waitForTimeout(wait);
      }
      return cdp.send("Memory.getDOMCounters");
    };
    const go = (path) => page.evaluate((p) => history.pushState(null, "", p), path);
    const scene = (query) => `/preview/components/${name}?${query}`;
    const start = () => press && page.evaluate((label) => [...document.querySelectorAll("button")].find((b) => b.textContent === label)?.click(), press);
    const frames = async (ms) => {
      const before = await page.evaluate(() => window.__frames);
      await page.waitForTimeout(ms);
      return (await page.evaluate(() => window.__frames)) - before;
    };

    await page.goto(base + scene(busy), { waitUntil: "load" });
    await page.waitForTimeout(500);
    await start();
    if (press && !plain) await page.locator("canvas").waitFor();
    // Sur une machine chargée, le canvas arrive tard, et sans mesure il fait 300 sur 150 : on attend qu'il soit là et mesuré avant de juger.
    await page
      .waitForFunction(
        (plain) => {
          const all = [...document.querySelectorAll("canvas")];
          return (plain || all.length > 0) && all.every((c) => c.width !== 300 || c.height !== 150);
        },
        Boolean(plain),
        { timeout: 15_000 },
      )
      .catch(() => {});
    const dpr = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      return c ? c.width / c.getBoundingClientRect().width : null;
    });
    // Une marge intérieure donnée par `className` : le canvas la couvre, son tampon doit la compter aussi.
    const stretch = await page.evaluate(async (tries) => {
      const c = document.querySelector("canvas");
      if (!c?.parentElement || !c.isConnected) return null;
      c.parentElement.style.padding = "8px 72px";
      // Le tampon suit la page dès que la machine en trouve le temps. Encore étiré au dernier essai, il ne suit pas.
      let ratio = null;
      for (let i = 0; i < tries; i++) {
        await new Promise((done) => setTimeout(done, 400));
        const box = c.getBoundingClientRect();
        ratio = c.isConnected && box.width > 1 && box.height > 1 ? c.width / box.width / (c.height / box.height) : null;
        if (ratio === null || Math.abs(ratio - 1) < 0.02) break;
      }
      return ratio;
    }, 13 * patience);
    await go("/preview/components/none");
    await page.waitForTimeout(200);
    // L'outil de test pose ses propres écouteurs à la première attente : on les compte avant de commencer.
    await page.waitForFunction(() => true);
    const cycle = async () => {
      const had = await page.evaluate(() => window.__mounts ?? 0);
      await go(scene(busy));
      if (press) await page.getByRole("button", { name: press }).waitFor();
      await start();
      // Le montage est constaté, pas supposé : sur une machine chargée il peut prendre plus de temps.
      await page.waitForFunction(([n, plain]) => (plain ? document.querySelector(plain) !== null : (window.__mounts ?? 0) > n), [had, plain], { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(60);
      await go("/preview/components/none");
      await page.waitForTimeout(30);
    };
    // Deux tours à blanc : React et le navigateur posent une fois pour toutes quelques écouteurs à eux.
    await cycle();
    await cycle();
    const before = await counters();
    for (let i = 0; i < cycles; i++) await cycle();
    await page.waitForTimeout(250);
    const after = await counters();
    const left = await page.evaluate(() => ({
      canvases: document.querySelectorAll("canvas").length,
      alive: window.__contexts.filter((c) => c.deref()?.isContextLost() === false).length,
      created: window.__contexts.length,
    }));
    const mounts = await page.evaluate(() => window.__mounts ?? 0);
    const framesAfter = await frames(400);

    await go(scene(rest));
    // Une révélation dure le temps de ses images : on attend le repos, quinze mesures au plus. On compte les mesures, pas les secondes : une machine figée peut en passer trois dans une seule.
    const started = Date.now();
    let framesAtRest = await frames(400);
    for (let i = 1; framesAtRest > 0 && i < 15 * patience; i++) framesAtRest = await frames(400);
    const settled = Date.now() - started;
    // Hors viewport : la scène active est poussée sous l'écran.
    await go(scene(busy));
    await page.waitForTimeout(300);
    await start();
    await page.waitForTimeout(200);
    await page.evaluate(() => Object.assign(window, { __blank: 0, __looking: true }));
    for (let i = 1; i <= 8; i++) {
      await page.setViewportSize({ width: 900 - i * 14, height: 700 - i * 8 });
      await page.waitForTimeout(40);
    }
    const blank = await page.evaluate(() => ((window.__looking = false), window.__blank));
    await page.evaluate(() => (document.querySelector(".isolated").style.translate = "0 3000px"));
    // L'observateur de visibilité répond après une image ou deux : on attend l'arrêt, huit mesures au plus.
    let framesHidden = await frames(400);
    for (let i = 1; framesHidden > 0 && i < 8 * patience; i++) framesHidden = await frames(400);

    const checks = {
      "scène remontée à chaque cycle": plain || mounts >= cycles,
      "canvas restants": left.canvases === 0,
      "contextes vivants": left.alive === 0,
      "écouteurs ajoutés": after.jsEventListeners - before.jsEventListeners <= 2,
      "nœuds ajoutés": after.nodes - before.nodes <= 5,
      "images après démontage": framesAfter === 0,
      "images au repos": framesAtRest === 0,
      "images hors viewport": framesHidden === 0,
      "canvas mesuré": plain || dpr !== null,
      "ratio plafonné": dpr === null || dpr <= 2.01,
      "images vides en changeant de taille": blank === 0,
      "dessin étiré par une marge intérieure": stretch === null || Math.abs(stretch - 1) < 0.02,
      "erreurs de page": errors.length === 0,
    };
    const bad = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
    failed += bad.length;
    console.log(
      `${bad.length ? "ROUGE" : "VERT "} ${name.padEnd(15)} ${cycles} cycles, ${mounts} montages, ${left.created} contextes WebGL, ${left.alive} vivants ; ` +
        `écouteurs ${before.jsEventListeners}→${after.jsEventListeners}, nœuds ${before.nodes}→${after.nodes} ; images : démonté ${framesAfter}, repos ${framesAtRest} (atteint en ${(settled / 1000).toFixed(1)} s), caché ${framesHidden} ; ratio ${dpr?.toFixed(2) ?? "sans canvas"}, étirement ${stretch?.toFixed(2) ?? "sans objet"}` +
        (bad.length ? `\n      ${bad.join(", ")} ${errors[0] ?? ""}` : ""),
    );
    await context.close();
};
await Promise.all(
  Array.from({ length: lanes(4) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await check(next);
  }),
);
await browser.close();
console.log(`${total} effets, ${failed} défaut(s).`);
process.exit(failed ? 1 : 0);
