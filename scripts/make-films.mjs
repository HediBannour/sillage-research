#!/usr/bin/env node
/**
 * Photographie et filme les pages, les sites, les kits et les recettes pour leurs cartes : une affiche, et un tour muet de quelques secondes qui boucle.
 *
 *   node scripts/make-films.mjs                               tous, dans les deux langues
 *   node scripts/make-films.mjs orbital-mission launch-landing ceux-ci
 *   node scripts/make-films.mjs --langue=en watch-atelier     dans une seule langue
 *   node scripts/make-films.mjs --affiches                    les affiches des pages, des sites et des kits, sans leurs films
 *   node scripts/make-films.mjs mur                           les deux murs de l'accueil, montés avec les films des pages et des sites
 *
 * Il faut le site construit et ouvert (BASE), GPU=1 et ffmpeg. Les tours sont écrits dans scripts/films.mjs. LANES : combien de films à la fois.
 * L'horloge de la page est tenue : chaque image se calcule, puis se photographie. Une machine lente rend le même film, en plus de temps.
 */
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { launch, why } from "./browser.mjs";
import { FILMS } from "./films.mjs";
import { readPages, root } from "./lib-catalog.mjs";
import { readSites } from "./lib-sites.mjs";

const base = process.env.BASE ?? "http://localhost:4174";
const folder = process.env.OUT ?? join(root, "apps/showcase/public/renders");
const asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const stills = process.argv.includes("--affiches");
const tongue = process.argv.find((a) => a.startsWith("--langue="))?.slice(9);
const RATE = 30;
/** Ce que dure le fondu de la fin vers le début : la boucle ne se voit pas. */
const MELT = 12;

/** Dans la page, avant tout le reste : le temps vient d'ici. Il est vrai pendant le chargement, puis n'avance que sur ordre. */
function clock() {
  const native = { raf: requestAnimationFrame.bind(window), now: performance.now.bind(performance), Date };
  let held = false;
  let at = 0;
  let count = 0;
  const frames = new Map();
  const timers = new Map();
  const time = () => (held ? at : native.now());
  window.requestAnimationFrame = (f) => (frames.set(++count, f), count);
  window.cancelAnimationFrame = (n) => void frames.delete(n);
  const later = (again) => (f, wait = 0, ...args) => {
    timers.set(++count, { due: time() + Math.max(1, wait || 0), f, args, every: again ? Math.max(4, wait || 0) : 0 });
    return count;
  };
  window.setTimeout = later(false);
  window.setInterval = later(true);
  window.clearTimeout = window.clearInterval = (n) => void timers.delete(n);
  performance.now = time;
  Object.defineProperty(Event.prototype, "timeStamp", { get: time });
  // Une scène qui suit la musique lit l'heure du contexte sonore : le film est muet, son heure vaut mieux que la vraie.
  const heard = new WeakMap();
  Object.defineProperty(BaseAudioContext.prototype, "currentTime", {
    get() {
      if (!heard.has(this)) heard.set(this, time());
      return (time() - heard.get(this)) / 1000;
    },
  });
  // Dix heures dix, l'heure des montres en vitrine.
  const born = new native.Date(2031, 2, 14, 10, 9, 36).getTime();
  window.Date = class extends native.Date {
    constructor(...given) {
      if (given.length) super(...given);
      else super(born + time());
    }
    static now() {
      return born + time();
    }
  };
  const run = () => {
    const now = time();
    for (const [n, timer] of [...timers].sort((a, b) => a[1].due - b[1].due)) {
      if (timer.due > now || !timers.has(n)) continue;
      if (timer.every) timer.due += timer.every;
      else timers.delete(n);
      timer.f(...timer.args);
    }
    const due = [...frames.values()];
    frames.clear();
    for (const f of due) f(now);
  };
  const free = () => {
    if (held) return;
    run();
    native.raf(free);
  };
  native.raf(free);

  /** Les animations CSS, arrêtées puis menées à la main. */
  const led = new Map();
  const move = (ms) => {
    for (const a of document.getAnimations()) {
      if (led.has(a) || a.timeline !== document.timeline || a.playState === "finished") continue;
      const from = a.playState === "running" && !a.pending ? Number(a.currentTime ?? 0) : 0;
      a.pause();
      led.set(a, from);
    }
    for (const [a, from] of led) {
      if (a.playState === "finished" || a.playState === "idle") {
        led.delete(a);
        continue;
      }
      const to = from + ms * Math.abs(a.playbackRate || 1);
      if (to >= Number(a.effect?.getComputedTiming().endTime ?? Infinity)) {
        a.finish();
        led.delete(a);
      } else {
        a.currentTime = to;
        led.set(a, to);
      }
    }
  };
  const drawn = () => new Promise((done) => native.raf(() => native.raf(done)));

  window.__film = {
    hold() {
      at = native.now();
      held = true;
      move(0);
    },
    /** Avance d'un pas, défilement compris, et attend que l'écran l'ait montré. */
    async step(ms, top) {
      if (top !== undefined) scrollTo({ top, behavior: "instant" });
      // Deux demi-pas : les ressorts restent justes, et aucune scène ne se croit sur une machine lente.
      for (let half = 0; half < 2; half++) {
        at += ms / 2;
        run();
        move(ms / 2);
      }
      await drawn();
    },
    /** Le pointeur du film. Il ne se montre que quand il sert. */
    pen(x, y, { shown, down, scale }) {
      let el = document.querySelector("[data-film-pen]");
      if (!el) {
        el = document.createElement("div");
        el.dataset.filmPen = "";
        el.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:0;height:0";
        el.innerHTML = `<svg viewBox="0 0 20 22" style="position:absolute;left:-2px;top:-2px;width:20px;height:22px;overflow:visible;transform-origin:0 0;fill:#0a0a0a;stroke:#fff;stroke-width:1.6;stroke-linejoin:round;filter:drop-shadow(0 1px 3px rgb(0 0 0/.45))"><path d="M1.5 1.2v15.6l4-3.7 2.6 6 3-1.3-2.6-5.9h5.6Z"/></svg>`;
        document.documentElement.append(el);
      }
      el.style.transform = `translate(${x}px,${y}px) scale(${scale * (down ? 0.86 : 1)})`;
      el.style.opacity = String(shown);
    },
  };
}

const smooth = (k) => k * k * k * (k * (6 * k - 15) + 10);

/** ffmpeg, qui lit des images sur son entrée ou un film sur le disque. */
function encoder(args) {
  const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["pipe", "ignore", "pipe"] });
  let said = "";
  child.stderr.on("data", (d) => (said += d));
  const done = new Promise((ok, no) => child.on("close", (code) => (code ? no(new Error(`ffmpeg : ${said.trim().split("\n").at(-1)}`)) : ok())));
  child.stdin.on("error", () => {});
  return { write: (data) => (child.stdin.write(data) ? undefined : new Promise((r) => child.stdin.once("drain", r))), end: () => (child.stdin.end(), done), done };
}

/** Les gestes d'un tour. Chacun rend la main quand ses images sont prises. */
function director(page, shoot, { width, height, id }) {
  const pen = { x: width * 0.62, y: height * 0.7, shown: 0, down: false };
  /** La caméra : le milieu de son cadre, et son grossissement en puissances de deux. Elle glisse vers son but pendant que la main travaille. */
  const camera = { x: width / 2, y: height / 2, near: 0 };
  const goal = { ...camera };
  const pace = { x: 0, y: 0, near: 0 };
  /** Le cadre ne sort jamais de la page. */
  const inside = (at, size, near) => Math.min(size - size / 2 ** near / 2, Math.max(size / 2 ** near / 2, at));
  const follow = () => {
    for (const axis of ["x", "y", "near"]) {
      pace[axis] += (30 * (goal[axis] - camera[axis]) - 11 * pace[axis]) / RATE;
      camera[axis] += pace[axis] / RATE;
    }
    camera.near = Math.max(0, camera.near);
  };
  let top = 0;
  let rolled = null;
  const tick = async (next = top) => {
    top = next;
    follow();
    const zoom = 2 ** camera.near;
    // De près, le pointeur ne grossit qu'à moitié.
    await page.evaluate(([x, y, state]) => window.__film.pen(x, y, state), [pen.x, pen.y, { shown: pen.shown, down: pen.down, scale: width / 700 / Math.sqrt(zoom) }]);
    if (rolled) await page.evaluate(([selector, to]) => (document.querySelector(selector).scrollTop = to), rolled);
    await page.evaluate(([ms, to]) => window.__film.step(ms, to), [1000 / RATE, top]);
    await shoot({ x: inside(camera.x, width, camera.near) - width / zoom / 2, y: top + inside(camera.y, height, camera.near) - height / zoom / 2, width: width / zoom, height: height / zoom });
  };
  const during = async (seconds, each) => {
    const count = Math.max(1, Math.round(seconds * RATE));
    for (let i = 1; i <= count; i++) await tick(await each?.(i / count));
  };
  /** Un point de l'écran, en parts, ou un élément : le énième de ceux dont le milieu se voit. */
  const spot = async (what, rank, [px, py] = [0.5, 0.5]) => {
    if (Array.isArray(what)) return { x: what[0] * width, y: what[1] * height, width: 0, height: 0 };
    const box = await page.evaluate(([selector, n]) => {
      const seen = [...document.querySelectorAll(selector)].filter((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        const [x, y] = [left + width / 2, top + height / 2];
        return width > 0 && x > 0 && y > 0 && x < innerWidth && y < innerHeight && el.checkVisibility({ visibilityProperty: true });
      });
      const el = seen.at(n);
      if (!el) return null;
      const { left, top, width, height } = el.getBoundingClientRect();
      const range = el.type === "range" ? (el.valueAsNumber - Number(el.min || 0)) / (Number(el.max || 100) - Number(el.min || 0)) : 0;
      return { x: left, y: top, width, height, range };
    }, [what, rank]);
    if (!box) throw new Error(`rien à l'écran pour ${what}, ${rank}`);
    return { ...box, left: box.x, x: box.x + box.width * px, y: box.y + box.height * py };
  };
  const glide = async (to, seconds) => {
    const from = { ...pen };
    const bend = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.12);
    await during(seconds, async (k) => {
      const e = smooth(k);
      pen.x = from.x + (to.x - from.x) * e;
      pen.y = from.y + (to.y - from.y) * e - Math.sin(Math.PI * e) * bend;
      pen.shown = Math.min(1, pen.shown + 0.16);
      await page.mouse.move(pen.x, pen.y);
      return top;
    });
  };
  const hide = async () => {
    for (; pen.shown > 0; ) {
      pen.shown = Math.max(0, pen.shown - 0.2);
      await tick();
    }
  };
  return {
    wait: (seconds) => during(seconds, () => top),
    /** Approche la caméra d'un élément ou d'un point, sans attendre qu'elle y soit : la suite du tour l'accompagne. Sans rien, elle recule jusqu'au cadre entier. */
    async look(what, zoom = 1.8, { rank = 0, at, now = false } = {}) {
      const near = what ? Math.log2(zoom) : 0;
      const to = what ? await spot(what, rank, at) : { x: width / 2, y: height / 2 };
      Object.assign(goal, { x: inside(to.x, width, near), y: inside(to.y, height, near), near });
      if (now) Object.assign(camera, goal);
    },
    /** Défile un cadre de la page, qui a sa propre course. */
    async roll(selector, to, seconds = 1) {
      const from = await page.evaluate((s) => document.querySelector(s).scrollTop, selector);
      const most = await page.evaluate((s) => document.querySelector(s).scrollHeight - document.querySelector(s).clientHeight, selector);
      await during(seconds, (k) => {
        rolled = [selector, from + (Math.min(to, most) - from) * smooth(k)];
        return top;
      });
      rolled = null;
    },
    /** Défile jusqu'à une hauteur, en pixels. */
    async scroll(to, seconds = 1.2) {
      await hide();
      const from = top;
      await during(seconds, (k) => from + (to - from) * smooth(k));
    },
    /** Défile jusqu'à une partie : `share` vaut 0 quand son haut touche le haut de l'écran, 1 quand son bas touche le bas. */
    beat(rank, seconds, share) {
      return this.beatOf("[data-beat]", rank, seconds, share);
    },
    /** La même chose, pour une page dont les parties ne sont pas marquées. */
    async beatOf(selector, rank, seconds = 1.2, share = 0.5) {
      const to = await page.evaluate(([parts, n, part]) => {
        const box = [...document.querySelectorAll(parts)].at(n).getBoundingClientRect();
        return scrollY + box.top + (box.height - innerHeight) * part;
      }, [selector, rank, share]);
      await this.scroll(Math.max(0, to), seconds);
    },
    /** Défile jusqu'à la première de ces parties qui commence plus bas que le milieu de l'écran, s'il en reste une. */
    async onward(selector, seconds) {
      const rank = await page.evaluate((parts) => [...document.querySelectorAll(parts)].findIndex((el) => el.getBoundingClientRect().top > innerHeight / 2), selector);
      if (rank >= 0) await this.beatOf(selector, rank, seconds);
    },
    /** Une page qui avance vers le côté quand elle défile : jusqu'à mettre cet élément au milieu. */
    async across(selector, rank = 0, seconds = 1.4) {
      const by = await page.evaluate(([parts, n]) => {
        const box = [...document.querySelectorAll(parts)].at(n).getBoundingClientRect();
        return box.left + box.width / 2 - innerWidth / 2;
      }, [selector, rank]);
      await this.scroll(top + by, seconds);
    },
    async over(what, { rank = 0, at, ms = 450 } = {}) {
      await glide(await spot(what, rank, at), ms / 1000);
    },
    async press(what, { rank = 0, at, ms = 450, held = 0.1, after = 0 } = {}) {
      await glide(await spot(what, rank, at), ms / 1000);
      pen.down = true;
      await page.mouse.down();
      await during(held, () => top);
      pen.down = false;
      await page.mouse.up();
      if (after) await during(after, () => top);
    },
    /** Prend quelque chose et le mène, d'étape en étape : un écart en pixels, ou l'élément où le poser. */
    async drag(what, path, { rank = 0, at, ms = 450, seconds = 1 } = {}) {
      await glide(await spot(what, rank, at), ms / 1000);
      pen.down = true;
      await page.mouse.down();
      let last = { x: pen.x, y: pen.y };
      for (const step of path) {
        const start = last;
        const stop = typeof step === "string" ? await spot(step, 0) : { x: start.x + step[0], y: start.y + step[1] };
        await during(seconds / path.length, async (k) => {
          const e = smooth(k);
          [pen.x, pen.y] = [start.x + (stop.x - start.x) * e, start.y + (stop.y - start.y) * e];
          await page.mouse.move(pen.x, pen.y);
          return top;
        });
        last = stop;
      }
      pen.down = false;
      await page.mouse.up();
    },
    /** Un curseur, mené d'une valeur à une autre, de 0 à 1. */
    async slide(what, parts, { rank = 0, ms = 450, seconds = 1.2 } = {}) {
      const box = await spot(what, rank, [0, 0.5]);
      // Le centre de la poignée ne va pas jusqu'aux bords.
      const place = (part) => box.x + 8 + (box.width - 16) * part;
      await glide({ x: place(box.range), y: box.y }, ms / 1000);
      pen.down = true;
      await page.mouse.down();
      let from = place(box.range);
      for (const part of [parts].flat()) {
        const start = from;
        await during(seconds / [parts].flat().length, async (k) => {
          pen.x = start + (place(part) - start) * smooth(k);
          await page.mouse.move(pen.x, pen.y);
          return top;
        });
        from = place(part);
      }
      pen.down = false;
      await page.mouse.up();
    },
    async type(text, each = 0.06) {
      for (const letter of text) {
        await page.keyboard.type(letter);
        await during(each, () => top);
      }
    },
    async key(name, after = 0) {
      await page.keyboard.press(name);
      if (after) await during(after, () => top);
    },
    hide,
    /** Le film anglais tape de l'anglais. */
    say: (french, english) => (id === "en" ? english : french),
  };
}

const TONGUES = [{ id: "fr", at: "", locale: "fr-FR" }, { id: "en", at: "/en", locale: "en-US" }].filter((t) => !tongue || t.id === tongue);
const work = mkdtempSync(join(tmpdir(), "films-"));
/** « orbital-mission » suffit pour « page-orbital-mission ». */
const called = (name) => [name, name.replace(/^(page|saas|kit)-/, "")];
const list = Object.entries(FILMS).filter(([name]) => !asked.length || called(name).some((n) => asked.includes(n))).flatMap(([name, film]) => TONGUES.map((t) => ({ name, film, ...t })));
const unknown = asked.filter((name) => name !== "mur" && !Object.keys(FILMS).some((known) => called(known).includes(name)));
if (unknown.length) throw new Error(`Films inconnus : ${unknown.join(", ")}`);
let failed = 0;

const VP9 = (crf, rate) => ["-c:v", "libvpx-vp9", "-b:v", `${rate}k`, "-crf", String(crf), "-row-mt", "1", "-g", "600", "-auto-alt-ref", "1", "-lag-in-frames", "25", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-an"];
const FLAT = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
/** Deux passes : à poids égal, la seconde sait où l'image bouge. */
async function press(args, crf, rate, final) {
  const log = ["-passlogfile", join(work, final.replace(/\W+/g, "-"))];
  const made = join(work, `${final.replace(/\W+/g, "-")}.webm`);
  await encoder([...args, ...VP9(crf, rate), ...log, "-pass", "1", "-cpu-used", "4", "-f", "null", "-"]).end();
  await encoder([...args, ...VP9(crf, rate), ...log, "-pass", "2", "-cpu-used", "2", "-f", "webm", made]).end();
  // Le fichier du site n'est remplacé qu'une fois le nouveau entier.
  copyFileSync(made, final);
  rmSync(made);
}

/** Les deux murs de l'accueil, toutes les pages et tous les sites : chacun tient en une planche, donc en un seul film à lire. */
const WALLS = {
  pages: { file: "wall", kind: "page", all: readPages, across: 6, width: 288, height: 180, rate: 1300 },
  saas: { file: "wall-saas", kind: "saas", all: readSites, across: 10, width: 160, height: 100, rate: 1700, still: "-480" },
};
/** Chaque case joue le début de son film, et sa fin fond dans son début. */
const LOOP = { seconds: 7, melt: 0.5 };
/** Où est chacun dans la planche : l'accueil le lit. */
const PLACES = join(root, "apps/showcase/src/lib/wall.json");
async function wall(key, { id, at }) {
  const { file, kind, all, across, width, height, rate, still } = WALLS[key];
  const { seconds, melt } = LOOP;
  const names = all().map((one) => one.name);
  const fileOf = (name, end) => join(folder, at.slice(1), `${name}${end}`);
  const films = names.map((name) => fileOf(`${kind}-${name}`, ".webm"));
  const missing = films.filter((film) => !existsSync(film));
  if (missing.length) throw new Error(`Films absents du mur : ${missing.join(", ")}`);
  const cells = names.map((_, i) => `[${i}:v]fps=24,scale=${width}:${height}:flags=lanczos,setsar=1,split[a${i}][b${i}];[a${i}]trim=${melt}:${seconds + melt},setpts=PTS-STARTPTS[t${i}];[b${i}]trim=0:${melt},setpts=PTS-STARTPTS[h${i}];[t${i}][h${i}]xfade=duration=${melt}:offset=${seconds - melt}[c${i}]`);
  const places = names.map((_, i) => `${(i % across) * width}_${Math.floor(i / across) * height}`).join("|");
  const graph = `${cells.join(";")};${names.map((_, i) => `[c${i}]`).join("")}xstack=inputs=${names.length}:layout=${places}:fill=black,${FLAT}`;
  const final = fileOf(file, ".webm");
  // Un seul fil par film : cent décodeurs à plusieurs fils rempliraient la mémoire.
  await press([...films.flatMap((film) => ["-threads", "1", "-i", film]), "-filter_complex", graph], 40, rate, final);
  if (still) {
    const cells = await Promise.all(names.map(async (name, i) => ({ input: await sharp(fileOf(`${kind}-${name}`, `${still}.webp`)).resize(width, height).toBuffer(), left: (i % across) * width, top: Math.floor(i / across) * height })));
    await sharp({ create: { width: across * width, height: Math.ceil(names.length / across) * height, channels: 3, background: "#000" } }).composite(cells).webp({ quality: 80, effort: 6 }).toFile(fileOf(file, ".webp"));
  }
  writeFileSync(PLACES, `${JSON.stringify({ ...JSON.parse(readFileSync(PLACES, "utf8")), [key]: { across, width, height, names } })}\n`);
  console.log(`mur ${key}, ${id} : ${names.length} cases, ${Math.round(statSync(final).size / 1024)} Ko`);
}

/** Vrai quand la page montre ses scènes. Une page du catalogue en a toujours une, un kit pas forcément. */
const drawn = (due) => {
  const all = [...document.querySelectorAll("canvas")];
  return all.length >= due && all.every((one) => one.checkVisibility({ checkOpacity: true }));
};
/** Ouvre une page à la densité voulue, arrête son horloge dès que sa scène est là, puis la laisse s'installer image par image. */
async function open({ name, film, at, locale }, density) {
  const { path, size: [width, height] = [1360, 850], settle = 2200 } = film;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: density, colorScheme: "dark", locale });
  const page = await context.newPage();
  await page.addInitScript(clock);
  const broken = [];
  page.on("pageerror", (e) => broken.push(e.message.split("\n")[0]));
  await page.goto(`${base}${at}${path}`);
  await page.evaluate(() => document.fonts.ready);
  // Sur une machine occupée, une scène met plusieurs secondes à se préparer : on compte à partir de sa première image, et en images.
  // L'affiche et le film partent ainsi du même point, quelle que soit la machine.
  await page.waitForFunction(drawn, name.startsWith("page-") ? 1 : 0, { timeout: 60000 });
  const cdp = await context.newCDPSession(page);
  await page.evaluate(async ([count, ms]) => {
    window.__film.hold();
    for (let i = 0; i < count; i++) await window.__film.step(ms);
  }, [Math.round((settle / 1000) * RATE), 1000 / RATE]);
  /** `frame` : une partie de la page, que le navigateur redessine à la taille `wide`. Le texte reste net de près, et la page n'en sait rien. */
  const picture = async (frame, wide) => Buffer.from((await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, ...(frame ? { clip: { ...frame, scale: wide / frame.width / density } } : {}) })).data, "base64");
  return { context, page, broken, picture, width, height };
}

/** Les largeurs d'une affiche : pour une page ou un site, celles que choisit `Poster`, dans src/ui/reel.tsx. Une recette prend la sienne dans son film. */
const WIDTHS = { page: [["", 1600], ["-800", 800], ["-400", 400]], saas: [["", 960], ["-480", 480]], kit: [["", 1360]] };
/** Une affiche couverte de grain ou de traits fins pèse trop : elle descend d'un cran, sans que l'œil le voie. */
const HEAVIEST = 150 * 1024;
const GRADES = [82, 70, 58, 50];
/** L'affiche est l'ouverture du film, dans le même cadre : quand il part, rien ne saute. */
async function poster(job) {
  const widths = WIDTHS[job.name.split("-")[0]];
  if (!widths) return;
  const { context, broken, picture, width } = await open(job, widths[0][1] / (job.film.size?.[0] ?? 1360));
  try {
    const whole = await picture();
    if (broken.length) throw new Error(broken[0]);
    for (const [mark, wide] of widths) {
      let image;
      for (const quality of GRADES) {
        image = await sharp(whole).resize(wide).webp({ quality, smartSubsample: true, effort: 6 }).toBuffer();
        if (image.length <= HEAVIEST) break;
      }
      writeFileSync(join(folder, job.at.slice(1), `${job.name}${mark}.webp`), image);
    }
    if (stills) console.log(`${job.name} ${job.id} : affiche, ${widths.map(([, wide]) => wide).join(", ")} px, cadre de ${width}`);
  } finally {
    await context.close();
  }
}

async function shot(job) {
  const { name, film, id, at } = job;
  const { out: [w, h] = [960, 600], crf = 38, rate = 520, still, camera = false, tour } = film;
  const raw = join(work, `${name}-${id}.mkv`);
  const final = join(folder, at.slice(1), `${name}.webm`);
  const started = Date.now();
  mkdirSync(join(final, ".."), { recursive: true });
  let stage;
  try {
    await poster(job);
    if (stills) return;
    // De près, une scène dessinée au pixel a besoin d'en avoir davantage.
    stage = await open(job, camera ? 2 : Math.max(1, w / (film.size?.[0] ?? 1360)));
    const { page, broken, picture, width, height } = stage;
    const store = encoder(["-f", "image2pipe", "-framerate", String(RATE), "-c:v", "png", "-i", "-", "-vf", `scale=${w}:${h}:flags=lanczos`, "-c:v", "libx264rgb", "-qp", "0", "-preset", "ultrafast", raw]);
    let count = 0;
    const shoot = async (frame) => {
      const image = await picture(camera ? frame : undefined, w);
      await store.write(image);
      count += 1;
      // L'affiche d'une recette sort du film : l'image fixe et la première image animée se ressemblent.
      if (still && count === Math.round(still * RATE)) await sharp(image).resize(w).webp({ quality: 86, effort: 6 }).toFile(final.replace(/webm$/, "webp"));
    };
    await tour(director(page, shoot, { width, height, id }));
    await store.end();
    if (broken.length) throw new Error(broken[0]);
    // Le film part de sa douzième image. Sa fin fond dans les douze premières : la boucle retombe juste.
    const graph = `[0:v]split=3[a][b][c];[a]trim=start_frame=${MELT}:end_frame=${count - MELT},setpts=PTS-STARTPTS[body];[b]trim=start_frame=${count - MELT},setpts=PTS-STARTPTS[tail];[c]trim=end_frame=${MELT},setpts=PTS-STARTPTS[head];[tail][head]blend=all_expr='A*(1-(N+1)/${MELT + 1})+B*(N+1)/${MELT + 1}'[melt];[body][melt]concat=n=2,${FLAT}`;
    await press(["-i", raw, "-filter_complex", graph], crf, rate, final);
    console.log(`${name} ${id} : ${((count - MELT) / RATE).toFixed(1)} s, ${Math.round(statSync(final).size / 1024)} Ko, tourné en ${Math.round((Date.now() - started) / 1000)} s`);
  } catch (error) {
    failed += 1;
    console.error(`NON  ${name} ${id} : ${why(error)}`);
  } finally {
    await stage?.context.close();
    rmSync(raw, { force: true });
  }
}

/** Un film refait se voit aussi sur son mur. */
const due = Object.keys(WALLS).filter((key) => asked.includes("mur") || list.some(({ name }) => name.startsWith(`${WALLS[key].kind}-`)));
const browser = list.length ? await launch({ gpu: true }) : undefined;
await Promise.all(Array.from({ length: Number(process.env.LANES ?? 2) }, async () => { for (let job = list.shift(); job; job = list.shift()) await shot(job); }));
await browser?.close();
if (!failed && !stills) for (const key of due) for (const t of TONGUES) await wall(key, t);
rmSync(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
