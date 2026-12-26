"use client";

import "@fontsource-variable/newsreader/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#faf2f3",
  ink: "#24090f",
  soft: "#6d4c53",
  line: "#e6d2d6",
  tint: "#7d1128",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, Georgia, serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 6,
  press: 24,
  weight: 500,
  track: -0.03,
  lead: 1,
  size: 4,
  wide: 78,
};
const TYPE = "'Newsreader Variable', Georgia, serif";

/** Le feuilleton, page par page. La première est la garde du cahier, la deuxième son titre. */
const STORY: readonly (readonly string[])[] = [
  [],
  ["Le phare d’en face", "feuilleton d’Odette Lorme"],
  ["Depuis onze ans, Yvon allume le phare à la tombée du jour. Depuis onze ans, de l’autre côté de la passe, un second phare lui répond.", "Rien d’étonnant, direz-vous\u00a0: les phares vont souvent par deux.", "Seulement, de l’autre côté de la passe, il n’y a pas de phare. Il n’y a pas de côte non plus."],
  ["Yvon a vérifié les cartes. Il a pris la barque, compté cent vingt coups de rame, puis cent vingt autres, et n’a trouvé que de l’eau, un casier à homards et, posée sur le casier, une ampoule.", "Elle était chaude."],
  ["Ce n’est pas un homme à histoires. Il a mis l’ampoule dans sa poche, il est rentré, il a fait réchauffer la soupe.", "C’est au moment de servir qu’elle s’est rallumée."],
  ["«\u00a0Enfin\u00a0», a dit la poche."],
  ["Yvon a posé la louche. On ne pose pas une louche à la légère, quand on dîne seul.", "«\u00a0Vous êtes qui\u00a0?\u00a0» a-t-il demandé à son gilet.", "«\u00a0Le gardien d’en face, a répondu la lumière. Onze ans que je vous fais signe. Vous ne regardez donc jamais vos messages\u00a0?\u00a0»"],
  ["Dehors, la passe était noire. Pour la première fois en onze ans, un des deux phares était en retard.", "C’était le sien.", "La suite au prochain feuillet."],
];
const LAST = STORY.length - 1;
/** Le feuillet qui n'est pas encore coupé : on lit dehors, pas dedans. */
const FOLDED = 5;
const TOWER = "M-13 60L-8-20h16l5 80zM-12-26h24v6h-24zM-8-44h16v18H-8zM-10-46L0-58l10 12z";
const BULB = "M0-26a19 19 0 0111 34c-3 3-4 5-4 9H-7c0-4-1-6-4-9A19 19 0 010-26zM-7 21H7M-6 26H6M-4 31h8M-6 8l-3-12 5 4 4-6 4 6 5-4L6 8";
const HULL = "M-134-6C-92 10-28 10 22-8L8 30C-24 40-90 40-116 30z";
const PLANK = "M-126 8C-88 22-30 22 17 7";
const OAR = "M-62 2L-22 44M-26 38l16 18";
const TRAP = "M58 34V14C58-20 138-20 138 14V34zM78 34V-6M98 34V-12M118 34V-6M59 6H137M58 20H138";

/** Écrit un paragraphe au fer à gauche et rend la hauteur atteinte. `shy` : l'alinéa, ou la place d'une lettrine sur deux lignes. */
function write(c: CanvasRenderingContext2D, text: string, y: number, shy = 0, deep = 1) {
  let line = "";
  let row = 0;
  const put = () => {
    c.fillText(line, 50 + (row < deep ? shy : 0), y);
    y += 29;
    row++;
    line = "";
  };
  for (const word of text.split(" ")) {
    if (line && c.measureText(`${line} ${word}`).width > 322 - (row < deep ? shy : 0)) put();
    line = line ? `${line} ${word}` : word;
  }
  put();
  return y;
}
/** L'eau des gravures : des traits de plus en plus courts. */
function water(c: CanvasRenderingContext2D, wide: number, y: number) {
  for (let i = 0; i < 5; i++) c.fillRect(-wide * (1 - i * 0.1), y + i * 7, wide * (2 - i * 0.2), 1.6);
}
/** Un faisceau, gravé en traits qui s'écartent d'un côté du phare. */
function beam(c: CanvasRenderingContext2D, x: number, side: 1 | -1, far: number, gap: number) {
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = -5; i <= 5; i++) {
    c.moveTo(x + side * 14, -35 + i * 0.9);
    c.lineTo(x + side * far, -35 + i * gap);
  }
  c.stroke();
}
function bulb(c: CanvasRenderingContext2D, wide: number) {
  c.lineWidth = wide;
  c.stroke(new Path2D(BULB));
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const turn = Math.PI * (0.98 + i * 0.13);
    c.moveTo(Math.cos(turn) * 29, Math.sin(turn) * 29 - 7);
    c.lineTo(Math.cos(turn) * (i % 2 ? 37 : 42), Math.sin(turn) * (i % 2 ? 37 : 42) - 7);
  }
  c.stroke();
}
/** Une page du cahier, sur 420 par 580. */
function leaf(c: CanvasRenderingContext2D, page: number) {
  const [first = "", ...rest] = STORY[page] ?? [];
  c.fillStyle = "#fffdf9";
  c.fillRect(0, 0, 420, 580);
  c.fillStyle = "#24090f";
  c.textAlign = "center";
  if (page === 0) {
    // Le papier marbré des gardes : des ondes serrées, peignées de travers.
    c.fillStyle = "#6b0e22";
    c.fillRect(0, 0, 420, 580);
    for (let i = 0; i < 74; i++) {
      c.strokeStyle = ["#8f1f39", "#4d0817", "#c4667a", "#7d1128", "#e9c9b0"][(i * 3) % 5] ?? "#7d1128";
      c.lineWidth = i % 5 === 3 ? 1.6 : 4;
      c.beginPath();
      for (let x = -10; x <= 430; x += 7) c.lineTo(x, i * 8.4 - 18 + Math.sin(x / 23 + i * 0.35) * 9 + Math.abs(((x / 52 + i * 0.02) % 1) - 0.5) * 30 + Math.sin(i * 1.7) * 5);
      c.stroke();
    }
    return;
  }
  if (page === 1) {
    c.strokeStyle = "#7d1128";
    for (const [inset, wide] of [[26, 2.5], [33, 1]] as const) {
      c.lineWidth = wide;
      c.strokeRect(inset, inset, 420 - inset * 2, 580 - inset * 2);
    }
    c.save();
    c.translate(210, 200);
    beam(c, 0, -1, 118, 9);
    beam(c, 0, 1, 118, 9);
    c.fillStyle = "#7d1128";
    c.fill(new Path2D(TOWER));
    water(c, 90, 62);
    c.restore();
    c.fillStyle = "#24090f";
    c.font = `600 52px ${TYPE}`;
    c.letterSpacing = "-1.5px";
    c.fillText("Le phare", 210, 372);
    c.fillText("d’en face", 210, 422);
    c.letterSpacing = "0px";
    c.font = `400 20px ${TYPE}`;
    c.fillText("feuilleton", 210, 478);
    c.fillText("d’Odette Lorme", 210, 504);
    return;
  }
  c.font = `400 14px ${TYPE}`;
  c.fillStyle = "#6d4c53";
  if (page !== FOLDED) c.fillText("Le phare d’en face", 210, 48);
  c.fillText(String(page), 210, 546);
  c.textAlign = "left";
  c.fillStyle = "#24090f";
  if (page === FOLDED) {
    c.font = `500 30px ${TYPE}`;
    c.fillText(first, 50, 290);
    return;
  }
  let y = 104;
  if (page === 2) {
    c.font = `500 74px ${TYPE}`;
    c.fillStyle = "#7d1128";
    c.fillText(first[0] ?? "", 47, 134);
    c.fillStyle = "#24090f";
  }
  c.font = `400 20.5px ${TYPE}`;
  y = page === 2 ? write(c, first.slice(1), y, 58, 2) : write(c, first, y);
  for (const text of rest) y = write(c, text, y, 24);
  // Une page courte finit par une gravure : la barque et le casier, l'ampoule, les deux phares.
  if (page < 3 || page === 6) return;
  c.translate(210, page === 7 ? 390 : 410);
  c.strokeStyle = c.fillStyle = "#7d1128";
  c.lineJoin = c.lineCap = "round";
  if (page === 3) {
    c.lineWidth = 4.5;
    c.stroke(new Path2D(OAR));
    c.fill(new Path2D(HULL));
    water(c, 150, 34);
    c.lineWidth = 2;
    c.stroke(new Path2D(TRAP));
    c.strokeStyle = "#fffdf9";
    c.stroke(new Path2D(PLANK));
    c.strokeStyle = "#7d1128";
    c.translate(98, -32);
    c.scale(0.62, 0.62);
    bulb(c, 2.6);
  } else if (page === 4) {
    c.scale(1.5, 1.5);
    bulb(c, 2);
  } else {
    water(c, 150, 62);
    // En face, la lampe est allumée. Le phare d'Yvon n'est encore qu'un contour.
    beam(c, 112, -1, 196, 8);
    c.translate(112, 0);
    c.fill(new Path2D(TOWER));
    c.translate(-224, 0);
    c.lineWidth = 1.8;
    c.stroke(new Path2D(TOWER));
  }
}

const SLICES = 72;
/** Le cahier ouvert. On tourne en tirant la page, ou par les boutons ; le bord part devant, le dos suit. */
function Notebook() {
  const host = useRef<HTMLDivElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const plates = useRef<{ key: string; pages: HTMLCanvasElement[] }>({ key: "", pages: [] });
  const pose = useRef({ turned: 0, eye: 1, drag: null as null | { x: number; from: number } });
  const [at, setAt] = useState(1);
  const [cut, setCut] = useState(0);
  const [inked, setInked] = useState(false);
  const sealed = cut < 100;
  const narrow = () => (book.current?.offsetWidth ?? 999) < 640;
  // Sur téléphone, on avance d'une page ; ailleurs, d'un feuillet.
  const step = (way: 1 | -1) => setAt((now) => {
    const next = Math.max(1, Math.min(LAST, narrow() ? now + way : now + way * 2));
    return sealed && next > FOLDED ? FOLDED : next;
  });
  useEffect(() => {
    let on = true;
    void Promise.all([document.fonts.load(`400 20px ${TYPE}`), document.fonts.load(`600 20px ${TYPE}`)]).then(() => on && setInked(true));
    return () => {
      on = false;
    };
  }, []);
  const redraw = useDrawing(book, (c, { width, height, dpr, delta, still }) => {
    const small = width / dpr < 640;
    const w = Math.round(Math.min(small ? width - 40 * dpr : width / 2 - 34 * dpr, (height - 120 * dpr) / 1.381));
    const h = Math.round(w * 1.381);
    const key = `${w}${inked}`;
    if (plates.current.key !== key) {
      plates.current = {
        key,
        pages: STORY.map((_, page) => {
          const sheet = document.createElement("canvas");
          [sheet.width, sheet.height] = [w, h];
          const ink = sheet.getContext("2d");
          ink?.scale(w / 420, w / 420);
          if (ink) leaf(ink, page);
          return sheet;
        }),
      };
    }
    const { pages } = plates.current;
    const now = pose.current;
    const goal = Math.floor(at / 2);
    const side = small ? (at % 2 ? 1 : -1) : 0;
    if (still) [now.turned, now.eye] = [goal, side];
    else {
      if (!now.drag) {
        const way = goal - now.turned;
        now.turned = Math.abs(way) < 0.002 ? goal : now.turned + Math.sign(way) * Math.min(Math.abs(way), delta * (0.5 + 1.5 * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, Math.abs(now.turned % 1))))));
      }
      now.eye += (side - now.eye) * (1 - Math.exp(-delta * 7));
      if (Math.abs(side - now.eye) < 0.002) now.eye = side;
    }
    const n = Math.min(Math.floor(now.turned), Math.floor(LAST / 2) - (now.turned % 1 ? 1 : 0));
    const p = now.turned - n;
    const u = w / 420;
    c.translate(width / 2 - (now.eye * w) / 2, height / 2 - 24 * dpr);
    const top = -h / 2;
    // La couverture de toile, puis les tranches : elles changent de côté à mesure que l'on avance.
    c.save();
    c.shadowColor = "rgb(60 8 22 / 0.34)";
    c.shadowBlur = 44 * u;
    c.shadowOffsetY = 22 * u;
    c.fillStyle = "#6b0e22";
    c.beginPath();
    c.roundRect(-w - 13 * u, top - 10 * u, 2 * w + 26 * u, h + 20 * u, 7 * u);
    c.fill();
    c.restore();
    for (const [way, count] of [[-1, 2 + n * 2], [1, 8 - n * 2]] as const) for (let i = count; i > 0; i--) {
      c.fillStyle = i % 2 ? "#f4e9e2" : "#d9c3bd";
      c.fillRect(way < 0 ? -w - i * 1.1 * u : 0, top + i * 0.5 * u, w + i * 1.1 * u, h);
    }
    const lay = (page: number, x: number) => pages[page] && c.drawImage(pages[page], x, top);
    lay(n * 2, -w);
    lay(p > 0 ? n * 2 + 3 : n * 2 + 1, 0);
    for (const way of [-1, 1]) {
      const gutter = c.createLinearGradient(0, 0, way * w * 0.24, 0);
      gutter.addColorStop(0, "rgb(70 10 28 / 0.42)");
      gutter.addColorStop(0.2, "rgb(70 10 28 / 0.15)");
      gutter.addColorStop(1, "rgb(70 10 28 / 0)");
      c.fillStyle = gutter;
      c.fillRect(way < 0 ? -w * 0.24 : 0, top, w * 0.24, h);
    }
    // Le fil de couture, dans le pli.
    c.strokeStyle = "#c4304f";
    c.lineCap = "round";
    c.lineWidth = 2.6 * u;
    c.beginPath();
    for (const from of [0.09, 0.31, 0.53, 0.75]) {
      c.moveTo(0, top + from * h);
      c.lineTo(0, top + (from + 0.16) * h);
    }
    c.stroke();
    if (n * 2 + 1 === FOLDED && p === 0) {
      // Le haut du feuillet est un pli : il s'ouvre là où la lame est passée.
      const x = (cut / 100) * w;
      const fold = c.createLinearGradient(0, top, 0, top + 20 * u);
      fold.addColorStop(0, "rgb(70 10 28 / 0.3)");
      fold.addColorStop(1, "rgb(70 10 28 / 0)");
      c.fillStyle = fold;
      c.fillRect(x, top, w - x, 20 * u);
      c.fillStyle = "#fffdf9";
      c.beginPath();
      c.moveTo(0, top + 5 * u);
      for (let i = 0; i <= 90; i++) c.lineTo(Math.min(x, (i / 90) * w), top - (2 + ((i * 37) % 11) * 0.42) * u);
      c.lineTo(x, top + 5 * u);
      c.fill();
      c.fillStyle = "rgb(70 10 28 / 0.5)";
      c.fillRect(0, top + 3 * u, x, 1.6 * u);
      if (cut < 100) {
        c.save();
        c.translate(x, top + 7 * u);
        c.rotate(0.52);
        c.scale(u, u);
        c.shadowColor = "rgb(60 8 22 / 0.4)";
        c.shadowBlur = 14 * u;
        c.shadowOffsetY = 9 * u;
        c.fillStyle = "#f0d9a6";
        c.fill(new Path2D("M0 0C36-15 96-16 168-12v23C96 15 36 12 0 0z"));
        c.fillStyle = "#7d1128";
        c.fill(new Path2D("M168-14c34-4 72-5 92 0 9 4 9 23 0 27-20 5-58 4-92 0z"));
        c.shadowColor = "transparent";
        c.fillStyle = "#c9a55c";
        c.fill(new Path2D("M10 0C60-4 110-5 168-4v5C110 3 60 3 10 0z"));
        c.restore();
      }
    }
    if (p > 0) {
      // La page en vol, en tranches parallèles au dos : chacune a son angle, son ombre, et grandit en s'approchant de l'œil.
      const spots: { x: number; near: number; angle: number }[] = [];
      let [x, z] = [0, 0];
      for (let i = 0; i <= SLICES; i++) {
        const q = Math.max(0, Math.min(1, p * 1.5 - 0.5 * (1 - i / SLICES)));
        const angle = Math.PI * q * q * (3 - 2 * q);
        const near = 1 / (1 - z / 3.4);
        spots.push({ x: x * near * w, near, angle });
        x += Math.cos(angle) / SLICES;
        z += Math.sin(angle) / SLICES;
      }
      const xs = spots.map((spot) => spot.x);
      const [low, high] = [Math.min(...xs), Math.max(...xs)];
      c.save();
      c.shadowColor = "rgb(60 8 22 / 0.55)";
      c.shadowBlur = (10 + 46 * Math.sin(Math.PI * p)) * u;
      c.shadowOffsetX = 14 * u * Math.sin(Math.PI * p);
      c.fillStyle = "#e9dcd6";
      c.fillRect(low, top + 2, high - low, h - 4);
      c.restore();
      for (let i = 0; i < SLICES; i++) {
        const [a, b] = [spots[i], spots[i + 1]];
        if (!a || !b) continue;
        const front = b.x >= a.x;
        const sheet = pages[front ? n * 2 + 1 : n * 2 + 2];
        const [from, wide, tall] = [Math.min(a.x, b.x), Math.abs(b.x - a.x) + 0.7, (h * (a.near + b.near)) / 2];
        const part = w / SLICES;
        if (sheet) c.drawImage(sheet, front ? i * part : w - (i + 1) * part, 0, part, h, from, -tall / 2, wide, tall);
        const facing = (0.45 * Math.sin(a.angle) + 0.89 * Math.cos(a.angle)) * (front ? 1 : -1);
        c.fillStyle = facing > 0.89 ? `rgb(255 255 255 / ${(facing - 0.89) * 2})` : `rgb(70 14 32 / ${Math.min(0.62, (0.89 - facing) * 0.42)})`;
        c.fillRect(from, -tall / 2, wide, tall);
      }
    }
    return now.turned !== goal || now.eye !== side || now.drag !== null;
  });
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (narrow()) return;
    const ahead = event.clientX > box.left + box.width / 2;
    const base = Math.floor(at / 2);
    if (ahead ? at >= LAST || (sealed && at === FOLDED) : base === 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pose.current.drag = { x: event.clientX, from: base };
  };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const { drag } = pose.current;
    if (!drag) return;
    const far = (drag.x - event.clientX) / (event.currentTarget.offsetHeight * 1.25);
    pose.current.turned = Math.max(drag.from - 1, Math.min(drag.from + 1, drag.from + far));
    pose.current.turned = Math.max(0, Math.min(Math.floor((sealed ? FOLDED : LAST) / 2), pose.current.turned));
    redraw();
  };
  const drop = (event: PointerEvent<HTMLDivElement>) => {
    const { drag, turned } = pose.current;
    if (!drag) return;
    pose.current.drag = null;
    const moved = turned - drag.from;
    const box = event.currentTarget.getBoundingClientRect();
    // Un simple clic tourne la page du côté touché ; un geste doit dépasser un quart de tour.
    const way = Math.abs(event.clientX - drag.x) < 6 ? (event.clientX > box.left + box.width / 2 ? 1 : -1) : Math.abs(moved) > 0.25 ? Math.sign(moved) : 0;
    if (way) step(way > 0 ? 1 : -1);
    else redraw();
  };
  const slit = (value: number) => () => setCut((now) => (at === FOLDED ? Math.max(now, value) : now));
  useTour(host, [[1500, () => step(1)], [2300, () => step(1)], [1900, slit(12)], ...[26, 40, 52, 66, 78, 90, 100].map((value) => [150, slit(value)] as const), [800, () => step(1)]], 0.3);
  const shown = narrowText(at);
  return (
    <div ref={host} id="demo" data-part="demo" className="scroll-mt-20">
      <div ref={book} onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} className="relative h-[36rem] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[40rem] lg:h-[48rem]" />
      <p aria-live="polite" className="sr-only">{shown}</p>
      <div className="mx-auto flex min-h-28 max-w-xl flex-col items-center justify-start gap-3 px-5">
        {at === FOLDED && sealed ? (
          <>
            <Dial className="w-full" label="Coupez ce feuillet pour lire dedans" shown={cut ? "On coupe…" : "Non coupé"} value={cut} min={0} max={100} onChange={setCut} />
            <p className="flex flex-wrap items-center justify-center gap-x-5 text-center text-(--soft)">Le coupe-papier, c’est l’abonnement. Ici, il est offert.<Act kind="bare" onClick={() => step(-1)}>Revenir en arrière</Act></p>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-3">
            <Act kind="line" disabled={at === 1} onClick={() => step(-1)} className="disabled:opacity-40">Précédent</Act>
            {at >= LAST - 1 && cut === 100 ? <Act kind="bare" onClick={() => { setAt(1); setCut(0); }}>Refermer et recoudre</Act> : <span className="text-(--soft) max-sm:sr-only">Tirez une page, ou touchez-la</span>}
            <Act kind="line" disabled={at === LAST} onClick={() => step(1)} className="disabled:opacity-40">Suivant</Act>
          </div>
        )}
      </div>
    </div>
  );
}
/** Ce qu'un lecteur d'écran entend : les deux pages ouvertes, dans l'ordre. */
const narrowText = (at: number) => [Math.floor(at / 2) * 2, Math.floor(at / 2) * 2 + 1].flatMap((page) => STORY[page] ?? []).join(" ");

// --- Le compte de l'auteur ---------------------------------------------------
const euros = (value: number, digits = 0) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Ce que coûte un abonnement, en centimes : notre part, puis celle de la banque. */
const ours = (cents: number) => Math.round(cents * 0.08);
const bank = (cents: number) => Math.round(cents * 0.015 + 25);
function Ledger() {
  const [readers, setReaders] = useState(1200);
  const [rate, setRate] = useState(3);
  const [price, setPrice] = useState(5);
  const [hours, setHours] = useState(8);
  const payers = Math.round((readers * rate) / 100);
  const [gross, us, them] = [price * 100, ours(price * 100), bank(price * 100)].map((cents) => (cents * payers) / 100) as [number, number, number];
  const left = gross - us - them;
  const hourly = left / ((hours * 52) / 12);
  const verdict = hourly < 6 ? "C’est peu. Mieux vaut le savoir avant d’acheter le bureau." : hourly < 18 || left < 1500 ? "Cela commence à ressembler à un métier." : "Vous pouvez prévenir votre employeur. Doucement.";
  return (
    <Part name="extra" id="compte" tone="tint" inner="grid gap-14 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
      <div>
        <Title>Ce que rapporte un feuillet, sans rêver</Title>
        <Lead className="mt-5">Personne ne connaît d’avance la part de lecteurs qui paieront. Essayez trois sur cent, puis un.</Lead>
        <Dial className="mt-9" label="Lecteurs inscrits" shown={readers.toLocaleString("fr-FR")} value={readers} min={100} max={20000} step={100} onChange={setReaders} />
        <Dial className="mt-3" label="Ceux qui paient" shown={`${rate} sur 100`} value={rate} min={1} max={15} onChange={setRate} />
        <Dial className="mt-3" label="Prix d’un mois" shown={euros(price)} value={price} min={2} max={15} onChange={setPrice} />
        <Dial className="mt-3" label="Vos heures d’écriture, par semaine" shown={`${hours}\u00a0h`} value={hours} min={1} max={40} onChange={setHours} />
      </div>
      <div className="flex flex-col">
        <ul aria-hidden className="grid grid-cols-20 gap-1 sm:gap-1.5">
          {Array.from({ length: 100 }, (_, i) => {
            // Les payeurs se dispersent dans la foule : 37 et 100 n'ont pas de diviseur commun, chaque place sert une fois.
            const pays = (i * 37) % 100 < rate;
            return <li key={i} className={join("aspect-[1/1.35] rounded-[2px] border border-(--ink) transition-colors duration-200 [clip-path:polygon(0_0,68%_0,100%_26%,100%_100%,0_100%)]", pays ? "bg-(--ink)" : "opacity-45")} />;
          })}
        </ul>
        <div aria-live="polite" className="mt-auto pt-10">
          <p className="font-(family-name:--display) text-[clamp(3.5rem,8vw,6.5rem)] leading-[0.9] font-(--title-weight) tracking-(--title-track) tabular-nums">{euros(left)}</p>
          <p className="mt-3 text-[1.25rem] leading-snug">par mois pour vous, soit <b className="font-semibold">{euros(hourly, 2)} de l’heure</b>. {verdict}</p>
        </div>
        <dl className="mt-8 grid border-t border-(--line) tabular-nums">
          {[[`${payers.toLocaleString("fr-FR")} ${payers > 1 ? "abonnés" : "abonné"} à ${euros(price)}`, euros(gross, 2)], ["Feuillet, 8\u00a0%", `− ${euros(us, 2)}`], ["La banque, 1,5\u00a0% et 25 centimes par paiement", `− ${euros(them, 2)}`]].map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold whitespace-nowrap">{much}</dd></div>
          ))}
        </dl>
        <p className="mt-4 text-[0.9375rem] text-(--soft)">Avant impôts et cotisations, qui dépendent de votre pays et de votre statut.</p>
      </div>
    </Part>
  );
}

/** Trois états du même papier : à plat, plié, cousu. */
const Folding = ({ state }: { state: 0 | 1 | 2 }) => (
  <svg viewBox="0 0 220 140" aria-hidden className="w-full max-w-72 fill-(--card) stroke-(--tint) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    {state === 0 && <><path d="M30 22h160v98H30z" /><path d="M44 42h52M44 54h52M44 66h40M124 42h52M124 54h52M124 66h52M124 78h30" className="opacity-45" /><path d="M110 14v114" strokeDasharray="5 7" /></>}
    {state === 1 && <><path d="M110 20l78 14v92l-78-14z" /><path d="M110 20L36 40v92l74-20z" /><path d="M52 60l42-11M52 72l42-11M52 84l30-8M126 46l46 8M126 58l46 8M126 70l28 5" className="opacity-45" /></>}
    {state === 2 && <>{[0, 1, 2].map((i) => <path key={i} d={`M110 ${18 + i * 4}l${84 - i * 7} ${12 - i}v${86 - i * 2}l-${84 - i * 7}-${12 - i}L${26 + i * 7} ${116 - i}V${30 + i * 3}z`} />)}<path d="M110 34v14M110 58v14M110 82v14" className="stroke-3" /><path d="M110 96c-4 22 22 34 40 22s26-6 34 2" /><path d="M184 120l24 10" className="stroke-4" /></>}
  </svg>
);
const LINKS = [["Feuilleter", "#demo"], ["Comment ça se coud", "#fonctions"], ["Votre compte", "#compte"], ["Questions", "#questions"]] as const;

export function FeuilletPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M12 5C9 3 6 2.6 2 3v15c4-.4 7 0 10 2 3-2 6-2.4 10-2V3c-4-.4-7 0-10 2zm0 0v15" /><path d="M12 6v13" stroke="var(--paper)" strokeWidth="1.5" strokeDasharray="2.5 2" /></svg>;
  const five = 500 - ours(500) - bank(500);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Feuillet" mark={mark} links={LINKS} act={["Ouvrir un cahier", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden pt-14 pb-16 sm:pt-18">
          <div className="mx-auto max-w-(--wide) px-5 text-center">
            <h1 className="font-(family-name:--display) text-[clamp(2.6rem,13.4vw,6.5rem)] leading-[0.92] font-medium tracking-[-0.045em] lg:text-[clamp(4rem,7.6vw,7rem)] lg:whitespace-nowrap">La suite au prochain feuillet</h1>
            <Lead className="mx-auto mt-6">Écrivez une histoire, une enquête ou une chronique, un feuillet à la fois. Les premiers se lisent dehors. Les suivants, vos abonnés les ouvrent.</Lead>
            <p className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Ouvrir un cahier</Go><Go kind="bare" href="#compte">Faire mes comptes</Go></p>
          </div>
          <Notebook />
        </section>
        <ProofVoice
          tone="card"
          voice={{ text: "J’ai cousu onze feuillets avant que quelqu’un me réclame le douzième. C’était ma dentiste, et j’avais la bouche ouverte.", who: "Odette Lorme", role: "autrice du Phare d’en face" }}
          note="Odette, sa dentiste et son phare sont inventés pour cette page."
        />
        <Steps
          title="Écrivez, pliez, cousez"
          lead="Un feuilleton tient en trois gestes, toujours dans le même ordre."
          items={[
            { title: "Écrivez à plat", text: "Une page blanche et rien autour. Le compte des mots n’apparaît que si vous le demandez.", figure: <Folding state={0} /> },
            { title: "Pliez ce qui se paie", text: "Vous choisissez l’endroit du pli. Dehors, tout le monde lit\u00a0; dedans, c’est pour ceux qui vous soutiennent.", figure: <Folding state={1} /> },
            { title: "Cousez à la suite", text: "Chaque feuillet rejoint le cahier. Qui arrive au douzième retrouve les onze premiers, dans l’ordre.", figure: <Folding state={2} /> },
          ]}
        />
        <Ledger />
        <PlanVersus
          title="Gratuit tant que vos lecteurs ne paient pas"
          sides={["Vos feuillets ouverts", "Vos feuillets pliés"]}
          rows={[
            ["Ce que vous nous devez", "Rien, quel que soit le nombre de lecteurs", "8\u00a0% de ce que vos abonnés vous versent"],
            ["Ce que prend la banque", "Rien", "1,5\u00a0% et 25 centimes par paiement"],
            ["Sur un abonnement à 5\u00a0€", "Il n’y en a pas", `Il vous reste ${euros(five / 100, 2)}`],
            ["Qui garde la liste des lecteurs", "Vous", "Vous"],
            ["Si vous arrêtez", "Le cahier reste lisible", "Les abonnements s’arrêtent le jour même"],
          ]}
          note="Tarif imaginaire, mais compté&nbsp;: c’est celui du calcul ci-dessus."
        />
        <FaqStack
          tone="card"
          title="Avant le premier feuillet"
          items={[
            ["Et si je manque une semaine\u00a0?", "Le cahier vous attend, vos lecteurs aussi. Vous pouvez glisser un mot d’excuse, d’une ligne, qui ne compte pas comme un feuillet."],
            ["Puis-je déplier un ancien feuillet\u00a0?", "Oui, d’un geste. Beaucoup ouvrent le premier et le troisième, pour donner envie du reste\u00a0: c’est vous qui savez où couper."],
            ["Peut-on imprimer le cahier\u00a0?", "Oui, avec les pages dans l’ordre du pliage. Il faut une agrafeuse, ou du fil et un peu de patience."],
            ["À qui appartient le texte\u00a0?", "À vous, du premier mot au dernier. Feuillet a le droit de l’afficher à vos lecteurs, et rien de plus."],
          ]}
        />
        <EndQuiet title="Il ne vous manque que la première phrase" act={["Ouvrir un cahier", "#haut"]} />
      </main>
      <FootLine name="Feuillet" mark={mark} links={LINKS.slice(1)} note="Feuillet est imaginaire, comme ses autrices et son tarif. Le feuilleton a été écrit pour cette page&nbsp;; la suite n’existe pas encore. Les livres aux pages non coupées, eux, ont bien existé&nbsp;: on les ouvrait au coupe-papier." />
    </div>
  );
}

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
  const lost = contrast(look.tint, look.ink) < 3;
  const { round = 16, press = 10, weight = 600, track = -0.02, lead = 1.08, size = 3.25, wide = 76, air = 8 } = look;
  return {
    ...SOURCES,
    "--page-lamp": lost ? look.paper : look.tint,
    "--page-on-lamp": lost ? look.ink : look.onTint,
    "--page-ink-soft": softest(look.paper, look.ink),
    "--page-tint-soft": softest(look.onTint, look.tint),
    "--paper": look.paper,
    "--card": look.card,
    "--ink": look.ink,
    "--soft": look.soft,
    "--line": look.line,
    "--tint": look.tint,
    "--on-tint": look.onTint,
    "--display": look.display,
    "--round": `${round}px`,
    "--press": `${press}px`,
    "--title-weight": weight,
    "--title-track": `${track}em`,
    "--title-lead": lead,
    "--title-size": `clamp(${Math.min(2, size * 0.68).toFixed(2)}rem, ${(size * 1.55).toFixed(2)}vw, ${size}rem)`,
    "--wide": `${wide}rem`,
    "--air": `clamp(${(air * 0.55).toFixed(2)}rem, ${(air * 1.25).toFixed(1)}vw, ${air}rem)`,
    colorScheme: look.dark ? "dark" : "light",
    fontFamily: look.text,
    lineHeight: 1.5,
    background: look.paper,
    color: look.ink,
  } as CSSProperties;
}

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
type Tone = "paper" | "card" | "ink" | "tint";
const mixed = (a: string, part: number, b: string) => `color-mix(in oklab, var(${a}) ${part}%, var(${b}))`;
const swap = (paper: string, ink: string, soft: string, tint: string, onTint: string) =>
  ({
    "--paper": `var(${paper})`,
    "--ink": `var(${ink})`,
    "--card": mixed(ink, SURFACE, paper),
    "--soft": `var(${soft})`,
    "--line": mixed(ink, 26, paper),
    "--tint": `var(${tint})`,
    "--on-tint": `var(${onTint})`,
  }) as CSSProperties;
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
  if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
  style.overflow = "hidden";
}
function release() {
  holds--;
  if (holds > 0) return;
  const { style } = document.documentElement;
  style.overflow = before.overflow;
  style.scrollbarGutter = before.gutter;
}

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
function Part({ name, id, tone = "paper", className, inner, children }: { name: string; id?: string; tone?: Tone; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} data-part={name} style={TONES[tone]} className={join("scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12", className)}>
      <div className={join("mx-auto max-w-(--wide)", inner)}>{children}</div>
    </section>
  );
}

const TITLE = "font-(family-name:--display) text-(length:--title-size) leading-(--title-lead) font-(--title-weight) tracking-(--title-track) text-balance";
function Title({ className, children }: { className?: string; children: ReactNode }) {
  return <h2 className={join(TITLE, className)}>{children}</h2>;
}
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
function Lead({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={join("max-w-[38em] text-[1.0625rem] leading-relaxed text-(--soft) sm:text-[1.125rem]", className)}>{children}</p>;
}

type PressKind = "solid" | "line" | "bare";
const PRESS: Record<PressKind, string> = {
  solid: "bg-(--tint) px-5 text-(--on-tint) hover:bg-[color-mix(in_oklab,var(--tint)_90%,var(--ink))]",
  line: "border border-(--line) px-5 hover:border-(--ink)",
  bare: "underline decoration-(--line) decoration-2 underline-offset-6 hover:decoration-(--ink)",
};
const pressed = (kind: PressKind, className?: string) =>
  join(RING, "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-(--press) text-[0.9375rem] font-semibold transition-[background-color,border-color,text-decoration-color,scale] duration-150 active:scale-[0.98]", PRESS[kind], className);
/** Un lien qui a l'air d'un bouton. */
function Go({ kind = "solid", className, ...rest }: ComponentProps<"a"> & { kind?: PressKind }) {
  return <a className={pressed(kind, className)} {...rest} />;
}
function Act({ kind = "solid", className, ...rest }: ComponentProps<"button"> & { kind?: PressKind }) {
  return <button type="button" className={pressed(kind, className)} {...rest} />;
}

const DRAWN = {
  check: "M4 12.5l5 5L20 6.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  cross: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.8-4.8",
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
} as const;
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
function Dial({ label, shown, value, min, max, step = 1, onChange, className }: { label: string; shown: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4 text-[0.9375rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="font-semibold tabular-nums">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
        style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        className={join(
          RING,
          "block h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent",
          "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-webkit-slider-thumb]:mt-[-7px] [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-(--tint) [&::-webkit-slider-thumb]:bg-(--paper)",
          "[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[linear-gradient(90deg,var(--tint)_var(--at),var(--line)_var(--at))]",
          "[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-(--tint) [&::-moz-range-thumb]:bg-(--paper)",
        )}
      />
    </div>
  );
}

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
function Crest({ name, className }: { name: string; className?: string }) {
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const turn = (seed >> 4) % 4;
  const shapes = [
    <path key="a" d="M4 20V4h8a8 8 0 010 16z" />,
    <path key="b" d="M12 3l9 9-9 9-9-9zM12 8.5L8.5 12l3.5 3.5 3.5-3.5z" fillRule="evenodd" />,
    <path key="c" d="M3 12a9 9 0 0118 0zM7 14h10v3H7zM9 18.5h6V21H9z" />,
    <path key="d" d="M3 3h8v8H3zM13 13h8v8h-8zM21 3v8a8 8 0 01-8-8zM3 21v-8a8 8 0 018 8z" />,
    <path key="e" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 110 10z" fillRule="evenodd" />,
    <path key="f" d="M3 6h18v3H3zM6 11h12v3H6zM9 16h6v3H9z" />,
  ];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.35em] shrink-0 fill-current", className)}>
      <g transform={`rotate(${turn * 90} 12 12)`}>{shapes[seed % shapes.length]}</g>
    </svg>
  );
}

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
  mark?: ReactNode;
  links: readonly Way[];
  act: Way;
}

function Brand({ name, mark, className }: Pick<NavProps, "name" | "mark"> & { className?: string }) {
  return (
    <a href="#haut" className={join(RING, "inline-flex min-h-11 items-center gap-2.5 rounded-(--press) font-(family-name:--display) text-[1.25rem] font-(--title-weight) tracking-(--title-track)", className)}>
      {mark}
      {name}
    </a>
  );
}
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
function Menu({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  usePageHold(open);
  const shut = () => {
    if (box.current) box.current.open = false;
    setOpen(false);
  };
  useEffect(() => {
    const menu = box.current;
    if (!open || !menu) return;
    const ears = new AbortController();
    const { signal } = ears;
    const keys = (event: globalThis.KeyboardEvent) => {
      const stops = [...menu.querySelectorAll<HTMLElement>("summary, a")];
      if (event.key === "Escape") {
        shut();
        stops[0]?.focus();
      }
      const at = stops.findIndex((stop) => stop === document.activeElement);
      if (event.key !== "Tab" || (at >= 0 && at !== (event.shiftKey ? 0 : stops.length - 1))) return;
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0)?.focus();
    };
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
    const fit = () => menu.getClientRects().length === 0 && shut();
    window.addEventListener("keydown", keys, { signal });
    window.addEventListener("pointerdown", away, { signal });
    window.addEventListener("resize", fit, { signal });
    return () => ears.abort();
  }, [open]);
  return (
    <details ref={box} onToggle={(event) => setOpen(event.currentTarget.open)} onClick={({ target }) => target instanceof Element && target.closest("a") && shut()} className={join("group", className)}>
      {children}
    </details>
  );
}

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
    </footer>
  );
}

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
    </Part>
  );
}

interface Feature {
  title: string;
  text: string;
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
 */
function useReducedMotion(ref?: RefObject<Element | null>): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(QUERY);
    const observer = new MutationObserver(notify);
    media.addEventListener("change", notify);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-motion"],
    });
    return () => {
      media.removeEventListener("change", notify);
      observer.disconnect();
    };
  }, []);

  const read = useCallback(() => {
    if (window.matchMedia(QUERY).matches) return true;
    const from = ref?.current ?? document.documentElement;
    return from.closest('[data-motion="reduce"]') !== null;
  }, [ref]);

  return useSyncExternalStore(subscribe, read, () => false);
}

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
}

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
 */
function useTour(host: RefObject<HTMLElement | null>, beats: readonly Beat[], part = 0.4): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(beats);
  const leave = useRef(() => {});
  useEffect(() => {
    latest.current = beats;
  });
  useEffect(() => {
    const el = host.current;
    if (!el || reduced) return;
    const scene = el.closest("section") ?? el;
    let at = 0;
    let timer = 0;
    let seen = false;
    let over = false;
    let finger: globalThis.PointerEvent | null = null;
    const next = () => {
      window.clearTimeout(timer);
      const beat = latest.current[at];
      if (over || finger || !seen || !beat) return;
      timer = window.setTimeout(() => {
        at++;
        latest.current[at - 1]?.[1]();
        next();
      }, beat[0]);
    };
    const end = () => {
      over = true;
      window.clearTimeout(timer);
    };
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLInputElement && event.target.type === "range") stop(event);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = entry?.isIntersecting ?? false;
        if (now === seen) return;
        seen = now;
        next();
      },
      { threshold: enough(el, part) },
    );
    watch.observe(el);
    leave.current = end;
    const ears = new AbortController();
    const { signal } = ears;
    for (const gesture of ["click", "keydown", "input"]) scene.addEventListener(gesture, stop, { signal });
    scene.addEventListener("pointerdown", press, { signal });
    scene.addEventListener("pointerup", lift, { signal });
    scene.addEventListener("pointercancel", lift, { signal });
    el.addEventListener("pointermove", hover, { signal });
    return () => {
      end();
      watch.disconnect();
      ears.abort();
    };
  }, [host, reduced, part]);
  return () => leave.current();
}

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
