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

// --- Growth ------------------------------------------------------------------
/** The first readers, then everyone the subject could interest. */
const START = 60;
const CROWD = 1500;
/** Week after week: each newcomer brings `k` more, minus those already known. Stops when nobody new arrives. */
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

// --- The bees ----------------------------------------------------------------
interface Bee {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** The moment it leaves the swarm, if it does. */
  gone: number;
}
const DROP = "M-1 0C-2-5-9-6-14 0c5 6 12 5 13 0z";
const BANDS = "M-4.2-4.1l1 .3v7.6l-1 .3zM-7.8-4.5h1.7v9h-1.7zM-11-3l1.5-.9v7.8L-11 3z";
/** A bee seen from above, head to the right, in four wingbeats. */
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
/** The bento grid. The swarm ignores the tiles: it flies over all of them, then settles in its own. */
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
  // At the start, everything has already happened: the swarm has settled, and you see where it stopped.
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
    // The cluster: a sunflower spiral, stretched downward and tightened at the tip.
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
    // The swarm flies in the visible part of the page: on phones, the bento grid is taller than the screen.
    const box = area.getBoundingClientRect();
    const [from, to] = [Math.max(0, -box.top), Math.min(h, innerHeight - box.top)];
    // On a large screen, the queen stays to the right of the headline: it has to stay readable while they fly.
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
        // Once settled, they keep their heads up and huddle a little closer.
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
  const crowd = (n: number) => n.toLocaleString("en-US");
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
          <h1 className="max-w-[7.2em] font-(family-name:--display) text-[clamp(2.35rem,11vw,4.5rem)] leading-[0.98] font-(--title-weight) tracking-[-0.065em] lg:text-[clamp(3.5rem,7vw,6.75rem)]">One reader brings another</h1>
          <div className="mt-7 grid items-end gap-6 xl:grid-cols-[1fr_auto]">
            <Lead className="text-(--ink)!">Give each of your readers a link. When a friend signs up, a bee joins the swarm. Set the word of mouth, let it fly, and watch where it stops.</Lead>
            <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Open my hive</Go><Go kind="bare" href="#tarifs">See the price</Go></p>
          </div>
        </div>
        <div ref={nest} className={join(TILE, "flex min-h-[34rem] flex-col justify-end bg-[#fff3cf] lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1")}>
          <svg viewBox="0 0 430 190" aria-hidden className="absolute inset-x-0 top-4 w-full overflow-visible">
            <path d="M440 34C360 52 300 40 236 58S110 74 40 118" fill="none" stroke="#5b3a14" strokeWidth="13" strokeLinecap="round" />
            <path d="M300 47c-24-21-38-29-64-35M150 74c-22-16-40-20-62-18M96 92c-10 18-26 30-46 34" fill="none" stroke="#5b3a14" strokeWidth="6" strokeLinecap="round" />
            <path d="M236 12c-22 6-40 2-52-12 20-6 40-4 52 12zM240 10c6-20 22-30 42-30-4 20-20 32-42 30zM88 56c-14 14-32 18-50 8 12-16 32-20 50-8zM92 54C82 38 84 22 98 10c12 14 10 32-6 44zM40 118c-18 2-32-6-38-24 20-2 34 6 38 24zM46 128c4 18-4 34-22 42-4-20 4-34 22-42zM330 44c10-18 26-26 46-22-6 20-24 28-46 22z" fill="#6f8f2a" />
          </svg>
          <p className="font-(family-name:--display) text-[clamp(3rem,6vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{crowd(all)}</p>
          <p className="mt-2 text-[1.0625rem] leading-snug">{settled ? <><b>readers.</b> The swarm settled in week {last}: nobody else is coming.</> : <><b>readers</b> in week {now}. One bee, one reader.</>}</p>
          {/* During the flight, the count changes several times a second: only the settled swarm is announced. */}
          <p role="status" className="sr-only">{settled && `${crowd(all)} readers. The swarm settled in week ${last}.`}</p>
        </div>
        <div className={join(TILE, "bg-(--card) lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">Your word of mouth</h2>
          <Dial className="mt-4" label="Readers who share" shown={`${share} out of 10`} value={share} min={0} max={10} onChange={(value) => { setShare(value); setWeek(0); }} />
          <Dial label="Friends each one wins over" shown={`${friends}`} value={friends} min={1} max={5} onChange={(value) => { setFriends(value); setWeek(0); }} />
          <Act onClick={() => release()} className="mt-3 min-h-13! w-full">Release the swarm</Act>
        </div>
        <div className={join(TILE, "flex flex-col justify-between bg-(--ink) text-(--paper) lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">Each newcomer brings</h2>
          <p className="my-4 font-(family-name:--display) text-[clamp(4rem,9vw,7rem)] leading-[0.85] font-(--title-weight) tracking-(--title-track) tabular-nums">{k.toFixed(1)}</p>
          <p className="min-h-12 leading-snug">{k < 1 ? "Less than one: each wave is smaller than the last." : k === 1 ? "Exactly one: the swarm holds, as long as there are people left to win over." : "More than one: each wave beats the last. Up to a point."}</p>
        </div>
        <div className={join(TILE, "bg-(--card) lg:col-span-8")}>
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-6 text-[1.25rem] font-bold">Week after week<span className="text-[1rem] font-normal">{now ? `Week ${now}: ${crowd(fresh)} more` : `At the start: ${START} readers`}</span></h2>
          <div aria-hidden className="mt-5 flex h-44 items-end gap-[3px] border-b-2 border-(--ink) sm:gap-1.5">
            {weeks.map((sum, i) => (
              <span key={i} style={{ height: `${(sum / (weeks[last] ?? sum)) * 100}%` }} className={join("flex min-w-0 flex-1 flex-col rounded-t-[4px] bg-(--line) transition-opacity duration-300 motion-reduce:transition-none", i > now && "opacity-0")}>
                <span style={{ height: `${((sum - (weeks[i - 1] ?? 0)) / sum) * 100}%` }} className="rounded-t-[4px] bg-(--ink)" />
              </span>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem]"><span className="flex items-center gap-2"><span className="size-3.5 rounded-[3px] bg-(--ink)" />New this week</span><span className="flex items-center gap-2"><span className="size-3.5 rounded-[3px] bg-(--line)" />Already here</span></p>
        </div>
        <div className={join(TILE, "bg-[#f7a81b] lg:col-span-4")}>
          <h2 className="text-[1.25rem] font-bold">What ends up stopping it</h2>
          <p className="mt-3 text-[1.0625rem] leading-relaxed">People, quite simply. In this example, {crowd(CROWD)} people could like your subject. The more of them you know, the less likely a friend is to be new: no newsletter grows forever, and we would rather show you.</p>
        </div>
      </div>
    </section>
  );
}

// --- The scouts --------------------------------------------------------------
const QUORUM = 30;
const SUBJECTS = ["March honey is here", "What the hives are saying", "We missed you"] as const;
interface Vote {
  open: readonly number[];
  sent: number;
}
/** A whole vote, send after send, up to the thirtieth open. Same seed, same vote. */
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
/** Thirty cells, filled from the bottom. */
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
        <Title>The scouts go first</Title>
        <Lead>When a swarm looks for a home, a few bees go out to visit, and the swarm follows once enough of them gather in the same place. Your subject line gets chosen the same way: three tries, and the first to reach thirty opens wins.</Lead>
      </div>
      <ul className="mt-12 grid gap-10 sm:grid-cols-3 lg:gap-16">
        {SUBJECTS.map((subject, i) => (
          <li key={subject}>
            <Comb full={vote.open[i] ?? 0} />
            <p className="mt-4 text-[1.1875rem] leading-snug font-bold">“{subject}”</p>
            <p className="mt-1 tabular-nums">Opens: {vote.open[i]} out of {vote.sent / 3} sends{i === best && <b>, chosen</b>}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
        <Act onClick={send} className="min-h-13! px-7!">Send the scouts again</Act>
        <p aria-live="polite" className="max-w-[34em] text-[1.0625rem]">{best < 0 ? "They’re visiting…" : `After ${vote.sent} test sends, the other ${(3000 - vote.sent).toLocaleString("en-US")} readers will get “${SUBJECTS[best]}”.`} <span className="text-(--soft)">The tastes of these sample readers are drawn at random every time you send.</span></p>
      </div>
    </Part>
  );
}

const price = (readers: number) => (readers <= 500 ? 0 : 4 + 3 * Math.ceil(readers / 1000));
const LINKS = [["The swarm", "#demo"], ["The scouts", "#eclaireuses"], ["The price", "#tarifs"], ["Questions", "#questions"]] as const;

export function EssaimPage() {
  const mark = <svg viewBox="-16 -9 28 18" aria-hidden className="w-9 shrink-0"><ellipse cx="0" cy="-5" rx="6.5" ry="2.8" transform="rotate(52 0 -5)" fill="#fff8df" stroke="#1f1503" strokeWidth=".6" /><path d={DROP} fill="#1f1503" /><path d={BANDS} fill="#ffb81f" /><circle cx="1.5" r="4" fill="#7a4d0c" /><circle cx="6" r="2.7" fill="#1f1503" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Essaim" mark={mark} links={LINKS} act={["Open my hive", "#debut"]} />
      <main>
        <Hive />
        <ProofNames say="Newsletters that pass from hand to hand" names={["Into the Wind", "The Monday Letter", "False Flat", "Salt and Pepper", "The Little Bike", "Low Tide"]} note="Six made-up newsletters. None of them had to buy ads, naturally." />
        <Scouts />
        <Spec
          title="In the hive, everyone has a job"
          lead="You can’t order up word of mouth. You can at least hold the door open for it."
          items={[
            { title: "One link per reader", text: "It’s short, it carries their first name, and you know who brought whom." },
            { title: "A thank-you that holds up", text: "Three friends, a bookmark; ten, a season of archives. You set the thresholds and the gifts." },
            { title: "Duplicates unmasked", text: "Ten sign-ups from the same machine count as one. Hornets stay outside." },
            { title: "A light newsletter", text: "Text, slimmed-down pictures, a version without color. It opens on a train, too." },
            { title: "Spring cleaning", text: "Addresses silent for a year get one last question, then we let them go." },
            { title: "A way out", text: "Your readers, who referred them and your archives all export to one file, at any hour." },
          ]}
        />
        <PlanMeter
          tone="card"
          title="The price follows the size of the swarm"
          lead="How many newsletters you send makes no difference. Write every day if you must."
          dial={{ label: "Registered readers", min: 0, max: 50000, step: 500, from: 3000, show: (v) => v.toLocaleString("en-US") }}
          price={(v) => (price(v) ? `€${price(v)}` : "€0")}
          lines={(v) => [
            ["Every month", price(v) ? "before tax" : "up to 500 readers"],
            ["That is, per reader per year", price(v) ? `€${((price(v) * 12) / v).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}` : "nothing"],
            ["Newsletters sent", "unlimited"],
            ["Referrals and scouts", "included"],
          ]}
          act="Open my hive"
          note="Imaginary pricing: free up to 500 readers, then €4 plus €3 per thousand or part of a thousand."
        />
        <FaqSplit
          title="Questions that keep buzzing around"
          items={[
            ["What if nobody shares?", "The swarm stays the size it is. It’s common, and nothing to be ashamed of: a newsletter can live very well with two hundred readers."],
            ["Is your calculation a promise?", "No, it’s simple arithmetic. It shows what your settings give, not what your readers will do. The real curve shows up in your hive, dips included."],
            ["Can people share without being tracked?", "Yes, by forwarding the newsletter as it is. We only count the links people choose to use."],
            ["Can I bring my list?", "Yes, if these people agreed to hear from you. We’ll ask where it comes from, and we’ll check."],
          ]}
        />
        <EndBand title="You already know your first sixty readers" lead="The next ones are their friends." act={["Open my hive", "#haut"]} second={["Release the swarm again", "#demo"]} />
      </main>
      <FootGiant name="Essaim" letter={0.76} links={LINKS} note="Essaim is imaginary, and so are its newsletters and its pricing. Growth is calculated week by week, and each bee follows its neighbors: nobody drew the swarm. Scout bees, though, are real." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/** A floating pill in the middle: the page passes underneath. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Main" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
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

/** One last sentence, one button. The banner carries the accent. */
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

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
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

/** A question, and its answer. */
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

/** The title on the left, the questions on the right, folded. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Mounts a 2D scene in `host`, which must be positioned. */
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** One sentence, then the names on a line. Each has its sign. */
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
