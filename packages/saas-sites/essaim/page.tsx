"use client";

import { useEffect, useRef, useState } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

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
