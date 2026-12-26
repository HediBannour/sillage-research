"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { EndCard, FootGiant } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Bento } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavBar, type Way } from "../kit/nav";
import { Act, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#f5f6f2",
  card: "#ffffff",
  ink: "#101632",
  soft: "#4e5674",
  line: "#cfd4dd",
  tint: "#1238c9",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', system-ui, sans-serif",
  text: "'Familjen Grotesk Variable', system-ui, sans-serif",
  round: 10,
  press: 8,
  weight: 700,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const MONO = "font-['Chivo_Mono_Variable',monospace]";

// --- L'ouvrage : une grille de points de croix ------------------------------
type Cell = readonly [number, number];
const COLS = 68;
const ROWS = 62;
/** Un dessin en points comptés, comme sur une grille de brodeuse. */
const read = (rows: string, [x, y]: Cell): Cell[] => rows.split("|").flatMap((row, dy) => (dy % 2 ? [...row].map((_, i) => row.length - 1 - i) : [...row].map((_, i) => i)).flatMap((dx) => (row[dx] === "#" ? [[x + dx, y + dy] as const] : [])));
const line = (from: Cell, to: Cell): Cell[] => {
  const n = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  return Array.from({ length: n + 1 }, (_, i) => [from[0] + Math.sign(to[0] - from[0]) * i, from[1] + Math.sign(to[1] - from[1]) * i] as const);
};
interface Step {
  name: string;
  /** Le fil qui y mène, puis le motif. */
  way: readonly Cell[];
  work: readonly Cell[];
}
const STEPS: readonly Step[] = [
  { name: "Encaisser 88\u00a0€", way: line([5, 15], [7, 15]), work: read("...........|.#########.|#.........#|###########|###########|#.........#|#.###.....#|#.........#|.#########.", [9, 11]) },
  { name: "Réserver le colis", way: line([21, 15], [27, 15]), work: read("..#######..|.#...#...#.|#....#....#|###########|#...###...#|#....#....#|#.........#|#.........#|###########", [29, 11]) },
  { name: "Imprimer l’étiquette", way: line([41, 15], [47, 15]), work: read("..#######..|..#.....#..|###########|#.........#|#.......#.#|###########|..#.###.#..|..#.....#..|..#######..", [49, 11]) },
  { name: "Prévenir Mme Aubert", way: [...line([54, 22], [54, 32]), ...line([53, 33], [51, 33])], work: read("###########|##.......##|#.#.....#.#|#..#...#..#|#...#.#...#|#....#....#|#.........#|###########", [39, 30]) },
  { name: "Dire merci", way: line([37, 33], [31, 33]), work: read("..##...##..|.####.####.|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....", [18, 29]) },
];
/** Un alphabet de quatre points sur cinq, une ligne par chiffre hexadécimal. */
const LETTERS: Readonly<Record<string, string>> = { A: "69f99", U: "99996", P: "e9e88", O: "69996", I: "e444e", N: "9db99", T: "e4444", R: "e9ea9", E: "f8e8f", È: "f8e8f", S: "7861e" };
function spelled(text: string, y: number): Cell[] {
  let x = 6;
  return [...text].flatMap((letter) => {
    const rows = LETTERS[letter];
    const at = x;
    x += !rows ? 3 : "IT".includes(letter) ? 4 : 5;
    // L'accent du È se pose au-dessus de sa lettre.
    const grave: Cell[] = letter === "È" ? [[at - 1, y - 3], [at, y - 2]] : [];
    return [...grave, ...[...(rows ?? "")].flatMap((digit, dy) => [8, 4, 2, 1].flatMap((bit, dx) => (Number.parseInt(digit, 16) & bit ? [[at + dx, y + dy] as const] : [])))];
  });
}
const WAVE = [0, 1, 2, 3, 2, 1];
/** Ce qui est brodé d'avance : la frise et la devise. */
const FRAME_WORK: readonly Cell[] = [
  ...Array.from({ length: 61 }, (_, i) => [[4 + i, 2 + (WAVE[i % 6] ?? 0)], [4 + i, ROWS - 3 - (WAVE[i % 6] ?? 0)]] as const).flat(),
  ...Array.from({ length: 10 }, (_, i) => [[7 + i * 6, 2], [4 + i * 6, 5], [7 + i * 6, ROWS - 3], [4 + i * 6, ROWS - 6]] as const).flat(),
  ...spelled("AU POINT PRÈS", 47),
];

interface Cut {
  step: number;
  /** À quelle part de l'étape on a coupé. */
  part: number;
}
interface Run {
  /** L'étape en cours. Cinq : tout est cousu. */
  at: number;
  live: boolean;
  cuts: readonly Cut[];
}
const SEW = 2100;
const DARN = 800;
const within = (n: number) => Math.min(1, Math.max(0, n));
/** Après une coupure, l'aiguille répare d'abord le tissu : l'étape ne repart qu'ensuite. */
const mending = ({ at, live, cuts }: Run) => live && cuts.at(-1)?.step === at;
const placed = ({ step, part }: Cut): Cell => {
  const all = STEPS[step] ? [...STEPS[step].way, ...STEPS[step].work] : [];
  return all[Math.floor(part * (all.length - 1))] ?? [0, 0];
};

function Cloth({ run, since, back = false, className }: { run: Run; since: RefObject<number>; back?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useDrawing(host, (c, { width: w, height: h, still }) => {
    const u = Math.min(w / (COLS + 5), h / (ROWS + 5));
    const left = (w - COLS * u) / 2;
    const top = (h - ROWS * u) / 2;
    const { at, live, cuts } = run;
    const spent = performance.now() - since.current;
    const last = cuts.at(-1);
    const healing = mending(run);
    const darn = still || !healing ? 1 : within(spent / DARN);
    const cut = !live && at < STEPS.length;
    const part = cut ? (last?.part ?? 0) : live && !still ? within((spent - (healing ? DARN : 0)) / SEW) : 0;
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    // La toile, et ses fils tirés sur les quatre bords.
    c.strokeStyle = "#d9d8cb";
    c.lineWidth = u * 0.16;
    c.beginPath();
    for (let i = 0; i < COLS; i++) for (const side of [0, 1]) {
      const long = u * (1 + Math.abs(Math.sin(i * 7.3 + side)) * 1.1);
      c.moveTo(left + (i + 0.5) * u, side ? top + ROWS * u : top);
      c.lineTo(left + (i + 0.5 + Math.sin(i * 3.1) * 0.3) * u, side ? top + ROWS * u + long : top - long);
    }
    for (let i = 0; i < ROWS; i++) for (const side of [0, 1]) {
      const long = u * (1 + Math.abs(Math.sin(i * 5.7 + side)) * 1.1);
      c.moveTo(side ? left + COLS * u : left, top + (i + 0.5) * u);
      c.lineTo(side ? left + COLS * u + long : left - long, top + (i + 0.5 + Math.sin(i * 2.3) * 0.3) * u);
    }
    c.stroke();
    c.save();
    c.translate(back ? left + COLS * u : left, top);
    c.scale(back ? -u : u, u);
    c.fillStyle = back ? "#f1f0e6" : "#fcfbf6";
    c.fillRect(0, 0, COLS, ROWS);
    c.beginPath();
    for (let x = 0; x <= COLS; x++) for (let y = 0; y <= ROWS; y++) c.rect(x - 0.09, y - 0.09, 0.18, 0.18);
    c.fillStyle = "rgb(16 22 50 / 0.13)";
    c.fill();

    const trace = (cells: readonly Cell[], color: string, wide: number, draw: (x: number, y: number) => void) => {
      c.beginPath();
      for (const [x, y] of cells) draw(x, y);
      c.strokeStyle = color;
      c.lineWidth = wide;
      c.stroke();
    };
    /** Un point de croix : une ombre, la jambe du dessous, celle du dessus, un reflet. Au dos, deux barres. */
    const cross = (cells: readonly Cell[]) => {
      const down = (x: number, y: number) => { c.moveTo(x + 0.17, y + 0.17); c.lineTo(x + 0.83, y + 0.83); };
      const up = (x: number, y: number) => { c.moveTo(x + 0.17, y + 0.83); c.lineTo(x + 0.83, y + 0.17); };
      if (back) return trace(cells, "#2c4fd6", 0.27, (x, y) => { c.moveTo(x + 0.2, y + 0.1); c.lineTo(x + 0.14, y + 0.9); c.moveTo(x + 0.8, y + 0.1); c.lineTo(x + 0.86, y + 0.9); });
      trace(cells, "rgb(16 22 50 / 0.2)", 0.46, (x, y) => { down(x + 0.06, y + 0.12); up(x + 0.06, y + 0.12); });
      trace(cells, "#0c279a", 0.34, down);
      trace(cells, "#1a44de", 0.34, up);
      trace(cells, "rgb(190 204 255 / 0.75)", 0.07, (x, y) => { c.moveTo(x + 0.22, y + 0.7); c.lineTo(x + 0.7, y + 0.22); });
    };
    /** Le fil qui relie deux motifs : un point devant, un point derrière. */
    const running = (cells: readonly Cell[]) => trace(cells.filter((_, i) => i % 2 === (back ? 1 : 0)), "#1238c9", 0.34, (x, y) => {
      const flat = cells.some(([a, b]) => b === y && Math.abs(a - x) === 1);
      c.moveTo(x + (flat ? 0 : 0.5), y + (flat ? 0.5 : 0));
      c.lineTo(x + (flat ? 1 : 0.5), y + (flat ? 0.5 : 1));
    });

    // Une reprise : des fils clairs tissés dessus, dessous, là où l'on avait coupé.
    cuts.forEach((one, k) => {
      const [x, y] = placed(one);
      const open = cut && k === cuts.length - 1;
      const share = open ? 0 : k === cuts.length - 1 ? darn : 1;
      if (share < 1) {
        c.save();
        c.translate(x + 0.5, y + 0.5);
        c.rotate(-0.9);
        c.fillStyle = "#101632";
        c.beginPath();
        c.ellipse(0, 0, 4.4, 0.95 * (1 - share * 0.8), 0, 0, 7);
        c.fill();
        c.strokeStyle = "#cfcdbf";
        c.lineWidth = 0.16;
        c.beginPath();
        for (let i = -9; i <= 9; i++) for (const s of [-1, 1]) { const e = Math.sqrt(1 - (i / 10) ** 2) * 0.95; c.moveTo(i * 0.43, s * e); c.lineTo(i * 0.43 + Math.sin(i * 5) * 0.2, s * e * 0.25); }
        c.stroke();
        c.restore();
      }
      const threads = Math.round(share * 18);
      for (let i = 0; i < threads; i++) {
        const flat = i >= 9;
        const d = (i % 9) - 4;
        c.beginPath();
        c.setLineDash(flat ? [0.62, 0.38] : []);
        c.lineDashOffset = i % 2 ? 0.5 : 0;
        c.moveTo(x + 0.5 + (flat ? -4.6 : d), y + 0.5 + (flat ? d : -4.6));
        c.lineTo(x + 0.5 + (flat ? 4.6 : d), y + 0.5 + (flat ? d : 4.6));
        c.strokeStyle = flat ? "#8ea4f3" : "#b9c6fa";
        c.lineWidth = 0.42;
        c.stroke();
      }
      c.setLineDash([]);
    });

    cross(FRAME_WORK);
    STEPS.forEach(({ way, work }, i) => {
      if (i > at || (i === at && !live && !cut)) return;
      const all = [...way, ...work];
      const many = i < at ? all.length : healing && darn < 1 ? Math.floor(all.length * (last?.part ?? 0)) : Math.floor(all.length * part);
      // Un motif inachevé pâlit : il sera décousu, puis refait en entier.
      c.globalAlpha = i < at ? 1 : cut ? 0.5 : healing && darn < 1 ? 0.5 * (1 - darn) : 1;
      running(way.slice(0, many));
      cross(work.slice(0, Math.max(0, many - way.length)));
      c.globalAlpha = 1;
    });
    if (back) {
      // L'envers : les fils qui sautent d'un motif à l'autre, et un nœud à chaque reprise.
      c.strokeStyle = "#2c4fd6";
      c.lineWidth = 0.26;
      for (let i = 0; i < 26; i++) {
        const { work } = STEPS[i % 5] ?? { work: [] };
        const [ax = 0, ay = 0] = work[(i * 13) % work.length] ?? [];
        const [bx = 0, by = 0] = work[(i * 29 + 7) % work.length] ?? [];
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 1.5, bx, by);
        c.stroke();
      }
      for (const one of cuts) {
        const [x, y] = placed(one);
        c.fillStyle = "#1238c9";
        c.beginPath();
        c.arc(x + 0.5, y + 0.5, 0.9, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x - 4, y + 2, x + 1, y + 5, x - 3, y + 8);
        c.stroke();
      }
    } else {
      // L'aiguille. Elle coud, elle répare, elle tombe, ou elle attend piquée dans le coin.
      const now = STEPS[at];
      const all = now ? [...now.way, ...now.work] : [];
      const tip = cut ? ([50, 55] as const) : live ? (healing && darn < 1 && last ? placed(last) : (all[Math.floor(part * (all.length - 1))] ?? [0, 0])) : ([61, 33] as const);
      const beat = live && !still ? Math.sin(spent / 38) : 0;
      const weave = healing && darn < 1 ? Math.sin(spent / 60) * 3 : 0;
      const [x, y] = [tip[0] + 0.5 + weave + beat * 0.5, tip[1] + 0.5 - beat * 0.9];
      const lean = cut ? 0.12 : -0.92;
      const [ex, ey] = [x + Math.cos(lean) * 11.4, y + Math.sin(lean) * 11.4];
      const from: Cell = cut && last ? placed(last) : live ? [tip[0] + 0.5, tip[1] + 0.5] : [23.5, 38];
      c.strokeStyle = "#1238c9";
      c.lineWidth = 0.3;
      c.beginPath();
      if (cut) { c.moveTo(ex, ey); c.bezierCurveTo(ex + 6, ey - 5, ex - 3, ey - 9, ex + 3, ey - 12); c.moveTo(from[0], from[1]); c.bezierCurveTo(from[0] + 3, from[1] + 4, from[0] - 4, from[1] + 6, from[0] - 1, from[1] + 9); }
      else { c.moveTo(from[0], from[1]); c.bezierCurveTo(from[0] + 9, from[1] + 9, ex + 7, ey + 11, ex, ey); }
      c.stroke();
      c.save();
      c.translate(x, y);
      c.rotate(lean);
      c.fillStyle = "rgb(16 22 50 / 0.16)";
      c.beginPath();
      c.ellipse(6, 1.3, 6.2, 0.36, 0.05, 0, 7);
      c.fill();
      const steel = c.createLinearGradient(0, -0.45, 0, 0.45);
      steel.addColorStop(0, "#f4f7fb");
      steel.addColorStop(0.5, "#9aa5b8");
      steel.addColorStop(1, "#59637a");
      c.fillStyle = steel;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(6, -0.42, 11.6, -0.5);
      c.quadraticCurveTo(12.9, 0, 11.6, 0.5);
      c.quadraticCurveTo(6, 0.42, 0, 0);
      c.fill();
      c.fillStyle = "#101632";
      c.beginPath();
      c.ellipse(11.3, 0, 0.75, 0.19, 0, 0, 7);
      c.fill();
      c.restore();
    }
    c.restore();
    return live;
  });
  return <div ref={host} aria-hidden className={join("relative aspect-[73/67] w-full drop-shadow-[0_30px_26px_rgb(16_22_50/0.22)]", className)} />;
}

// --- Le hero ----------------------------------------------------------------
const PRICE = 88;
/** Ce qui résiste à une coupure, selon l’étape où elle tombe. */
const HELD = ["Rien n’était encore cousu.", "La première étape tient.", "Les deux premières étapes tiennent.", "Les trois premières étapes tiennent.", "Les quatre premières étapes tiennent."];
const times = (n: number) => `${n} fois`;
const euros = (n: number) => `${n.toLocaleString("fr-FR")}\u00a0€`;
const Scissors = () => <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-2 [stroke-linecap:round]"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 7.8L21 17M8.5 16.2L21 7" /></svg>;

function Bench({ run, onRun }: { run: Run; onRun: (next: (run: Run) => Run) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const since = useRef(0);
  const { at, live, cuts } = run;
  const over = at >= STEPS.length;
  useEffect(() => {
    since.current = performance.now();
    if (!live) return;
    const timer = window.setTimeout(() => onRun((now) => ({ ...now, at: now.at + 1, live: now.at + 1 < STEPS.length })), SEW + (mending(run) ? DARN : 0));
    return () => window.clearTimeout(timer);
  }, [run, live, onRun]);
  const start = () => onRun(() => ({ at: 0, live: true, cuts: [] }));
  const chop = () => {
    const part = within((performance.now() - since.current - (mending(run) ? DARN : 0)) / SEW);
    onRun((now) => (now.live ? { ...now, live: false, cuts: [...now.cuts, { step: now.at, part }] } : now));
  };
  const resume = () => onRun((now) => ({ ...now, live: now.at < STEPS.length }));
  useTour(host, [[1800, start], [5600, chop], [1900, resume], [4300, chop], [1700, resume]]);
  const reached = (i: number) => Number(i < at || (i === at && live));
  const kept = (i: number) => reached(i) + cuts.filter(({ step }) => step === i).length;
  // Serveur éteint, rien n'a encore recommencé : la seconde colonne ne s'envole qu'au rallumage.
  const again = (i: number) => (live || over ? reached(i) : 0) + cuts.filter(({ step }) => step >= i).length;
  const said = over ? (cuts.length ? `Fini, malgré ${cuts.length === 1 ? "une coupure" : `${cuts.length} coupures`}.` : "Fini, sans une coupure. Essayez d’en faire une.") : live ? (mending(run) ? `On répare, puis on refait «\u00a0${STEPS[at]?.name ?? ""}\u00a0».` : `En cours\u00a0: ${STEPS[at]?.name ?? ""}.`) : `Coupé pendant «\u00a0${STEPS[at]?.name ?? ""}\u00a0». ${HELD[at] ?? ""}`;

  return (
    <div ref={host} id="demo" data-part="demo" className="mx-auto grid max-w-(--wide) scroll-mt-20 items-center gap-x-10 gap-y-8 lg:grid-cols-[1fr_1.12fr] xl:gap-x-14">
      <div>
        <h1 className="font-(family-name:--display) text-[clamp(2.75rem,4.8vw,4.375rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em]">Une panne, et votre code reprend au point près</h1>
        <p className="mt-6 max-w-[31em] text-[1.1875rem] leading-relaxed text-(--soft)">Chaque étape finie est cousue pour de bon. Coupez le serveur quand vous voulez&nbsp;: la fonction refait l’étape coupée, jamais celles d’avant.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          {live ? <Act onClick={chop} className="min-h-14! gap-3! px-6! text-[1.125rem]!"><Scissors />Couper le serveur</Act> : <Act onClick={over ? start : resume} className="min-h-14! px-6! text-[1.125rem]!">{over ? "Relancer la commande" : "Rallumer"}</Act>}
          <Go kind="bare" href="#envers">Voir l’envers</Go>
        </div>
        <p role="status" className="mt-4 min-h-7 text-[1.0625rem] font-semibold">{said}</p>
        <table className="mt-3 w-full border-collapse text-[1.0625rem]">
          <thead><tr className="border-b-2 border-(--ink) text-[0.9375rem]"><th scope="col" className="pb-2 text-start font-semibold">Exécutions</th><th scope="col" className="pb-2 text-end font-semibold">Avec Reprise</th><th scope="col" className="pb-2 ps-3 text-end font-normal text-(--soft)">En repartant de zéro</th></tr></thead>
          <tbody>
            {STEPS.map(({ name }, i) => (
              <tr key={name} className={join("border-b border-dashed border-(--line) transition-colors duration-300", i === at && live && "bg-[color-mix(in_oklab,var(--tint)_9%,transparent)]")}>
                <th scope="row" className="py-2 pe-2 text-start font-normal">{name}</th>
                <td className={join("py-2 text-end tabular-nums", kept(i) === 0 ? "text-(--soft)" : "font-semibold")}>{times(kept(i))}</td>
                <td className="py-2 ps-3 text-end text-(--soft) tabular-nums">{times(again(i))}</td>
              </tr>
            ))}
            <tr className="font-semibold"><th scope="row" className="pt-2.5 text-start">Débité à la cliente</th><td className="pt-2.5 text-end text-(--tint) tabular-nums">{euros(kept(0) > 0 ? PRICE : 0)}</td><td className="pt-2.5 ps-3 text-end tabular-nums">{euros(again(0) * PRICE)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="lg:-me-10 xl:-me-20"><Cloth run={run} since={since} className="rotate-[1.2deg]" /></div>
    </div>
  );
}

/** L'ouvrage se retourne : devant, ce que voit la cliente ; derrière, chaque fil et chaque nœud. */
function Reverse({ run }: { run: Run }) {
  const [back, setBack] = useState(false);
  const since = useRef(0);
  const shown: Run = { at: STEPS.length, live: false, cuts: run.cuts };
  return (
    <Part name="extra" id="envers" tone="ink" className="overflow-hidden" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
      <div>
        <Title>L’envers dit tout</Title>
        <Lead className="mt-5">Devant, cinq motifs nets&nbsp;: c’est ce que voit la cliente. Derrière, chaque fil, chaque nœud, et l’endroit exact de vos coupures.</Lead>
        <Act onClick={() => setBack(!back)} className="mt-8 min-h-12!">{back ? "Remettre à l’endroit" : "Retourner l’ouvrage"}</Act>
        <ol className="mt-8 grid border-t border-(--line) text-[1.0625rem]">
          {run.cuts.length === 0 && <li className="border-b border-(--line) py-3">Aucune coupure pour l’instant. Le haut de la page n’attend que vous.</li>}
          {run.cuts.map((one, i) => (
            <li key={i} className="border-b border-(--line) py-3">Nœud {i + 1}&nbsp;: «&nbsp;{STEPS[one.step]?.name}&nbsp;» coupée à {Math.round(one.part * 100)}&nbsp;%, {i === run.cuts.length - 1 && run.at === one.step && !run.live ? "en attente" : "refaite en entier"}.</li>
          ))}
        </ol>
      </div>
      <div className="[perspective:1800px]">
        <div style={{ transform: back ? "rotateY(180deg)" : undefined }} className="relative transition-transform duration-[1100ms] ease-[cubic-bezier(0.5,0,0.2,1)] transform-3d motion-reduce:transition-none">
          <div className="backface-hidden"><Cloth run={shown} since={since} /></div>
          <div className="absolute inset-0 rotate-y-180 backface-hidden"><Cloth run={shown} since={since} back /></div>
        </div>
      </div>
    </Part>
  );
}

// --- Petites coutures des cases ---------------------------------------------
const Seam = ({ d, dim }: { d: string; dim?: boolean }) => <path d={d} className={join("fill-none stroke-[5] [stroke-dasharray:13_9] [stroke-linecap:round]", dim ? "stroke-(--line)" : "stroke-(--tint)")} />;
const Swatch = ({ children, box = "0 0 400 130" }: { children: ReactNode; box?: string }) => <svg viewBox={box} aria-hidden className="h-auto w-full rounded-(--press) bg-[radial-gradient(circle,rgb(16_22_50/0.14)_0_1px,transparent_1.5px)_0_0/8px_8px] bg-(--paper)">{children}</svg>;
const Times = ({ x, y, s = 9 }: { x: number; y: number; s?: number }) => <path d={`M${x - s} ${y - s}l${2 * s} ${2 * s}M${x - s} ${y + s}l${2 * s} ${-2 * s}`} className="stroke-(--tint) stroke-[6] [stroke-linecap:round]" />;
const ITEMS = [
  {
    title: "Une étape, une ligne",
    text: "Vous gardez votre fonction. On entoure ce qui ne doit arriver qu’une fois, c’est tout.",
    figure: (
      <pre tabIndex={0} role="group" aria-label="Une fonction en quatre étapes" className={join(MONO, RING, "overflow-x-auto rounded-(--press) bg-(--ink) p-5 text-[0.9375rem] leading-[1.75] text-(--paper)")}>{"commande.reçue(async ({ étape }) => {\n  await étape(\"encaisser\", payer);\n  await étape(\"réserver\", bloquerStock);\n  await étape.dormir(\"3 jours\");\n  await étape(\"remercier\", écrire);\n});"}</pre>
    ),
  },
  { title: "Dormir trois jours, sans payer trois jours", text: "Une fonction peut attendre une réponse ou un lundi. Pendant ce temps, rien ne tourne.", figure: <Swatch><Seam d="M20 65H92" /><path d="M110 65Q200 -14 292 65" className="fill-none stroke-(--tint) stroke-[5] [stroke-linecap:round]" /><Seam d="M310 65H384" /><Times x={101} y={65} /><Times x={301} y={65} /></Swatch> },
  { title: "Plusieurs fils à la fois", text: "Dix étapes partent ensemble, la suite attend la dernière.", figure: <Swatch box="0 0 260 130"><Seam d="M14 65H60" /><Seam d="M60 65C90 20 100 20 130 20S175 20 200 65" /><Seam d="M60 65H200" /><Seam d="M60 65C90 110 100 110 130 110S175 110 200 65" /><Seam d="M200 65H250" /></Swatch> },
  { title: "Une clé par commande", text: "Le même évènement reçu deux fois ne lance qu’une couture.", figure: <Swatch box="0 0 260 130"><Seam d="M14 40H120" /><Seam d="M14 92H120" dim /><Seam d="M140 40C170 40 180 65 210 65" /><Times x={130} y={40} /><Times x={226} y={65} /></Swatch> },
  { title: "Publier au milieu", text: "Les commandes commencées finissent avec le code d’avant. Les suivantes prennent le nouveau.", figure: <Swatch box="0 0 260 130"><Seam d="M14 40H246" dim /><Seam d="M96 92H246" /><Times x={84} y={92} /></Swatch> },
];

const SIGNATURE = <svg viewBox="0 0 24 24" aria-hidden className="size-6 [stroke-linecap:round]"><path d="M5 5l14 14" stroke="#0c279a" strokeWidth="6" /><path d="M5 19L19 5" stroke="var(--tint)" strokeWidth="6" /></svg>;
const LINKS: readonly Way[] = [["L’ouvrage", "#demo"], ["L’envers", "#envers"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];

export function ReprisePage() {
  // Au repos, l'ouvrage est fini et porte déjà une cicatrice : on comprend l'idée sans rien toucher.
  const [run, setRun] = useState<Run>({ at: STEPS.length, live: false, cuts: [{ step: 2, part: 0.6 }] });
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Reprise" mark={SIGNATURE} links={LINKS} act={["Coudre une fonction", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-5 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-10"><Bench run={run} onRun={setRun} /></section>

        <Reverse run={run} />

        <Bento title="Du code ordinaire, qui tient aux coutures" items={ITEMS} spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-2"]} />

        <ProofStories
          tone="card"
          title="Ce qui a lâché, ce qui a tenu"
          note="Équipes inventées pour cette page."
          stories={[
            { who: "Brocante Lisière", before: "Un samedi de soldes, la base tombe onze minutes. Deux cents paiements au milieu du gué.", after: "Les deux cents finissent dans l’heure. Aucun client n’a payé deux fois, personne n’a écrit." },
            { who: "Studio Pavane", before: "Un rendu vidéo de quarante minutes, perdu à la trente-neuvième.", after: "Quarante étapes d’une minute. On ne perd plus que la minute en cours." },
            { who: "Mutuelle Orme", before: "Un dossier attendait une signature dans un tableau, avec un rappel dans un agenda.", after: "La fonction attend elle-même. Elle repart au jour de la signature, trois semaines après s’il le faut." },
          ]}
        />

        <PlanCards
          title="Au nombre de points"
          lead="Un point, c’est une étape menée au bout. Une étape refaite après une panne est offerte&nbsp;: ce n’est pas votre faute."
          best={1}
          plans={[
            { name: "Ourlet", price: "0\u00a0€", per: "pour toujours", text: "Pour un projet, ou pour voir.", points: ["50\u00a0000 points par mois", "Trois jours d’historique", "Une personne"], act: "Coudre une fonction" },
            { name: "Atelier", price: "35\u00a0€", per: "par mois", text: "Pour ce que vos clients attendent.", points: ["Un million de points par mois", "Trente jours d’historique", "Toute l’équipe"], act: "Ouvrir l’atelier" },
            { name: "Manufacture", price: "Sur mesure", per: "", text: "Pour coudre chez vous.", points: ["Installé sur vos machines", "Historique sans limite", "Quelqu’un au téléphone"], act: "Nous écrire" },
          ]}
          note="Prix hors taxes. Au-delà du million, 3&nbsp;€ les cent mille points."
        />

        <FaqStack
          title="Avant de couper"
          items={[
            ["Et si ça coupe au milieu d’un paiement\u00a0?", "L’étape est refaite avec la même clé. La banque reconnaît la demande et ne débite pas une seconde fois. C’est pour cela que le compteur dit deux fois, et le débit une."],
            ["Mon code change-t-il de maison\u00a0?", "Non. Il reste sur vos serveurs. Reprise l’appelle étape par étape et garde les résultats."],
            ["Que garde-t-on entre deux étapes\u00a0?", "Ce que l’étape renvoie, chiffré, le temps de l’historique. Rien de ce qu’elle a lu en route."],
            ["Peut-on reprendre à la main\u00a0?", "Oui. On corrige le code, on choisit l’étape, on relance. Les précédentes ne bougent pas."],
          ]}
        />

        <EndCard
          tone="card"
          title="Cousez la première, tirez dessus"
          lead="Prenez la fonction qui vous réveille la nuit. Deux étapes suffisent pour essayer, une coupure pour être convaincu."
          act={["Coudre une fonction", "#demo"]}
          art={
            <svg viewBox="0 0 484 34" aria-hidden className="mx-auto mb-10 h-auto w-full max-w-xl [stroke-linecap:round]">
              {[["M", "l5 5", "#0c279a"], ["N", "l5 -5", "var(--tint)"]].map(([leg, move, color]) => <path key={leg} d={Array.from({ length: 61 }, (_, i) => `M${i * 8 + 1} ${(WAVE[i % 6] ?? 0) * 8 + (leg === "M" ? 1 : 6)}${move}`).join("")} stroke={color} strokeWidth="2.6" />)}
            </svg>
          }
        />
      </main>
      <FootGiant name="Reprise" tone="tint" links={LINKS} note="Page de démonstration. Reprise, ses équipes et ses tarifs sont imaginaires, Mme Aubert aussi. Les compteurs du haut sont exacts&nbsp;: ils ne comptent que ce que vous avez coupé." />
    </div>
  );
}
