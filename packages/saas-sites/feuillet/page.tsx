"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EndQuiet, FootLine } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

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
