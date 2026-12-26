"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#f4b56a",
  card: "#ffe2b6",
  ink: "#16261b",
  soft: "#503b18",
  line: "#d3954a",
  tint: "#1f5c3a",
  onTint: "#fff3dc",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 22,
  press: 999,
  weight: 800,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const BARK = "#3a2214";
const DARK = "#1d120c";
/** The people sitting under the tree: a cloth, its trim, a skin tone, a headwrap. */
const FOLK = {
  bakary: { name: "Bakary", cloth: "#fff3dc", hem: "#c2412d", skin: "#4a2b1a", hat: "M54 31C52 10 88 10 86 31Z", felt: "#c2412d" },
  awa: { name: "Awa", cloth: "#1d4f9c", hem: "#ffd166", skin: "#5d3521", hat: "M52 36C42 8 62-2 78 6C100 4 96 28 88 36C80 22 62 22 52 36Z", felt: "#ffd166" },
  vous: { name: "You", cloth: "#f2c230", hem: "#1f5c3a", skin: "#a9714a", hat: "M54 33C50 12 90 12 86 33C80 25 60 25 54 33Z", felt: DARK },
  lucie: { name: "Lucie", cloth: "#d8345f", hem: "#fff3dc", skin: "#f0c19b", hat: "M53 40C48 20 60 14 64 14A8 8 0 1176 14C80 14 92 20 87 40C84 27 76 25 70 25S56 27 53 40Z", felt: "#a8481f" },
  mamadou: { name: "Mamadou", cloth: "#1f8a7a", hem: "#fff3dc", skin: "#3c2215", hat: "M54 33C50 12 90 12 86 33C80 25 60 25 54 33Z", felt: DARK },
  ines: { name: "Inès", cloth: "#6b3fa0", hem: "#f4b56a", skin: "#c98d62", hat: "M50 62C46 30 48 12 70 12S94 30 90 62L84 60C88 40 82 27 70 25C58 27 52 40 56 60Z", felt: DARK },
} as const;
type Who = keyof typeof FOLK;
interface Word {
  who: Who;
  text: string;
}
interface Talk extends Word {
  at: string;
  likes: number;
  more: readonly Word[];
  mine?: boolean;
}
/** A branch is a channel: its old messages, today's and the latest ones, the ones you read. */
interface Bough {
  name: string;
  old: number;
  today: number;
  talks: readonly Talk[];
}
const said = (who: Who, at: string, text: string, likes = 0, ...more: readonly (readonly [Who, string])[]): Talk => ({ who, at, text, likes, more: more.map(([by, words]) => ({ who: by, text: words })) });
const START: readonly Bough[] = [
  { name: "tour", old: 121, today: 2, talks: [said("mamadou", "8:05\u00a0am", "We leave Tuesday at six in the morning. The truck waits for nobody, and neither do I.", 3), said("ines", "8:40\u00a0am", "In Dijon, the stage slopes. I’m bringing wedges.", 1, ["mamadou", "Which way?"], ["ines", "Toward the audience."])] },
  { name: "kitchen", old: 158, today: 3, talks: [said("ines", "12:02\u00a0pm", "There’s mafé left for four.", 5), said("bakary", "12:09\u00a0pm", "For three.", 4)] },
  { name: "scenery", old: 204, today: 4, talks: [said("bakary", "9:12\u00a0am", "The baobab from the set won’t fit through the theater door.", 3, ["lucie", "By how much?"], ["bakary", "By a hand. Mine."]), said("lucie", "9:20\u00a0am", "We cut it in two, and the moon hides the seam.", 1), said("awa", "9:31\u00a0am", "The moon is taken. It’s already hiding the radiator.", 2)] },
  { name: "costumes", old: 96, today: 0, talks: [said("awa", "Yesterday", "The wings are dry. We can fly.", 3)] },
  { name: "notices", old: 74, today: 0, talks: [said("mamadou", "In November", "The dressing room key has moved to another hook. The left one, now.")] },
];
const leavesOf = (one: Bough) => one.old + one.talks.reduce((sum, talk) => sum + 1 + talk.more.length, 0);
const fruitsOf = (one: Bough) => one.talks.reduce((sum, talk) => sum + talk.likes, 0);
/** Without a word all day, a branch is dry; each message gives it back some of its green. */
const freshOf = (one: Bough) => 1 - 0.55 ** one.today;

/** Seeded randomness: the tree grows the same way on every visit. */
const dice = (n: number) => {
  const s = Math.sin(n * 91.7 + 3.1) * 47453.5;
  return s - Math.floor(s);
};
const blend = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + ((b[i] ?? 0) - v) * t);
const paint = (rgb: readonly number[]) => `rgb(${rgb.map(Math.round).join(" ")})`;
type Pen = CanvasRenderingContext2D;
interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
function oval(c: Pen, x: number, y: number, rx: number, ry: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
/** A leaf, with one half turned toward the light. */
function leaf(c: Pen, x: number, y: number, long: number, turn: number, ink: string, sheen = 0.15) {
  const [dx, dy] = [Math.cos(turn) * long, Math.sin(turn) * long];
  for (const side of [1, -1]) {
    c.fillStyle = side > 0 ? ink : `rgb(255 250 205 / ${sheen})`;
    c.beginPath();
    c.moveTo(x - dx, y - dy);
    c.quadraticCurveTo(x + dy * 0.72, y - dx * 0.72, x + dx, y + dy);
    if (side > 0) c.quadraticCurveTo(x - dy * 0.72, y + dx * 0.72, x - dx, y - dy);
    c.fill();
  }
}
/** What doesn't move: the shade, the roots, the trunk, the main limbs, the dome. Drawn once per size. */
function rooted(c: Pen, w: number, h: number, u: number, roof: Spot, bole: Spot, tags: readonly Spot[]) {
  const [top, low, half, down] = [bole.y - bole.h / 2, bole.y + bole.h / 2, bole.w / 2, roof.y + roof.h / 2 + 18 * u];
  const wide = Math.max(w * 0.47, half * 1.5);
  c.fillStyle = LOOK.paper;
  c.fillRect(0, 0, w, h);
  oval(c, bole.x, low - 4 * u, wide, 84 * u, "#dd9440");
  for (let i = 0; i < 70; i++) {
    const [turn, far] = [dice(i) * 6.28, Math.sqrt(dice(i + 70)) * 0.94];
    oval(c, bole.x + Math.cos(turn) * wide * far, low + Math.sin(turn) * 78 * u * far, (7 + dice(i + 140) * 15) * u, (2.5 + dice(i + 210) * 3) * u, "#f0ac5c");
  }
  c.fillStyle = BARK;
  for (const side of [-1, 1]) {
    const out = (o: number) => bole.x + side * (half + o * u);
    c.beginPath();
    c.moveTo(bole.x - side, down - 20 * u);
    c.lineTo(out(90), down - 20 * u);
    c.bezierCurveTo(out(-40), top + 40 * u, out(34), low - 230 * u, out(4), low - 76 * u);
    c.bezierCurveTo(out(12), low - 30 * u, out(130), low - 26 * u, out(250), low + 12 * u);
    c.quadraticCurveTo(out(96), low + 2 * u, out(56), low + 36 * u);
    c.quadraticCurveTo(out(-10), low - 8 * u, out(-96), low + 26 * u);
    c.quadraticCurveTo(out(-150), low - 2 * u, bole.x - side, low + 20 * u);
    c.fill();
  }
  for (let i = 0; i < 40; i++) {
    const x = bole.x + (dice(i + 20) - 0.5) * (bole.w - 40 * u);
    c.strokeStyle = i % 2 ? "rgb(255 190 120 / 0.07)" : "rgb(20 8 2 / 0.3)";
    c.lineWidth = (1 + dice(i + 60) * 4) * u;
    c.beginPath();
    for (let k = 0; k < 10; k++) c.lineTo(x + Math.sin(k * 0.9 + i) * 9 * u, top - 50 * u + (k / 9) * (bole.h + 40 * u));
    c.stroke();
  }
  // Each channel is tied to the trunk by its own branch, which gets thinner and thinner.
  c.strokeStyle = BARK;
  c.lineCap = "round";
  tags.forEach((tag, i) => {
    const [x0, y0] = [bole.x + ((i + 0.5) / tags.length - 0.5) * bole.w * 0.86, top + 4 * u];
    for (let k = 0; k < 26; k++) {
      c.lineWidth = (62 - k * 2) * u;
      c.beginPath();
      for (const t of [k / 26, (k + 1) / 26]) {
        const [n, dx] = [1 - t, tag.x - x0];
        c.lineTo(x0 + dx * (0.24 * n * n * t + 1.5 * n * t * t + t ** 3), n ** 3 * y0 + 3 * n * n * t * (y0 - 62 * u) + 3 * n * t * t * (tag.y + 34 * u) + t ** 3 * tag.y);
      }
      c.stroke();
    }
  });
  // The dome runs off the screen. The title is written inside it: there, its leaves stay dark.
  const up = -70 * u;
  const [cy, ry, rx] = [(up + down) / 2, (down - up) / 2, Math.max(w * 0.49, roof.w * 0.66)];
  const round = (turn: number, far: number) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return [w / 2 + rx * far * Math.sign(cos) * Math.abs(cos) ** 0.74, cy + ry * far * Math.sign(sin) * Math.abs(sin) ** 0.74] as const;
  };
  c.fillStyle = "#184a2d";
  c.beginPath();
  for (let i = 0; i <= 90; i++) c.lineTo(...round((i / 90) * 6.2832, 0.985));
  c.fill();
  const many = Math.min(3200, (rx * ry * 3) / (190 * u * u));
  for (let i = 0; i < many; i++) {
    const far = i < many * 0.72 ? Math.sqrt(dice(i)) * 0.96 : 0.9 + dice(i) * 0.16;
    const turn = dice(i + 5000) * 6.2832;
    const inks = far > 0.88 ? ["#22633e", "#2f7a49", "#3f8f55", "#266a42"] : ["#154028", "#1a4e30", "#1e5837", "#1b5233"];
    leaf(c, ...round(turn, far), (9 + dice(i + 900) * 8) * u, turn + (dice(i + 1800) - 0.5) * 2.4, inks[Math.floor(dice(i + 2700) * 4)] ?? BARK, far > 0.88 ? 0.15 : 0.035);
  }
}

interface Sap {
  leaves: number;
  fresh: number;
  fruits: number;
}
type Box = RefObject<HTMLElement | null>;
/** The tree. It follows the words placed on the page: the title is in its dome, each label holds a bunch of leaves. */
function Tree({ goal, flightsRef, roof, bole, tags }: { goal: readonly Sap[]; flightsRef: RefObject<{ to: number; at?: number }[]>; roof: Box; bole: Box; tags: Box }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<Sap[]>([]);
  const back = useRef<{ key: string; sheet: HTMLCanvasElement } | null>(null);
  useDrawing(host, (c, { width: w, height: h, dpr: u, time, delta, still }) => {
    const home = host.current?.getBoundingClientRect();
    if (!home || !roof.current || !bole.current || !tags.current) return false;
    const spot = (el: Element): Spot => {
      const box = el.getBoundingClientRect();
      return { x: (box.left - home.left + box.width / 2) * u, y: (box.top - home.top + box.height / 2) * u, w: box.width * u, h: box.height * u };
    };
    const [dome, trunk, spots] = [spot(roof.current), spot(bole.current), [...tags.current.children].map(spot)];
    const key = [w, h, ...[dome, trunk, ...spots].map(({ x, y }) => Math.round(x + y))].join();
    if (back.current?.key !== key) {
      const sheet = back.current?.sheet ?? document.createElement("canvas");
      [sheet.width, sheet.height] = [w, h];
      const pen = sheet.getContext("2d");
      if (pen) rooted(pen, w, h, u, dome, trunk, spots);
      back.current = { key, sheet };
    }
    c.drawImage(back.current.sheet, 0, 0);
    const ease = still ? 1 : 1 - Math.exp(-delta * 2.6);
    const small = w / u < 700 ? 0.6 : 1;
    const step = 8.4 * u * small;
    for (const flight of flightsRef.current) flight.at ??= time;
    // With reduced motion, a leaf arrives without flying.
    flightsRef.current = still ? [] : flightsRef.current.filter(({ at = time }) => time - at < 1.5);
    spots.forEach((tag, i) => {
      const want = goal[i] ?? { leaves: 0, fresh: 0, fruits: 0 };
      const own = (now.current[i] ??= { ...want });
      own.leaves += (want.leaves - flightsRef.current.filter(({ to }) => to === i).length - own.leaves) * ease;
      own.fresh += (want.fresh - own.fresh) * ease;
      own.fruits += (want.fruits - own.fruits) * ease;
      const inks = [0, 0.25, 0.5, 0.75, 1].map((t) => paint(blend(blend([112, 58, 16], [214, 142, 44], t), blend([24, 84, 48], [150, 196, 92], t), own.fresh)));
      const many = Math.ceil(own.leaves - 0.02);
      const span = step * Math.sqrt(many);
      const [bx, by] = [Math.sin(time * 0.6 + i * 1.9) * 5 * u, Math.sin(time * 0.9 + i) * 2 * u];
      // The fruit hangs below the foliage, at the end of a stalk, like a baobab's.
      for (let k = 0; k < Math.ceil(own.fruits - 0.02); k++) {
        const size = Math.min(1, own.fruits - k);
        const side = ((k * 0.618 + 0.21 * i) % 1) * 2 - 1;
        const [x, y, sway] = [tag.x + bx + side * span * 1.02, tag.y + span * 0.55 * Math.sqrt(1 - side * side), Math.sin(time * 1.3 + k * 2.1) * 0.1];
        const long = (20 + dice(k + i * 31) * 22) * u * small * size;
        const over = Math.abs(x - trunk.x) < trunk.w / 2 ? trunk.y - trunk.h / 2 : h;
        const [ex, ey] = [x + Math.sin(sway) * long, Math.min(over, y + Math.cos(sway) * long)];
        c.strokeStyle = BARK;
        c.lineWidth = 1.6 * u;
        c.beginPath();
        c.moveTo(x, y - 20 * u);
        c.lineTo(ex, ey);
        c.stroke();
        oval(c, ex, ey + 9 * u * size, 7.5 * u * size, 11.5 * u * size, "#b3262f");
        oval(c, ex - 2.4 * u * size, ey + 6 * u * size, 2 * u * size, 4 * u * size, "#ec7f6f");
      }
      for (let k = many - 1; k >= 0; k--) {
        const [turn, far] = [k * 2.39996, step * Math.sqrt(k + 0.5)];
        const [cos, sin, loose] = [Math.cos(turn), Math.sin(turn), (far / span) * (0.4 + dice(k) * 0.6)];
        const light = 2 - sin * 1.5 * (far / span) - cos * 0.5 + (dice(k + i * 400) - 0.5) * 2.6;
        leaf(c, tag.x + cos * far * 1.24 + bx * loose, tag.y + sin * far * 0.7 + by * loose, (9 + dice(k + 77) * 5) * u * small ** 0.6 * Math.min(1, Math.max(0, own.leaves - k)), Math.atan2(sin * 0.7 + 0.4, cos) + (dice(k + 9) - 0.5) * 1.5 + Math.sin(time * 1.5 + k) * 0.07, inks[Math.max(0, Math.min(4, Math.round(light)))] ?? BARK);
      }
    });
    // A sent message climbs from the foot of the trunk to its branch.
    for (const { to, at = time } of flightsRef.current) {
      const [tag, p] = [spots[to] ?? dome, Math.min(1, (time - at) / 1.5)];
      const t = p * p * (3 - 2 * p);
      const n = 1 - t;
      leaf(c, (n * n + 2 * n * t) * trunk.x + t * t * tag.x + Math.sin(p * 14) * 14 * u * n, n * n * (trunk.y + trunk.h / 2 - 40 * u) + 2 * n * t * (trunk.y - trunk.h / 2 - 60 * u) + t * t * tag.y, (28 - 12 * t) * u, p * 9, "#c4e87e");
    }
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(#184a2d_0_0),linear-gradient(#3a2214_0_0)] bg-size-[100%_22rem,min(100%,37rem)_70%] bg-position-[top,bottom] bg-no-repeat" />;
}

const ROBE = "M8 142C2 118 34 104 70 104S138 118 132 142C120 151 20 151 8 142Z";
/** Someone sitting in the shade. The hand goes up when the person has just spoken. */
const Sitter = ({ who, up, className }: { who: Who; up?: boolean; className?: string }) => {
  const { cloth, hem, skin, hat, felt } = FOLK[who];
  return (
    <svg viewBox="0 -8 140 158" aria-hidden className={join("overflow-visible", className)}>
      <path d={ROBE} fill={cloth} />
      <path d={ROBE} fill="#000" opacity="0.16" />
      <path d="M24 137C44 122 96 122 116 137" fill="none" stroke={hem} strokeWidth="5" />
      <path d="M62 72V48H78V72Z" fill={skin} />
      <path d="M38 118C32 86 38 62 70 60S108 86 102 118C90 127 50 127 38 118Z" fill={cloth} />
      <path d="M44 70C20 80 20 110 46 124L58 116C48 106 48 96 56 86Z" fill={cloth} />
      <path d="M58 61C62 72 78 72 82 61L76 60H64Z" fill={hem} />
      <circle cx="58" cy="119" r="7" fill={skin} />
      <g className="origin-[92px_74px] transition-[rotate] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none" style={{ rotate: up ? "-158deg" : "0deg" }}>
        <path d="M96 70C120 80 120 110 94 124L82 116C92 106 92 96 84 86Z" fill={cloth} />
        <circle cx="82" cy="119" r="7" fill={skin} />
      </g>
      <ellipse cx="70" cy="35" rx="15.5" ry="18.5" fill={skin} />
      <path d={hat} fill={felt} />
    </svg>
  );
};

/** The hero is the demo: a title in the leaves, a conversation in the trunk. */
function Shade() {
  const host = useRef<HTMLDivElement>(null);
  const roof = useRef<HTMLDivElement>(null);
  const bole = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const flights = useRef<{ to: number; at?: number }[]>([]);
  const [boughs, setBoughs] = useState(START);
  const [open, setOpen] = useState(2);
  const [thread, setThread] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const here = boughs[open] ?? { name: "", old: 0, today: 0, talks: [] };
  const last = here.talks[thread ?? here.talks.length - 1];
  const loud = (thread === null ? undefined : last?.more.at(-1)?.who) ?? last?.who;
  const change = (next: (one: Bough) => Bough) => setBoughs((all) => all.map((one, i) => (i === open ? next(one) : one)));
  const touch = (at: number, next: (talk: Talk) => Talk) => change((one) => ({ ...one, talks: one.talks.map((talk, k) => (k === at ? next(talk) : talk)) }));
  const like = (at: number) => touch(at, (talk) => ({ ...talk, mine: !talk.mine, likes: talk.likes + (talk.mine ? -1 : 1) }));
  const visit = (at: number) => {
    setOpen(at);
    setThread(null);
  };
  /** The bottom of a message, replies included, never stays hidden below the edge of the list. */
  const reveal = (at: number) => requestAnimationFrame(() => {
    const [box, talk] = [list.current, list.current?.children[at]];
    if (box && talk) box.scrollBy({ top: Math.max(0, talk.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom) });
  });
  const say = (text: string) => {
    if (!text.trim()) return;
    if (thread === null) change((one) => ({ ...one, talks: [...one.talks, said("vous", "Just now", text.trim())] }));
    else touch(thread, (talk) => ({ ...talk, more: [...talk.more, { who: "vous", text: text.trim() }] }));
    change((one) => ({ ...one, today: one.today + 1 }));
    setDraft("");
    flights.current = [...flights.current, { to: open }];
    reveal(thread ?? here.talks.length);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    say(draft);
  };
  useTour(host, [
    [1500, () => like(0)],
    [1300, () => setThread(0)],
    [1500, () => setDraft("Should we saw the door?")],
    [1100, () => say("Should we saw the door?")],
    [2600, () => visit(4)],
    [1700, () => setDraft("Opening night is Tuesday. Come, all of you.")],
    [1100, () => say("Opening night is Tuesday. Come, all of you.")],
    [2000, () => say("Even the ones who don’t know their lines.")],
  ], 0.3);
  const seat = (who: Who) => <Sitter key={who} who={who} up={who === loud} className="w-[min(31vw,8.75rem)]" />;
  const small = join(RING, "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2 text-[0.9375rem] tabular-nums hover:text-(--ink)");
  return (
    <section data-part="hero" className="relative isolate -mt-17 overflow-hidden pt-17">
      <Tree goal={boughs.map((one) => ({ leaves: leavesOf(one), fresh: freshOf(one), fruits: fruitsOf(one) }))} flightsRef={flights} roof={roof} bole={bole} tags={tags} />
      <div ref={roof} className="mx-auto max-w-5xl px-6 pt-7 text-center text-[#fff3dc]">
        <h1 className="text-[clamp(2.75rem,5.9vw,5.5rem)] leading-[0.96] font-(--title-weight) tracking-[-0.055em]">Have a seat, let’s talk</h1>
        <Lead className="mx-auto mt-4 max-w-[34em]! text-[#f3e6c4]!">One branch per topic, one leaf per message, one fruit per reaction. Where the team talks, the tree turns green. Where it goes quiet, it turns yellow.</Lead>
        <p className="mt-5"><Go href="#debut" className="bg-[#fff3dc]! text-(--tint)! hover:bg-[#ffd98f]!">Plant a tree</Go></p>
      </div>
      <div ref={host} data-part="demo" id="demo" className="scroll-mt-20 px-3 pb-14 sm:px-8">
        <div ref={tags} role="group" aria-label="The branches" className="mx-auto flex max-w-[82rem] flex-wrap items-center justify-center gap-x-4 gap-y-9 pt-11 pb-16 lg:justify-between lg:gap-4 lg:px-10 lg:pt-8 lg:pb-18">
          {boughs.map((one, i) => (
            <button key={one.name} type="button" aria-pressed={i === open} onClick={() => visit(i)} className={join(RING, "min-h-11 cursor-pointer rounded-full px-4 text-[1rem] font-semibold shadow-[0_6px_16px_-6px_rgb(22_38_27/0.8)] transition-colors duration-150", ["lg:-translate-y-6", "lg:translate-y-6", "lg:translate-y-4", "lg:translate-y-6", "lg:-translate-y-6"][i], i === open ? "bg-(--ink) text-[#fff3dc]" : "bg-[#fff3dc] text-(--ink) hover:bg-[#ffd98f]")}>{one.name}</button>
          ))}
        </div>
        <div className="mx-auto grid max-w-[84rem] grid-cols-2 items-end lg:grid-cols-[1fr_37rem_1fr]">
          <div className="flex justify-end lg:-me-9 lg:mb-1 [&>*+*]:-ms-6">{(["bakary", "awa", "vous"] as const).map(seat)}</div>
          <div ref={bole} style={{ "--ink": "#ffeccd", "--soft": "#e0bf93", "--line": "#76533a" } as object} className="order-first col-span-2 flex h-[25.5rem] flex-col px-4 pt-6 pb-6 text-(--ink) sm:px-10 lg:order-none lg:col-span-1">
            <p aria-live="polite" className="flex items-baseline justify-between gap-4 border-b border-(--line) pb-2.5"><b className="text-[1.25rem] font-bold">{here.name}</b><span className="text-[0.9375rem] text-(--soft) tabular-nums">{leavesOf(here)} leaves, {fruitsOf(here)} {fruitsOf(here) > 1 ? "fruits" : "fruit"}</span></p>
            <ul ref={list} tabIndex={0} aria-label={`Messages in ${here.name}`} className={join(RING, "min-h-0 flex-1 overflow-y-auto scroll-smooth pe-2 motion-reduce:scroll-auto [scrollbar-color:#76533a_transparent] [scrollbar-width:thin]")}>
              {here.talks.map((talk, i) => (
                <li key={i} className="pt-1.5 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
                  <div className="-mb-1.5 flex items-center justify-between">
                    <p className="text-[0.9375rem]"><b className="font-bold">{FOLK[talk.who].name}</b> <span className="text-(--soft)">{talk.at}</span></p>
                    <div className="flex">
                      <button type="button" aria-expanded={thread === i} onClick={() => { setThread(thread === i ? null : i); reveal(i); }} className={join(small, "text-(--soft)")}>{talk.more.length ? `${talk.more.length} ${talk.more.length > 1 ? "replies" : "reply"}` : "Reply"}</button>
                      <button type="button" aria-pressed={talk.mine ?? false} aria-label={`A fruit for ${FOLK[talk.who].name}, ${talk.likes} so far`} onClick={() => like(i)} className={join(small, talk.mine ? "font-bold" : "text-(--soft)")}>
                        <svg viewBox="0 0 16 22" aria-hidden className={join("h-4.5 stroke-[1.6]", talk.mine ? "fill-[#e5484d] stroke-[#e5484d]" : "fill-none stroke-current")}><path d="M8 0V7" /><ellipse cx="8" cy="14" rx="5" ry="7" /></svg>
                        {talk.likes}
                      </button>
                    </div>
                  </div>
                  <p className="text-[1.125rem] leading-snug">{talk.text}</p>
                  {thread === i && <ul className="mt-2 mb-1 grid gap-1.5 rounded-es-[14px] border-s-2 border-b-2 border-[#5c9a56] ps-4 pb-2.5">{talk.more.map((word, k) => <li key={k} className="leading-snug transition-opacity duration-300 starting:opacity-0"><b className="font-bold">{FOLK[word.who].name}</b> {word.text}</li>)}</ul>}
                </li>
              ))}
            </ul>
            <form onSubmit={submit} className="mt-3 flex gap-2">
              <input value={draft} onChange={(e) => setDraft(e.currentTarget.value)} aria-label="Your message" placeholder={thread === null ? `Say something in ${here.name}` : `Reply to ${last ? FOLK[last.who].name : ""}`} className={join(RING, "h-11 min-w-0 flex-1 rounded-full bg-[#fff3dc] px-4 text-[1rem] text-[#16261b] placeholder:text-[#6b5231]")} />
              <button type="submit" className={join(RING, "min-h-11 cursor-pointer rounded-full bg-[#a5d06c] px-5 text-[0.9375rem] font-bold text-[#16261b] hover:bg-[#c4e87e]")}>Say it</button>
            </form>
          </div>
          <div className="flex lg:-ms-9 lg:mb-1 [&>*+*]:-ms-6">{(["lucie", "mamadou", "ines"] as const).map(seat)}</div>
        </div>
      </div>
    </section>
  );
}

const TERMS = [[1, "one month"], [3, "three months"], [6, "six months"], [12, "one year"], [24, "two years"], [99, "forever"]] as const;
const ridge = (x: number) => 92 + Math.sin(x / 150) * 30 - x * 0.03;
/** One hundred and twenty messages, from zero to thirty-six months old. One in fifteen bears a fruit: those never fall. */
const OLD = Array.from({ length: 120 }, (_, i) => {
  const x = 24 + dice(i + 300) * 850;
  return { up: [x, ridge(x) + (dice(i + 420) - 0.42) * 104, 40 + dice(i + 540) * 100], down: [x + (dice(i + 900) - 0.5) * 90, 322 + dice(i + 780) * 26, 300 + dice(i + 540) * 100], age: 36 * dice(i + 660) ** 1.6, kept: i % 15 === 4 };
});
function Autumn() {
  const [term, setTerm] = useState(4);
  const [months, name] = TERMS[term] ?? TERMS[4];
  const gone = OLD.filter((one) => !one.kept && one.age > months);
  return (
    <Part name="extra" tone="card" className="overflow-hidden">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>Fall is part of the plan</Title>
          <Lead className="mt-5">A tree that keeps everything snaps under the snow. Choose how long messages live; the rest fall, and then they’re nowhere.</Lead>
        </div>
        <div>
          <Dial label="Keep messages" shown={name} value={term} min={0} max={5} onChange={setTerm} />
          <p aria-live="polite" className="tabular-nums">{gone.length ? `${OLD.length - gone.length} leaves are holding on, ${gone.length} have fallen. The ones bearing fruit stay.` : "Everything stays. Have a stake ready."}</p>
        </div>
      </div>
      <svg viewBox="0 0 900 356" aria-hidden className="mt-6 block h-auto w-full overflow-visible">
        <path d={`M-60 ${ridge(-60)}${Array.from({ length: 48 }, (_, i) => `L${i * 20 - 40} ${ridge(i * 20 - 40)}`).join("")}`} fill="none" stroke={BARK} strokeWidth="13" strokeLinecap="round" />
        {[150, 330, 540, 700].map((x, i) => <path key={x} d={`M${x} ${ridge(x)}q40 ${i % 2 ? 34 : -40} 110 ${i % 2 ? 40 : -52}`} fill="none" stroke={BARK} strokeWidth="6" strokeLinecap="round" />)}
        <path d="M-60 350H960" stroke="var(--line)" strokeWidth="2" />
        {OLD.map((one, i) => {
          const falls = gone.includes(one);
          const [x, y, turn] = falls ? one.down : one.up;
          return (
            <g key={i} className="transition-transform ease-[cubic-bezier(0.45,0.05,0.6,1)] motion-reduce:transition-none" style={{ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`, transitionDuration: `${900 + dice(i) * 900}ms`, transitionDelay: `${dice(i + 50) * 500}ms` }}>
              <path d="M-15 0Q0 -11 15 0Q0 11 -15 0Z" fill={paint(blend([58, 134, 70], [190, 116, 34], falls ? 1 : Math.min(1, one.age / 40)))} />
              {one.kept && <ellipse cx="17" cy="0" rx="8" ry="5.5" fill="#b3262f" />}
            </g>
          );
        })}
      </svg>
    </Part>
  );
}

export function PalabrePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M10.3 11h3.4l.8 8 3 2.5H6.5l3-2.5z" fill={BARK} /><path d="M2 11.5C1 6 6 2 12 2s11 4 10 9.5c-.6 2.4-4 2.6-5.3.8-1.3 2-3.5 2-4.7.2-1.2 1.8-3.4 1.8-4.7-.2C6 14.1 2.6 13.9 2 11.5z" fill={LOOK.tint} /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Palabre" mark={mark} links={[["The tree", "#demo"], ["The trunk", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Plant a tree", "#debut"]} />
      <main>
        <Shade />
        <Autumn />
        <Columns
          title="Silence is a feature too"
          items={[
            { title: "Naps are respected", text: "Everyone sets their own shade. A message written during yours waits at the foot of the tree, without ringing." },
            { title: "You can find who said it", text: "A scrap of a sentence is enough, with or without its accents. Palabre gives you back the message, its branch and what people answered." },
            { title: "You can speak out loud", text: "Hold the space bar and talk. The message arrives both spoken and written, and whoever opens it chooses." },
            { title: "A branch can be cut", text: "Project finished? Cut. The branch goes into the shed in one piece, and the tree breathes." },
            { title: "Files stay on the ground", text: "Plans, invoices and photos lie at the foot of the branch where they are discussed, always in their latest version." },
            { title: "Nobody counts your words", text: "No scores, no ranking of the talkers. The tree shows topics, never people." },
          ]}
        />
        <ProofStories
          tone="tint"
          title="Three village squares"
          stories={[
            { who: "Two Shores Brass Band", before: "Thirty-two musicians, five group chats and nobody in the right place on Saturday.", after: "One branch per concert. We cut it on Sunday night, with a small pang." },
            { who: "Kalo Woodworks", before: "The plans came by email, the corrections by phone, the mistakes by truck.", after: "The plan and its correction are in the same thread. The truck leaves once." },
            { who: "Old Washhouse Clinic", before: "The night handover lived in a notebook, which had its moods.", after: "Ten lines at the end of the “night” branch, read before anyone takes off their coat." },
          ]}
          note="Sample stories: these companies do not exist."
        />
        <PlanLines
          title="The price of shade"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Sapling", text: "Ten people, as many branches as it takes, one year of leaves.", prices: ["€0", "€0"] },
            { name: "Tree", text: "The whole team, messages kept for as long as you say, guests included.", prices: ["€5 per person", "€50 per person"] },
            { name: "Grove", text: "Several trees that talk to each other, company single sign-on, an access log.", prices: ["€9 per person", "€90 per person"] },
          ]}
          act="Plant a tree"
          note="Someone who neither said nor read anything all month doesn’t count."
        />
        <FaqTalk
          tone="card"
          title="We’re listening"
          items={[
            ["What if everyone talks at once?", "The branch turns green, you see it from afar, and you stop by when you like. Nothing rings unless your name is said."],
            ["Can we invite someone from outside?", "Yes, to a single branch. They see neither the rest of the tree nor who is in it. When they leave, their messages stay."],
            ["Where do messages go?", "To the European Union, encrypted. A fallen leaf leaves our machines within the day, and our backups within thirty days."],
            ["What about our old conversations?", "We graft them on. An export from your current messenger is enough, with its threads and its files."],
          ]}
        />
        <EndBand title="There’s still room in the shade" lead="A name, a first branch, and silence falls on its own. Not for long." act={["Plant a tree", "#haut"]} second={["See the tree again", "#demo"]} art={<div aria-hidden className="mt-12 -mb-(--air) flex justify-center lg:absolute lg:end-0 lg:bottom-0 lg:mt-0 [&>*+*]:-ms-8">{(["mamadou", "lucie", "awa", "bakary"] as const).map((who, i) => <Sitter key={who} who={who} up={i === 1} className="w-[min(28vw,10rem)]" />)}</div>} />
      </main>
      <FootColumns name="Palabre" mark={mark} line="One branch per topic, one leaf per message." links={[["The tree", "#demo"], ["The trunk", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Palabre, its theater company, its customers and its prices are imaginary. The palaver tree is real: in many West African villages, people gather in the shade of a large tree to talk things over and decide." />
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
const kitBlend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => kitBlend(ink, part, paper)).find((shade) => contrast(shade, kitBlend(ink, SURFACE, paper)) >= 4.5) ?? ink;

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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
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

/** The name, the links, the note: three columns. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      </div>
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

/** You pick the question, the answer arrives as in a conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
          </li>
        ))}
      </ul>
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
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

/** Three stories, side by side: a name, what was stuck, what changed. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
