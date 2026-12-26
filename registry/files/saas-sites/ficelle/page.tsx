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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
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
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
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

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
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
