"use client";

import "@fontsource-variable/chivo-mono/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eeeeec",
  card: "#fafaf8",
  ink: "#1b1c1a",
  soft: "#53554d",
  line: "#c6c7c0",
  tint: "#a33a00",
  onTint: "#ffffff",
  display: "'Chivo Mono Variable', ui-monospace, monospace",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 4,
  press: 4,
  weight: 520,
  track: -0.055,
  lead: 1.02,
  size: 3.5,
};
const MONO = "font-(family-name:--display) tracking-[-0.03em]";

// --- Ce qui arrive, et ce qu'on en fait -------------------------------------
type Raw = readonly [string, string, string, string, string];
const HEADS = ["N°", "Client", "Date", "Montant", "Statut"] as const;
const RAW: readonly Raw[] = [
  ["1041", "Nadir & fils", "03/11/2026", "1\u00a0240,00", "PAYÉ"],
  ["1042", "atelier lou", "3 nov. 2026", "86,5\u00a0€", "payé"],
  ["1043", "Garage Sorel", "31/02/2026", "410,00", "payé"],
  ["1044", "Cycles Aubert", "2026-11-04", "", "en attente"],
  ["1042", "Atelier Lou", "03/11/2026", "86,50", "paye"],
  ["1045", "Théatre Colin", "05/11/26", "2300", "Payée"],
  ["1046", "Nadir & fils", "05/11/2026", "999,00", "test"],
  ["1047", "Maison Perrin", "06/11/2026", "-75,00", "remboursé"],
  ["1048", "Inconnu 77", "06/11/2026", "512,00", "payé"],
  ["1049", "NADIR ET FILS", "7/11/2026", "1240", "payé"],
  ["1050", "Lycée  Perret", "08/11/2026", "640.00", "En attente"],
];
const CLIENTS = ["Nadir et fils", "Atelier Lou", "Garage Sorel", "Cycles Aubert", "Théâtre Colin", "Maison Perrin", "Lycée Perret"];
const MONTHS = ["janv", "fevr", "mars", "avr", "mai", "juin", "juil", "aout", "sept", "oct", "nov", "dec"];
const bare = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "et").replace(/\s+/g, " ").trim();
/** Quatre façons d'écrire une date, une seule à la sortie. Le 31 février se lit, mais n'existe pas. */
function dayOf(text: string): string | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim());
  const [, d = "", m = "", y = ""] = iso ? [iso[0], iso[3], iso[2], iso[1]] : (/^(\d{1,2})[/ .]+(\d{1,2}|\p{L}+)[/ .]+(\d{2,4})$/u.exec(text.trim()) ?? []);
  const [year, month, day] = [Number(y) + (Number(y) < 100 ? 2000 : 0), Number(m) || MONTHS.findIndex((one) => bare(m).startsWith(one)) + 1, Number(d)];
  const real = new Date(Date.UTC(year, month - 1, day));
  return y && real.getUTCMonth() === month - 1 && real.getUTCDate() === day ? real.toISOString().slice(0, 10) : null;
}
/** « 1 240,00 » ou « 1,240.00 » : un signe suivi de trois chiffres range les milliers, l'autre sépare les centimes. */
function sumOf(text: string): number | null {
  const clean = text.replace(/[\s\u202f€]/g, "").replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(",", ".");
  return clean && Number.isFinite(Number(clean)) ? Number(clean) : null;
}
const stateOf = (text: string) => ["payé", "en attente", "remboursé"].find((one) => bare(text).replace(/ee$/, "e") === bare(one)) ?? null;
const euros = (value: number) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`;

/** Les plateaux de la tour, du bas vers le haut. */
const GATES = ["Unique", "Complète", "Date réelle", "Statut admis", "Client connu"] as const;
interface Verdict {
  cells: readonly string[];
  sum: number | null;
  /** Le premier plateau ouvert qui la retient, ou -1. */
  stop: number;
  why: string;
  /** Elle passe, mais un plateau fermé l'aurait retenue. */
  lucky: boolean;
}
function judge(rows: readonly Raw[], open: readonly boolean[]): Verdict[] {
  const met = new Set<string>();
  return rows.map(([id, who, when, amount, state]) => {
    const twice = met.has(id.trim());
    met.add(id.trim());
    const [name, day, sum, status] = [CLIENTS.find((one) => bare(one) === bare(who)), dayOf(when), sumOf(amount), stateOf(state)];
    const faults = [
      twice && `la commande ${id.trim()} est déjà passée`,
      ([[id, "le numéro"], [who, "le client"], [when, "la date"], [amount, "le montant"], [state, "le statut"]] as const).filter(([text]) => !text.trim()).map(([, what]) => `il manque ${what}`)[0] || (sum === null && `«\u00a0${amount.trim()}\u00a0» n’est pas un montant`),
      !day && `le ${when.trim()} n’existe pas`,
      !status && `«\u00a0${state.trim()}\u00a0» n’est pas un statut`,
      !name && `«\u00a0${who.trim()}\u00a0» n’est pas un client`,
    ];
    const stop = faults.findIndex((fault, i) => fault && open[i]);
    return { cells: [id.trim(), name ?? who.trim(), day ?? (when.trim() || "vide"), sum === null ? amount.trim() || "vide" : euros(sum), status ?? (state.trim() || "vide")], sum, stop, why: faults[stop] || "", lucky: stop < 0 && faults.some(Boolean) };
  });
}

// --- La tour ----------------------------------------------------------------
type Spot = readonly [number, number];
/** Le point atteint après `far` pixels dans un tuyau ; `null` une fois sorti. */
function walk(path: readonly Spot[], far: number): Spot | null {
  let [x, y] = path[0] ?? [0, 0];
  for (const [nx, ny] of path.slice(1)) {
    const long = Math.hypot(nx - x, ny - y);
    if (far < long) return [x + ((nx - x) * far) / long, y + ((ny - y) * far) / long];
    far -= long;
    [x, y] = [nx, ny];
  }
  return null;
}
const [ROW, HEAD] = [46, 44];
/** Hauteur de chaque plateau, en part de la case : le dessin et les vannes lisent la même. */
const LEVELS = [0.765, 0.635, 0.505, 0.375, 0.245];
/** Du goudron à l'huile claire : la couleur dit la hauteur atteinte. */
const FLUID = ["#24140b", "#55240a", "#9c3a06", "#cf6a18", "#eda03e", "#ffe2a8"];
const BUBBLES = Array.from({ length: 84 }, (_, i) => ({ stage: i % 6, x: ((i * 37) % 83) / 83, at: ((i * 53) % 89) / 89, speed: 0.25 + ((i * 29) % 31) / 60, size: 1.5 + ((i * 17) % 7) / 2 }));

function Works() {
  const host = useRef<HTMLDivElement>(null);
  const crude = useRef<HTMLDivElement>(null);
  const tower = useRef<HTMLDivElement>(null);
  const pure = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState(RAW);
  const [open, setOpen] = useState<readonly boolean[]>([true, true, true, true, true]);
  const [flying, setFlying] = useState<ReadonlySet<number>>(new Set());
  const run = useRef<{ who: readonly number[]; since: number | null }>({ who: [], since: null });
  const verdicts = useMemo(() => judge(rows, open), [rows, open]);
  const passing = verdicts.flatMap(({ stop }, i) => (stop < 0 ? [i] : []));

  /** On remet des lignes dans le tuyau. Elles comptent à l'arrivée, pas avant. */
  const launch = (who: readonly number[]) => {
    if (!who.length) return;
    run.current = { who, since: null };
    setFlying(new Set(who));
  };
  const change = (next: readonly Raw[], gates: readonly boolean[]) => {
    const after = judge(next, gates);
    setRows(next);
    setOpen(gates);
    launch(after.flatMap(({ stop }, i) => (stop === verdicts[i]?.stop ? [] : [i])));
  };
  const turn = (gate: number, on: boolean) => change(rows, open.map((one, i) => (i === gate ? on : one)));
  useTour(host, [
    [900, () => launch(RAW.map((_, i) => i))],
    [11500, () => turn(0, false)],
    [5200, () => turn(0, true)],
  ], 0.3);

  useDrawing(host, (c, { dpr, time, still }) => {
    const [from, box, to] = [crude.current, tower.current, pure.current];
    if (!from || !box || !to) return false;
    c.scale(dpr, dpr);
    const wide = from.offsetTop < box.offsetTop + 40 && from.offsetLeft < box.offsetLeft;
    const [bx, by, bw, bh] = [box.offsetLeft, box.offsetTop, box.offsetWidth, box.offsetHeight];
    const half = Math.min(66, bw * 0.19);
    const [cx, roof, floor, inlet, exit] = [bx + bw * 0.36, by + bh * 0.13, by + bh * 0.9, by + bh * 0.845, by + bh * 0.035];
    const level = (gate: number) => by + bh * (LEVELS[gate] ?? 0);
    const left = from.offsetLeft + from.offsetWidth;
    const lane = { in: left + (bx - left) / 2, out: to.offsetLeft - (to.offsetLeft - bx - bw) / 2, slop: cx - half - 30 };
    const rowY = (table: HTMLElement, rank: number) => table.offsetTop + HEAD + (rank + 0.5) * ROW;

    const trace = (path: readonly Spot[]) => {
      c.beginPath();
      path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    };
    /** Un circuit entier, couche par couche : les raccords se fondent au lieu de se couper. */
    const pipes = (paths: readonly (readonly Spot[])[], fill: string) => {
      c.lineJoin = "round";
      for (const [color, width] of [["#1b1c1a", 13], ["#d8d9d3", 9.5], [fill, 6]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        paths.forEach(trace);
      }
    };
    // Les tuyaux d'abord : la tour passe devant.
    if (wide) {
      const levels = rows.map((_, i) => rowY(from, i));
      pipes([...levels.map((y): Spot[] => [[left, y], [lane.in, y], [lane.in, inlet]]), [[lane.in, inlet], [cx, inlet]]], "#24140b");
      pipes([[[cx, roof], [cx, exit], [lane.out, exit], [lane.out, rowY(to, 0)]], ...passing.map((_, rank): Spot[] => [[lane.out, rowY(to, 0)], [lane.out, rowY(to, rank)], [to.offsetLeft, rowY(to, rank)]])], "#ffd98a");
    } else {
      pipes([[[bx - 20, inlet], [cx, inlet]]], "#24140b");
      pipes([[[cx, roof], [cx, exit], [bx + bw + 20, exit]]], "#ffd98a");
    }
    pipes(GATES.flatMap((_, gate): Spot[][] => (open[gate] ? [[[cx - half, level(gate) - 8], [lane.slop, level(gate) - 8], [lane.slop, by + bh + 4]]] : [])), "#24140b");

    // Le four, sous la cuve.
    for (let i = 0; i < 7; i++) {
      const x = cx + (i - 3) * half * 0.27;
      const tall = 17 + 7 * Math.sin(time * 9 + i * 2.1) + 4 * Math.sin(time * 17 + i);
      for (const [fill, part] of [["#d8541a", 1], ["#ffcf70", 0.52]] as const) {
        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(x - 8 * part, floor + 50);
        c.quadraticCurveTo(x - 9 * part, floor + 42 - tall * part * 0.4, x, floor + 46 - tall * part);
        c.quadraticCurveTo(x + 9 * part, floor + 42 - tall * part * 0.4, x + 8 * part, floor + 50);
        c.fill();
      }
    }
    c.fillStyle = "#1b1c1a";
    c.fillRect(cx - half - 12, floor + 48, half * 2 + 24, 5);

    // Le corps, en coupe : l'acier, puis chaque étage et son liquide.
    const shell = (grow: number) => {
      c.beginPath();
      c.moveTo(cx - half - grow, floor);
      c.lineTo(cx - half - grow, roof);
      c.ellipse(cx, roof, half + grow, 26 + grow, 0, Math.PI, 0);
      c.lineTo(cx + half + grow, floor);
      c.ellipse(cx, floor, half + grow, 24 + grow, 0, 0, Math.PI);
      c.closePath();
    };
    shell(8);
    const steel = c.createLinearGradient(cx - half, 0, cx + half, 0);
    [[0, "#8f918a"], [0.25, "#f7f7f4"], [0.6, "#c9cbc4"], [1, "#74766f"]].forEach(([at, color]) => steel.addColorStop(Number(at), String(color)));
    c.fillStyle = steel;
    c.fill();
    c.strokeStyle = "#1b1c1a";
    c.lineWidth = 2.5;
    c.stroke();
    c.save();
    shell(0);
    c.clip();
    const edges = [floor + 30, ...LEVELS.map((_, gate) => level(gate)), roof - 30];
    FLUID.forEach((color, stage) => {
      const [low, high] = [edges[stage] ?? 0, edges[stage + 1] ?? roof - 30];
      c.fillStyle = color;
      c.fillRect(cx - half, high, half * 2, low - high);
      // La vapeur, plus claire, au-dessus du liquide qui bout.
      const pool = low - (low - high) * (stage === 0 ? 0.66 : 0.46);
      c.fillStyle = "rgb(255 246 226 / 0.3)";
      c.beginPath();
      c.moveTo(cx - half, high);
      c.lineTo(cx + half, high);
      for (let x = half; x >= -half; x -= 6) c.lineTo(cx + x, pool + 2.6 * Math.sin(x * 0.12 + time * 2.6 + stage) + 1.5 * Math.sin(x * 0.27 - time * 3.4));
      c.fill();
      for (const { stage: mine, x, at, speed, size } of BUBBLES) {
        if (mine !== stage) continue;
        const up = (at + time * speed) % 1;
        c.fillStyle = `rgb(255 248 232 / ${0.55 * Math.sin(up * Math.PI)})`;
        c.beginPath();
        c.arc(cx + (x - 0.5) * half * 1.8 + 2 * Math.sin(time * 3 + at * 20), low - (low - pool) * up, size * (0.6 + up * 0.6), 0, 7);
        c.fill();
      }
    });
    GATES.forEach((_, gate) => {
      c.strokeStyle = "#1b1c1a";
      c.lineWidth = 5;
      c.setLineDash(open[gate] ? [9, 5] : [3, 22]);
      trace([[cx - half, level(gate)], [cx + half, level(gate)]]);
      c.setLineDash([]);
    });
    c.fillStyle = "rgb(255 255 255 / 0.22)";
    c.fillRect(cx - half * 0.72, roof - 20, half * 0.2, floor - roof + 34);
    c.restore();
    shell(0);
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = "#1b1c1a";
    GATES.forEach((_, gate) => [cx - half - 13, cx + half + 5].forEach((x) => c.fillRect(x, level(gate) - 4, 8, 8)));

    // Les gouttes : une par ligne, avec son numéro.
    const now = run.current;
    if (!now.who.length) return true;
    now.since ??= time;
    const landed: number[] = [];
    now.who.forEach((i, order) => {
      const { stop = -1 } = verdicts[i] ?? {};
      const far = still ? 1e6 : (time - (now.since ?? time) - order * 0.36) * 470;
      if (far < 0) return;
      const rank = passing.indexOf(i);
      const start: Spot[] = wide ? [[left, rowY(from, i)], [lane.in, rowY(from, i)], [lane.in, inlet], [cx, inlet]] : [[bx - 20, inlet], [cx, inlet]];
      const path: Spot[] = stop < 0
        ? [...start, [cx, exit], ...(wide ? ([[lane.out, exit], [lane.out, rowY(to, rank)], [to.offsetLeft, rowY(to, rank)]] as Spot[]) : ([[bx + bw + 20, exit]] as Spot[]))]
        : [...start, [cx, level(stop) - 8], [lane.slop, level(stop) - 8], [lane.slop, by + bh]];
      const spot = walk(path, far);
      if (!spot) return landed.push(i);
      const inside = Math.abs(spot[0] - cx) < 1 && spot[1] < inlet && spot[1] > roof;
      const [x, y] = [spot[0] + (inside ? Math.sin(spot[1] * 0.045 + i) * half * 0.42 : 0), spot[1]];
      const reached = stop >= 0 && Math.abs(spot[0] - cx) >= 1 && far > 200 && spot[1] !== inlet && spot[0] < cx && spot[0] > lane.in ? 0 : spot[1] <= exit + 1 || spot[0] > cx + 1 ? 5 : LEVELS.filter((_, gate) => spot[1] < level(gate)).length;
      c.beginPath();
      c.arc(x, y, 13, 0, 7);
      c.fillStyle = FLUID[Math.min(5, reached)] ?? "#24140b";
      c.fill();
      c.strokeStyle = "#fafaf8";
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = reached > 3 ? "#1b1c1a" : "#ffffff";
      c.font = "600 13px 'Chivo Mono Variable', monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(String(i + 1), x, y + 0.5);
    });
    if (landed.length) {
      const late = now.who.filter((i) => !landed.includes(i));
      if (!late.length) run.current = { who: [], since: null };
      setFlying((all) => (all.size === late.length ? all : new Set(late)));
    }
    return true;
  });

  const total = rows.reduce((all, [, , , amount]) => all + (sumOf(amount) ?? 0), 0);
  const safe = passing.filter((i) => !flying.has(i));
  const kept = safe.reduce((all, i) => all + (verdicts[i]?.sum ?? 0), 0);
  const slops = verdicts.flatMap(({ stop, why }, i) => (stop >= 0 && !flying.has(i) ? [{ i, why }] : []));
  const lucky = safe.filter((i) => verdicts[i]?.lucky);
  const chip = "flex size-6.5 items-center justify-center rounded-full text-[0.8125rem] font-semibold tabular-nums";
  const table = "w-full min-w-[26.25rem] table-fixed border-collapse text-start text-[1rem] [font-stretch:86%]";
  /** Le client prend la place qui reste ; les autres colonnes sont à la mesure de leur plus long mot. */
  const head = (widths: readonly number[]) => <><colgroup>{widths.map((width, i) => <col key={i} style={width ? { width } : undefined} />)}</colgroup><thead><tr style={{ height: HEAD }} className="border-b-2 border-(--ink) text-[0.9375rem]"><th scope="col"><span className="sr-only">Goutte</span></th>{HEADS.map((one) => <th key={one} scope="col" className={join("px-1.25 font-semibold", one === "Montant" ? "text-end" : "text-start")}>{one}</th>)}</tr></thead></>;
  return (
    <div ref={host} id="demo" data-part="demo" className="relative isolate mx-auto mt-10 grid max-w-(--wide) scroll-mt-20 grid-cols-[minmax(0,1fr)] gap-y-8 xl:grid-cols-[26.5rem_1fr_26.5rem] [&>canvas]:-z-10">
      <div ref={crude} className="flex flex-col rounded-(--round) border-2 border-(--ink) bg-(--card)">
        <div tabIndex={0} role="group" aria-label="La table telle qu’elle arrive" className={join(RING, "overflow-x-auto [scrollbar-width:thin]")}>
          <table className={table}>
            {head([38, 41, 0, 88, 70, 80])}
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} style={{ height: ROW }} className="border-b border-(--line)">
                  <td className="ps-2"><span className={join(chip, flying.has(i) ? "border-2 border-dashed border-(--soft)" : (verdicts[i]?.stop ?? -1) < 0 ? "bg-[#ffd98a]" : "bg-[#24140b] text-[#fff]")}>{i + 1}</span></td>
                  {row.map((cell, at) => (
                    <td key={at} className="p-0">
                      <input
                        value={cell}
                        aria-label={`Ligne ${i + 1}, ${HEADS[at]}`}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) => change(rows.map((one, k) => (k === i ? (one.map((old, j) => (j === at ? event.currentTarget.value : old)) as unknown as Raw) : one)), open)}
                        className={join(RING, "h-11 w-full min-w-0 rounded-[3px] bg-transparent px-1.25 text-[1rem] outline-offset-0! hover:bg-(--paper) focus:bg-[#fff]", at === 3 && "text-end tabular-nums")}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-auto flex items-end justify-between gap-4 p-4"><span className="max-w-[10rem] leading-snug text-(--soft)">Somme de la colonne, sans rien vérifier</span><span className={join(MONO, "text-[1.375rem] leading-none whitespace-nowrap line-through decoration-(--tint) decoration-2 sm:text-[1.75rem]")}>{euros(total)}</span></p>
      </div>

      <div className="px-5 xl:px-6">
        <div ref={tower} className="relative h-[31rem]">
          {GATES.map((name, gate) => {
            const held = verdicts.filter(({ stop }, i) => stop === gate && !flying.has(i)).length;
            const on = open[gate] ?? true;
            return (
              <button key={name} type="button" role="switch" aria-checked={on} onClick={() => turn(gate, !on)} style={{ top: `${(LEVELS[gate] ?? 0) * 100}%` }} className={join(RING, "absolute start-[58%] flex min-h-12 w-[42%] -translate-y-1/2 cursor-pointer items-center gap-2 rounded-(--press) text-start leading-[1.15] min-[360px]:whitespace-nowrap [font-stretch:86%]")}>
                <svg viewBox="0 0 32 32" aria-hidden className={join("size-8 shrink-0 fill-none stroke-[2.6px] transition-[rotate,stroke] duration-500 motion-reduce:transition-none", on ? "stroke-(--tint)" : "rotate-90 stroke-(--soft)")}><circle cx="16" cy="16" r="12" /><path d="M16 4v24M4 16h9m6 0h9" /><circle cx="16" cy="16" r="3" fill={on ? "#a33a00" : "#eeeeec"} /></svg>
                <span><b className="block text-[1rem] font-semibold">{name}</b><span className="text-[0.9375rem] text-(--soft)">{on ? (held > 1 ? `${held} retenues` : held ? "1 retenue" : "rien à retenir") : "laisse passer"}</span></span>
              </button>
            );
          })}
        </div>
        <div className="mt-1 min-h-44 rounded-[4px_4px_18px_18px] border-2 border-(--ink) bg-[linear-gradient(180deg,#c9cbc4_0,#c9cbc4_10px,#24140b_10px)] p-4 pt-6 text-[#f6ecdf]">
          <p className="font-semibold">Cuve de rebut <span className="font-normal text-[#d8c3ad]">gardée, jamais vidée</span></p>
          <ul aria-live="polite" className="mt-2 grid gap-1 text-[0.9375rem] leading-snug">{slops.map(({ i, why }) => <li key={i} className="transition-opacity duration-300 starting:opacity-0"><b className="font-semibold tabular-nums">{i + 1}</b>&nbsp;: {why}</li>)}{!slops.length && <li className="text-[#d8c3ad]">Vide pour l’instant.</li>}</ul>
        </div>
      </div>

      <div ref={pure} className="flex flex-col self-stretch rounded-(--round) border-2 border-(--ink) bg-(--card)">
        <div tabIndex={0} role="group" aria-label="La table telle qu’elle sort" className={join(RING, "overflow-x-auto [scrollbar-width:thin]")}>
          <table className={join(table, "tabular-nums")}>
            {head([38, 42, 0, 85, 84, 77])}
            <tbody>
              {passing.map((i) => {
                const { cells = [], lucky: spared = false } = verdicts[i] ?? {};
                return <tr key={i} style={{ height: ROW }} className={join("border-b border-(--line) transition-opacity duration-300", flying.has(i) && "opacity-0")}><td className="ps-2"><span className={join(chip, spared ? "border-2 border-dashed border-(--tint)" : "bg-[#ffd98a]")}>{i + 1}</span></td>{cells.map((cell, at) => <td key={at} className={join("px-1 whitespace-nowrap", at === 3 && "text-end")}>{cell}</td>)}</tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-auto p-4">
          <p aria-live="polite" className="leading-snug text-(--soft)">{lucky.length ? <>{lucky.length > 1 ? `${lucky.length} lignes passent` : "Une ligne passe"} parce qu’une vanne est fermée. Votre total le dira trop tard.</> : safe.length ? <>{euros(Math.abs(total - kept))} {total >= kept ? "de trop" : "de moins"} dans la somme de gauche. {safe.length > 1 ? `Ici, ${safe.length} lignes sûres, écrites pareil.` : "Ici, une seule ligne sûre."}</> : "Rien n’est encore sorti de la tour\u00a0: on ne compte que ce qui est passé."}</p>
          <p className={join(MONO, "mt-3 text-end text-[clamp(2.25rem,3.7vw,3.25rem)] leading-none")}>{euros(kept)}</p>
          <p className="mt-4 flex flex-wrap gap-2"><Act kind="line" onClick={() => launch(rows.map((_, i) => i))}>Tout repasser</Act><Act kind="bare" onClick={() => { setRows(RAW); setOpen([true, true, true, true, true]); }}>Remettre le brut du matin</Act></p>
        </div>
      </div>
    </div>
  );
}

// --- L'usine : qui dépend de qui ---------------------------------------------
interface Tank {
  name: string;
  x: number;
  y: number;
  kind: "raw" | "tank" | "sphere";
  from: readonly number[];
}
const PLANT: readonly Tank[] = [
  { name: "commandes brutes", x: 0, y: 0, kind: "raw", from: [] },
  { name: "clients bruts", x: 0, y: 1, kind: "raw", from: [] },
  { name: "paiements bruts", x: 0, y: 2, kind: "raw", from: [] },
  { name: "stock brut", x: 0, y: 3, kind: "raw", from: [] },
  { name: "commandes", x: 1, y: 0, kind: "tank", from: [0] },
  { name: "clients", x: 1, y: 1, kind: "tank", from: [1] },
  { name: "paiements", x: 1, y: 2, kind: "tank", from: [2] },
  { name: "stock", x: 1, y: 3, kind: "tank", from: [3] },
  { name: "ventes", x: 2, y: 0.5, kind: "tank", from: [4, 5] },
  { name: "impayés", x: 2, y: 1.5, kind: "tank", from: [4, 5, 6] },
  { name: "marges", x: 2, y: 2.5, kind: "tank", from: [4, 7] },
  { name: "page du lundi", x: 3, y: 0.5, kind: "sphere", from: [8, 10] },
  { name: "relances", x: 3, y: 1.5, kind: "sphere", from: [9] },
  { name: "réassort", x: 3, y: 2.5, kind: "sphere", from: [7, 8] },
];
/** Du plan au papier : une vue de trois quarts, sans fuite. */
const cast = (x: number, y: number): Spot => [590 + (x - y) * 158, 96 + (x + y) * 79];
/** Tout ce qui est en amont d'une cuve, ou en aval, de proche en proche. */
function flow(from: number, down: boolean): Set<number> {
  const met = new Set<number>();
  const visit = (at: number) => {
    const next = down ? PLANT.flatMap((tank, i) => (tank.from.includes(at) ? [i] : [])) : (PLANT[at]?.from ?? []);
    for (const one of next)
      if (!met.has(one)) {
        met.add(one);
        visit(one);
      }
  };
  visit(from);
  return met;
}

function Plant() {
  const [chosen, setChosen] = useState(5);
  const plan = useRef<HTMLDivElement>(null);
  // Sur un téléphone le plan déborde : il s'ouvre sur la cuve choisie, pas sur son bord gauche.
  useEffect(() => {
    const [box, tank] = [plan.current, PLANT[5]];
    if (box && tank) box.scrollLeft = (cast(tank.x, tank.y)[0] / 1180) * box.scrollWidth - box.clientWidth / 2;
  }, []);
  const [up, down] = [flow(chosen, false), flow(chosen, true)];
  const named = (set: Set<number>) => [...set].sort((a, b) => a - b).map((i) => PLANT[i]?.name).join(", ");
  const color = (i: number) => (i === chosen ? "#ffb347" : down.has(i) ? "#ff7a1f" : up.has(i) ? "#f4f4f0" : "#5d6058");
  return (
    <Part name="extra" tone="ink" className="overflow-hidden">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <Title>Avant de toucher à une cuve, voyez où vont ses tuyaux</Title>
        <p aria-live="polite" className="max-w-[34em] text-[1.125rem] leading-relaxed lg:pb-1">
          {down.size ? <>Changer <b className="font-semibold">{PLANT[chosen]?.name}</b> touche {down.size} {down.size > 1 ? "tables" : "table"} plus loin&nbsp;: {named(down)}.</> : <><b className="font-semibold">{PLANT[chosen]?.name}</b> est au bout du tuyau&nbsp;: rien n’en dépend.</>}{" "}
          <span className="text-(--soft)">{up.size ? `Elle-même vient de ${named(up)}.` : "Elle arrive telle quelle, sans rien avant elle."}</span>
        </p>
      </div>
      <div ref={plan} tabIndex={0} role="group" aria-label="Le plan de l’usine" className={join(RING, "-mx-5 mt-6 overflow-x-auto px-5 [scrollbar-width:thin]")}>
        <div className="relative aspect-[1180/690] min-w-[46rem]">
          <svg viewBox="0 0 1180 690" aria-hidden className="absolute inset-0 size-full">
            <path d={`M${cast(-0.7, -0.6)}L${cast(3.7, -0.6)}L${cast(3.7, 3.6)}L${cast(-0.7, 3.6)}Z`} fill="#26282400" stroke="#3b3e37" strokeWidth="1.5" />
            {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M${cast(-0.7, i + 0.5)}L${cast(3.7, i + 0.5)}M${cast(i + 0.5, -0.6)}L${cast(i + 0.5, 3.6)}`} stroke="#2c2f2a" strokeWidth="1.5" />)}
            {/* Les tuyaux éteints dessous, ceux qui comptent dessus. */}
            {PLANT.flatMap((tank, to) =>
              tank.from.map((from, k) => {
                const source = PLANT[from] ?? tank;
                const bend = tank.x - 0.5 + (tank.y - 1.5) * 0.14 + (k - 0.5) * 0.05;
                const [fed, read] = [(from === chosen || down.has(from)) && down.has(to), (to === chosen || up.has(to)) && up.has(from)];
                return { key: `${from}-${to}`, d: `M${cast(source.x, source.y)}L${cast(bend, source.y)}L${cast(bend, tank.y)}L${cast(tank.x, tank.y)}`, fed, read };
              }),
            ).sort((a, b) => Number(a.fed || a.read) - Number(b.fed || b.read)).map(({ key, d, fed, read }) => (
              <g key={key} fill="none" strokeLinejoin="round">
                <path d={d} stroke="#1b1c1a" strokeWidth="13" />
                <path d={d} strokeWidth="8" className="transition-[stroke] duration-400" stroke={fed ? "#ff7a1f" : read ? "#d9dad4" : "#474a43"} />
                {fed && <path d={d} stroke="#ffe2a8" strokeWidth="3" strokeDasharray="4 22" strokeLinecap="round" className="animate-[raffinerie-coule_1.1s_linear_infinite] motion-reduce:animate-none" />}
              </g>
            ))}
            {PLANT.map((tank, i) => ({ ...tank, i })).sort((a, b) => a.x + a.y - b.x - b.y).map(({ x, y, kind, i }) => {
              const [px, py] = cast(x, y);
              const [r, tall] = kind === "raw" ? [50, 26] : [42, 62];
              return (
                <g key={i} transform={`translate(${px} ${py})`} style={{ color: color(i) }} className="transition-[color] duration-400" stroke="#1b1c1a" strokeWidth="2">
                  <ellipse cx="6" cy="6" rx={r * 1.25} ry={r * 0.6} fill="#10110f" stroke="none" />
                  {kind === "sphere" ? (
                    <><path d="M-28-24v22M28-24v22M-10-10v18M10-10v18" stroke="currentColor" strokeWidth="5" /><circle cy="-42" r="39" fill="currentColor" /><path d="M-39-42a39 13 0 0078 0" fill="none" opacity=".5" /><ellipse cx="-13" cy="-57" rx="12" ry="8" fill="#fff" opacity=".45" stroke="none" transform="rotate(-28 -13 -57)" /></>
                  ) : (
                    <>
                      <path d={`M${-r}${-tall}V0a${r} ${r / 2} 0 00${2 * r} 0V${-tall}`} fill="currentColor" />
                      <path d={`M${r * 0.35} ${r * 0.47 - tall}V${r * 0.47}A${r} ${r / 2} 0 00${r} 0V${-tall}A${r} ${r / 2} 0 01${r * 0.35} ${r * 0.47 - tall}z`} fill="#000" opacity=".28" stroke="none" />
                      {kind === "tank" && <path d={`M${-r}${-tall * 0.5}a${r} ${r / 2} 0 00${2 * r} 0`} fill="none" opacity=".45" />}
                      <ellipse cy={-tall} rx={r} ry={r / 2} fill={kind === "raw" ? "#24140b" : "currentColor"} />
                      {kind === "raw" ? <ellipse cx="-14" cy={-tall - 4} rx="16" ry="5" fill="#fff" opacity=".16" stroke="none" /> : <ellipse cy={-tall} rx={r * 0.72} ry={r * 0.36} fill="#fff" opacity=".28" stroke="none" />}
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          {PLANT.map(({ name, x, y }, i) => {
            const [px, py] = cast(x, y);
            return <button key={name} type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)} style={{ left: `${(px / 1180) * 100}%`, top: `${((py - 90) / 690) * 100}%` }} className={join(RING, "absolute flex h-[21%] w-[10.5%] -translate-x-1/2 cursor-pointer items-end justify-center rounded-(--press)")}><span className={join("rounded-[3px] px-1.5 text-center text-[0.9375rem] leading-[1.15]", i === chosen ? "bg-[#ffb347] font-semibold text-[#1b1c1a]" : "bg-[#1b1c1a]", !(i === chosen || up.has(i) || down.has(i)) && "text-(--soft)")}>{name}</span></button>;
          })}
        </div>
      </div>
      <style href="raffinerie" precedence="low">{"@keyframes raffinerie-coule{to{stroke-dashoffset:-26}}"}</style>
    </Part>
  );
}

/** Seuls les jours touchés repassent. Sept secondes par jour, c'est l'hypothèse ; le reste se calcule. */
function Replay() {
  const [late, setLate] = useState(2);
  const spell = (seconds: number) => (seconds < 60 ? `${seconds}\u00a0s` : `${Math.floor(seconds / 60)}\u00a0min${seconds % 60 ? ` ${seconds % 60}` : ""}`);
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <div aria-hidden className="grid grid-cols-10 gap-1.5">{Array.from({ length: 30 }, (_, i) => <span key={i} className={join("flex h-12 items-center justify-center rounded-[3px] text-[0.9375rem] tabular-nums transition-colors duration-200", i >= 30 - late ? "bg-(--tint) text-(--on-tint)" : "bg-(--paper) text-(--soft)")}>{i + 1}</span>)}</div>
      <Dial className="mt-5" label="Jours arrivés en retard" shown={String(late)} value={late} min={1} max={30} onChange={setLate} />
      <p className={join(MONO, "mt-2 text-[2rem] leading-tight")}>{spell(late * 7)} <span className="text-(--soft)">au lieu de {spell(210)}</span></p>
      <p className="mt-1 text-(--soft)">Calcul fait pour sept secondes par jour rejoué.</p>
    </div>
  );
}
const sheet = "overflow-x-auto rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1rem] leading-relaxed [scrollbar-width:thin]";

export function RaffineriePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M7 5a5 3.5 0 0110 0v14a5 3 0 01-10 0z" className="fill-(--ink)" /><path d="M7 9.5h10M7 14.5h10" className="stroke-(--paper) stroke-[1.8px]" /><path d="M2 17.5h5M12 1.5h9v5" className="fill-none stroke-(--tint) stroke-[2.4px]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Raffinerie" mark={mark} links={[["La tour", "#demo"], ["Le métier", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Brancher une table", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-10 pb-(--air) sm:px-8 lg:px-12 lg:pt-14">
          <div className="mx-auto grid max-w-(--wide) items-end gap-x-10 gap-y-6 lg:grid-cols-[24rem_1fr]">
            <h1 className={join(MONO, "grid text-[clamp(2.4rem,7.7vw,7rem)] leading-[0.92] font-(--title-weight) lg:col-span-2 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:grid-cols-subgrid lg:grid-rows-subgrid lg:items-end [&>span]:tracking-[-0.085em]")}>
              <span className="lg:col-span-2">Ça entre trouble,</span>{" "}
              <span className="lg:col-start-2 lg:row-start-2 lg:text-end">ça sort clair</span>
            </h1>
            <div className="lg:col-start-1 lg:row-start-2">
              <Lead>Raffinerie passe vos tables brutes au contrôle, ligne par ligne, dans votre propre base. Ce qui est sûr monte. Le reste attend, avec la raison.</Lead>
              <p className="mt-5"><Go href="#debut">Brancher une table</Go></p>
            </div>
          </div>
          <Works />
          <p className="mx-auto mt-6 max-w-(--wide) text-(--soft)">Tout se touche&nbsp;: corrigez le 31 février, fermez une vanne, relancez. Les onze lignes sont vraiment contrôlées, ici, dans la page.</p>
        </section>
        <Tabs
          tone="card"
          title="Le métier, en quatre gestes"
          items={[
            { title: "Écrire la règle une fois", text: "Une table propre est une requête que vous écrivez. Les autres la citent par son nom, personne ne la recopie.", figure: <pre tabIndex={0} role="group" aria-label="Écrire la règle une fois" className={join(RING, sheet, MONO)}>{"-- ventes.sql\nselect\n  commandes.jour,\n  clients.ville,\n  sum(commandes.montant) as total\nfrom {commandes}\njoin {clients} using (client)\nwhere commandes.statut in ('payé', 'remboursé')\ngroup by 1, 2"}</pre> },
            { title: "Rejouer seulement ce qui a bougé", text: "Une correction arrive avec deux jours de retard\u00a0? On repasse ces deux jours, pas l’année.", figure: <Replay /> },
            { title: "Tenir la notice à jour", text: "Chaque colonne porte sa définition et ses contrôles. La notice se lit dans la base, elle ne peut pas la contredire.", figure: <dl className={sheet}>{[["jour", "Date de la commande, à l’heure de Paris.", "réelle"], ["ville", "Ville de livraison, jamais celle de facturation.", "connue"], ["total", "Euros hors taxes, remboursements déduits.", "jamais vide"]].map(([name, what, test]) => <div key={name} className="grid gap-x-5 border-b border-(--line) py-3 last:border-0 sm:grid-cols-[5rem_1fr_7rem]"><dt className={join(MONO, "font-semibold")}>{name}</dt><dd>{what}</dd><dd className="text-(--tint)">{test}</dd></div>)}</dl> },
            { title: "Prévenir la bonne personne", text: "Une vanne a retenu une ligne cette nuit\u00a0: le propriétaire de la table l’apprend, avec la raison. Les autres dorment.", figure: <div className={sheet}><p className="font-semibold">commandes&nbsp;: 5 lignes au rebut ce matin</p><p className="mt-2 text-(--soft)">Pour Naïma, propriétaire de la table. La première est la commande 1043, datée du 31 février.</p><p className="mt-4 border-t border-(--line) pt-4">La table d’hier reste en ligne jusqu’à votre réponse.</p></div> },
          ]}
        />
        <Plant />
        <ProofNames say="Des tables propres, dès l’ouverture, chez&nbsp;:" names={["Pompes Lesage", "Nadir et fils", "Laiterie Bréhal", "Ligne 14 bis", "Mutuelle Orme", "Verre Ouvert"]} note="Exemples&nbsp;: ces maisons sont imaginaires, comme les onze commandes de la tour." />
        <PlanVersus
          tone="card"
          title="Ce que coûte un doublon, avec et sans"
          sides={["À la main", "Avec Raffinerie"]}
          rows={[
            ["Un doublon arrive", "On le découvre en réunion, sur grand écran.", "Il attend au rebut, avec son numéro."],
            ["Une colonne change de nom", "Trois tableaux cassent. On cherche lequel a commencé.", "Le plan montre les trois avant que vous validiez."],
            ["Quelqu’un demande d’où sort un chiffre", "«\u00a0Demandez à Mathilde.\u00a0» Mathilde est en congé.", "On remonte le tuyau jusqu’à la ligne d’origine."],
            ["Le prix", "Une journée de Mathilde par semaine.", "90\u00a0€ par mois, tables et contrôles sans limite. Gratuit jusqu’à dix tables."],
          ]}
          foot={<Go href="#debut" className="mt-8">Brancher une table</Go>}
          note="Le calcul se fait dans votre base&nbsp;: Raffinerie ne facture ni les lignes, ni les heures."
        />
        <FaqSplit
          title="Avant d’ouvrir les vannes"
          items={[
            ["Où passent nos données\u00a0?", "Nulle part. Raffinerie écrit des requêtes, votre base les exécute. Nous ne voyons que le nom des tables et le nombre de lignes retenues."],
            ["Faut-il apprendre un langage\u00a0?", "Du SQL, et rien d’autre. Les accolades autour d’un nom de table suffisent à dessiner le plan."],
            ["Que devient une ligne au rebut\u00a0?", "Elle reste, avec sa raison et sa date. Vous la corrigez à la source, elle repasse au prochain tour. Rien n’est effacé."],
            ["Et si un contrôle est trop sévère\u00a0?", "Vous fermez sa vanne, comme ci-dessus. La page garde la trace de qui l’a fait, et des lignes passées depuis."],
          ]}
        />
        <EndBand
          title="Envoyez-nous votre pire table"
          lead="La première se branche en lecture seule. Dix minutes plus tard, vous savez ce qu’elle cachait."
          act={["Brancher une table", "#haut"]}
          second={["Revoir la tour", "#demo"]}
          art={<svg viewBox="0 0 420 300" aria-hidden className="pointer-events-none absolute -top-24 -right-6 w-[26rem] fill-none max-lg:hidden"><path d="M420 70H190v80" stroke="#1b1c1a" strokeWidth="58" strokeLinejoin="round" /><path d="M420 70H190v80" stroke="#c9cbc4" strokeWidth="50" strokeLinejoin="round" /><path d="M420 58H178v92" stroke="#fff" strokeWidth="7" strokeLinejoin="round" opacity=".7" /><path d="M150 150h80v24h-80zM286 28h24v84h-24z" fill="#8f918a" stroke="#1b1c1a" strokeWidth="4" /><path d="M190 196c17 26 27 39 27 55a27 27 0 01-54 0c0-16 10-29 27-55z" fill="#ffd98a" stroke="#1b1c1a" strokeWidth="4" /><path d="M176 250a14 14 0 0010 14" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></svg>}
        />
      </main>
      <FootGiant name="Raffinerie" mark={mark} letter={0.6} links={[["La tour", "#demo"], ["Le métier", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Raffinerie, ses clients, ses prix et ses tables sont imaginaires. Les contrôles, les totaux et le plan des dépendances sont calculés dans la page, sur les données que vous voyez." />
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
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
