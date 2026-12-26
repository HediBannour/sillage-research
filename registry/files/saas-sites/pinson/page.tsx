"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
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

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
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

/** Le nom, les liens, la note : trois colonnes. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** On choisit la question, la réponse arrive comme dans une conversation. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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
