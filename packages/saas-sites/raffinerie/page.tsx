"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EndBand, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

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
