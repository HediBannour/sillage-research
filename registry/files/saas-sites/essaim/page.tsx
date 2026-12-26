"use client";

import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffc83d",
  card: "#ffdc82",
  ink: "#1f1503",
  soft: "#5b430a",
  line: "#d89e16",
  tint: "#1f1503",
  onTint: "#ffc83d",
  display: "'Unbounded Variable', Unbounded, sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 28,
  press: 24,
  weight: 800,
  track: -0.055,
  lead: 1.04,
  size: 3.25,
  wide: 80,
};

// --- La croissance -----------------------------------------------------------
/** Les premiers lecteurs, puis tous ceux que le sujet peut intéresser. */
const START = 60;
const CROWD = 1500;
/** Semaine après semaine : chaque nouveau en amène `k`, moins ceux que l'on connaît déjà. S'arrête quand plus personne n'arrive. */
function grow(k: number): number[] {
  const weeks = [START];
  let [all, fresh] = [START, START];
  while (weeks.length < 80) {
    fresh = Math.min(CROWD - all, Math.floor(fresh * k * (1 - all / CROWD)));
    if (fresh < 1) break;
    all += fresh;
    weeks.push(all);
  }
  return weeks;
}

// --- Les abeilles ------------------------------------------------------------
interface Bee {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** L'instant où elle quitte l'essaim, si elle le quitte. */
  gone: number;
}
const DROP = "M-1 0C-2-5-9-6-14 0c5 6 12 5 13 0z";
const BANDS = "M-4.2-4.1l1 .3v7.6l-1 .3zM-7.8-4.5h1.7v9h-1.7zM-11-3l1.5-.9v7.8L-11 3z";
/** Une abeille vue de dessus, tête à droite, en quatre battements d'ailes. */
function hatch(dpr: number): HTMLCanvasElement[] {
  return [0, 12, 24, 12].map((beat) => {
    const card = document.createElement("canvas");
    card.width = card.height = Math.ceil(32 * dpr);
    const c = card.getContext("2d");
    if (!c) return card;
    c.setTransform(dpr, 0, 0, dpr, 18 * dpr, 16 * dpr);
    c.fillStyle = "rgb(255 253 242 / 0.84)";
    c.strokeStyle = "rgb(31 21 3 / 0.4)";
    c.lineWidth = 0.5;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(2, 0);
      c.rotate((side * (62 - beat) * Math.PI) / 180);
      c.beginPath();
      c.ellipse(-3, side * 6.6, 7.4, 3, 0, 0, 7);
      c.fill();
      c.stroke();
      c.restore();
    }
    const put = (fill: string, d: string) => {
      c.fillStyle = fill;
      c.fill(new Path2D(d));
    };
    put("#1f1503", DROP);
    put("#ffb81f", BANDS);
    put("#7a4d0c", "M-2.5 0a4 4 0 108 0 4 4 0 10-8 0z");
    put("#1f1503", "M3.3 0a2.7 2.7 0 105.4 0 2.7 2.7 0 10-5.4 0zM7.2-1.9l3-2.2.5.7-3 2.2zM7.2 1.9l3 2.2.5-.7-3-2.2z");
    return card;
  });
}
const some = (seed: number) => (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1;
const CELL = 30;

const TILE = "relative min-w-0 overflow-hidden rounded-[28px] p-6 sm:p-8";
/** Le bento. L'essaim ignore les cases : il les survole toutes, puis se pose dans la sienne. */
function Hive() {
  const host = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const nest = useRef<HTMLDivElement>(null);
  const swarm = useRef<Bee[]>([]);
  const wings = useRef<{ dpr: number; cards: HTMLCanvasElement[] }>({ dpr: 0, cards: [] });
  const hand = useRef({ x: -999, y: -999 });
  const [share, setShare] = useState(3);
  const [friends, setFriends] = useState(3);
  const k = (share * friends) / 10;
  const weeks = grow(k);
  const last = weeks.length - 1;
  // Au départ, tout est joué : l'essaim est posé, on voit où il s'est arrêté.
  const [week, setWeek] = useState(99);
  const now = Math.min(week, last);
  const all = weeks[now] ?? START;
  const settled = now === last;
  useEffect(() => {
    if (settled) return;
    const timer = window.setTimeout(() => setWeek(now + 1), Math.max(170, Math.min(620, 7200 / last)));
    return () => window.clearTimeout(timer);
  }, [now, last, settled]);
  const release = (next?: { share?: number; friends?: number }) => {
    if (next?.share) setShare(next.share);
    if (next?.friends) setFriends(next.friends);
    setWeek(0);
  };
  useTour(host, [[1700, () => release()], [9800, () => release({ share: 2, friends: 2 })], [6200, () => release({ share: 5, friends: 3 })]], 0.3);

  useDrawing(sky, (c, { width, height, dpr, time, delta, still }) => {
    const [area, tree] = [sky.current, nest.current];
    if (!area || !tree) return true;
    if (wings.current.dpr !== dpr) wings.current = { dpr, cards: hatch(dpr) };
    const [w, h, dt] = [width / dpr, height / dpr, Math.min(delta, 0.034)];
    const hang = { x: tree.offsetLeft + tree.offsetWidth * 0.54, y: tree.offsetTop + 22 + tree.offsetWidth * 0.125 };
    // La grappe : une spirale de tournesol, étirée vers le bas et resserrée à la pointe.
    const spread = Math.sqrt(all);
    const spot = (i: number) => {
      const [r, a] = [Math.sqrt((i + 0.5) / all), i * 2.39996];
      const low = r * Math.sin(a);
      return [hang.x + r * Math.cos(a) * 4.4 * spread * (1 - 0.32 * low), hang.y + (low + 0.93) * 6.1 * spread] as const;
    };
    let bees = swarm.current;
    let living = bees.filter((bee) => !bee.gone).length;
    const born = bees.length === 0 || still;
    if (still) [bees, living] = [[], 0];
    for (; living < all; living++) {
      const [x, y] = spot(living);
      const parent = bees[Math.floor(some(living + time) * bees.length)];
      bees.push(born || !parent ? { x, y, vx: 0, vy: 0, gone: 0 } : { x: parent.x, y: parent.y, vx: -parent.vy, vy: parent.vx, gone: 0 });
    }
    for (let i = bees.length - 1; i >= 0 && living > all; i--) {
      const bee = bees[i];
      if (bee && !bee.gone) [bee.gone, living] = [time, living - 1];
    }
    bees = swarm.current = bees.filter((bee) => !bee.gone || time - bee.gone < 1.4);
    // L'essaim vole dans la part de la page que l'on voit : sur téléphone, le bento dépasse l'écran.
    const box = area.getBoundingClientRect();
    const [from, to] = [Math.max(0, -box.top), Math.min(h, innerHeight - box.top)];
    // Sur grand écran, la reine reste à droite du titre : on doit pouvoir le lire pendant que cela vole.
    const [middle, reach] = w < 1024 ? [0.5, 0.34] : [0.66, 0.2];
    const queen = { x: w * (middle + reach * Math.sin(time * 0.61) + 0.06 * Math.sin(time * 1.7)), y: from + (to - from) * (0.5 + 0.27 * Math.sin(time * 0.93 + 1)) };
    const cols = Math.ceil(w / CELL) + 1;
    const rows = Math.ceil(h / CELL) + 1;
    const heads = new Int32Array(cols * rows).fill(-1);
    const nexts = new Int32Array(bees.length);
    const [colOf, rowOf] = [(x: number) => Math.max(0, Math.min(cols - 1, Math.floor(x / CELL))), (y: number) => Math.max(0, Math.min(rows - 1, Math.floor(y / CELL)))];
    bees.forEach((bee, i) => {
      const cell = colOf(bee.x) + cols * rowOf(bee.y);
      nexts[i] = heads[cell] ?? -1;
      heads[cell] = i;
    });
    bees.forEach((bee, i) => {
      let angle = Math.atan2(bee.vy, bee.vx);
      let flying = true;
      if (bee.gone) {
        bee.vy -= 620 * dt;
        bee.vx += (i % 2 ? 260 : -260) * dt;
      } else if (settled) {
        const [x, y] = spot(i);
        const [dx, dy] = [x - bee.x, y - bee.y];
        const far = Math.hypot(dx, dy) || 1;
        const pace = Math.min(460, far * 3.4) / far;
        const curl = far > 50 ? 0.45 : 0;
        const ease = Math.min(1, dt * 5);
        bee.vx += ((dx - dy * curl) * pace - bee.vx) * ease;
        bee.vy += ((dy + dx * curl) * pace - bee.vy) * ease;
        // Posées, elles gardent la tête en haut et se serrent encore un peu.
        if (far < 9) [angle, flying] = [-Math.PI / 2 + Math.sin(i * 7.3) * 0.75 + Math.sin(time * 1.4 + i) * 0.1, i % 9 === 0];
      } else {
        let [ax, ay, n, cx, cy, mx, my] = [0, 0, 0, 0, 0, 0, 0];
        const [col, row] = [colOf(bee.x), rowOf(bee.y)];
        for (let gy = Math.max(0, row - 1); gy <= Math.min(rows - 1, row + 1); gy++)
          for (let gx = Math.max(0, col - 1); gx <= Math.min(cols - 1, col + 1); gx++)
            for (let j = heads[gx + cols * gy] ?? -1; j >= 0; j = nexts[j] ?? -1) {
              const other = bees[j];
              if (!other || j === i) continue;
              const [dx, dy] = [other.x - bee.x, other.y - bee.y];
              const d2 = dx * dx + dy * dy;
              if (d2 > CELL * CELL) continue;
              n++;
              cx += dx;
              cy += dy;
              mx += other.vx;
              my += other.vy;
              if (d2 < 190) {
                const push = 1100 / (d2 + 8);
                ax -= dx * push;
                ay -= dy * push;
              }
            }
        if (n) {
          ax += (cx / n) * 2.4 + (mx / n - bee.vx) * 1.7;
          ay += (cy / n) * 2.4 + (my / n - bee.vy) * 1.7;
        }
        const [tx, ty] = [queen.x - bee.x, queen.y - bee.y];
        ax += tx * 1.5 - ty * 0.7 + Math.sin(time * 7 + i) * 150;
        ay += ty * 1.5 + tx * 0.7 + Math.cos(time * 6.1 + i * 1.7) * 150;
        const [px, py] = [bee.x - hand.current.x, bee.y - hand.current.y];
        const near = Math.hypot(px, py);
        if (near < 110) {
          ax += (px / (near + 1)) * (110 - near) * 40;
          ay += (py / (near + 1)) * (110 - near) * 40;
        }
        bee.vx += ax * dt;
        bee.vy += ay * dt;
        const speed = Math.hypot(bee.vx, bee.vy) || 1;
        const held = Math.max(110, Math.min(290, speed)) / speed;
        bee.vx *= held;
        bee.vy *= held;
      }
      bee.x += bee.vx * dt;
      bee.y += bee.vy * dt;
      const card = wings.current.cards[flying && !still ? Math.floor(time * 30 + i) % 4 : 0];
      if (!card) return;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      c.globalAlpha = bee.gone ? Math.max(0, 1 - (time - bee.gone) / 1.3) : 1;
      c.setTransform(cos, sin, -sin, cos, bee.x * dpr, bee.y * dpr);
      c.drawImage(card, -18 * dpr, -16 * dpr);
    });
    c.globalAlpha = 1;
    return true;
  });
  const fresh = now ? all - (weeks[now - 1] ?? 0) : START;
  const crowd = (n: number) => n.toLocaleString("fr-FR");
  return (
    <section data-part="hero" className="px-3 pt-4 pb-3 sm:px-5">
      <div
        ref={host}
        id="demo"
        data-part="demo"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          hand.current = { x: event.clientX - box.left, y: event.clientY - box.top };
        }}
        onPointerLeave={() => {
          hand.current = { x: -999, y: -999 };
        }}
        className="relative mx-auto grid max-w-[94rem] scroll-mt-20 gap-3 lg:grid-cols-12"
      >
        <div ref={sky} aria-hidden className="pointer-events-none absolute inset-0 z-10" />
        <div className={join(TILE, "bg-(--card) lg:col-span-8 lg:p-10")}>
          <h1 className="max-w-[7.2em] font-(family-name:--display) text-[clamp(2.35rem,11vw,4.5rem)] leading-[0.98] font-(--title-weight) tracking-[-0.065em] lg:text-[clamp(3.5rem,7vw,6.75rem)]">Un lecteur en amène un autre</h1>
          <div className="mt-7 grid items-end gap-6 xl:grid-cols-[1fr_auto]">
            <Lead className="text-(--ink)!">Donnez un lien à chacun de vos lecteurs. Quand un ami s’inscrit, une abeille rejoint l’essaim. Réglez le bouche-à-oreille, lâchez-le, et regardez où il s’arrête.</Lead>
            <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Ouvrir ma ruche</Go><Go kind="bare" href="#tarifs">Voir le prix</Go></p>
          </div>
        </div>
        <div ref={nest} className={join(TILE, "flex min-h-[34rem] flex-col justify-end bg-[#fff3cf] lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1")}>
          <svg viewBox="0 0 430 190" aria-hidden className="absolute inset-x-0 top-4 w-full overflow-visible">
            <path d="M440 34C360 52 300 40 236 58S110 74 40 118" fill="none" stroke="#5b3a14" strokeWidth="13" strokeLinecap="round" />
            <path d="M300 47c-24-21-38-29-64-35M150 74c-22-16-40-20-62-18M96 92c-10 18-26 30-46 34" fill="none" stroke="#5b3a14" strokeWidth="6" strokeLinecap="round" />
            <path d="M236 12c-22 6-40 2-52-12 20-6 40-4 52 12zM240 10c6-20 22-30 42-30-4 20-20 32-42 30zM88 56c-14 14-32 18-50 8 12-16 32-20 50-8zM92 54C82 38 84 22 98 10c12 14 10 32-6 44zM40 118c-18 2-32-6-38-24 20-2 34 6 38 24zM46 128c4 18-4 34-22 42-4-20 4-34 22-42zM330 44c10-18 26-26 46-22-6 20-24 28-46 22z" fill="#6f8f2a" />
          </svg>
          <p className="font-(family-name:--display) text-[clamp(3rem,6vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{crowd(all)}</p>
          <p className="mt-2 text-[1.0625rem] leading-snug">{settled ? <><b>lecteurs.</b> L’essaim s’est posé à la semaine {last}&nbsp;: plus personne n’arrive.</> : <><b>lecteurs</b> à la semaine {now}. Une abeille, un lecteur.</>}</p>
          {/* Pendant le vol, le compte change plusieurs fois par seconde : seul l'essaim posé s'annonce. */}
          <p role="status" className="sr-only">{settled && `${crowd(all)} lecteurs. L’essaim s’est posé à la semaine ${last}.`}</p>
        </div>
        <div className={join(TILE, "bg-(--card) lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">Votre bouche-à-oreille</h2>
          <Dial className="mt-4" label="Lecteurs qui partagent" shown={`${share} sur 10`} value={share} min={0} max={10} onChange={(value) => { setShare(value); setWeek(0); }} />
          <Dial label="Amis convaincus par chacun" shown={`${friends}`} value={friends} min={1} max={5} onChange={(value) => { setFriends(value); setWeek(0); }} />
          <Act onClick={() => release()} className="mt-3 min-h-13! w-full">Lâcher l’essaim</Act>
        </div>
        <div className={join(TILE, "flex flex-col justify-between bg-(--ink) text-(--paper) lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">Un nouveau en amène</h2>
          <p className="my-4 font-(family-name:--display) text-[clamp(4rem,9vw,7rem)] leading-[0.85] font-(--title-weight) tracking-(--title-track) tabular-nums">{k.toFixed(1).replace(".", ",")}</p>
          <p className="min-h-12 leading-snug">{k < 1 ? "Moins d’un\u00a0: chaque vague est plus petite que la précédente." : k === 1 ? "Pile un\u00a0: l’essaim tient, tant qu’il reste du monde à convaincre." : "Plus d’un\u00a0: chaque vague dépasse la précédente. Jusqu’à un certain point."}</p>
        </div>
        <div className={join(TILE, "bg-(--card) lg:col-span-8")}>
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-6 text-[1.25rem] font-bold">Semaine après semaine<span className="text-[1rem] font-normal">{now ? `Semaine ${now}\u00a0: ${crowd(fresh)} de plus` : `Au départ\u00a0: ${START} lecteurs`}</span></h2>
          <div aria-hidden className="mt-5 flex h-44 items-end gap-[3px] border-b-2 border-(--ink) sm:gap-1.5">
            {weeks.map((sum, i) => (
              <span key={i} style={{ height: `${(sum / (weeks[last] ?? sum)) * 100}%` }} className={join("flex min-w-0 flex-1 flex-col rounded-t-[4px] bg-(--line) transition-opacity duration-300 motion-reduce:transition-none", i > now && "opacity-0")}>
                <span style={{ height: `${((sum - (weeks[i - 1] ?? 0)) / sum) * 100}%` }} className="rounded-t-[4px] bg-(--ink)" />
              </span>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem]"><span className="flex items-center gap-2"><span className="size-3.5 rounded-[3px] bg-(--ink)" />Nouveaux de la semaine</span><span className="flex items-center gap-2"><span className="size-3.5 rounded-[3px] bg-(--line)" />Déjà là</span></p>
        </div>
        <div className={join(TILE, "bg-[#f7a81b] lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">Ce qui finit par l’arrêter</h2>
          <p className="mt-3 text-[1.0625rem] leading-relaxed">Les gens, tout simplement. Dans cet exemple, {crowd(CROWD)} personnes peuvent aimer votre sujet. Plus on en connaît, moins un ami a de chances d’être nouveau&nbsp;: aucune lettre ne grandit pour toujours, et nous préférons vous le montrer.</p>
        </div>
      </div>
    </section>
  );
}

// --- Les éclaireuses ---------------------------------------------------------
const QUORUM = 30;
const SUBJECTS = ["Le miel de mars est là", "Ce que disent les ruches", "Vous nous manquiez"] as const;
interface Vote {
  open: readonly number[];
  sent: number;
}
/** Un vote entier, envoi après envoi, jusqu'à la trentième ouverture. Même graine, même vote. */
function ballot(seed: number): Vote[] {
  let state = seed;
  const roll = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const liking = SUBJECTS.map(() => 0.14 + roll() * 0.3);
  const votes: Vote[] = [{ open: [0, 0, 0], sent: 0 }];
  while (Math.max(...(votes[votes.length - 1]?.open ?? [QUORUM])) < QUORUM) {
    const before = votes[votes.length - 1];
    if (!before) break;
    votes.push({ open: before.open.map((n, i) => n + (roll() < (liking[i] ?? 0) ? 1 : 0)), sent: before.sent + 3 });
  }
  return votes;
}
/** Trente alvéoles, remplies depuis le bas. */
const Comb = ({ full }: { full: number }) => (
  <svg viewBox="-2 -2 224 172" aria-hidden className="w-full">
    {Array.from({ length: QUORUM }, (_, i) => {
      const row = Math.floor(i / 6);
      return <path key={i} transform={`translate(${(i % 6) * 34 + (row % 2) * 17} ${128 - row * 30})`} d="M17 0l16 9.5v19L17 38 1 28.5v-19z" strokeWidth="2.5" className={join("stroke-[#b87a08] transition-colors duration-150", i < full ? "fill-[#ffb81f]" : "fill-[#fffaf0]")} />;
    })}
  </svg>
);
function Scouts() {
  const [votes, setVotes] = useState(() => ballot(2026));
  const [at, setAt] = useState(9999);
  const now = Math.min(at, votes.length - 1);
  const vote = votes[now] ?? { open: [0, 0, 0], sent: 0 };
  const best = vote.open.findIndex((n) => n >= QUORUM);
  useEffect(() => {
    if (now >= votes.length - 1) return;
    const timer = window.setTimeout(() => setAt(now + 1), 48);
    return () => window.clearTimeout(timer);
  }, [now, votes]);
  const send = () => {
    setVotes(ballot(1 + Math.floor(Math.random() * 1e9)));
    setAt(0);
  };
  return (
    <Part name="extra" id="eclaireuses" className="bg-[#fff3cf]">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
        <Title>Les éclaireuses partent d’abord</Title>
        <Lead>Quand un essaim cherche un logis, quelques abeilles partent en visite, et l’essaim suit quand elles sont assez nombreuses au même endroit. Votre objet de courriel se choisit pareil&nbsp;: trois essais, et le premier à trente ouvertures l’emporte.</Lead>
      </div>
      <ul className="mt-12 grid gap-10 sm:grid-cols-3 lg:gap-16">
        {SUBJECTS.map((subject, i) => (
          <li key={subject}>
            <Comb full={vote.open[i] ?? 0} />
            <p className="mt-4 text-[1.1875rem] leading-snug font-bold">«&nbsp;{subject}&nbsp;»</p>
            <p className="mt-1 tabular-nums">{vote.open[i]} ouvertures sur {vote.sent / 3} envois{i === best && <b>, choisi</b>}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Act onClick={send} className="min-h-13! px-7!">Renvoyer des éclaireuses</Act>
        <p aria-live="polite" className="max-w-[34em] text-[1.0625rem]">{best < 0 ? "Elles visitent…" : `Après ${vote.sent} envois d’essai, les ${(3000 - vote.sent).toLocaleString("fr-FR")} autres lecteurs recevront «\u00a0${SUBJECTS[best]}\u00a0».`} <span className="text-(--soft)">Les goûts de ces lecteurs d’exemple sont tirés au sort à chaque envoi.</span></p>
      </div>
    </Part>
  );
}

const price = (readers: number) => (readers <= 500 ? 0 : 4 + 3 * Math.ceil(readers / 1000));
const LINKS = [["L’essaim", "#demo"], ["Les éclaireuses", "#eclaireuses"], ["Le prix", "#tarifs"], ["Questions", "#questions"]] as const;

export function EssaimPage() {
  const mark = <svg viewBox="-16 -9 28 18" aria-hidden className="w-9 shrink-0"><ellipse cx="0" cy="-5" rx="6.5" ry="2.8" transform="rotate(52 0 -5)" fill="#fff8df" stroke="#1f1503" strokeWidth=".6" /><path d={DROP} fill="#1f1503" /><path d={BANDS} fill="#ffb81f" /><circle cx="1.5" r="4" fill="#7a4d0c" /><circle cx="6" r="2.7" fill="#1f1503" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Essaim" mark={mark} links={LINKS} act={["Ouvrir ma ruche", "#debut"]} />
      <main>
        <Hive />
        <ProofNames say="Des lettres qui se passent de main en main" names={["Plein Vent", "La Lettre du lundi", "Faux Plat", "Sel et Poivre", "Le Petit Vélo", "Marée Basse"]} note="Six lettres inventées. Aucune n’a eu besoin d’acheter de la publicité, forcément." />
        <Scouts />
        <Spec
          title="Dans la ruche, chacune son travail"
          lead="Le bouche-à-oreille ne se décrète pas. On peut au moins lui ouvrir la porte."
          items={[
            { title: "Un lien par lecteur", text: "Il est court, il porte son prénom, et vous savez qui a amené qui." },
            { title: "Un merci qui se tient", text: "Trois amis, un marque-page\u00a0; dix, une saison d’archives. Vous fixez les seuils et les cadeaux." },
            { title: "Des doublons démasqués", text: "Dix inscriptions depuis la même machine comptent pour une. Les frelons restent dehors." },
            { title: "Une lettre légère", text: "Du texte, des images allégées, une version sans couleur. Elle s’ouvre aussi dans un train." },
            { title: "Le grand ménage", text: "Les adresses muettes depuis un an reçoivent une dernière question, puis on les laisse partir." },
            { title: "Une porte de sortie", text: "Vos lecteurs, leurs parrains et vos archives s’exportent en un fichier, à toute heure." },
          ]}
        />
        <PlanMeter
          tone="card"
          title="Le prix suit la taille de l’essaim"
          lead="Le nombre de lettres n’y change rien. Écrivez tous les jours si vous y tenez."
          dial={{ label: "Lecteurs inscrits", min: 0, max: 50000, step: 500, from: 3000, show: (v) => v.toLocaleString("fr-FR") }}
          price={(v) => (price(v) ? `${price(v)}\u00a0€` : "0\u00a0€")}
          lines={(v) => [
            ["Chaque mois", price(v) ? "hors taxes" : "jusqu’à 500 lecteurs"],
            ["Soit, par lecteur et par an", price(v) ? `${((price(v) * 12) / v).toLocaleString("fr-FR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}\u00a0€` : "rien"],
            ["Lettres envoyées", "sans limite"],
            ["Parrainage et éclaireuses", "compris"],
          ]}
          act="Ouvrir ma ruche"
          note="Tarif imaginaire&nbsp;: gratuit jusqu’à 500 lecteurs, puis 4&nbsp;€ et 3&nbsp;€ par millier entamé."
        />
        <FaqSplit
          title="On nous pique souvent avec ces questions"
          items={[
            ["Et si personne ne partage\u00a0?", "L’essaim garde sa taille. C’est fréquent, et ce n’est pas une faute\u00a0: une lettre peut très bien vivre à deux cents lecteurs."],
            ["Votre calcul est-il une promesse\u00a0?", "Non, c’est une règle de trois. Il montre ce que donnent vos réglages, pas ce que feront vos lecteurs. La vraie courbe s’affiche dans votre ruche, avec ses creux."],
            ["Peut-on partager sans être suivi\u00a0?", "Oui, en transmettant la lettre telle quelle. On ne compte que les liens que l’on choisit d’utiliser."],
            ["Puis-je venir avec ma liste\u00a0?", "Oui, si ces personnes ont accepté de vous lire. On vous demandera d’où elle vient, et on vérifiera."],
          ]}
        />
        <EndBand title="Vos soixante premiers lecteurs, vous les connaissez déjà" lead="Les suivants, ce sont leurs amis." act={["Ouvrir ma ruche", "#haut"]} second={["Relâcher l’essaim", "#demo"]} />
      </main>
      <FootGiant name="Essaim" letter={0.76} links={LINKS} note="Essaim est imaginaire, comme ses lettres et son tarif. La croissance est calculée semaine par semaine, et chaque abeille suit ses voisines&nbsp;: personne n’a dessiné la nuée. Les éclaireuses, elles, existent." />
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
      {art}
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

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
      </div>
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
    let finger: PointerEvent | null = null;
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
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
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

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
