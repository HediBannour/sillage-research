"use client";

import { useMemo, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { EndField, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Glyph, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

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

// --- Le code QR, écrit à la main : mode octets, correction M, versions 1 à 10 ----
/** Par version : octets de réparation par bloc, blocs courts, octets dans un bloc court, blocs longs (un octet de plus). */
const RATIONS = [[10, 1, 16, 0], [16, 1, 28, 0], [26, 1, 44, 0], [18, 2, 32, 0], [24, 2, 43, 0], [16, 4, 27, 0], [18, 4, 31, 0], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]] as const;
/** Le corps à 256 éléments où se fait la réparation : ses puissances, et leur logarithme. */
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
/** Reed-Solomon : le reste d'une division de polynômes. Il suffit à refaire les carrés abîmés. */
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
/** La fatigue d'un code, comptée comme le veut la norme : longues files, gros pavés, faux repères, déséquilibre. */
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
/** Le reste d'une division binaire : la clé de contrôle des cases de service. */
const key = (value: number, bits: number, divisor: number) => {
  let rest = value << bits;
  for (let at = 31 - Math.clz32(rest); at >= bits; at--) if ((rest >> at) & 1) rest ^= divisor << (at - bits);
  return (value << bits) | rest;
};
interface Code {
  version: number;
  size: number;
  /** Les huit masques : le même message, dessiné huit fois. */
  drafts: readonly { cells: readonly (readonly number[])[]; score: number }[];
  best: number;
  /** Octets de réparation par bloc, et la case de chaque bit, dans l'ordre. */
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
  // Le message en bits, puis complété par deux octets qui alternent.
  const bits = `0100${bytes.length.toString(2).padStart(version > 9 ? 16 : 8, "0")}${bytes.map((byte) => byte.toString(2).padStart(8, "0")).join("")}`;
  const full = `${bits}0000`.slice(0, room(ration) * 8);
  const data = (full.padEnd(Math.ceil(full.length / 8) * 8, "0").match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2));
  for (let i = 0; data.length < room(ration); i++) data.push(i % 2 ? 0x11 : 0xec);
  let from = 0;
  const blocks = Array.from({ length: short + long }, (_, i) => data.slice(from, (from += each + (i < short ? 0 : 1))));
  const mends = blocks.map((block) => mend(block, fix));
  const weave = (rows: readonly (readonly number[])[]) => Array.from({ length: Math.max(...rows.map((row) => row.length)) }, (_, i) => rows.flatMap((row) => row[i] ?? [])).flat();
  const stream = [...weave(blocks), ...weave(mends)].map((byte) => byte.toString(2).padStart(8, "0")).join("");

  // Les repères : -1 pour une case encore libre.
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
  // Le message monte et descend par colonnes de deux, en sautant ce qui est pris.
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

// --- L'adresse courte ----------------------------------------------------------
const HOUSE = "ficelle.example/";
const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** Une adresse comme le navigateur l'écrirait : les accents y sont déjà traduits. */
const neat = (text: string) => {
  try {
    const { href, hostname } = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
    // Un mot seul ou une phrase : certains navigateurs en font quand même un nom de machine.
    return hostname.includes(".") && text.includes(".") && !hostname.includes("%") ? href : "";
  } catch {
    return "";
  }
};
/** Quatre lettres tirées de l'adresse elle-même : la même adresse fait toujours le même nœud. */
const knot = (address: string) => {
  let mix = 2166136261;
  for (const letter of address) mix = Math.imul(mix ^ letter.charCodeAt(0), 16777619) >>> 0;
  return [0, 1, 2, 3].map((at) => LETTERS[Math.floor(mix / 62 ** at) % 62]).join("");
};
const LONGS = [
  ["Une boutique", "https://boutique-lucie.example/collections/hiver/bols-en-gres?taille=moyen&couleur=bleu-nuit&utm_source=lettre&utm_campaign=decembre"],
  ["Un plan", "https://cartes.example/itineraire?depart=gare-du-nord&arrivee=12+rue+des+Averses&etape=boulangerie&mode=velo"],
  ["Un dossier", "https://dossiers.example/partage/equipe-chantier/2027/devis-et-plans/version-finale-corrigee-2?acces=lecture"],
] as const;
const [START] = [LONGS[0][1]];
const FACTS = "grid gap-x-10 gap-y-6 transition-opacity duration-700 motion-reduce:transition-none lg:h-52 lg:grid-cols-[1fr_17rem_1fr] lg:items-end";
const BIG = "text-[clamp(1.5rem,2.5vw,2.125rem)] leading-tight font-extrabold tracking-[-0.035em]";
const millimetres = (size: number) => (30 / (size + 8)).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Les cases noires d'un code, en un seul tracé. */
const inked = (cells: readonly (readonly number[])[]) => cells.map((row, y) => row.map((one, x) => (one ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("");
/** Un code et sa marge blanche de quatre cases : sans elle, un lecteur ne le trouve pas. */
function Square({ cells, label, className, children }: { cells: readonly (readonly number[])[]; label: string; className?: string; children?: ReactNode }) {
  const side = cells.length;
  return (
    <svg viewBox={`-4 -4 ${side + 8} ${side + 8}`} role="img" aria-label={label} shapeRendering="crispEdges" className={join("block bg-[#ffffff]", className)}>
      <path d={inked(cells)} fill="#24150a" />
      {children}
    </svg>
  );
}

// --- La ficelle ---------------------------------------------------------------
const TURN = Math.PI * 2;
/** Elle porte l'adresse, lettre à lettre : plus il y en a, plus il pend de boucles. Tirée, elle ne garde qu'un nœud. */
function Twine({ text, tied }: { text: string; tied: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ pull: 0, loops: new Array<number>(9).fill(0), since: 9, tied: false, fit: "", need: 0, radius: 0, step: 1.8 });
  useDrawing(host, (c, { width: w, height: h, time, delta, dpr: u, still }) => {
    const { current: a } = now;
    // Sur grand écran, grosse ficelle et grandes lettres : l'adresse doit paraître trop longue, elle l'est.
    const v = w > 700 * u ? u * 1.4 : u;
    // Sur une scène plus haute que large, des boucles étirées : rondes, elles se toucheraient.
    const tall = Math.max(1, (h / w) * 1.35);
    const type = Math.min(27 * u, Math.max(13 * u, w / 48)) * (tall > 1 ? Math.min(1, 140 / text.length) : 1);
    // De part et d'autre d'un croisement, la place que les lettres laissent libre.
    const [ahead, behind] = [(type * 1.1 + 5 * v) * tall, type * 0.7 + 8 * v];
    c.font = `600 ${type}px 'Public Sans Variable', 'Public Sans', sans-serif`;
    c.textAlign = "center";
    const widths = [...text].map((letter) => c.measureText(letter).width + 1.6 * u);
    const long = widths.reduce((sum, one) => sum + one, 0);
    const span = w * 1.04;
    if (a.fit !== `${long}|${w}|${h}`) {
      a.fit = `${long}|${w}|${h}`;
      // Une boucle mange sa circonférence, moins ce qu'elle avance et ce que son croisement prend.
      const ideal = Math.min(h / tall, w) * 0.24;
      const lost = 2 * (ahead + behind);
      a.need = Math.min(9, Math.ceil(Math.max(0, long * 1.06 - span) / (2.6 * ideal * (0.73 + tall) - lost)));
      const per = (r: number) => Math.min((span * 0.92) / Math.max(1, a.need), r * 1.5 + type * 2.2);
      const reach = (r: number) => {
        let sum = span - per(r) * a.need;
        for (let i = 0; i < 48; i++) sum += (Math.hypot(per(r) + r * TURN * Math.cos((i / 48) * TURN), r * tall * TURN * Math.sin((i / 48) * TURN)) / 48) * a.need;
        return sum;
      };
      // On cherche le rayon qui loge toutes les lettres.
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
      // Serrées, la première boucle penche à gauche et la seconde à droite : c'est un nœud de cadeau.
      const lean = ([-1, 1][k] ?? 0) * a.pull * 0.66 * r;
      for (let i = 1; i <= 54 && r > u * 0.5; i++) {
        const angle = (i / 54) * TURN;
        place(base + (r * step * i) / 54, r * Math.sin(angle) + lean * (1 - Math.cos(angle)), r * (tall + (1 - tall) * a.pull) * (1 - Math.cos(angle)));
      }
      // Là où les deux brins se croisent, les lettres s'écartent : elles se marcheraient dessus.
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
    // De gauche à droite, par petits bouts : le bout suivant passe par-dessus, comme dans un vrai nœud.
    for (let i = 0; i < count; i += 6) {
      const bit = dots.slice(Math.max(0, i - 1), i + 8);
      const trace = (part: typeof bit) => {
        c.beginPath();
        for (const { x, y } of part) c.lineTo(x, y);
      };
      // Un bout de retard : le suivant repasserait sur les torons.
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
      // Le tour de ficelle qui serre les deux boucles.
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

/** Une adresse, une ficelle, un nœud, une étiquette. */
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
        <input aria-label="Votre adresse trop longue" type="text" inputMode="url" value={typed} onChange={(event) => pick(event.currentTarget.value)} maxLength={200} spellCheck={false} autoComplete="off" className={join(RING, "h-15 min-w-0 flex-1 basis-full rounded-(--press) border-2 border-(--ink) bg-(--paper) px-6 text-[1.125rem] text-ellipsis sm:basis-auto")} />
        <Act type="submit" className="h-15 min-w-36 px-8! text-[1.125rem]! max-sm:w-full">{tied ? "Dénouer" : "Nouer"}</Act>
      </form>
      <p role="status" className="relative z-10 mt-2 text-(--soft)">{typed.trim() && !address ? "Ceci ne ressemble pas à une adresse." : ""}</p>
      <p className="relative z-10 mt-3 flex flex-wrap gap-x-5">
        {LONGS.map(([name, long]) => <Act key={name} kind="bare" onClick={() => pick(long)} aria-pressed={typed === long} className="font-normal!">{name}</Act>)}
      </p>
      <div className="relative h-[32rem] lg:h-[31rem]">
        <Twine text={address} tied={tied} />
        {tied && address && (
          <div className="absolute top-[12%] left-1/2 w-[min(15.5rem,68vw)] -translate-x-1/2">
            <svg viewBox="0 -46 260 418" role="img" aria-label={`Code QR de https://${short}`} className="block w-full origin-top animate-[ficelle-balance_2.2s_ease-out_0.45s_both] motion-reduce:animate-none">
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
        {/* Avant le nœud, ce que coûte la longueur, à la place même où viendra l'adresse courte. */}
        <div className={join(FACTS, "absolute inset-0 max-lg:content-start", !tied && address ? "opacity-100" : "invisible opacity-0")}>
          <p className={BIG}>{address.length} lettre{address.length > 1 && "s"}</p>
          <p className="text-[1.0625rem] leading-snug text-(--soft) lg:col-start-3"><b className="block font-bold text-(--ink)">{address.length > 213 && "Plus de "}{before.size} cases de côté</b>Sur une étiquette de 3&nbsp;cm, une case fait {millimetres(before.size)}&nbsp;mm.</p>
        </div>
        <div aria-live="polite" className={join(FACTS, tied && address ? "opacity-100 delay-500" : "invisible opacity-0")}>
          <div>
            <p className={join(BIG, "break-all")}>{short}</p>
            <Act kind="line" className="mt-4" onClick={() => { void navigator.clipboard?.writeText(`https://${short}`).then(() => setCopied(true), () => undefined); }}><Glyph name={copied ? "check" : "plus"} />{copied ? "Copiée" : "Copier l’adresse"}</Act>
          </div>
          <dl className="grid gap-3 text-[1.0625rem] leading-snug lg:col-start-3">
            <div><dt className="font-bold">{address.length} lettres, puis {short.length + 8}</dt><dd className="text-(--soft)">{address.length > short.length + 8 ? "La même adresse fait toujours le même nœud." : "Celle-ci est déjà courte\u00a0: gardez-la."}</dd></div>
            <div><dt className="font-bold">{address.length > 213 && "Plus de "}{before.size} cases de côté, puis {after.size}</dt><dd className="text-(--soft)">Sur une étiquette de 3&nbsp;cm, une case passe de {millimetres(before.size)} à {millimetres(after.size)}&nbsp;mm.</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}

// --- Le café ------------------------------------------------------------------
interface Drop {
  x: number;
  y: number;
  r: number;
}
/** Les premières gouttes, choisies loin des trois repères. */
const DROPS: readonly Drop[] = [{ x: 18.5, y: 14.2, r: 2.3 }, { x: 12.6, y: 21.4, r: 1.7 }, { x: 24.2, y: 18.9, r: 1.5 }, { x: 14.1, y: 11.3, r: 1.9 }, { x: 19.8, y: 24.6, r: 2.2 }, { x: 11.2, y: 16.2, r: 1.8 }, { x: 24.9, y: 12.1, r: 2 }, { x: 14.6, y: 26.3, r: 2.1 }];
/** Le contour d'une tache : rond, mais pas trop. */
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
/** Ce qu'une tache coûte : une case blanche tachée se lit noire, et tout son octet est faux. Après 560 bits, ce n'est que du remplissage. */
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
  /** Les huit gouttes prévues tombent toujours aux mêmes endroits : au tour suivant, elles s'étalent un peu plus. */
  const more = () => {
    const drop = DROPS[drops.length % DROPS.length] ?? { x: 15, y: 15, r: 2 };
    setDrops([...drops, { ...drop, r: drop.r + Math.floor(drops.length / DROPS.length) * 0.6 }]);
  };
  const fall = (event: MouseEvent<SVGSVGElement>) => {
    // Le code est posé de travers, de trois degrés : on redresse le doigt avant de compter les cases.
    const box = event.currentTarget.getBoundingClientRect();
    const [cos, sin] = [Math.cos(TILT), Math.sin(TILT)];
    const unit = ((COFFEE.size + 8) * (cos + sin)) / box.width;
    const [dx, dy] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    setDrops([...drops, { x: (dx * cos - dy * sin) * unit + COFFEE.size / 2, y: (dx * sin + dy * cos) * unit + COFFEE.size / 2, r: 1.3 + ((drops.length * 7) % 5) * 0.24 }]);
  };
  const state = lost > spare ? "C’est trop. Il ne se lit plus." : corner ? "Un repère est touché\u00a0: beaucoup de lecteurs renonceront." : lost ? "Il se lit encore." : "Il se lit parfaitement.";
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-24">
      <div>
        <Title>Renversez un café dessus</Title>
        <Lead className="mt-6">Un code QR contient de quoi se réparer. Celui-ci porte {COFFEE.fix} octets de secours&nbsp;: il supporte {spare} octets faux, où qu’ils soient. Touchez le code pour faire tomber une goutte.</Lead>
        <p aria-live="polite" className="mt-9 text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-extrabold tracking-[-0.035em]">{state}</p>
        <div className="mt-5 flex gap-[3px]" role="img" aria-label={`${lost} octet${lost > 1 ? "s" : ""} abîmé${lost > 1 ? "s" : ""}, ${spare} réparables`}>
          {Array.from({ length: Math.max(spare + 5, Math.min(26, lost)) }, (_, i) => <span key={i} className={join("h-9 flex-1 rounded-[3px] border-2 transition-colors duration-300 motion-reduce:transition-none", i < lost ? "border-[#5b3212] bg-[#5b3212]" : i < spare ? "border-(--tint)" : "border-dashed border-(--line)", i === spare && "ms-2")} />)}
        </div>
        <p className="mt-3 text-(--soft)">{lost} octet{lost > 1 ? "s" : ""} abîmé{lost > 1 ? "s" : ""} sur 70, {spare} réparables.</p>
        <p className="mt-7 flex flex-wrap gap-3">
          <Act onClick={more}>Une goutte de plus</Act>
          <Act kind="line" onClick={() => setDrops([])}>Éponger</Act>
        </p>
      </div>
      <div className="relative mx-auto w-full max-w-[33rem] rotate-[-3deg] rounded-[6px] bg-[#ffffff] shadow-[0_2px_0_#efdccb,0_30px_60px_-30px_rgb(36_21_10/0.55)]">
        <svg viewBox={`-4 -4 ${COFFEE.size + 8} ${COFFEE.size + 8}`} role="img" aria-label={`Un code QR taché. ${state}`} onClick={fall} className="block w-full cursor-crosshair">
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
      <NavPill name="Ficelle" mark={mark} links={[["Le nœud", "#demo"], ["À quoi ça sert", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Commencer", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-14 sm:px-8 lg:px-12 lg:pt-9">
          <Bench>
            <h1 className="text-[clamp(3rem,7.1vw,6.75rem)] leading-[0.92] font-extrabold tracking-[-0.06em]">Trop long&nbsp;? Faites un nœud</h1>
            <p className="mt-5 text-[1.125rem] leading-snug text-(--soft)">Une adresse qui tient sur une étiquette, un code QR qui se lit d’un coup d’œil. La vôtre est déjà sur la ficelle.</p>
          </Bench>
        </section>
        <ProofNames say="Sur les bocaux, les affiches et les cartons de" names={["Confiturerie Ozanne", "Bal du Canal", "Grainetier Vidal", "Studio Perdrix", "Cycles Faure"]} note="Maisons d’exemple&nbsp;: elles n’existent pas, leurs confitures non plus." />
        <Spill />
        <Rows
          title="Un lien, ça se soigne"
          items={[
            { title: "Des cases plus grosses", text: `Une adresse longue demande un code plus serré. Imprimés à la même taille, celui de gauche a des cases de ${millimetres(WIDE.size)}\u00a0mm, celui de droite de ${millimetres(TIGHT.size)}\u00a0mm. Un téléphone un peu vieux voit la différence.`, figure: <div className="grid grid-cols-2 gap-5">{[WIDE, TIGHT].map((code, i) => <Square key={i} cells={shown(code)} label={i ? "Le code de l’adresse courte" : "Le code de l’adresse longue"} className="w-full rounded-(--round) border border-(--line)" />)}</div> },
            { title: "Huit dessins, un seul retenu", text: "Le même message se dessine de huit façons. Ficelle compte les défauts que la norme pénalise, longues files, gros pavés, faux repères, déséquilibre, et garde le total le plus bas.", figure: <ul className="grid grid-cols-4 gap-x-3 gap-y-5">{TIGHT.drafts.map(({ cells, score }, i) => <li key={i} className={join("text-center tabular-nums", i === TIGHT.best ? "font-bold text-(--tint)" : "text-(--soft)")}><Square cells={cells} label={`Dessin ${i + 1}`} className={join("w-full rounded-[8px] border-3", i === TIGHT.best ? "border-(--tint)" : "border-transparent")} />{score}{i === TIGHT.best && <span className="block text-[0.9375rem]">retenu</span>}</li>)}</ul> },
            { title: "Changer d’avis après l’impression", text: "L’étiquette est collée sur trois mille bocaux, et la page a déménagé\u00a0? On défait le nœud, on le refait ailleurs. Les bocaux ne bougent pas.", figure: <div className="rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] sm:p-8"><p className="font-bold">{HOUSE}figue</p><p className="mt-4 text-(--soft) line-through decoration-2 wrap-anywhere">…/recettes/automne/confiture-de-figues-violettes</p><p className="mt-2 flex items-start gap-2 font-semibold text-(--tint)"><Glyph name="check" className="mt-1" />…/la-figue-est-de-retour</p><p className="mt-5 border-t border-(--line) pt-4 text-(--soft)">Changé à 9&nbsp;h&nbsp;14, suivi à 9&nbsp;h&nbsp;14.</p></div> },
          ]}
        />
        <PlanCards
          tone="card"
          title="À la pelote, ou au mètre"
          plans={[
            { name: "Un bout", price: "0\u00a0€", per: "pour toujours", text: "De quoi étiqueter une étagère.", points: ["50 nœuds", "Les codes QR, sans marque dessus", "Les visites des trente derniers jours"], act: "Prendre un bout" },
            { name: "Une pelote", price: "12\u00a0€", per: "par mois", text: "Votre nom de domaine à la place du nôtre.", points: ["2\u00a0000 nœuds par mois", "Un domaine à vous", "Deux ans de visites", "Les étiquettes par planches, à imprimer"], act: "Prendre une pelote" },
            { name: "La corderie", price: "60\u00a0€", per: "par mois", text: "Pour une équipe, ou un programme de recommandation.", points: ["Nœuds sans compter", "Dix domaines", "Qui a envoyé qui, et ce que cela a rapporté", "Une interface pour vos propres outils"], act: "Visiter la corderie" },
          ]}
          note="Tarifs d’exemple, hors taxes. Un nœud reste noué même si vous arrêtez de payer&nbsp;: une étiquette imprimée est une promesse."
        />
        <FaqSplit
          title="Sans faire de nœuds"
          items={[
            ["Que devient un nœud si vous fermez boutique\u00a0?", "Vous recevez la liste complète, et un petit programme de vingt lignes qui les fait marcher chez vous. Nous l’avons écrit avant le reste."],
            ["Suivez-vous les gens qui passent\u00a0?", "Nous comptons des passages\u00a0: l’heure, le pays, le type d’appareil. Pas d’adresse, pas de profil, rien qui suive quelqu’un d’un nœud à l’autre."],
            ["Puis-je choisir mes quatre lettres\u00a0?", "Oui, et même plus de quatre. «\u00a0/figue\u00a0» se retient mieux que «\u00a0/7Kq2\u00a0», et se dicte au téléphone."],
            ["Un code QR en couleur, c’est possible\u00a0?", "Oui, tant que le foncé reste foncé sur du clair. Ficelle mesure le contraste et refuse le jaune sur blanc, poliment."],
          ]}
        />
        <EndField title="Donnez-nous la plus longue" lead="Celle que vous n’osez pas envoyer par message." label="Votre adresse" hint="https://" act="Nouer" done={(value) => { const long = neat(value); const gain = long.length - 28; return !long ? "Ceci ne ressemble pas à une adresse." : gain > 1 ? `${HOUSE}${knot(long)}, soit ${gain} lettres de moins. Rien n’est parti d’ici.` : "Celle-ci est déjà courte\u00a0: gardez-la. Rien n’est parti d’ici."; }} />
      </main>
      <FootLine name="Ficelle" mark={mark} links={[["Le nœud", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Ficelle et ses clients sont imaginaires, et les adresses en «&nbsp;.example&nbsp;» ne mènent nulle part&nbsp;: elles sont réservées aux exemples. Les codes QR sont vrais, calculés dans la page, correction d’erreurs comprise. Sortez votre téléphone." />
    </div>
  );
}
