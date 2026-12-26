/**
 * Ce qu'un navigateur voit d'une page entière : ce qui déborde, ce qui n'a pas de nom, ce que le clavier n'atteint pas, le texte caché, mêlé à un autre ou trop pâle.
 * Partagé par le contrôle des pages futuristes et celui des sites SaaS. Chaque fonction reçoit la page et `expect(ce qu'on attend, vrai ou faux, ce qu'on a vu)`.
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

/** Compte ce que la page dessine, pour savoir si elle s'arrête, sait où un élément se voit, et retient ce qui attend d'être à l'écran pour partir. */
export const spy = () => {
  // Ce qui sort d'un cadre fermé ne se voit pas : un accordéon replié, un long code.
  globalThis.frameOf = (el) => {
    const frame = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let up = el; up && up !== document.body; up = up.parentElement) {
      const style = getComputedStyle(up);
      if (style.clipPath !== "none") frame.r = -1;
      if (style.overflow === "visible") continue;
      const box = up.getBoundingClientRect();
      Object.assign(frame, { l: Math.max(frame.l, box.left), t: Math.max(frame.t, box.top), r: Math.min(frame.r, box.right), b: Math.min(frame.b, box.bottom) });
    }
    return frame;
  };
  const pen = new OffscreenCanvas(1, 1).getContext("2d");
  /** Les lettres d'un texte : leur case, leur ligne, et la hauteur de leur encre. */
  globalThis.lettersOf = (node) => {
    const style = getComputedStyle(node.parentElement);
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    // Un canvas ne connaît que les largeurs nommées : la plus proche suffit.
    pen.fontStretch = parseFloat(style.fontStretch) < 88 ? "condensed" : parseFloat(style.fontStretch) > 112 ? "expanded" : "normal";
    let block = node.parentElement;
    while (block.parentElement && /^(inline|contents)$/.test(getComputedStyle(block).display)) block = block.parentElement;
    const range = document.createRange();
    const letters = [];
    for (let i = 0; i < node.data.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (!box) continue;
      const char = style.textTransform === "uppercase" ? node.data[i].toUpperCase() : node.data[i];
      const size = pen.measureText(char);
      const line = box.top + (box.height - size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2 + size.fontBoundingBoxAscent;
      letters.push({ block, char, line, font: pen.font, stretch: pen.fontStretch, x: box.left, wide: box.width, t: line - size.actualBoundingBoxAscent, b: line + size.actualBoundingBoxDescent });
    }
    return letters;
  };
  /** Écrite debout, penchée ou en perspective : le cadre d'une lettre ne dit plus où est sa ligne. */
  globalThis.askew = (el) => {
    if (getComputedStyle(el).writingMode !== "horizontal-tb") return true;
    for (let up = el; up; up = up.parentElement) {
      const { transform, rotate } = getComputedStyle(up);
      const [, turn, lean] = transform.match(/-?[\d.e-]+/g) ?? [];
      if (rotate !== "none" || transform.startsWith("matrix3d") || Number(turn) || Number(lean)) return true;
    }
    return false;
  };
  /** Les cadres de deux lettres se croisent souvent d'une ligne à l'autre ; leur encre, jamais. */
  globalThis.merged = (a, b) => {
    const [x, y, w, h] = [Math.min(a.x, b.x), Math.min(a.t, b.t), Math.max(a.x + a.wide, b.x + b.wide), Math.max(a.b, b.b)];
    const at = new OffscreenCanvas(Math.ceil(w - x) + 1, Math.ceil(h - y) + 1).getContext("2d");
    for (const ink of [a, b]) {
      at.font = ink.font;
      at.fontStretch = ink.stretch;
      at.setTransform(ink.wide / at.measureText(ink.char).width, 0, 0, 1, ink.x - x, ink.line - y);
      at.fillText(ink.char, 0, 0);
      // La seconde lettre ne reste que là où elle couvre la première.
      at.globalCompositeOperation = "source-in";
    }
    return at.getImageData(0, 0, at.canvas.width, at.canvas.height).data.some((value, i) => i % 4 === 3 && value > 128);
  };
  globalThis.watched = [];
  globalThis.IntersectionObserver = class extends IntersectionObserver {
    constructor(said, options) {
      super(said, options);
      this.part = Math.min(...[options?.threshold ?? 0].flat());
    }
    observe(el) {
      globalThis.watched.push({ el, part: this.part });
      super.observe(el);
    }
  };
  globalThis.drawn = 0;
  for (const [type, names] of [[WebGL2RenderingContext, ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]], [CanvasRenderingContext2D, ["fill", "stroke", "fillRect", "drawImage", "putImageData"]]])
    for (const name of names) {
      const own = type.prototype[name];
      type.prototype[name] = function (...args) {
        globalThis.drawn++;
        return own.apply(this, args);
      };
    }
};

/** Ce que toute page doit respecter, à toute largeur. `hosts` : les seules adresses extérieures qu'elle peut citer. */
export const sound = (hosts = []) => async (page, expect) => {
  const seen = await page.evaluate(({ hosts, width }) => {
    const all = (what) => [...document.querySelectorAll(what)].filter((el) => el.checkVisibility() && !el.closest("[aria-hidden=true]"));
    const named = (el) => el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.textContent.trim() || el.labels?.length || el.title;
    const levels = all("h1, h2, h3, h4").map((h) => Number(h.tagName[1]));
    const commands = all("button, a, input, select, textarea, [role=slider]");
    const inText = (el) => getComputedStyle(el).display === "inline";
    return {
      // Pas `innerWidth` : au téléphone, il s'élargit avec ce qui dépasse, et le débordement ne se voit plus.
      wide: document.documentElement.scrollWidth - width,
      words: document.body.innerText.trim().length,
      mains: document.querySelectorAll("main").length,
      titles: levels.filter((n) => n === 1).length,
      jump: levels.find((n, i) => n - (levels[i - 1] ?? 0) > 1),
      mute: commands.find((el) => !named(el))?.outerHTML.slice(0, 120),
      small: commands.filter((el) => !inText(el) && !el.matches("input[type=checkbox], input[type=radio]") && el.getBoundingClientRect().height < 24).map((el) => `${el.outerHTML.slice(0, 80)} ${Math.round(el.getBoundingClientRect().height)} px`)[0],
      lost: all('a[href^="#"]').map((a) => a.getAttribute("href")).find((href) => href.length < 2 || !document.getElementById(href.slice(1))),
      foreign: all("a[href]").map((a) => new URL(a.href)).find((u) => /^https?:$/.test(u.protocol) && u.origin !== location.origin && !u.hostname.endsWith(".example") && !hosts.includes(u.href))?.href,
    };
  }, { hosts, width: page.viewportSize().width });
  expect("ne déborde pas en largeur", seen.wide <= 0, `${seen.wide} px`);
  expect("dit quelque chose", seen.words > 400, `${seen.words} caractères`);
  expect("un seul contenu principal, un seul titre de page", seen.mains === 1 && seen.titles === 1, `${seen.mains} main, ${seen.titles} h1`);
  expect("aucun niveau de titre sauté", seen.jump === undefined, `h${seen.jump}`);
  expect("chaque commande a un nom", !seen.mute, seen.mute);
  expect("chaque commande se touche du doigt", !seen.small, seen.small);
  expect("chaque ancre mène quelque part", !seen.lost, seen.lost);
  expect("aucune adresse étrangère, sauf une source", !seen.foreign, seen.foreign);
};

/** D'une commande à l'autre avec la touche Tab : chacune montre où l'on est. */
export async function keyboard(page, expect) {
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const total = await page.evaluate(() => [...document.querySelectorAll("a[href], button, input, select, textarea, [tabindex='0']")].filter((el) => el.checkVisibility() && el.tabIndex >= 0).length);
  let hidden;
  let reached = 0;
  for (let i = 0; i < Math.min(total, 40); i++) {
    await page.keyboard.press("Tab");
    const seen = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      // Au bout d'un champ de date, la touche Tab s'arrête sur l'icône du calendrier : le navigateur lui dessine son propre contour.
      if (/^(?:date|time|month|week|datetime-local)$/.test(el.type) && !el.matches(":focus")) return { shown: true };
      const lit = (one) => {
        const s = getComputedStyle(one);
        return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== "none";
      };
      // Un champ transparent éclaire le cadre qui le porte, une poignée son dessin : là, seul un contour compte.
      const frames = [...el.children, el.parentElement, el.parentElement?.parentElement, el.parentElement?.parentElement?.parentElement].filter(Boolean);
      return { shown: lit(el) || (el.parentElement !== null && lit(el.parentElement)) || frames.some((one) => getComputedStyle(one).outlineStyle !== "none"), html: el.outerHTML.slice(0, 120) };
    });
    if (!seen) break;
    reached++;
    if (!seen.shown) hidden ??= seen.html;
  }
  expect("le clavier atteint les commandes", total === 0 || reached > 0, `${reached} sur ${total}`);
  expect("et le focus se voit partout", !hidden, hidden);
}

/** Ce qui ne se lit pas à l'écran : deux textes mêlés, deux lignes d'un titre qui se touchent, ou, dans une scène collée, un texte ou une commande qui reste dehors ou dessous. */
const unread = () => {
  const say = (el) => `« ${(el.textContent.trim() || el.getAttribute("aria-label") || el.tagName).replace(/\s+/g, " ").slice(0, 30)} »`;
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[aria-hidden=true], .sr-only, svg");
  const solid = (el) => (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).length === 3;
  // Un fond opaque entre les deux : le texte du dessous est caché, il ne se mêle pas à l'autre.
  const apart = (el, other, x, y) => {
    for (let up = el; up && !up.contains(other); up = up.parentElement) {
      const box = up.getBoundingClientRect();
      if (solid(up) && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return true;
    }
    return false;
  };
  const scrolls = (el, stage) => {
    for (let up = el.parentElement; up && up !== stage; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflow)) return true;
    return false;
  };
  const inks = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || !el || !shown(el)) continue;
    const frame = globalThis.frameOf(el);
    for (const ink of globalThis.lettersOf(node)) {
      if (ink.x + ink.wide < frame.l || ink.x > frame.r || ink.b < frame.t || ink.t > frame.b) continue;
      inks.push({ ...ink, l: Math.max(frame.l, ink.x), r: Math.min(frame.r, ink.x + ink.wide), t: Math.max(frame.t, ink.t), b: Math.min(frame.b, ink.b) });
    }
  }
  for (const [i, a] of inks.entries())
    for (const b of inks.slice(i + 1)) {
      const [w, h] = [Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t)];
      if (w < 1.5 || h < 1.5) continue;
      if (a.block === b.block) {
        if (Math.abs(a.line - b.line) > 8 && globalThis.merged(a, b) && !globalThis.askew(a.block)) return `${say(a.block)} : deux lignes se touchent`;
        continue;
      }
      const [x, y] = [Math.max(a.l, b.l) + w / 2, Math.max(a.t, b.t) + h / 2];
      if (!apart(a.block, b.block, x, y) && !apart(b.block, a.block, x, y)) return `${say(a.block)} et ${say(b.block)} se mêlent`;
    }
  for (const stage of document.querySelectorAll("*")) {
    const place = stage.getBoundingClientRect();
    if (getComputedStyle(stage).position !== "sticky" || place.height < innerHeight * 0.6 || Math.abs(place.top) > 2) continue;
    for (const el of stage.querySelectorAll("h1, h2, h3, p, li, dt, dd, button, a, label, input")) {
      const box = el.getBoundingClientRect();
      if (!(el.textContent.trim() || el.matches("button, a, input")) || !shown(el) || !box.width || box.right < 0 || box.left > innerWidth || scrolls(el, stage)) continue;
      if (box.top < -2 || box.bottom > globalThis.shortest + 2) return `${say(el)} sort de l'écran, et rien ne l'y ramène`;
      const over = document.elementsFromPoint(box.left + Math.min(box.width / 2, 20), box.top + Math.min(box.height / 2, 14));
      const lid = over.slice(0, Math.max(0, over.findIndex((one) => one === el || el.contains(one)))).find((one) => solid(one) && !one.contains(el));
      if (lid) return `${say(el)} est caché sous ${say(lid)}`;
    }
  }
  return "";
};
/** Les lignes de texte à l'écran : leur place, leur encre, et le contraste qu'il leur faut. */
const inked = () => {
  const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  // Un canvas lit toutes les écritures de couleur.
  const rgba = (color) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data];
  };
  // Un calque troué par un masque laisse voir ce qu'il couvre.
  const solid = (el) => rgba(getComputedStyle(el).backgroundColor)[3] === 255 && getComputedStyle(el).maskImage === "none";
  /** Au dos d'une porte ouverte ou d'une carte retournée : personne ne le voit, et c'est voulu. */
  const away = (el) => {
    let turn;
    for (let up = el; up; up = up.parentElement) {
      const { transform, backfaceVisibility } = getComputedStyle(up);
      if (backfaceVisibility === "hidden") turn ??= new DOMMatrix();
      if (turn && transform !== "none") turn = new DOMMatrix(transform).multiply(turn);
    }
    return Boolean(turn) && turn.m33 < 0;
  };
  /** Une barre collée à l'écran passe sur le texte, qui ressort en défilant. Tout autre calque le cache pour de bon. */
  const passes = (el) => { for (let up = el; up; up = up.parentElement) if (/sticky|fixed/.test(getComputedStyle(up).position)) return true; return false; };
  const found = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("[aria-hidden=true], [aria-disabled=true], [inert], :disabled, .sr-only, svg") || away(el)) continue;
    const style = getComputedStyle(el);
    const [r, g, b, a] = rgba(style.webkitTextFillColor);
    let seen = a / 255;
    for (let up = el; up; up = up.parentElement) seen *= Number(getComputedStyle(up).opacity);
    // Une encre transparente : c'est la scène qui dessine ces lettres.
    if (seen < 0.05) continue;
    const size = parseFloat(style.fontSize);
    const need = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
    // Mot par mot : une espace n'a pas d'encre, et celle d'un bout de ligne compterait pour une ligne cachée.
    const rows = new Map();
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      for (const box of range.getClientRects()) {
        const row = rows.get(box.top) ?? { ...box.toJSON(), words: [] };
        row.words.push(word[0]);
        rows.set(box.top, Object.assign(row, { left: Math.min(row.left, box.left), right: Math.max(row.right, box.right) }));
      }
    }
    const frame = globalThis.frameOf(el);
    for (const box of rows.values()) {
      const [x, y, right, low] = [Math.max(frame.l, box.left), Math.max(frame.t, box.top), Math.min(frame.r, box.right), Math.min(frame.b, box.bottom)];
      if (right - x < 4 || low - y < Math.max(6, box.height * 0.8)) continue;
      // Une virgule seule n'a d'encre qu'au bas de sa ligne : coupée par le bord de l'écran, elle passerait pour cachée.
      if (!/[\p{L}\p{N}]/u.test(box.words.join(""))) continue;
      // Au milieu, puis juste au-dessus et juste en dessous : une barre collée peut n'en couvrir que la moitié, ou y poser son ombre.
      const [lid, ...bars] = [(y + low) / 2, y - 16, y + 1, low - 1, low + 16].map((at) => {
        const over = document.elementsFromPoint((x + right) / 2, at);
        const own = over.findIndex((one) => one === el || one.contains(el) || el.contains(one));
        // Un texte qui laisse passer la souris n'est pas dans la liste, et rien ne dit qui est dessus : la photo jugera.
        const above = own < 0 || style.pointerEvents === "none" ? over.filter(passes) : over.slice(0, own);
        return above.find((one) => solid(one) && !one.contains(el) && !el.contains(one));
      });
      if ([lid, ...bars].some((one) => one && passes(one))) continue;
      found.push({ x, y, right, low, ink: [r, g, b], seen, need, hidden: Boolean(lid), text: box.words.join(" ").slice(0, 30) });
    }
  }
  return found;
};
const linear = Float64Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const light = ([r, g, b]) => 0.2126 * linear[Math.round(r)] + 0.7152 * linear[Math.round(g)] + 0.0722 * linear[Math.round(b)];
/**
 * La même vue, avec puis sans le texte. Leur différence dit s'il est bien là, la seconde ce que chaque lettre a derrière elle.
 * Une ligne est cachée, ou pâle, quand la moitié de ses lettres le sont. PHOTOS=<dossier> y pose l'endroit, pour voir ce qu'elle dit.
 */
async function faint(page, redraws) {
  const lines = await page.evaluate(inked);
  const look = async () => {
    // Sur une machine chargée, l'écran peint après coup : sans attendre, la photo montre encore la vue d'avant.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 50)))));
    return sharp(await page.screenshot({ animations: "allow", scale: "css" })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  };
  const { data: full } = await look();
  const cover = await page.addStyleTag({ content: "*, ::before, ::after, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important }" });
  const { data, info } = await look();
  await cover.evaluate((el) => el.remove());
  const found = lines.flatMap(({ x, y, right, low, ink, seen, need, hidden, text }) => {
    const told = (said) => [{ said, text, x, y, right, low }];
    const wide = Math.max(6, (low - y) / 2);
    const ratios = [];
    let drawn = 0;
    for (let from = x; from < right; from += wide) {
      const sum = [0, 0, 0];
      let [count, most] = [0, 0];
      for (let row = Math.floor(y); row < Math.min(info.height, low); row++)
        for (let col = Math.floor(from); col < Math.min(info.width, right, from + wide); col++, count++) {
          let gap = 0;
          for (let c = 0; c < 3; c++) {
            const i = (row * info.width + col) * 3 + c;
            sum[c] += data[i];
            gap += Math.abs(full[i] - data[i]);
          }
          most = Math.max(most, gap);
        }
      if (most > 40) drawn++;
      const back = sum.map((one) => one / count);
      const [a, b] = [light(back), light(back.map((one, c) => one * (1 - seen) + ink[c] * seen))];
      ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    }
    if (!redraws && (hidden || drawn < ratios.length / 2)) return told(`« ${text} » est caché`);
    const middle = ratios.sort((a, b) => a - b)[Math.floor(ratios.length / 2)];
    return middle < need * 0.985 ? told(`« ${text} » à ${middle.toFixed(1)} pour ${need}`) : [];
  });
  if (process.env.PHOTOS) await Promise.all(found.map((one) => keep(page, one, full, data, info)));
  return found.map((one) => one.said);
}
/** L'endroit signalé, avec le texte au-dessus, sans le texte en dessous. */
async function keep(page, { text, x, y, right, low }, full, data, info) {
  mkdirSync(process.env.PHOTOS, { recursive: true });
  const [left, top] = [Math.max(0, Math.floor(x) - 40), Math.max(0, Math.floor(y) - 30)];
  const [width, height] = [Math.min(info.width, Math.ceil(right) + 40) - left, Math.min(info.height, Math.ceil(low) + 30) - top];
  const [above, below] = await Promise.all([full, data].map((one) => sharp(one, { raw: info }).extract({ left, top, width, height }).png().toBuffer()));
  const name = `${new URL(page.url()).pathname.split("/").at(-1)}-${info.width}-${text.normalize("NFD").replace(/[^a-z0-9]+/gi, "-")}`;
  await sharp({ create: { width, height: height * 2 + 4, channels: 3, background: "#f0f" } }).composite([{ input: above, left: 0, top: 0 }, { input: below, left: 0, top: height + 4 }]).png().toFile(`${process.env.PHOTOS}/${name}.png`);
}
/** Attend que la scène ait fini de se redessiner : sans carte graphique, une image prend parfois une seconde. */
export const settled = (page) =>
  page.evaluate(() => new Promise((done) => {
    const from = performance.now();
    let [last, since] = [globalThis.drawn, from];
    const look = () => {
      const now = performance.now();
      if (globalThis.drawn !== last) [last, since] = [globalThis.drawn, now];
      if (now - since > 240 || now - from > 5000) done();
      else setTimeout(look, 40);
    };
    look();
  }));
/**
 * Tout se lit, de haut en bas. `weigh` : mesure aussi le contraste, qui demande deux images par écran. `redraws` : la page redessine ses mots ailleurs, sous une loupe.
 * `every` : écran après écran, au lieu du milieu de chaque section.
 */
export const legible = ({ weigh = false, redraws = false, every = false } = {}) => async (page, expect) => {
  const [found, pale] = [[], []];
  // Une couleur en chemin vers une autre ne dit rien : on juge là où elle arrive.
  if (weigh) await page.addStyleTag({ content: "*, ::before, ::after { transition: none !important }" });
  const stops = await page.evaluate((every) => {
    if (every) return Array.from({ length: Math.ceil(document.documentElement.scrollHeight / (globalThis.shortest * 0.8)) }, (_, i) => Math.round(i * globalThis.shortest * 0.8));
    const beats = [...document.querySelectorAll("[data-beat], main > section")];
    return [0, ...beats.map((el) => { const box = el.getBoundingClientRect(); return Math.round(box.top + scrollY + Math.max(0, (box.height - globalThis.shortest) / 2)); })];
  }, every);
  for (const top of new Set(stops)) {
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);
    await settled(page);
    // Ce qui gêne se mesure deux fois : une image de passage s'en va, un vrai défaut reste.
    let said = await page.evaluate(unread);
    if (said) {
      await settled(page);
      said = await page.evaluate(unread);
    }
    if (said && !found.includes(said)) found.push(said);
    if (!weigh) continue;
    let missing = await faint(page, redraws);
    if (missing.length) {
      await settled(page);
      missing = await faint(page, redraws);
    }
    pale.push(...missing);
  }
  expect("chaque texte se lit, écran après écran", !found.length, found.slice(0, 3).join(" ; "));
  if (weigh) expect("et se détache de la scène", !pale.length, [...new Set(pale)].slice(0, 3).join(" ; "));
};

/** Les textes de la page entière dont une ligne en touche une autre. */
const tight = () => {
  const blocks = new Map();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || !el?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest("[aria-hidden=true], .sr-only, svg")) continue;
    // Un interligne d'au moins 1,3 ne laisse aucune lettre en toucher une autre.
    const { lineHeight, fontSize } = getComputedStyle(el);
    if (parseFloat(lineHeight) >= parseFloat(fontSize) * 1.3) continue;
    for (const ink of globalThis.lettersOf(node)) blocks.set(ink.block, blocks.get(ink.block) ?? []).get(ink.block).push(ink);
  }
  const meet = (a, b) => Math.abs(a.line - b.line) > 8 && Math.min(a.x + a.wide, b.x + b.wide) - Math.max(a.x, b.x) >= 1.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) >= 1.5 && globalThis.merged(a, b);
  return [...blocks].filter(([block, inks]) => inks.some((a, i) => inks.slice(i + 1).some((b) => meet(a, b))) && !globalThis.askew(block)).map(([block]) => `« ${block.textContent.trim().replace(/\s+/g, " ").slice(0, 40)} »`);
};
/** Un titre serré se coupe autrement tous les quelques pixels : on le lit donc à toutes les largeurs, pas seulement à celles d'un appareil. */
export async function loose(page, expect) {
  const found = new Map();
  for (let width = 320; width <= 1920; width += 40) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(80);
    for (const text of await page.evaluate(tight)) found.set(text, [...(found.get(text) ?? []), width]);
  }
  expect("à toute largeur, aucune ligne n'en touche une autre", !found.size, [...found].slice(0, 3).map(([text, at]) => `${text} à ${at.slice(0, 4).join(", ")} px`).join(" ; "));
}

/** En mouvement réduit, plus rien ne se dessine tant que la personne ne touche à rien. */
export async function rest(page, expect) {
  let count;
  // Sans carte graphique, une scène met plusieurs secondes à se poser : on attend qu'elle s'arrête, pas une durée.
  for (let tries = 0; tries < 16 && (!count || count.drawn || count.moving); tries++) {
    count = await page.evaluate(() => new Promise((done) => {
      const before = globalThis.drawn;
      setTimeout(() => done({ drawn: globalThis.drawn - before, moving: document.getAnimations().filter((a) => a.playState === "running").length }), 1200);
    }));
  }
  expect("la scène est au repos", count.drawn === 0 && count.moving === 0, `${count.drawn} dessins, ${count.moving} animations`);
}

