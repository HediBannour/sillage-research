"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Choice, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#0d1f3c",
  card: "#152c50",
  ink: "#eaf6f4",
  soft: "#a8bcd4",
  line: "#2c4870",
  tint: "#6ff0bd",
  onTint: "#062a20",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  dark: true,
  round: 14,
  press: 8,
  weight: 640,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

// --- Mille ventes d'exemple, et de quoi les interroger ----------------------
type Cell = string | number;
type Row = Record<string, Cell>;
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(8);
const GOODS = [["Graines", 9, 0.3], ["Mangeoire", 34, 0.16], ["Nichoir", 28, 0.18], ["Jumelles", 149, 0.07], ["Guide", 22, 0.14], ["Abreuvoir", 41, 0.09], ["Perchoir", 16, 0.06]] as const;
const TOWNS = ["Lyon", "Nantes", "Lille", "Bastia"];
/** Les noms des colonnes ne s'écrivent qu'ici : la requête et le code lisent les mêmes. */
const COLUMNS: readonly string[] = ["heure", "ville", "article", "quantite", "montant"];
const [HOUR = "", TOWN = "", , , SUM = ""] = COLUMNS;
const SALES: readonly Row[] = Array.from({ length: 1000 }, () => {
  let at = roll();
  const [good, price] = GOODS.find(([, , part]) => (at -= part) < 0) ?? GOODS[0];
  const many = 1 + Math.floor(roll() ** 3 * 5);
  const cells = [Math.floor(7 + 8 * (roll() + roll())), TOWNS[Math.floor(roll() ** 1.4 * 4)] ?? "Lyon", good, many, price * many];
  return Object.fromEntries(COLUMNS.map((name, i) => [name, cells[i] ?? ""]));
});
type Reader = (row: Row, group: readonly Row[]) => Cell;
type Test = (row: Row) => boolean;
const add = (list: number[]) => list.reduce((a, b) => a + b, 0);
const FOLDS: Record<string, (list: number[]) => number> = { count: (list) => list.length, sum: add, avg: (list) => add(list) / Math.max(1, list.length), min: (list) => Math.min(...list), max: (list) => Math.max(...list) };
const TESTS: Record<string, (a: Cell, b: Cell) => boolean> = {
  "=": (a, b) => a === b, "<>": (a, b) => a !== b, "!=": (a, b) => a !== b, "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b,
  like: (a, b) => new RegExp(`^${String(b).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("%", ".*").replaceAll("_", ".")}$`, "iu").test(String(a)),
};

/** Un petit SQL, lu mot à mot puis exécuté sur les mille ventes. Les fautes se disent en français. */
function ask(text: string, given: Record<string, string>): { names: string[]; rows: Cell[][] } {
  const bits = text.match(/'(?:[^']|'')*'|:\w+|\d+(?:\.\d+)?|[\p{L}_][\p{L}\d_]*|<>|!=|<=|>=|\S/gu) ?? [];
  let at = 0;
  let folded = false;
  const low = () => (bits[at] ?? "").toLowerCase();
  const where = () => (bits[at] ? `avant «\u00a0${bits[at]}\u00a0»` : "à la fin");
  const take = (...words: string[]) => {
    const found = words.every((word, i) => (bits[at + i] ?? "").toLowerCase() === word);
    if (found) at += words.length;
    return found;
  };
  const need = (...words: string[]) => {
    if (!take(...words)) throw new Error(`On attendait «\u00a0${words.join(" ")}\u00a0» ${where()}.`);
  };
  const column = () => {
    const name = low();
    if (!name) throw new Error("Il manque un nom de colonne à la fin.");
    if (!COLUMNS.includes(name)) throw new Error(`La colonne «\u00a0${name}\u00a0» n’existe pas. Il y a\u00a0: ${COLUMNS.join(", ")}.`);
    at++;
    return name;
  };
  const figure = () => {
    const name = column();
    if (typeof SALES[0]?.[name] !== "number") throw new Error(`«\u00a0${name}\u00a0» n’est pas une colonne de nombres.`);
    return name;
  };
  const value = (): Reader => {
    const bit = bits[at] ?? "";
    const fold = FOLDS[low()];
    if (bits[at + 1] === "(" && (fold || low() === "round")) {
      at += 2;
      if (!fold) {
        const inside = value();
        need(")");
        return (row, group) => Math.round(Number(inside(row, group)));
      }
      folded = true;
      const counts = fold === FOLDS.count;
      const key = !counts ? figure() : take("*") ? "" : column();
      need(")");
      // Sans aucune ligne, compter donne zéro. Le reste ne donne rien : NaN, que JSON écrit « null ».
      return (_, group) => (counts || group.length ? fold(group.map((row) => Number(row[key]))) : Number.NaN);
    }
    if (/^[\p{L}_]/u.test(bit)) {
      const key = column();
      return (row) => row[key] ?? "";
    }
    at++;
    if (/^\d/.test(bit)) return () => Number(bit);
    if (bit.startsWith("'")) return () => bit.slice(1, -1).replaceAll("''", "'");
    if (bit.startsWith(":")) {
      const word = given[bit.slice(1)] ?? "";
      return () => (word.trim() && Number.isFinite(Number(word)) ? Number(word) : word);
    }
    throw new Error(bit ? `«\u00a0${bit}\u00a0» n’a pas sa place ici.` : "La requête s’arrête trop tôt.");
  };
  const check = (): Test => {
    if (take("(")) {
      const inside = either();
      need(")");
      return inside;
    }
    const left = value();
    const test = TESTS[low()];
    if (!test) throw new Error(`On attendait une comparaison ${where()}.`);
    at++;
    const right = value();
    return (row) => test(left(row, []), right(row, []));
  };
  const chain = (word: string, next: () => Test, both: (a: boolean, b: () => boolean) => boolean) => (): Test => {
    let left = next();
    while (take(word)) {
      const [a, b] = [left, next()];
      left = (row) => both(a(row), () => b(row));
    }
    return left;
  };
  const either: () => Test = chain("or", chain("and", check, (a, b) => a && b()), (a, b) => a || b());

  if (!bits.length) throw new Error("La requête est vide. Elle commence par «\u00a0select\u00a0».");
  need("select");
  const items: { name: string; read: Reader }[] = [];
  do {
    if (take("*")) {
      for (const key of COLUMNS) items.push({ name: key, read: (row) => row[key] ?? "" });
      continue;
    }
    const from = at;
    const read = value();
    let name = bits.slice(from, at).join("").toLowerCase();
    if (take("as")) name = (bits[at++] ?? "").toLowerCase();
    items.push({ name, read });
  } while (take(","));
  need("from", "ventes");
  const kept = take("where") ? SALES.filter(either()) : SALES;
  const keys: string[] = [];
  if (take("group", "by")) do keys.push(column()); while (take(","));
  const groups = new Map<unknown, Row[]>();
  for (const row of kept) {
    const id = keys.length || folded ? keys.map((key) => row[key]).join("|") : row;
    const group = groups.get(id);
    if (group) group.push(row);
    else groups.set(id, [row]);
  }
  if (folded && !keys.length && !groups.size) groups.set("", []);
  let rows = [...groups.values()].map((group) => ({ group, cells: items.map(({ read }) => read(group[0] ?? {}, group)) }));
  const ways: ((a: (typeof rows)[number], b: (typeof rows)[number]) => number)[] = [];
  if (take("order", "by"))
    do {
      // Un alias, un rang comme « order by 2 », ou un calcul que la réponse ne montre pas.
      const by = /^\d+$/.test(low()) ? Number(low()) - 1 : items.findIndex(({ name }) => name === low() && bits[at + 1] !== "(");
      const other = by < 0 ? value() : (at++, null);
      const way = take("desc") ? -1 : (take("asc"), 1);
      const read = ({ group, cells }: (typeof rows)[number]) => (other ? other(group[0] ?? {}, group) : cells[by]) ?? "";
      ways.push((a, b) => way * (typeof read(a) === "number" ? Number(read(a)) - Number(read(b)) : String(read(a)).localeCompare(String(read(b)), "fr")));
    } while (take(","));
  rows.sort((a, b) => ways.reduce((gap, way) => gap || way(a, b), 0));
  if (take("limit")) {
    const most = Number(bits[at++]);
    if (!Number.isInteger(most)) throw new Error("«\u00a0limit\u00a0» attend un nombre entier.");
    rows = rows.slice(0, most);
  }
  take(";");
  if (at < bits.length) throw new Error(`«\u00a0${bits[at]}\u00a0» n’a pas sa place ici.`);
  return { names: items.map(({ name }) => name), rows: rows.map(({ cells }) => cells) };
}
const PINK = /('(?:[^']|'')*'?|:\w+)|\b(select|from|where|group|order|by|as|and|or|like|limit|desc|asc)\b|\b(sum|count|avg|min|max|round)\b/gi;
/** Les mots du langage en menthe, les réglages en rose, le reste en clair. */
function painted(text: string): ReactNode[] {
  let from = 0;
  const out: ReactNode[] = [];
  for (const found of text.matchAll(PINK)) {
    out.push(text.slice(from, found.index), <span key={found.index} className={found[1] ? "text-[#ffb199]" : found[2] ? "text-(--tint)" : "text-[#9fc9ff]"}>{found[0]}</span>);
    from = found.index + found[0].length;
  }
  return [...out, text.slice(from), "\n"];
}

// --- Les oiseaux ------------------------------------------------------------
interface Bird {
  key: string;
  x: number;
  y: number;
  from: readonly [number, number];
  /** Le vol, de 0 à 1 ; il attend un peu son tour. */
  t: number;
  goal: readonly [number, number];
  gone: boolean;
}
/** Un pinson des arbres : calotte ardoise, gorge rose, deux barres blanches à l'aile. */
function finch(c: CanvasRenderingContext2D, x: number, y: number, size: number, flap: number | null, open: number) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  const shape = (fill: string, draw: () => void) => {
    c.fillStyle = fill;
    c.beginPath();
    draw();
    c.fill();
  };
  const tilt = flap === null ? -0.62 : -0.16;
  c.save();
  c.translate(0, flap === null ? -40 : -20);
  c.rotate(tilt);
  shape("#2f4f7c", () => { c.moveTo(-24, 0); c.lineTo(-74, 6); c.lineTo(-72, 17); c.lineTo(-20, 13); });
  shape("#eaf6f4", () => { c.moveTo(-34, 11); c.lineTo(-73, 15); c.lineTo(-72, 19); c.lineTo(-26, 15); });
  shape("#ee9076", () => c.ellipse(0, 0, 36, 22, 0, 0, 7));
  shape("#f6c4b1", () => c.ellipse(-12, 12, 20, 9, 0.1, 0, 7));
  if (flap === null) {
    shape("#28456f", () => { c.moveTo(14, -14); c.bezierCurveTo(0, -26, -34, -18, -58, 6); c.bezierCurveTo(-30, 12, 6, 14, 14, -14); });
    shape("#eaf6f4", () => { c.moveTo(8, -16); c.lineTo(-2, 6); c.lineTo(-9, 7); c.lineTo(0, -18); });
    shape("#eaf6f4", () => { c.moveTo(-10, -17); c.lineTo(-20, 7); c.lineTo(-25, 7); c.lineTo(-16, -15); });
  } else {
    const up = Math.sin(flap);
    shape("#28456f", () => { c.moveTo(16, -10); c.quadraticCurveTo(0, -20 - 52 * up, -34, -16 - 66 * up); c.quadraticCurveTo(-22, -4 - 18 * up, -16, 4); });
    shape("#eaf6f4", () => { c.moveTo(6, -14 - 12 * up); c.lineTo(-20, -15 - 40 * up); c.lineTo(-19, -9 - 28 * up); c.lineTo(4, -8 - 4 * up); });
  }
  c.restore();
  const [hx, hy] = flap === null ? [25, -68] : [35, -28];
  shape("#7fa6cc", () => c.arc(hx, hy, 18, 0, 7));
  shape("#ee9076", () => c.ellipse(hx + 3, hy + 7, 13, 11, 0.3, 0, 7));
  shape("#cfdcea", () => { c.moveTo(hx + 14, hy - 5 - open * 3); c.lineTo(hx + 31, hy - 2 - open * 8); c.lineTo(hx + 15, hy + 2); });
  shape("#a9bdd4", () => { c.moveTo(hx + 14, hy + 1); c.lineTo(hx + 29, hy + 1 + open * 8); c.lineTo(hx + 13, hy + 7 + open * 2); });
  shape("#0d1f3c", () => c.arc(hx + 7, hy - 3, 3.2, 0, 7));
  shape("#fff", () => c.arc(hx + 8, hy - 4, 1.1, 0, 7));
  if (flap === null) {
    c.strokeStyle = "#c98f7c";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-2, -20);
    c.lineTo(0, 0);
    c.moveTo(8, -22);
    c.lineTo(9, 0);
    c.stroke();
  }
  c.restore();
}
const STARS = Array.from({ length: 70 }, () => [roll(), roll() ** 1.6, 0.4 + roll() * 0.9, roll() * 6] as const);
const SPREE = [
  ["article", "Par article", "select article,\n  sum(montant) as total\nfrom ventes\nwhere ville = :ville\ngroup by article\norder by total desc\nlimit 7"],
  ["heure", "Heure par heure", "select heure,\n  count(*) as ventes\nfrom ventes\nwhere ville = :ville\ngroup by heure\norder by heure"],
  ["panier", "Le panier moyen", "select ville,\n  round(avg(montant)) as panier\nfrom ventes\nwhere article <> 'Jumelles'\ngroup by ville\norder by panier desc"],
] as const;
/** Le total des deux réponses comparées plus bas : le même, puisque c'est la même requête. */
const LYON = `7 lignes, ${add(ask(SPREE[0][2], { [TOWN]: "Lyon" }).rows.map(([, sum]) => Number(sum))).toLocaleString("fr-FR")}\u00a0€`;
const [LINE, MOST] = [28, 24];

function Aviary({ children }: { children: ReactNode }) {
  const air = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const perch = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<string>(SPREE[0][2]);
  const [given, setGiven] = useState<Record<string, string>>({ [TOWN]: "Lyon" });
  const [spent, setSpent] = useState<{ ms: number; of: unknown } | null>(null);
  const [loud, setLoud] = useState(false);
  const sound = useRef<AudioContext | null>(null);
  const flock = useRef<{ of: unknown; birds: Bird[]; bounce: number[]; push: number[]; song: number | null }>({ of: null, birds: [], bounce: [0, 0, 0, 0, 0], push: [0, 0, 0, 0, 0], song: null });

  const { answer, error } = useMemo(() => {
    try {
      return { answer: ask(text, given), error: "" };
    } catch (problem) {
      return { answer: null, error: problem instanceof Error ? problem.message : "Requête illisible." };
    }
  }, [text, given]);
  // Tant que la requête ne se lit pas, la dernière réponse juste reste sur les fils.
  const [kept, setKept] = useState(answer);
  if (answer && answer !== kept) setKept(answer);
  const { names = [], rows = [] } = kept ?? {};
  const wanted = [...new Set([...text.matchAll(/:(\w+)/g)].map(([, name = ""]) => name))];
  const high = rows[0]?.findLastIndex((cell) => typeof cell === "number") ?? -1;
  const said = (cell: Cell = "") => (Number.isNaN(cell) ? "null" : String(cell));
  // Un nombre seul prend pour nom sa colonne.
  const notes = rows.slice(0, MOST).map((cells) => ({ name: high ? said(cells[0]) : (names[0] ?? ""), value: Number(cells[high]) || 0, shown: high < 0 ? "" : Number.isNaN(cells[high]) ? "null" : Number(cells[high]).toLocaleString("fr-FR") }));
  const most = Math.max(1, ...notes.map(({ value }) => value));

  useEffect(() => () => {
    void sound.current?.close();
    sound.current = null;
  }, []);
  const call = () => {
    if (!answer) return;
    const start = performance.now();
    for (let i = 0; i < 40; i++) ask(text, given);
    setSpent({ ms: (performance.now() - start) / 40, of: answer });
  };
  // La mesure vaut pour cette requête. La suivante attend la sienne.
  const took = spent && spent.of === answer ? spent.ms : null;
  const sing = () => {
    flock.current.song = 0;
    if (!loud) return;
    const audio = (sound.current ??= new AudioContext());
    notes.forEach(({ value }, i) => {
      const [tone, gain, when] = [audio.createOscillator(), audio.createGain(), audio.currentTime + 0.05 + i * 0.19];
      const pitch = 1650 * 2 ** ((value / most) * 1.25);
      tone.frequency.setValueAtTime(pitch * 1.12, when);
      tone.frequency.exponentialRampToValueAtTime(pitch * 0.94, when + 0.13);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.09, when + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
      tone.connect(gain).connect(audio.destination);
      tone.start(when);
      tone.stop(when + 0.18);
    });
  };
  useTour(bench, [
    [1900, sing],
    [2600, () => setGiven({ [TOWN]: "Bastia" })],
    [2800, () => setText(SPREE[1][2])],
    [2600, () => setGiven({ [TOWN]: "Lyon" })],
    [2400, () => setText(SPREE[0][2])],
    [1500, call],
    [1600, sing],
  ], 0.3);

  useDrawing(air, (c, { width, height, dpr, time, delta, still }) => {
    const [box, zone, s] = [desk.current, perch.current, flock.current];
    if (!box || !zone) return false;
    c.scale(dpr, dpr);
    const [w, h] = [width / dpr, height / dpr];
    for (const [x, y, size, phase] of STARS) {
      c.fillStyle = `rgb(214 232 255 / ${0.35 + 0.25 * Math.sin(time * 1.4 + phase)})`;
      c.fillRect(x * w, y * h * 0.7, size * 1.6, size * 1.6);
    }
    const wide = zone.offsetLeft > box.offsetLeft + 40;
    const [x0, x1] = wide ? [box.offsetLeft + box.offsetWidth, w + 30] : [-20, w + 20];
    const top = wide ? box.offsetTop + 76 : zone.offsetTop + 58;
    const [first, last] = [zone.offsetLeft + (wide ? 46 : 22), zone.offsetLeft + zone.offsetWidth - (wide ? 30 : 22)];
    const wireY = (wire: number, x: number) => {
      const t = (x - x0) / (x1 - x0);
      return top + wire * LINE + t * wire * 9 - t * 26 + 4 * t * (1 - t) * (34 + wire * 5 + (s.bounce[wire] ?? 0) + Math.sin(time * 0.9 + wire * 0.7) * 1.4);
    };
    for (let wire = 0; wire < 5; wire++) {
      s.push[wire] = ((s.push[wire] ?? 0) - (s.bounce[wire] ?? 0) * 190 * delta) * Math.exp(-delta * 3.4);
      s.bounce[wire] = still ? 0 : (s.bounce[wire] ?? 0) + (s.push[wire] ?? 0) * delta;
      c.strokeStyle = "#6ff0bd";
      c.globalAlpha = 0.86;
      c.lineWidth = 1.7;
      c.beginPath();
      for (let x = x0; x <= x1; x += 12) c.lineTo(x, wireY(wire, x));
      c.stroke();
      c.globalAlpha = 1;
      if (wide) {
        c.fillStyle = "#6ff0bd";
        c.beginPath();
        c.arc(x0, wireY(wire, x0), 5, 0, 7);
        c.fill();
      }
    }
    // Une nouvelle réponse : ceux qui restent changent de fil, les autres s'envolent.
    const slot = (last - first) / Math.max(1, notes.length);
    const size = Math.min(wide ? 84 : 50, Math.max(24, slot * 1.05));
    const spots = notes.map(({ value }, i) => {
      const x = first + (i + 0.5) * slot;
      const wire = 4 - Math.min(4, Math.floor((value / most) * 5));
      return { x, wire, y: wireY(wire, x) };
    });
    const stamp = `${kept ? names.join() : ""}|${notes.map(({ name, value }) => `${name}${value}`).join()}|${Math.round(w)}`;
    if (s.of !== stamp) {
      s.of = stamp;
      const old = new Map(s.birds.filter(({ gone }) => !gone).map((bird) => [bird.key, bird]));
      s.birds = [
        ...notes.map(({ name }, i): Bird => {
          const known = old.get(name);
          old.delete(name);
          const { x, y } = spots[i] ?? { x: 0, y: 0 };
          const from = known ? ([known.x, known.y] as const) : ([w + 60 + i * 34, top - 150 + (i % 3) * 50] as const);
          return { key: name, x: from[0], y: from[1], from, t: -i * 0.09, goal: [x, y], gone: false };
        }),
        ...[...old.values()].map((bird): Bird => ({ ...bird, from: [bird.x, bird.y], t: 0, goal: [w + 90, top - 240], gone: true })),
      ];
    }
    if (s.song !== null) s.song = s.song > notes.length * 0.19 + 0.6 ? null : s.song + delta;
    s.birds = s.birds.filter((bird, i) => {
      const spot = bird.gone ? null : spots[i];
      const before = bird.t;
      bird.t = still ? 1 : Math.min(1, bird.t + delta / (bird.gone ? 1.5 : 1.05));
      if (spot) bird.goal = [spot.x, spot.y];
      const t = Math.max(0, bird.t);
      const ease = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      const [[fx, fy], [gx, gy]] = [bird.from, bird.goal];
      bird.x = fx + (gx - fx) * ease;
      bird.y = fy + (gy - fy) * ease - Math.sin(Math.PI * t) * Math.min(90, 26 + Math.hypot(gx - fx, gy - fy) * 0.25);
      if (spot && before < 1 && bird.t === 1) s.push[spot.wire] = (s.push[spot.wire] ?? 0) + 55;
      const turn = s.song === null ? -1 : s.song - i * 0.19;
      const singing = turn > 0 && turn < 0.34 ? Math.sin((turn / 0.34) * Math.PI) : 0;
      const flying = t < 1 && t > 0;
      finch(c, bird.x, bird.y - singing * 7, size, flying || t === 0 ? time * 34 + i : null, singing);
      if (singing) {
        c.strokeStyle = "#6ff0bd";
        c.lineWidth = 2;
        for (const ring of [1, 2, 3]) {
          c.globalAlpha = singing * (1 - ring * 0.24);
          c.beginPath();
          c.arc(bird.x + size * 0.52, bird.y - size * 0.7, size * (0.12 + ring * 0.13), -0.9, 0.5);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      return !(bird.gone && bird.t === 1);
    });
    // Sous les fils : le nom et la valeur, tant qu'il y a la place. Au téléphone, un nom trop long se met en biais.
    const foot = zone.offsetTop + zone.offsetHeight - (wide ? 34 : 70);
    notes.forEach(({ name, shown }, i) => {
      const x = first + (i + 0.5) * slot;
      const fit = (word: string, font: string, fill: string, y: number) => {
        c.font = font;
        c.fillStyle = fill;
        while (word.length > 1 && c.measureText(word).width > slot - 5) word = word.slice(0, -1);
        c.fillText(word, x, y);
      };
      c.textAlign = "center";
      fit(shown, "640 15px 'Archivo Variable', sans-serif", "#eaf6f4", foot + (wide ? 20 : 0));
      c.font = "500 15px 'Archivo Variable', sans-serif";
      if (wide || c.measureText(name).width < slot - 5) return fit(name, c.font, "#a8bcd4", foot + (wide ? 0 : 20));
      c.save();
      c.translate(x + 8, foot + 17);
      c.rotate(-0.7);
      c.textAlign = "right";
      c.fillStyle = "#a8bcd4";
      c.fillText(name, 0, 0);
      c.restore();
    });
    return true;
  });

  return (
    <section data-part="hero" className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#0d1f3c_30%,#173a63_78%,#0d1f3c)] px-5 pt-12 pb-(--air) sm:px-8 lg:px-12 lg:pt-16">
      {/* Le canvas prend la taille du contenu de son hôte : celui-ci n'a donc aucune marge. */}
      <div ref={air} aria-hidden className="absolute inset-0 -z-10" />
      <div className="mx-auto max-w-(--wide)">
        {children}
        <div ref={bench} id="demo" data-part="demo" className="mt-10 grid scroll-mt-20 gap-x-0 gap-y-4 lg:grid-cols-[31rem_1fr]">
          <div ref={desk} className="min-w-0 self-start rounded-(--round) border border-(--line) bg-(--card)">
            <p className="flex h-12 items-center justify-between gap-3 border-b border-(--line) px-5 text-[0.9375rem]"><span className="font-semibold">Votre requête</span><span className="text-(--soft)">1&nbsp;000 ventes d’exemple</span></p>
            <div className="relative">
              <pre aria-hidden style={{ lineHeight: `${LINE}px` }} className={join(CODE, "min-h-56 overflow-hidden px-5 py-3.5 text-[1rem] whitespace-pre")}>{painted(text)}</pre>
              <textarea value={text} onScroll={({ currentTarget: field }) => field.previousElementSibling?.scrollTo(field.scrollLeft, field.scrollTop)} onChange={(event) => setText(event.currentTarget.value)} aria-label="La requête, à modifier" aria-describedby="pinson-dit" spellCheck={false} autoCapitalize="off" style={{ lineHeight: `${LINE}px` }} className={join(RING, CODE, "absolute inset-0 size-full resize-none overflow-auto bg-transparent px-5 py-3.5 text-[1rem] whitespace-pre text-transparent caret-(--ink) outline-offset-0! selection:bg-[#6ff0bd55]")} />
            </div>
            <p id="pinson-dit" aria-live="polite" className={join("min-h-12 border-t border-(--line) px-5 py-3 text-[0.9375rem] leading-snug", error ? "text-[#ffb199]" : "text-(--soft)")}>{error || (rows.length ? `${rows.length.toLocaleString("fr-FR")} ligne${rows.length > 1 ? "s" : ""} en réponse${rows.length > MOST ? `, dont ${MOST} sur les fils` : ""}. ${high < 0 ? "Aucun nombre à comparer\u00a0: tous sur le fil du bas." : "Plus la valeur est grande, plus le fil est haut."}` : `Aucune ligne en réponse\u00a0: les fils restent vides.${wanted.includes(TOWN) && !TOWNS.includes(given[TOWN] ?? "") ? ` Les villes d’exemple\u00a0: ${TOWNS.join(", ")}.` : ""}`)}</p>
          </div>
          <div ref={perch} aria-hidden className="h-[21.5rem] max-lg:order-first lg:h-auto lg:min-h-[21rem]" />
          <Choice<string> label="Une requête toute prête" options={SPREE.map(([key, name]) => [key, name] as const)} value={SPREE.find(([, , one]) => one === text)?.[0] ?? ""} onChange={(key) => setText(SPREE.find(([one]) => one === key)?.[2] ?? text)} />
          {/* Au téléphone, juste sous les oiseaux : plus bas, on les ferait chanter sans les voir. */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 max-lg:order-first lg:justify-end"><Act kind="line" onClick={sing}><Glyph name="play" />Faire chanter la réponse</Act><Flip label="avec le son" on={loud} onChange={setLoud} className="w-auto! gap-3!" /></div>
          <div className="mt-3 rounded-(--round) bg-(--tint) p-2 text-(--on-tint) lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className={join(CODE, "flex min-w-0 flex-wrap items-center gap-y-1 px-3 text-[1rem] max-sm:w-full max-sm:py-1.5 sm:flex-1 sm:text-[1.1875rem]")}>
                <span>https://api.pinson.example/</span><span>ventes.json{wanted.length ? "?" : ""}</span>
                {wanted.map((name, i) => (
                  <label key={name} className="flex items-center">
                    <span>{i ? "&" : ""}{name}=</span>
                    <input value={given[name] ?? ""} onChange={(event) => setGiven({ ...given, [name]: event.currentTarget.value })} list={name === TOWN ? "pinson-villes" : undefined} aria-label={`Valeur de ${name}`} autoComplete="off" className="h-11 w-28 rounded-(--press) border-2 border-(--on-tint) bg-transparent px-2 font-[inherit] text-[1em] focus-visible:bg-[#ffffff59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--on-tint)" />
                  </label>
                ))}
                <datalist id="pinson-villes">{TOWNS.map((town) => <option key={town} value={town} />)}</datalist>
              </p>
              <button type="button" onClick={call} disabled={Boolean(error)} className="min-h-13 cursor-pointer rounded-(--press) bg-(--on-tint) px-7 max-sm:w-full text-[1.0625rem] font-semibold text-(--tint) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--on-tint) disabled:cursor-default disabled:opacity-50">Appeler</button>
            </div>
          </div>
          <pre tabIndex={0} role="region" aria-label="La réponse" className={join(RING, CODE, "h-44 overflow-auto rounded-(--round) border border-(--line) bg-[#0a1830] p-5 text-[0.9375rem] leading-relaxed [scrollbar-width:thin] lg:h-40")}>{rows.length ? `[\n${rows.slice(0, 60).map((row) => `  ${JSON.stringify(Object.fromEntries(names.map((name, i) => [name, row[i]])))}`).join(",\n")}${rows.length > 60 ? `,\n  … ${(rows.length - 60).toLocaleString("fr-FR")} de plus` : ""}\n]` : "[]"}</pre>
          <p aria-live="polite" className="self-center text-[1.125rem] leading-snug lg:ps-10">{took === null ? "Appelez l’adresse\u00a0: la requête s’exécute quarante fois, et la moyenne s’affiche ici." : <><b className="text-[clamp(2rem,4vw,3rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{took.toLocaleString("fr-FR", { maximumFractionDigits: 2 })}&nbsp;ms</b><br /><span className="text-(--soft)">par réponse, mesuré à l’instant sur votre machine. Sans le trajet du réseau, que nous ne pouvons pas inventer.</span></>}</p>
        </div>
      </div>
    </section>
  );
}

// --- Les nichoirs : lire moins pour répondre plus vite ----------------------
const HUNTS = {
  evening: { name: "Après 20\u00a0h", key: HOUR, may: (_: Cell, max: Cell) => Number(max) >= 20, hit: (row: Row) => Number(row[HOUR]) >= 20 },
  lille: { name: "À Lille", key: TOWN, may: (min: Cell, max: Cell) => String(min) <= "Lille" && String(max) >= "Lille", hit: (row: Row) => row[TOWN] === "Lille" },
  large: { name: "Plus de 150\u00a0€", key: SUM, may: (_: Cell, max: Cell) => Number(max) > 150, hit: (row: Row) => Number(row[SUM]) > 150 },
} as const;
type Hunt = keyof typeof HUNTS;
const RANKS: readonly (readonly [string, string])[] = [["", "Comme elles arrivent"], [HOUR, "Par heure"], [TOWN, "Par ville"], [SUM, "Par montant"]];

function Nests() {
  const [hunt, setHunt] = useState<Hunt>("evening");
  const [rank, setRank] = useState("");
  const { key, may, hit } = HUNTS[hunt];
  const nests = useMemo(() => {
    const sorted = !rank ? SALES : [...SALES].sort((a, b) => ((a[rank] ?? 0) < (b[rank] ?? 0) ? -1 : (a[rank] ?? 0) > (b[rank] ?? 0) ? 1 : 0));
    return Array.from({ length: 40 }, (_, i) => sorted.slice(i * 25, i * 25 + 25));
  }, [rank]);
  const marks = nests.map((nest) => {
    const values = nest.map((row) => row[key] ?? 0).sort((a, b) => (typeof a === "number" ? a - Number(b) : a < b ? -1 : 1));
    const [min = 0, max = 0] = [values[0], values.at(-1)];
    return { min, max, open: may(min, max) };
  });
  const open = marks.filter((one) => one.open).length;
  const short = (cell: Cell) => (typeof cell === "number" ? String(cell) : cell.slice(0, 3));
  return (
    <Part name="extra" tone="card">
      <Title className="max-w-[16em]">Aller vite, c’est surtout savoir où ne pas chercher</Title>
      <Lead className="mt-5">Les mille ventes dorment dans quarante nichoirs de vingt-cinq. Sur chaque porte, la plus petite et la plus grande valeur. Bien rangés, on n’en ouvre que quelques-uns.</Lead>
      <div className="mt-8 grid gap-x-12 gap-y-5 lg:grid-cols-2">
        <div><p className="mb-2 text-(--soft)">On cherche les ventes…</p><Choice label="Ce que l’on cherche" options={(Object.keys(HUNTS) as Hunt[]).map((one) => [one, HUNTS[one].name] as const)} value={hunt} onChange={setHunt} /></div>
        <div><p className="mb-2 text-(--soft)">…rangées</p><Choice label="L’ordre de rangement" options={RANKS} value={rank} onChange={setRank} /></div>
      </div>
      <ul aria-label={`${open} nichoirs ouverts sur 40`} className="mt-9 grid grid-cols-8 gap-x-1.5 gap-y-4 sm:grid-cols-10 lg:grid-cols-20">
        {marks.map(({ min, max, open: lit }, i) => (
          <li key={i} style={{ transitionDelay: `${i * 9}ms` }} className={join("text-center transition-[color,translate] duration-300 motion-reduce:transition-none", lit ? "text-(--tint)" : "translate-y-1 text-[#35547f]")}>
            <svg viewBox="0 0 48 56" aria-hidden className="mx-auto w-full max-w-14">
              <path d="M8 22v28a3 3 0 003 3h26a3 3 0 003-3V22z" fill={lit ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.5" />
              <path d="M3 25L24 4l21 21" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="24" cy="32" r="7.5" fill={lit ? "#062a20" : "none"} stroke="currentColor" strokeWidth={lit ? 0 : 2.5} />
              {lit && <><circle cx="24" cy="33" r="5.5" fill="#ee9076" /><path d="M22 34l6 2-6 1.5z" fill="#eaf6f4" /><circle cx="22.5" cy="31.5" r="1.2" fill="#062a20" /></>}
              <path d="M24 44v5" stroke={lit ? "#062a20" : "currentColor"} strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span className="mt-1 block text-[0.8125rem] leading-tight text-(--soft) tabular-nums">{min === max ? short(min) : `${short(min)}–${short(max)}`}</span>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-8 text-[clamp(1.25rem,2.4vw,1.75rem)] leading-snug tracking-[-0.02em]">{open} nichoir{open > 1 ? "s" : ""} ouvert{open > 1 ? "s" : ""} sur 40&nbsp;: {(open * 25).toLocaleString("fr-FR")} ventes lues pour en trouver {SALES.filter(hit).length}. <span className="text-(--soft)">{open === 40 ? "Rangez-les autrement, pour voir." : open === 39 ? "Une porte est restée fermée." : `${40 - open} portes sont restées fermées.`}</span></p>
    </Part>
  );
}

const slate = join(CODE, "overflow-x-auto rounded-[10px] bg-[#0a1830] p-4 text-[0.9375rem] leading-relaxed [scrollbar-width:thin]");
export function PinsonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8"><path d="M1 20.5h22" stroke="#6ff0bd" strokeWidth="1.8" strokeLinecap="round" /><path d="M1 17l7-4.5C9 7 12 4.5 15.5 4.5c2.6 0 4.3 1.5 4.7 3.5L23 9.2l-2.9 1c-.4 5-3.6 8.3-8.1 8.3-2.5 0-4.3-.7-5.5-1.9z" fill="#ee9076" /><path d="M12 5.8c1-.9 2.2-1.3 3.5-1.3 2.3 0 4 1.3 4.6 3.2-3 .8-6 .2-8.1-1.9z" fill="#7fa6cc" /><circle cx="17.3" cy="7.6" r=".9" fill="#0d1f3c" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Pinson" mark={mark} links={[["L’essai", "#demo"], ["Ce qu’il fait", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser une requête", "#debut"]} />
      <main>
        <Aviary>
          <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1.55fr_1fr]">
            <h1 className="text-[clamp(2.75rem,6.6vw,6rem)] leading-[0.94] font-(--title-weight) tracking-[-0.05em]">Une requête posée devient une adresse</h1>
            <div>
              <Lead>Vous écrivez du SQL. Pinson en fait une adresse que votre site, votre application ou votre collègue appelle, et qui répond tout de suite.</Lead>
              <p className="mt-5"><Go href="#debut">Poser une requête</Go></p>
            </div>
          </div>
        </Aviary>
        <Nests />
        <Bento
          title="Entre la requête et l’adresse, plus rien à construire"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Un fichier, relu comme du code", text: "La requête vit dans votre dépôt. On la compare, on la commente, on revient en arrière.", figure: <pre className={slate}><span className="text-(--soft)">{"  from ventes\n"}</span><span className="block bg-[#ee907626] text-[#ffc3b1]">{"- where ville = 'Lyon'\n"}</span><span className="block bg-[#6ff0bd1f] text-(--tint)">{"+ where ville = :ville"}</span><span className="text-(--soft)">{"  group by article"}</span></pre> },
            { title: "Une clé par usage", text: "Chacune ouvre une adresse, avec sa limite. Une clé perdue se coupe seule.", figure: <ul className="grid gap-2 text-[0.9375rem]">{[["boutique", "60 par seconde"], ["écran du stock", "2 par seconde"], ["ancien site", "coupée hier"]].map(([name, limit], i) => <li key={name} className={join("flex justify-between gap-3 rounded-[8px] border border-(--line) px-3 py-2", i === 2 && "text-(--soft) line-through")}><span>{name}</span><span className="text-(--soft)">{limit}</span></li>)}</ul> },
            { title: "Des ventes d’il y a une seconde", text: "Une ligne écrite est lisible au prochain appel. Pas de tâche de nuit, pas de copie du matin." },
            { title: "Un brouillon qui a sa propre adresse", text: "Vous essayez sur les vraies données, à côté. Quand les deux réponses s’accordent, vous échangez.", figure: <div className={slate}><dl>{[["/ventes.json", LYON], ["/essai/ventes.json", LYON]].map(([name, says]) => <div key={name} className="flex flex-wrap justify-between gap-x-6 py-1"><dt className="text-(--tint)">{name}</dt><dd>{says}</dd></div>)}</dl><p className="mt-2 border-t border-(--line) pt-2">Mêmes réponses&nbsp;: on peut échanger.</p></div> },
          ]}
        />
        <ProofVoice
          tone="tint"
          voice={{ text: "On nous demandait un énième tableau de bord. On a livré une adresse, et chacun s’est servi\u00a0: la boutique, l’entrepôt, même la caisse.", who: "Ondine Marchetti", role: "seule développeuse chez Graines d’Ici" }}
          note="Témoignage d’exemple&nbsp;: la personne et la maison sont imaginaires."
        />
        <PlanCards
          title="Payer l’appel, pas le nichoir vide"
          best={1}
          plans={[
            { name: "Solo", price: "0\u00a0€", per: "pour toujours", text: "Un essai, un projet du dimanche, un écran dans l’entrée.", points: ["1\u00a0000 appels par jour", "10\u00a0Go de données", "Adresses sans limite"], act: "Poser une requête" },
            { name: "Couvée", price: "39\u00a0€", per: "par mois", text: "Un produit en ligne, une équipe qui livre chaque semaine.", points: ["1 million d’appels par mois", "100\u00a0Go de données", "Brouillons avec leur adresse", "Clés avec limite"], act: "Essayer un mois" },
            { name: "Volée", price: "290\u00a0€", per: "par mois", text: "Du monde à toute heure, et personne pour attendre.", points: ["20 millions d’appels par mois", "1\u00a0To de données", "Deux régions en parallèle", "Une personne qui répond"], act: "Nous écrire" },
          ]}
          note="Une adresse que personne n’appelle ne coûte rien."
        />
        <FaqTalk
          title="Posez, on répond"
          items={[
            ["Faut-il quitter notre base\u00a0?", "Non. Pinson reçoit une copie qui suit votre base en continu. Votre application continue d’écrire là où elle écrit déjà."],
            ["Et si mille personnes appellent en même temps\u00a0?", "Elles lisent les mêmes nichoirs ouverts. La lecture se partage, chacune a sa réponse, la première n’attend pas la dernière."],
            ["Quel SQL comprend l’essai ci-dessus\u00a0?", "Select, where, and, or, like, group by, order by, limit, et six fonctions\u00a0: count, sum, avg, min, max, round. Le vrai produit parle le SQL au complet."],
            ["Pourquoi un pinson\u00a0?", "Sa phrase dure deux à trois secondes, elle descend, et finit par une roulade. Il la redit toute la matinée, au même endroit, sans jamais se tromper. C’est tout ce qu’on demande à une adresse."],
          ]}
        />
        <EndField
          tone="card"
          title="Donnez un nom, vous aurez l’adresse"
          lead="Commencez par la question que l’on vous pose le plus souvent."
          label="Comment s’appelle votre requête&nbsp;?"
          hint="Stock du matin"
          act="Voir son adresse"
          done={(value) => `https://api.pinson.example/${value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ma-requete"}.json. Rien n’a été envoyé\u00a0: c’est une démonstration.`}
        />
      </main>
      <FootColumns name="Pinson" mark={mark} line="Des requêtes que l’on peut appeler." links={[["L’essai", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Pinson, ses clients, ses tarifs et les mille ventes sont imaginaires&nbsp;; l’adresse n’existe pas. La requête est vraiment lue et exécutée dans la page, et sa durée vraiment mesurée." />
    </div>
  );
}
