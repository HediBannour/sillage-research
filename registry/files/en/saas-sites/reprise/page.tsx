"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource-variable/chivo-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

// --- The work: a cross-stitch grid -------------------------------------------
type Cell = readonly [number, number];
const COLS = 68;
const ROWS = 62;
/** A drawing in counted stitches, as on an embroiderer's chart. */
const read = (rows: string, [x, y]: Cell): Cell[] => rows.split("|").flatMap((row, dy) => (dy % 2 ? [...row].map((_, i) => row.length - 1 - i) : [...row].map((_, i) => i)).flatMap((dx) => (row[dx] === "#" ? [[x + dx, y + dy] as const] : [])));
const line = (from: Cell, to: Cell): Cell[] => {
  const n = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  return Array.from({ length: n + 1 }, (_, i) => [from[0] + Math.sign(to[0] - from[0]) * i, from[1] + Math.sign(to[1] - from[1]) * i] as const);
};
interface Step {
  name: string;
  /** The thread that leads there, then the motif. */
  way: readonly Cell[];
  work: readonly Cell[];
}
const STEPS: readonly Step[] = [
  { name: "Charge €88", way: line([5, 15], [7, 15]), work: read("...........|.#########.|#.........#|###########|###########|#.........#|#.###.....#|#.........#|.#########.", [9, 11]) },
  { name: "Reserve the parcel", way: line([21, 15], [27, 15]), work: read("..#######..|.#...#...#.|#....#....#|###########|#...###...#|#....#....#|#.........#|#.........#|###########", [29, 11]) },
  { name: "Print the label", way: line([41, 15], [47, 15]), work: read("..#######..|..#.....#..|###########|#.........#|#.......#.#|###########|..#.###.#..|..#.....#..|..#######..", [49, 11]) },
  { name: "Notify Ms. Aubert", way: [...line([54, 22], [54, 32]), ...line([53, 33], [51, 33])], work: read("###########|##.......##|#.#.....#.#|#..#...#..#|#...#.#...#|#....#....#|#.........#|###########", [39, 30]) },
  { name: "Say thank you", way: line([37, 33], [31, 33]), work: read("..##...##..|.####.####.|###########|###########|.#########.|..#######..|...#####...|....###....|.....#.....", [18, 29]) },
];
/** An alphabet four stitches by five, one row per hexadecimal digit. */
const LETTERS: Readonly<Record<string, string>> = { A: "69f99", U: "99996", P: "e9e88", O: "69996", I: "e444e", N: "9db99", T: "e4444", R: "e9ea9", E: "f8e8f", È: "f8e8f", S: "7861e" };
function spelled(text: string, y: number): Cell[] {
  let x = 6;
  return [...text].flatMap((letter) => {
    const rows = LETTERS[letter];
    const at = x;
    x += !rows ? 3 : "IT".includes(letter) ? 4 : 5;
    // The accent on the È sits above its letter.
    const grave: Cell[] = letter === "È" ? [[at - 1, y - 3], [at, y - 2]] : [];
    return [...grave, ...[...(rows ?? "")].flatMap((digit, dy) => [8, 4, 2, 1].flatMap((bit, dx) => (Number.parseInt(digit, 16) & bit ? [[at + dx, y + dy] as const] : [])))];
  });
}
const WAVE = [0, 1, 2, 3, 2, 1];
/** What is embroidered in advance: the border and the motto. */
const FRAME_WORK: readonly Cell[] = [
  ...Array.from({ length: 61 }, (_, i) => [[4 + i, 2 + (WAVE[i % 6] ?? 0)], [4 + i, ROWS - 3 - (WAVE[i % 6] ?? 0)]] as const).flat(),
  ...Array.from({ length: 10 }, (_, i) => [[7 + i * 6, 2], [4 + i * 6, 5], [7 + i * 6, ROWS - 3], [4 + i * 6, ROWS - 6]] as const).flat(),
  ...spelled("RESTORE POINT", 47),
];

interface Cut {
  step: number;
  /** How far into the step the cut came. */
  part: number;
}
interface Run {
  /** The current step. Five: everything is sewn. */
  at: number;
  live: boolean;
  cuts: readonly Cut[];
}
const SEW = 2100;
const DARN = 800;
const within = (n: number) => Math.min(1, Math.max(0, n));
/** After a cut, the needle mends the cloth first: the step only starts again afterward. */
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
    // The cloth, and its loose threads along all four edges.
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
    /** A cross stitch: a shadow, the bottom leg, the top one, a highlight. On the back, two bars. */
    const cross = (cells: readonly Cell[]) => {
      const down = (x: number, y: number) => { c.moveTo(x + 0.17, y + 0.17); c.lineTo(x + 0.83, y + 0.83); };
      const up = (x: number, y: number) => { c.moveTo(x + 0.17, y + 0.83); c.lineTo(x + 0.83, y + 0.17); };
      if (back) return trace(cells, "#2c4fd6", 0.27, (x, y) => { c.moveTo(x + 0.2, y + 0.1); c.lineTo(x + 0.14, y + 0.9); c.moveTo(x + 0.8, y + 0.1); c.lineTo(x + 0.86, y + 0.9); });
      trace(cells, "rgb(16 22 50 / 0.2)", 0.46, (x, y) => { down(x + 0.06, y + 0.12); up(x + 0.06, y + 0.12); });
      trace(cells, "#0c279a", 0.34, down);
      trace(cells, "#1a44de", 0.34, up);
      trace(cells, "rgb(190 204 255 / 0.75)", 0.07, (x, y) => { c.moveTo(x + 0.22, y + 0.7); c.lineTo(x + 0.7, y + 0.22); });
    };
    /** The thread joining two motifs: one stitch in front, one stitch behind. */
    const running = (cells: readonly Cell[]) => trace(cells.filter((_, i) => i % 2 === (back ? 1 : 0)), "#1238c9", 0.34, (x, y) => {
      const flat = cells.some(([a, b]) => b === y && Math.abs(a - x) === 1);
      c.moveTo(x + (flat ? 0 : 0.5), y + (flat ? 0.5 : 0));
      c.lineTo(x + (flat ? 1 : 0.5), y + (flat ? 0.5 : 1));
    });

    // A darn: light threads woven over and under, where the cut was.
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
      // An unfinished motif fades: it will be unpicked, then redone in full.
      c.globalAlpha = i < at ? 1 : cut ? 0.5 : healing && darn < 1 ? 0.5 * (1 - darn) : 1;
      running(way.slice(0, many));
      cross(work.slice(0, Math.max(0, many - way.length)));
      c.globalAlpha = 1;
    });
    if (back) {
      // The back: the threads that jump from one motif to another, and a knot at every darn.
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
      // The needle. It sews, it mends, it drops, or it waits, stuck in the corner.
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

// --- The hero ----------------------------------------------------------------
const PRICE = 88;
/** What survives a cut, depending on the step where it lands. */
const HELD = ["Nothing had been sewn yet.", "The first step holds.", "The first two steps hold.", "The first three steps hold.", "The first four steps hold."];
const times = (n: number) => `${n}×`;
const euros = (n: number) => `€${n.toLocaleString("en-US")}`;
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
  // With the server off, nothing has started over yet: the second column only jumps once it is back on.
  const again = (i: number) => (live || over ? reached(i) : 0) + cuts.filter(({ step }) => step >= i).length;
  const said = over ? (cuts.length ? `Done, despite ${cuts.length === 1 ? "one cut" : `${cuts.length} cuts`}.` : "Done, without a single cut. Try making one.") : live ? (mending(run) ? `Mending first, then redoing “${STEPS[at]?.name ?? ""}.”` : `In progress: ${STEPS[at]?.name ?? ""}.`) : `Cut during “${STEPS[at]?.name ?? ""}.” ${HELD[at] ?? ""}`;

  return (
    <div ref={host} id="demo" data-part="demo" className="mx-auto grid max-w-(--wide) scroll-mt-20 items-center gap-x-10 gap-y-8 lg:grid-cols-[1fr_1.12fr] xl:gap-x-14">
      <div>
        <h1 className="font-(family-name:--display) text-[clamp(2.75rem,4.8vw,4.375rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em]">An outage, and your code doesn’t drop a stitch</h1>
        <p className="mt-6 max-w-[31em] text-[1.1875rem] leading-relaxed text-(--soft)">Every finished step is sewn in for good. Cut the server whenever you like: the function redoes the step you cut, never the ones before it.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          {live ? <Act onClick={chop} className="min-h-14! gap-3! px-6! text-[1.125rem]!"><Scissors />Cut the server</Act> : <Act onClick={over ? start : resume} className="min-h-14! px-6! text-[1.125rem]!">{over ? "Run the order again" : "Switch it back on"}</Act>}
          <Go kind="bare" href="#envers">See the back</Go>
        </div>
        <p role="status" className="mt-4 min-h-7 text-[1.0625rem] font-semibold">{said}</p>
        <table className="mt-3 w-full border-collapse text-[1.0625rem]">
          <thead><tr className="border-b-2 border-(--ink) text-[0.9375rem]"><th scope="col" className="pb-2 text-start font-semibold">Runs</th><th scope="col" className="pb-2 text-end font-semibold">With Reprise</th><th scope="col" className="pb-2 ps-3 text-end font-normal text-(--soft)">From scratch</th></tr></thead>
          <tbody>
            {STEPS.map(({ name }, i) => (
              <tr key={name} className={join("border-b border-dashed border-(--line) transition-colors duration-300", i === at && live && "bg-[color-mix(in_oklab,var(--tint)_9%,transparent)]")}>
                <th scope="row" className="py-2 pe-2 text-start font-normal">{name}</th>
                <td className={join("py-2 text-end tabular-nums", kept(i) === 0 ? "text-(--soft)" : "font-semibold")}>{times(kept(i))}</td>
                <td className="py-2 ps-3 text-end text-(--soft) tabular-nums">{times(again(i))}</td>
              </tr>
            ))}
            <tr className="font-semibold"><th scope="row" className="pt-2.5 text-start">Charged to the customer</th><td className="pt-2.5 text-end text-(--tint) tabular-nums">{euros(kept(0) > 0 ? PRICE : 0)}</td><td className="pt-2.5 ps-3 text-end tabular-nums">{euros(again(0) * PRICE)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="lg:-me-10 xl:-me-20"><Cloth run={run} since={since} className="rotate-[1.2deg]" /></div>
    </div>
  );
}

/** The work turns over: on the front, what the customer sees; on the back, every thread and every knot. */
function Reverse({ run }: { run: Run }) {
  const [back, setBack] = useState(false);
  const since = useRef(0);
  const shown: Run = { at: STEPS.length, live: false, cuts: run.cuts };
  return (
    <Part name="extra" id="envers" tone="ink" className="overflow-hidden" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
      <div>
        <Title>The back tells all</Title>
        <Lead className="mt-5">On the front, five neat motifs: that’s what the customer sees. On the back, every thread, every knot and the exact spot of your cuts.</Lead>
        <Act onClick={() => setBack(!back)} className="mt-8 min-h-12!">{back ? "Turn it back" : "Turn the work over"}</Act>
        <ol className="mt-8 grid border-t border-(--line) text-[1.0625rem]">
          {run.cuts.length === 0 && <li className="border-b border-(--line) py-3">No cuts so far. The top of the page is waiting for you.</li>}
          {run.cuts.map((one, i) => (
            <li key={i} className="border-b border-(--line) py-3">Knot {i + 1}: “{STEPS[one.step]?.name}” cut at {Math.round(one.part * 100)}%, {i === run.cuts.length - 1 && run.at === one.step && !run.live ? "waiting" : "redone in full"}.</li>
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

// --- Small seams for the tiles -----------------------------------------------
const Seam = ({ d, dim }: { d: string; dim?: boolean }) => <path d={d} className={join("fill-none stroke-[5] [stroke-dasharray:13_9] [stroke-linecap:round]", dim ? "stroke-(--line)" : "stroke-(--tint)")} />;
const Swatch = ({ children, box = "0 0 400 130" }: { children: ReactNode; box?: string }) => <svg viewBox={box} aria-hidden className="h-auto w-full rounded-(--press) bg-[radial-gradient(circle,rgb(16_22_50/0.14)_0_1px,transparent_1.5px)_0_0/8px_8px] bg-(--paper)">{children}</svg>;
const Times = ({ x, y, s = 9 }: { x: number; y: number; s?: number }) => <path d={`M${x - s} ${y - s}l${2 * s} ${2 * s}M${x - s} ${y + s}l${2 * s} ${-2 * s}`} className="stroke-(--tint) stroke-[6] [stroke-linecap:round]" />;

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
const ITEMS = [
  {
    title: "One step, one line",
    text: "You keep your function. You wrap whatever must happen only once, and that’s it.",
    figure: (
      <pre tabIndex={0} role="group" aria-label="A function in four steps" className={join(MONO, RING, "overflow-x-auto rounded-(--press) bg-(--ink) p-5 text-[0.9375rem] leading-[1.75] text-(--paper)")}>{"order.received(async ({ step }) => {\n  await step(\"charge\", pay);\n  await step(\"reserve\", holdStock);\n  await step.sleep(\"3 days\");\n  await step(\"thank\", write);\n});"}</pre>
    ),
  },
  { title: "Sleep for three days without paying for three", text: "A function can wait for a reply, or for a Monday. Meanwhile, nothing runs.", figure: <Swatch><Seam d="M20 65H92" /><path d="M110 65Q200 -14 292 65" className="fill-none stroke-(--tint) stroke-[5] [stroke-linecap:round]" /><Seam d="M310 65H384" /><Times x={101} y={65} /><Times x={301} y={65} /></Swatch> },
  { title: "Several threads at once", text: "Ten steps set off together, the rest waits for the last one.", figure: <Swatch box="0 0 260 130"><Seam d="M14 65H60" /><Seam d="M60 65C90 20 100 20 130 20S175 20 200 65" /><Seam d="M60 65H200" /><Seam d="M60 65C90 110 100 110 130 110S175 110 200 65" /><Seam d="M200 65H250" /></Swatch> },
  { title: "One key per order", text: "The same event received twice sews only one seam.", figure: <Swatch box="0 0 260 130"><Seam d="M14 40H120" /><Seam d="M14 92H120" dim /><Seam d="M140 40C170 40 180 65 210 65" /><Times x={130} y={40} /><Times x={226} y={65} /></Swatch> },
  { title: "Deploy halfway through", text: "Orders already under way finish with the old code. The next ones get the new.", figure: <Swatch box="0 0 260 130"><Seam d="M14 40H246" dim /><Seam d="M96 92H246" /><Times x={84} y={92} /></Swatch> },
];

const SIGNATURE = <svg viewBox="0 0 24 24" aria-hidden className="size-6 [stroke-linecap:round]"><path d="M5 5l14 14" stroke="#0c279a" strokeWidth="6" /><path d="M5 19L19 5" stroke="var(--tint)" strokeWidth="6" /></svg>;
const LINKS: readonly Way[] = [["The stitching", "#demo"], ["The back", "#envers"], ["Pricing", "#tarifs"], ["Questions", "#questions"]];

export function ReprisePage() {
  // At rest, the work is finished and already carries a scar: the idea comes across without touching anything.
  const [run, setRun] = useState<Run>({ at: STEPS.length, live: false, cuts: [{ step: 2, part: 0.6 }] });
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Reprise" mark={SIGNATURE} links={LINKS} act={["Stitch a function", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-5 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-10"><Bench run={run} onRun={setRun} /></section>

        <Reverse run={run} />

        <Bento title="Ordinary code that holds at the seams" items={ITEMS} spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-2"]} />

        <ProofStories
          tone="card"
          title="What gave way, what held"
          note="Teams invented for this page."
          stories={[
            { who: "Lisière Antiques", before: "On a sale Saturday, the database goes down for eleven minutes. Two hundred payments stranded midstream.", after: "All two hundred finish within the hour. No customer paid twice, nobody wrote in." },
            { who: "Studio Pavane", before: "A forty-minute video render, lost at minute thirty-nine.", after: "Forty one-minute steps. All you ever lose is the minute in progress." },
            { who: "Orme Mutual", before: "A case file was waiting for a signature in a spreadsheet, with a reminder in a calendar.", after: "The function does the waiting. It picks up on the day of the signature, three weeks later if need be." },
          ]}
        />

        <PlanCards
          title="Priced by the stitch"
          lead="A stitch is one step seen through to the end. A step redone after an outage is on us: it’s not your fault."
          best={1}
          plans={[
            { name: "Hem", price: "€0", per: "forever", text: "For one project, or just to see.", points: ["50,000 stitches per month", "Three days of history", "One person"], act: "Stitch a function" },
            { name: "Workshop", price: "€35", per: "per month", text: "For what your customers are waiting on.", points: ["One million stitches per month", "Thirty days of history", "The whole team"], act: "Open the workshop" },
            { name: "Mill", price: "Custom", per: "", text: "For sewing at home.", points: ["Installed on your machines", "Unlimited history", "Someone on the phone"], act: "Write to us" },
          ]}
          note="Prices before tax. Past a million, €3 per hundred thousand stitches."
        />

        <FaqStack
          title="Before you cut"
          items={[
            ["What if it cuts out in the middle of a payment?", "The step is redone with the same key. The bank recognizes the request and doesn’t charge a second time. That’s why the counter says two, and the charge one."],
            ["Does my code have to move?", "No. It stays on your servers. Reprise calls it step by step and keeps the results."],
            ["What is kept between two steps?", "What the step returns, encrypted, for as long as the history lasts. Nothing of what it read along the way."],
            ["Can I resume by hand?", "Yes. Fix the code, choose the step, run it again. The ones before it don’t move."],
          ]}
        />

        <EndCard
          tone="card"
          title="Sew the first one, then pull on it"
          lead="Take the function that wakes you up at night. Two steps are enough to try, one cut to be convinced."
          act={["Stitch a function", "#demo"]}
          art={
            <svg viewBox="0 0 484 34" aria-hidden className="mx-auto mb-10 h-auto w-full max-w-xl [stroke-linecap:round]">
              {[["M", "l5 5", "#0c279a"], ["N", "l5 -5", "var(--tint)"]].map(([leg, move, color]) => <path key={leg} d={Array.from({ length: 61 }, (_, i) => `M${i * 8 + 1} ${(WAVE[i % 6] ?? 0) * 8 + (leg === "M" ? 1 : 6)}${move}`).join("")} stroke={color} strokeWidth="2.6" />)}
            </svg>
          }
        />
      </main>
      <FootGiant name="Reprise" tone="tint" links={LINKS} note="Demo page. Reprise, its teams and its prices are imaginary, and so is Ms. Aubert. The counters at the top are exact: they only count what you cut." />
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** A centered frame that brings back a drawing from the top of the page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

/** A narrow column in the middle: the page tightens before the end. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** Boxes of unequal sizes. `spans`: how many of the six columns each one takes. */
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
