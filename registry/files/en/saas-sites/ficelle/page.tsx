"use client";

import "@fontsource-variable/public-sans/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fdf4ec",
  ink: "#24150a",
  soft: "#6d5645",
  line: "#efdccb",
  tint: "#b94a06",
  onTint: "#ffffff",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  round: 18,
  press: 999,
  weight: 800,
  track: -0.045,
  lead: 1,
  size: 3.75,
  wide: 82,
};

// --- The QR code, written by hand: byte mode, M correction, versions 1 to 10 ------
/** For each version: repair bytes per block, short blocks, bytes in a short block, long blocks (one byte more). */
const RATIONS = [[10, 1, 16, 0], [16, 1, 28, 0], [26, 1, 44, 0], [18, 2, 32, 0], [24, 2, 43, 0], [16, 4, 27, 0], [18, 4, 31, 0], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]] as const;
/** The 256-element field where the repair happens: its powers, and their logarithm. */
const [POWER, LOG] = (() => {
  const [power, log] = [new Array<number>(255).fill(0), new Array<number>(256).fill(0)];
  for (let i = 0, x = 1; i < 255; i++) {
    power[i] = x;
    log[x] = i;
    x = x & 128 ? (x << 1) ^ 0x11d : x << 1;
  }
  return [power, log];
})();
const times = (a: number, b: number) => (a && b ? (POWER[((LOG[a] ?? 0) + (LOG[b] ?? 0)) % 255] ?? 0) : 0);
/** Reed-Solomon: the remainder of a polynomial division. It is enough to rebuild damaged cells. */
function mend(data: readonly number[], many: number) {
  let divisor = [1];
  for (let i = 0; i < many; i++) divisor = [...divisor, 0].map((one, at) => one ^ times(divisor[at - 1] ?? 0, POWER[i] ?? 0));
  const rest = [...data, ...new Array<number>(many).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i] ?? 0;
    divisor.forEach((one, at) => (rest[i + at] = (rest[i + at] ?? 0) ^ times(one, lead)));
  }
  return rest.slice(data.length);
}
const MASKS: readonly ((y: number, x: number) => boolean)[] = [
  (y, x) => (y + x) % 2 === 0,
  (y) => y % 2 === 0,
  (_, x) => x % 3 === 0,
  (y, x) => (y + x) % 3 === 0,
  (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (y, x) => ((y * x) % 2) + ((y * x) % 3) === 0,
  (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2 === 0,
  (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2 === 0,
];
/** A code's strain, counted the way the standard wants it: long runs, big blocks, false markers, imbalance. */
function strain(cells: readonly (readonly number[])[]) {
  const size = cells.length;
  let score = 0;
  let dark = 0;
  for (const way of [0, 1]) {
    for (let a = 0; a < size; a++) {
      const line = Array.from({ length: size }, (_, b) => (way ? cells[b]?.[a] : cells[a]?.[b]) ?? 0).join("");
      for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
      for (let b = 0; b + 11 <= size; b++) if (line.startsWith("10111010000", b) || line.startsWith("00001011101", b)) score += 40;
      if (!way) dark += line.split("1").length - 1;
    }
  }
  for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) { const one = cells[y]?.[x]; if (one === cells[y - 1]?.[x] && one === cells[y]?.[x - 1] && one === cells[y - 1]?.[x - 1]) score += 3; }
  return score + Math.floor(Math.abs((dark / size / size) * 20 - 10)) * 10;
}
/** The remainder of a binary division: the check bits of the service cells. */
const key = (value: number, bits: number, divisor: number) => {
  let rest = value << bits;
  for (let at = 31 - Math.clz32(rest); at >= bits; at--) if ((rest >> at) & 1) rest ^= divisor << (at - bits);
  return (value << bits) | rest;
};
interface Code {
  version: number;
  size: number;
  /** The eight masks: the same message, drawn eight times. */
  drafts: readonly { cells: readonly (readonly number[])[]; score: number }[];
  best: number;
  /** Repair bytes per block, and the cell of each bit, in order. */
  fix: number;
  route: readonly (readonly [number, number])[];
}
function encode(text: string): Code {
  const bytes = [...new TextEncoder().encode(text)].slice(0, 213);
  const room = ([, short, each, long]: readonly [number, number, number, number]) => short * each + long * (each + 1);
  const index = Math.max(0, RATIONS.findIndex((ration, i) => room(ration) * 8 >= 4 + (i > 8 ? 16 : 8) + bytes.length * 8));
  const version = index + 1;
  const size = 17 + version * 4;
  const ration = RATIONS[index] ?? RATIONS[0];
  const [fix, short, each, long] = ration;
  // The message in bits, then filled up with two alternating bytes.
  const bits = `0100${bytes.length.toString(2).padStart(version > 9 ? 16 : 8, "0")}${bytes.map((byte) => byte.toString(2).padStart(8, "0")).join("")}`;
  const full = `${bits}0000`.slice(0, room(ration) * 8);
  const data = (full.padEnd(Math.ceil(full.length / 8) * 8, "0").match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2));
  for (let i = 0; data.length < room(ration); i++) data.push(i % 2 ? 0x11 : 0xec);
  let from = 0;
  const blocks = Array.from({ length: short + long }, (_, i) => data.slice(from, (from += each + (i < short ? 0 : 1))));
  const mends = blocks.map((block) => mend(block, fix));
  const weave = (rows: readonly (readonly number[])[]) => Array.from({ length: Math.max(...rows.map((row) => row.length)) }, (_, i) => rows.flatMap((row) => row[i] ?? [])).flat();
  const stream = [...weave(blocks), ...weave(mends)].map((byte) => byte.toString(2).padStart(8, "0")).join("");

  // The markers: -1 for a cell that is still free.
  const base = Array.from({ length: size }, () => new Array<number>(size).fill(-1));
  const put = (y: number, x: number, on: boolean | number) => {
    const row = base[y];
    if (row && x >= 0 && x < size) row[x] = Number(on);
  };
  for (const [cy, cx] of [[3, 3], [3, size - 4], [size - 4, 3]] as const) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const far = Math.max(Math.abs(y), Math.abs(x)); put(cy + y, cx + x, far !== 2 && far !== 4); }
  for (let i = 8; i < size - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  const marks = version < 2 ? [] : version < 7 ? [6, size - 7] : [6, (size - 1) / 2, size - 7];
  for (const cy of marks) for (const cx of marks) if (!(cy === 6 && cx === 6) && !(cy === 6 && cx === size - 7) && !(cy === size - 7 && cx === 6)) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) put(cy + y, cx + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
  if (version > 6) { const sign = key(version, 12, 0x1f25); for (let i = 0; i < 18; i++) { put(Math.floor(i / 3), size - 11 + (i % 3), (sign >> i) & 1); put(size - 11 + (i % 3), Math.floor(i / 3), (sign >> i) & 1); } }
  const service = (cells: number[][], mask: number) => {
    const sign = key(mask, 10, 0x537) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const bit = (sign >> i) & 1;
      const [a, b] = [i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i];
      (cells[a] ?? [])[8] = bit;
      (cells[8] ?? [])[b] = bit;
    }
    (cells[size - 8] ?? [])[8] = 1;
  };
  service(base, 0);
  const free = base.map((row) => row.map((one) => one < 0));
  // The message goes up and down in two-wide columns, skipping whatever is taken.
  const route: [number, number][] = [];
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) { const y = up ? size - 1 - i : i; if (free[y]?.[x]) { put(y, x, stream[route.length] === "1"); route.push([y, x]); } }
  }
  const drafts = MASKS.map((mask, i) => {
    const cells = base.map((row, y) => row.map((one, x) => (free[y]?.[x] && mask(y, x) ? 1 - one : one)));
    service(cells, i);
    return { cells, score: strain(cells) };
  });
  return { version, size, drafts, fix, route, best: drafts.reduce((low, { score }, i) => (score < (drafts[low]?.score ?? 0) ? i : low), 0) };
}

// --- The short address ---------------------------------------------------------
const HOUSE = "ficelle.example/";
const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** An address as the browser would write it: accents are already translated. */
const neat = (text: string) => {
  try {
    const { href, hostname } = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
    // A lone word or a sentence: some browsers still turn it into a host name.
    return hostname.includes(".") && text.includes(".") && !hostname.includes("%") ? href : "";
  } catch {
    return "";
  }
};
/** Four letters drawn from the address itself: the same address always makes the same knot. */
const knot = (address: string) => {
  let mix = 2166136261;
  for (const letter of address) mix = Math.imul(mix ^ letter.charCodeAt(0), 16777619) >>> 0;
  return [0, 1, 2, 3].map((at) => LETTERS[Math.floor(mix / 62 ** at) % 62]).join("");
};
const LONGS = [
  ["A shop", "https://lucies-shop.example/collections/winter/stoneware-bowls?size=medium&color=midnight-blue&utm_source=newsletter&utm_campaign=december"],
  ["A map", "https://maps.example/directions?from=north-station&to=12+Drizzle+Lane&stop=bakery&mode=bike"],
  ["A folder", "https://files.example/shared/site-crew/2027/quotes-and-plans/final-version-corrected-2?access=read"],
] as const;
const [START] = [LONGS[0][1]];
const FACTS = "grid gap-x-10 gap-y-6 transition-opacity duration-700 motion-reduce:transition-none lg:h-52 lg:grid-cols-[1fr_17rem_1fr] lg:items-end";
const BIG = "text-[clamp(1.5rem,2.5vw,2.125rem)] leading-tight font-extrabold tracking-[-0.035em]";
const millimetres = (size: number) => (30 / (size + 8)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A code's black cells, in a single path. */
const inked = (cells: readonly (readonly number[])[]) => cells.map((row, y) => row.map((one, x) => (one ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("");
/** A code and its white margin of four cells: without it, a reader can't find it. */
function Square({ cells, label, className, children }: { cells: readonly (readonly number[])[]; label: string; className?: string; children?: ReactNode }) {
  const side = cells.length;
  return (
    <svg viewBox={`-4 -4 ${side + 8} ${side + 8}`} role="img" aria-label={label} shapeRendering="crispEdges" className={join("block bg-[#ffffff]", className)}>
      <path d={inked(cells)} fill="#24150a" />
      {children}
    </svg>
  );
}

// --- The string ---------------------------------------------------------------
const TURN = Math.PI * 2;
/** It carries the address, letter by letter: the more there are, the more loops hang down. Pulled tight, it keeps only a knot. */
function Twine({ text, tied }: { text: string; tied: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ pull: 0, loops: new Array<number>(9).fill(0), since: 9, tied: false, fit: "", need: 0, radius: 0, step: 1.8 });
  useDrawing(host, (c, { width: w, height: h, time, delta, dpr: u, still }) => {
    const { current: a } = now;
    // On a large screen, thick string and big letters: the address has to look too long, because it is.
    const v = w > 700 * u ? u * 1.4 : u;
    // On a scene taller than it is wide, stretched loops: round ones would touch.
    const tall = Math.max(1, (h / w) * 1.35);
    const type = Math.min(27 * u, Math.max(13 * u, w / 48)) * (tall > 1 ? Math.min(1, 140 / text.length) : 1);
    // On either side of a crossing, the room that the letters leave free.
    const [ahead, behind] = [(type * 1.1 + 5 * v) * tall, type * 0.7 + 8 * v];
    c.font = `600 ${type}px 'Public Sans Variable', 'Public Sans', sans-serif`;
    c.textAlign = "center";
    const widths = [...text].map((letter) => c.measureText(letter).width + 1.6 * u);
    const long = widths.reduce((sum, one) => sum + one, 0);
    const span = w * 1.04;
    if (a.fit !== `${long}|${w}|${h}`) {
      a.fit = `${long}|${w}|${h}`;
      // A loop eats up its circumference, minus what it moves forward and what its crossing takes.
      const ideal = Math.min(h / tall, w) * 0.24;
      const lost = 2 * (ahead + behind);
      a.need = Math.min(9, Math.ceil(Math.max(0, long * 1.06 - span) / (2.6 * ideal * (0.73 + tall) - lost)));
      const per = (r: number) => Math.min((span * 0.92) / Math.max(1, a.need), r * 1.5 + type * 2.2);
      const reach = (r: number) => {
        let sum = span - per(r) * a.need;
        for (let i = 0; i < 48; i++) sum += (Math.hypot(per(r) + r * TURN * Math.cos((i / 48) * TURN), r * tall * TURN * Math.sin((i / 48) * TURN)) / 48) * a.need;
        return sum;
      };
      // We look for the radius that fits every letter.
      let [low, high] = [0, (h * 0.31) / tall];
      for (let i = 0; i < 18; i++) {
        const mid = (low + high) / 2;
        if (reach(mid) < long * 1.06 + lost * a.need) low = mid;
        else high = mid;
      }
      a.radius = Math.max(low, ideal * 0.74);
      a.step = per(a.radius) / a.radius;
    }
    if (a.tied !== tied) {
      a.tied = tied;
      a.since = 0;
    }
    a.since += delta;
    const ease = (speed: number) => (still ? 1 : 1 - Math.exp(-delta * speed));
    a.pull += ((tied ? 1 : 0) - a.pull) * ease(tied ? 3.4 : 5);
    a.loops = a.loops.map((r, i) => r + ((tied ? ([33, 33][i] ?? 0) * v : i < a.need ? a.radius : 0) - r) * ease(tied ? 4.4 : 5));
    const step = a.step + (0.42 - a.step) * a.pull;
    const side = (span - a.loops.reduce((sum, r) => sum + r * step, 0)) / 2;
    const shake = tied && !still ? 11 * u * Math.exp(-a.since * 1.7) * Math.sin(a.since * 24) * Math.min(1, a.since * 2) : 0;
    const show = Math.max(0, 1 - a.pull * 2.4);
    const dots: { x: number; y: number; s: number }[] = [];
    const holes: (readonly [number, number])[] = [];
    let base = -0.02 * w;
    const place = (from: number, right: number, down: number) => {
      const t = from / span + 0.02;
      const drift = still ? 0 : Math.sin(time * 0.9 + t * 9) * 3 * u * (1 - a.pull);
      const [x, y] = [from + right, h * (0.34 - 0.22 * a.pull) + down + Math.sin(Math.PI * t) * h * 0.05 * (1 - a.pull) + drift + shake * Math.sin(Math.PI * 3 * t)];
      const last = dots.at(-1);
      dots.push({ x, y, s: last ? last.s + Math.hypot(x - last.x, y - last.y) : 0 });
    };
    for (let i = 0; i <= 90; i++) place(base + (side * i) / 90, 0, 0);
    base += side;
    a.loops.forEach((r, k) => {
      // Drawn tight, the first loop leans left and the second one right: it's a gift bow.
      const lean = ([-1, 1][k] ?? 0) * a.pull * 0.66 * r;
      for (let i = 1; i <= 54 && r > u * 0.5; i++) {
        const angle = (i / 54) * TURN;
        place(base + (r * step * i) / 54, r * Math.sin(angle) + lean * (1 - Math.cos(angle)), r * (tall + (1 - tall) * a.pull) * (1 - Math.cos(angle)));
      }
      // Where the two strands cross, the letters move apart: they would step on each other.
      const cut = r > type ? dots.slice(-54, -27).findIndex(({ x }) => x >= base + (r * step) / 2) : -1;
      const [down, up] = [dots.at(cut - 54), dots.at(-2 - cut)];
      if (cut > 0 && down && up) holes.push([down.s - ahead, down.s + behind], [up.s - behind, up.s + ahead]);
      base += r * step;
    });
    for (let i = 1; i <= 90; i++) place(base + (side * i) / 90, 0, 0);
    const count = dots.length - 1;
    const total = dots.at(-1)?.s ?? 0;
    const query = text.indexOf("?");
    let letter = 0;
    let at = (total - long - holes.reduce((sum, [from, to]) => sum + to - from, 0)) / 2 + (widths[0] ?? 0) / 2;
    let strand = 0;
    // From left to right, in small pieces: the next piece goes over the last, as in a real knot.
    for (let i = 0; i < count; i += 6) {
      const bit = dots.slice(Math.max(0, i - 1), i + 8);
      const trace = (part: typeof bit) => {
        c.beginPath();
        for (const { x, y } of part) c.lineTo(x, y);
      };
      // One piece behind: the next one would paint over the twists.
      const end = i + 6 >= count ? total : (dots[Math.max(0, i - 1)]?.s ?? 0);
      c.lineCap = "butt";
      trace(bit.slice(1, 8));
      c.strokeStyle = "#ffffff";
      c.lineWidth = 17 * v;
      c.stroke();
      trace(bit);
      c.strokeStyle = "#c2500a";
      c.lineWidth = 9 * v;
      c.stroke();
      const put = (s: number, paint: (angle: number) => void) => {
        const k = dots.findIndex((dot) => dot.s >= s);
        const [p, q] = [dots[Math.max(0, k - 1)], dots[Math.max(1, k)]];
        if (!p || !q) return;
        const part = (s - p.s) / (q.s - p.s || 1);
        const angle = Math.atan2(q.y - p.y, q.x - p.x);
        c.setTransform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), p.x + (q.x - p.x) * part, p.y + (q.y - p.y) * part);
        paint(angle);
        c.setTransform(1, 0, 0, 1, 0, 0);
      };
      for (; strand < end; strand += 7 * v) {
        put(strand, () => {
          for (const [paint, off, thick] of [["#7d2f02", 0, 1.7], ["#f2935a", 3 * v, 1.5]] as const) {
            c.beginPath();
            c.moveTo(off - 2.6 * v, 3.8 * v);
            c.lineTo(off + 2.6 * v, -3.8 * v);
            c.strokeStyle = paint;
            c.lineWidth = thick * v;
            c.stroke();
          }
        });
      }
      for (; show > 0 && letter < text.length && at < end; letter++) {
        const k = letter;
        const half = (widths[k] ?? 0) / 2;
        for (const [from, to] of holes) if (at + half > from && at - half < to) at = to + half;
        put(at, () => {
          c.globalAlpha = show;
          c.fillStyle = query >= 0 && k >= query ? "#6d5645" : "#24150a";
          c.fillText(text[k] ?? "", 0, type / -4 - 6 * v);
          c.globalAlpha = 1;
        });
        at += ((widths[letter] ?? 0) + (widths[letter + 1] ?? 0)) / 2;
      }
    }
    const tie = Math.max(0, a.pull * 1.6 - 0.6) * v;
    if (tie > 0) {
      // The turn of string that holds the two loops tight.
      c.setTransform(tie, 0, 0, tie, w / 2, dots[90]?.y ?? 0);
      for (const [paint, out] of [["#ffffff", 4], ["#c2500a", 0]] as const) {
        c.beginPath();
        c.roundRect(-13 - out, -11 - out, 26 + out * 2, 24 + out * 2, 9);
        c.fillStyle = paint;
        c.fill();
      }
      for (const [paint, off, thick] of [["#7d2f02", 0, 1.9], ["#f2935a", 3.4, 1.7]] as const) {
        c.beginPath();
        for (const x of [-8, 0, 8]) {
          c.moveTo(x + off - 3.6, 9);
          c.lineTo(x + off - 0.4, -8);
        }
        c.strokeStyle = paint;
        c.lineWidth = thick;
        c.stroke();
      }
    }
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" />;
}

/** An address, a string, a knot, a tag. */
function Bench({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState<string>(START);
  const [tied, setTied] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = useMemo(() => neat(typed.trim()), [typed]);
  const short = HOUSE + knot(address);
  const [before, after] = useMemo(() => [encode(address), encode(`https://${HOUSE}${knot(address)}`)], [address]);
  const cells = after.drafts[after.best]?.cells ?? [];
  const pick = (text: string) => {
    setTyped(text);
    setTied(false);
    setCopied(false);
  };
  useTour(host, [[2600, () => setTied(true)]], 0.3);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (address) setTied(!tied);
  };
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto max-w-(--wide)">
      <style href="ficelle" precedence="low">{"@keyframes ficelle-balance{0%{rotate:-26deg;scale:0.6;opacity:0}18%{scale:1;opacity:1}30%{rotate:17deg}48%{rotate:-10deg}65%{rotate:5deg}82%{rotate:-2deg}100%{rotate:0deg}}"}</style>
      {children}
      <form onSubmit={submit} className="relative z-10 mt-6 flex flex-wrap gap-2.5 sm:flex-nowrap">
        <input aria-label="Your overlong address" type="text" inputMode="url" value={typed} onChange={(event) => pick(event.currentTarget.value)} maxLength={200} spellCheck={false} autoComplete="off" className={join(RING, "h-15 min-w-0 flex-1 basis-full rounded-(--press) border-2 border-(--ink) bg-(--paper) px-6 text-[1.125rem] text-ellipsis sm:basis-auto")} />
        <Act type="submit" className="h-15 min-w-36 px-8! text-[1.125rem]! max-sm:w-full">{tied ? "Untie it" : "Tie it"}</Act>
      </form>
      <p role="status" className="relative z-10 mt-2 text-(--soft)">{typed.trim() && !address ? "That doesn’t look like an address." : ""}</p>
      <p className="relative z-10 mt-3 flex flex-wrap gap-x-5">
        {LONGS.map(([name, long]) => <Act key={name} kind="bare" onClick={() => pick(long)} aria-pressed={typed === long} className="font-normal!">{name}</Act>)}
      </p>
      <div className="relative h-[32rem] lg:h-[31rem]">
        <Twine text={address} tied={tied} />
        {tied && address && (
          <div className="absolute top-[12%] left-1/2 w-[min(15.5rem,68vw)] -translate-x-1/2">
            <svg viewBox="0 -46 260 418" role="img" aria-label={`QR code for https://${short}`} className="block w-full origin-top animate-[ficelle-balance_2.2s_ease-out_0.45s_both] motion-reduce:animate-none">
              <path d="M78 38H182L250 96V356a10 10 0 01-10 10H20a10 10 0 01-10-10V96z" fill="#ffffff" stroke="#24150a" strokeWidth="3" />
              <circle cx="130" cy="70" r="11" fill="#fdf4ec" stroke="#24150a" strokeWidth="3" />
              <path d="M130 -46V68" stroke="#c2500a" strokeWidth="7" strokeLinecap="round" />
              <path d={inked(cells)} fill="#24150a" shapeRendering="crispEdges" transform={`translate(32 106) scale(${196 / cells.length})`} />
              <text x="130" y="342" textAnchor="middle" fontSize="20" fontWeight="700" fill="#24150a">{short}</text>
            </svg>
          </div>
        )}
      </div>
      <div className="relative lg:-mt-52">
        {/* Before the knot, what the length costs, in the very spot where the short address will go. */}
        <div className={join(FACTS, "absolute inset-0 max-lg:content-start", !tied && address ? "opacity-100" : "invisible opacity-0")}>
          <p className={BIG}>{address.length} character{address.length > 1 && "s"}</p>
          <p className="text-[1.0625rem] leading-snug text-(--soft) lg:col-start-3"><b className="block font-bold text-(--ink)">{address.length > 213 && "More than "}{before.size} cells wide</b>On a 3&nbsp;cm label, one cell is {millimetres(before.size)} mm.</p>
        </div>
        <div aria-live="polite" className={join(FACTS, tied && address ? "opacity-100 delay-500" : "invisible opacity-0")}>
          <div>
            <p className={join(BIG, "break-all")}>{short}</p>
            <Act kind="line" className="mt-4" onClick={() => { void navigator.clipboard?.writeText(`https://${short}`).then(() => setCopied(true), () => undefined); }}><Glyph name={copied ? "check" : "plus"} />{copied ? "Copied" : "Copy the address"}</Act>
          </div>
          <dl className="grid gap-3 text-[1.0625rem] leading-snug lg:col-start-3">
            <div><dt className="font-bold">{address.length} characters, then {short.length + 8}</dt><dd className="text-(--soft)">{address.length > short.length + 8 ? "The same address always makes the same knot." : "This one is already short: keep it."}</dd></div>
            <div><dt className="font-bold">{address.length > 213 && "More than "}{before.size} cells wide, then {after.size}</dt><dd className="text-(--soft)">On a 3&nbsp;cm label, one cell goes from {millimetres(before.size)} to {millimetres(after.size)} mm.</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}

// --- The coffee ---------------------------------------------------------------
interface Drop {
  x: number;
  y: number;
  r: number;
}
/** The first drops, chosen far from the three markers. */
const DROPS: readonly Drop[] = [{ x: 18.5, y: 14.2, r: 2.3 }, { x: 12.6, y: 21.4, r: 1.7 }, { x: 24.2, y: 18.9, r: 1.5 }, { x: 14.1, y: 11.3, r: 1.9 }, { x: 19.8, y: 24.6, r: 2.2 }, { x: 11.2, y: 16.2, r: 1.8 }, { x: 24.9, y: 12.1, r: 2 }, { x: 14.6, y: 26.3, r: 2.1 }];
/** The outline of a stain: round, but not too round. */
const blot = ({ x, y, r }: Drop, i: number) => {
  const at = (k: number) => {
    const angle = (k / 24) * TURN;
    const far = r * (0.96 + 0.07 * Math.sin(angle * 3 + i * 1.7) + 0.05 * Math.sin(angle * 5 + i * 2.9));
    return [x + Math.cos(angle) * far, y + Math.sin(angle) * far] as const;
  };
  const half = (k: number) => [0, 1].map((axis) => (((at(k)[axis] ?? 0) + (at(k + 1)[axis] ?? 0)) / 2).toFixed(2)).join(" ");
  return `M${half(23)}${Array.from({ length: 24 }, (_, k) => `Q${at(k).map((one) => one.toFixed(2)).join(" ")} ${half(k)}`).join("")}Z`;
};
const COFFEE = encode(`https://${HOUSE}cafe`);
/** What a stain costs: a stained white cell reads as black, and its whole byte is wrong. Past 560 bits, it's only padding. */
function harm(drops: readonly Drop[]) {
  const cells = COFFEE.drafts[COFFEE.best]?.cells ?? [];
  const wet = (y: number, x: number) => !cells[y]?.[x] && drops.some((drop) => Math.hypot(x + 0.5 - drop.x, y + 0.5 - drop.y) < drop.r);
  const lost = new Set(COFFEE.route.flatMap(([y, x], bit) => (bit < 560 && wet(y, x) ? [bit >> 3] : []))).size;
  const { size } = COFFEE;
  const corner = [0, 1, 2].some((k) => Array.from({ length: 64 }, (_, i) => [Math.floor(i / 8) + (k === 2 ? size - 8 : 0), (i % 8) + (k === 1 ? size - 8 : 0)] as const).some(([y, x]) => wet(y, x)));
  return { cells, lost, corner };
}
const TILT = Math.PI / 60;
function Spill() {
  const [drops, setDrops] = useState<readonly Drop[]>(DROPS.slice(0, 3));
  const { cells, lost, corner } = harm(drops);
  const spare = Math.floor(COFFEE.fix / 2);
  /** The eight planned drops always fall in the same places: on the next round, they spread a little wider. */
  const more = () => {
    const drop = DROPS[drops.length % DROPS.length] ?? { x: 15, y: 15, r: 2 };
    setDrops([...drops, { ...drop, r: drop.r + Math.floor(drops.length / DROPS.length) * 0.6 }]);
  };
  const fall = (event: MouseEvent<SVGSVGElement>) => {
    // The code is set at an angle, three degrees: the finger is straightened before the squares are counted.
    const box = event.currentTarget.getBoundingClientRect();
    const [cos, sin] = [Math.cos(TILT), Math.sin(TILT)];
    const unit = ((COFFEE.size + 8) * (cos + sin)) / box.width;
    const [dx, dy] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    setDrops([...drops, { x: (dx * cos - dy * sin) * unit + COFFEE.size / 2, y: (dx * sin + dy * cos) * unit + COFFEE.size / 2, r: 1.3 + ((drops.length * 7) % 5) * 0.24 }]);
  };
  const state = lost > spare ? "That’s too much. It no longer reads." : corner ? "A marker is hit: many readers will give up." : lost ? "It still reads." : "It reads perfectly.";
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-24">
      <div>
        <Title>Spill a coffee on it</Title>
        <Lead className="mt-6">A QR code holds enough to repair itself. This one carries {COFFEE.fix} spare bytes: it can take {spare} wrong bytes, wherever they are. Touch the code to let a drop fall.</Lead>
        <p aria-live="polite" className="mt-9 text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-extrabold tracking-[-0.035em]">{state}</p>
        <div className="mt-5 flex gap-[3px]" role="img" aria-label={`${lost} damaged byte${lost === 1 ? "" : "s"}, ${spare} repairable`}>
          {Array.from({ length: Math.max(spare + 5, Math.min(26, lost)) }, (_, i) => <span key={i} className={join("h-9 flex-1 rounded-[3px] border-2 transition-colors duration-300 motion-reduce:transition-none", i < lost ? "border-[#5b3212] bg-[#5b3212]" : i < spare ? "border-(--tint)" : "border-dashed border-(--line)", i === spare && "ms-2")} />)}
        </div>
        <p className="mt-3 text-(--soft)">{lost} byte{lost === 1 ? "" : "s"} out of 70 {lost === 1 ? "is" : "are"} damaged, {spare} can be repaired.</p>
        <p className="mt-7 flex flex-wrap gap-3">
          <Act onClick={more}>One more drop</Act>
          <Act kind="line" onClick={() => setDrops([])}>Mop it up</Act>
        </p>
      </div>
      <div className="relative mx-auto w-full max-w-[33rem] rotate-[-3deg] rounded-[6px] bg-[#ffffff] shadow-[0_2px_0_#efdccb,0_30px_60px_-30px_rgb(36_21_10/0.55)]">
        <svg viewBox={`-4 -4 ${COFFEE.size + 8} ${COFFEE.size + 8}`} role="img" aria-label={`A stained QR code. ${state}`} onClick={fall} className="block w-full cursor-crosshair">
          <path d={inked(cells)} fill="#24150a" shapeRendering="crispEdges" />
          {drops.map((drop, i) => (
            <g key={i} className="origin-center transition-[scale,opacity] duration-300 [transform-box:fill-box] motion-reduce:transition-none starting:scale-50 starting:opacity-0">
              <path d={blot(drop, i)} fill="#6b3d17" fillOpacity="0.86" stroke="#432208" strokeWidth="0.18" />
              <path d={`M${drop.x - drop.r * 0.5} ${drop.y - drop.r * 0.35}q${drop.r * 0.2} ${-drop.r * 0.35} ${drop.r * 0.55} ${-drop.r * 0.3}`} fill="none" stroke="#c99a6b" strokeWidth="0.16" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      </div>
    </Part>
  );
}

const [WIDE, TIGHT] = [encode(START), encode(`https://${HOUSE}${knot(START)}`)];
export function FicellePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.6] [stroke-linecap:round]"><path d="M1 17h9c7 0 8-11 2-11S5 17 13 17h10" /></svg>;
  const shown = (code: Code) => code.drafts[code.best]?.cells ?? [];
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance">
      <NavPill name="Ficelle" mark={mark} links={[["The knot", "#demo"], ["What it’s for", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Get started", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-14 sm:px-8 lg:px-12 lg:pt-9">
          <Bench>
            <h1 className="text-[clamp(3rem,7.1vw,6.75rem)] leading-[0.92] font-extrabold tracking-[-0.06em]">Too long? Tie it in a knot</h1>
            <p className="mt-5 text-[1.125rem] leading-snug text-(--soft)">An address that fits on a label, a QR code that reads at a glance. Yours is already on the string.</p>
          </Bench>
        </section>
        <ProofNames say="On the jars, the posters and the boxes of" names={["Ozanne Jams", "The Canal Ball", "Vidal Seeds", "Partridge Studio", "Faure Cycles"]} note="Sample companies: they do not exist, and neither do their jams." />
        <Spill />
        <Rows
          title="A link deserves some care"
          items={[
            { title: "Bigger cells", text: `A long address calls for a denser code. Printed at the same size, the one on the left has cells of ${millimetres(WIDE.size)}\u00a0mm, the one on the right ${millimetres(TIGHT.size)}\u00a0mm. A phone that’s getting old can tell the difference.`, figure: <div className="grid grid-cols-2 gap-5">{[WIDE, TIGHT].map((code, i) => <Square key={i} cells={shown(code)} label={i ? "The code for the short address" : "The code for the long address"} className="w-full rounded-(--round) border border-(--line)" />)}</div> },
            { title: "Eight drawings, only one kept", text: "The same message can be drawn eight ways. Ficelle counts the flaws the standard penalizes, long runs, big blocks, false markers, imbalance, and keeps the lowest total.", figure: <ul className="grid grid-cols-4 gap-x-3 gap-y-5">{TIGHT.drafts.map(({ cells, score }, i) => <li key={i} className={join("text-center tabular-nums", i === TIGHT.best ? "font-bold text-(--tint)" : "text-(--soft)")}><Square cells={cells} label={`Drawing ${i + 1}`} className={join("w-full rounded-[8px] border-3", i === TIGHT.best ? "border-(--tint)" : "border-transparent")} />{score}{i === TIGHT.best && <span className="block text-[0.9375rem]">kept</span>}</li>)}</ul> },
            { title: "Change your mind after printing", text: "The label is stuck on three thousand jars, and the page has moved? Untie the knot, tie it again elsewhere. The jars stay put.", figure: <div className="rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] sm:p-8"><p className="font-bold">{HOUSE}fig</p><p className="mt-4 text-(--soft) line-through decoration-2 wrap-anywhere">…/recipes/fall/purple-fig-jam</p><p className="mt-2 flex items-start gap-2 font-semibold text-(--tint)"><Glyph name="check" className="mt-1" />…/the-fig-is-back</p><p className="mt-5 border-t border-(--line) pt-4 text-(--soft)">Changed at 9:14&nbsp;am, followed at 9:14&nbsp;am.</p></div> },
          ]}
        />
        <PlanCards
          tone="card"
          title="By the ball, or by the yard"
          plans={[
            { name: "A length", price: "€0", per: "forever", text: "Enough to label a shelf.", points: ["50 knots", "QR codes, with no brand on them", "Visits from the last thirty days"], act: "Take a length" },
            { name: "A ball", price: "€12", per: "per month", text: "Your domain name instead of ours.", points: ["2,000 knots per month", "A domain of your own", "Two years of visits", "Labels by the sheet, ready to print"], act: "Take a ball" },
            { name: "The ropeworks", price: "€60", per: "per month", text: "For a team, or a referral program.", points: ["Unlimited knots", "Ten domains", "Who sent whom, and what it brought in", "An API for your own tools"], act: "Visit the ropeworks" },
          ]}
          note="Sample pricing, before tax. A knot stays tied even if you stop paying: a printed label is a promise."
        />
        <FaqSplit
          title="No strings attached"
          items={[
            ["What becomes of a knot if you close up shop?", "You get the full list, and a small twenty-line program that keeps them working on your side. We wrote it before everything else."],
            ["Do you track the people who pass through?", "We count visits: the time, the country, the type of device. No address, no profile, nothing that follows anyone from one knot to the next."],
            ["Can I choose my four letters?", "Yes, and even more than four. “/fig” is easier to remember than “/7Kq2”, and easier to read out over the phone."],
            ["Can a QR code be in color?", "Yes, as long as the dark stays dark on something light. Ficelle measures the contrast and turns down yellow on white, politely."],
          ]}
        />
        <EndField title="Give us your longest one" lead="The one you don’t dare send in a message." label="Your address" hint="https://" act="Tie it" done={(value) => { const long = neat(value); const gain = long.length - 28; return !long ? "That doesn’t look like an address." : gain > 1 ? `${HOUSE}${knot(long)}, that’s ${gain} fewer characters. Nothing left this page.` : "This one is already short: keep it. Nothing left this page."; }} />
      </main>
      <FootLine name="Ficelle" mark={mark} links={[["The knot", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Ficelle and its customers are imaginary, and the “.example” addresses lead nowhere: they are set aside for examples. The QR codes are real, worked out in the page, error correction included. Get your phone out." />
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** A single line. */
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

/** Large rows, the image on one side then the other. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}

interface Plan {
  name: string;
  price: string;
  /** What follows the price: “per month”, “forever”. */
  per: string;
  text: string;
  points: readonly string[];
  act: string;
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** The plans side by side. The recommended one sits on the accent. */
function PlanCards({ title, lead, plans, best, tone, note }: PlanBlock & { plans: readonly Plan[]; best?: number }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className={join("mt-12 grid grid-cols-[minmax(0,1fr)] gap-5", plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan, i) => (
          <li key={plan.name} style={i === best ? TONES.tint : undefined} className={join("flex flex-col rounded-(--round) border p-7", i === best ? "border-transparent" : "border-(--line) bg-(--card)")}>
            <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
            <p className="mt-4 flex flex-wrap items-baseline gap-2"><span className="font-(family-name:--display) text-[2.75rem] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums min-[360px]:whitespace-nowrap">{plan.price}</span>{plan.per}</p>
            <p className="mt-4 leading-relaxed text-(--soft)">{plan.text}</p>
            <Points points={plan.points} className="mt-6 mb-8" />
            <Go href="#debut" kind={i === best ? "solid" : "line"} className="mt-auto">{plan.act}</Go>
          </li>
        ))}
      </ul>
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
