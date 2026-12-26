"use client";

import "@fontsource-variable/saira/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#26282c",
  card: "#31343a",
  ink: "#f4f1ec",
  soft: "#b4b6bb",
  line: "#4a4e56",
  tint: "#ff9d80",
  onTint: "#2b120a",
  display: "'Saira Variable', Saira, sans-serif",
  text: "'Saira Variable', Saira, sans-serif",
  dark: true,
  round: 14,
  press: 8,
  weight: 560,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
  wide: 70,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

// --- The rope ------------------------------------------------------------------
type Spot = readonly [number, number];
type Tones = readonly [string, string, string];
const HEMP: Tones = ["#fff3da", "#e6cda3", "#c3a371"];
const SALMON: Tones = ["#ffd9cb", "#ff9d80", "#d9694a"];
/** One turn of a strand, seen from the side: an almond lying down, its highlight, its shadow. */
function lobe(c: CanvasRenderingContext2D, x: number, y: number, lean: number, thick: number, [light, body, dark]: Tones, lit = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.beginPath();
  c.ellipse(0, 0, thick * 0.72, thick * 0.33, -0.78, 0, Math.PI * 2);
  c.fillStyle = lit > 0.5 ? light : body;
  c.fill();
  c.strokeStyle = "rgb(24 18 16 / 0.75)";
  c.lineWidth = thick * 0.075;
  c.stroke();
  c.lineWidth = thick * 0.06;
  // Up close, you can count the yarns; from afar, three are enough.
  const threads = thick > 60 ? 9 : 3;
  if (threads > 3) c.lineWidth = thick * 0.022;
  for (let n = 0; n < threads; n++) {
    const far = -0.17 + (n / (threads - 1)) * 0.34;
    c.strokeStyle = n < threads / 3 ? light : n % 2 || threads === 3 ? dark : body;
    c.beginPath();
    c.ellipse(far * thick * 0.72, far * thick * 0.72, thick * 0.5, thick * 0.1, -0.78, Math.PI * 1.08, Math.PI * 1.92);
    c.stroke();
  }
  c.restore();
}
/** Lays a rope along a line: `look` gives, at each turn, the thickness, the tones and the glow. */
function lay(c: CanvasRenderingContext2D, line: readonly Spot[], thick: number, look: (part: number, turn: number) => { wide: number; tones: Tones; lit?: number }) {
  const far = line.map(() => 0);
  for (let i = 1; i < line.length; i++) far[i] = (far[i - 1] ?? 0) + Math.hypot((line[i]?.[0] ?? 0) - (line[i - 1]?.[0] ?? 0), (line[i]?.[1] ?? 0) - (line[i - 1]?.[1] ?? 0));
  const long = far.at(-1) ?? 0;
  let i = 1;
  for (let at = 0, turn = 0; at <= long; at += thick * 0.4, turn++) {
    while (i < line.length - 1 && (far[i] ?? 0) < at) i++;
    const [a, b] = [line[i - 1] ?? [0, 0], line[i] ?? [0, 0]];
    const u = (at - (far[i - 1] ?? 0)) / Math.max(0.001, (far[i] ?? 0) - (far[i - 1] ?? 0));
    const { wide, tones, lit } = look(at / Math.max(1, long), turn);
    lobe(c, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]), thick * wide, tones, lit);
  }
}
/** A loose end: three strands opening up, and a few fibers. `side`: which way it faces. */
function fray(c: CanvasRenderingContext2D, [x, y]: Spot, thick: number, tones: Tones, side: number, open = 1) {
  c.lineCap = "round";
  for (const k of [-1, 1, 0]) {
    for (let n = 0; n < 11; n++) {
      const lift = (k * 0.95 + Math.sin(n * 7.3 + k) * 0.28) * open;
      c.strokeStyle = tones[n % 3] ?? tones[1];
      c.lineWidth = thick * (n < 4 ? 0.17 : 0.07);
      c.beginPath();
      c.moveTo(x, y + k * thick * 0.24);
      c.bezierCurveTo(x + side * thick * 0.9, y + k * thick * 0.4, x + side * thick * 1.4, y + lift * thick * 0.9, x + side * thick * (2.1 + Math.sin(n * 3.1 + k * 2) * 0.35), y + lift * thick * 1.2 + thick * 0.35);
      c.stroke();
    }
  }
}
const curve = (a: Spot, b: Spot, sag: number): Spot[] => {
  const pull = b[0] > a[0] + 40 ? Math.max(40, (b[0] - a[0]) * 0.42) : 90;
  return Array.from({ length: 49 }, (_, i) => {
    const [t, u] = [i / 48, 1 - i / 48];
    return [u ** 3 * a[0] + 3 * u * u * t * (a[0] + pull) + 3 * u * t * t * (b[0] - pull) + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * (a[1] + sag) + 3 * u * t * t * (b[1] + sag) + t ** 3 * b[1]] as const;
  });
};

// --- The nodes, and what they do to the data ------------------------------------
type Row = Readonly<Record<string, string | number>>;
type Id = "receive" | "keep" | "compute" | "group" | "sort" | "reply";
const cents = (value: number) => Math.round(value * 100) / 100;
const total = (rows: readonly Row[], key: string) => cents(rows.reduce((sum, row) => sum + Number(row[key] ?? 0), 0));
/** `x`: the position, from 0 on the left to 5 on the right. `y`: the height, in hundredths of the bench. */
const NODES: Record<Id, { name: string; rule: string; x: number; y: number; work: (rows: readonly Row[]) => readonly Row[] }> = {
  receive: { name: "Receive", rule: "An address the register writes to", x: 0, y: 6, work: () => [{ client: "Lina", city: "Brest", total: 120 }, { client: "Marc", city: "Lyon", total: 35 }, { client: "Awa", city: "Brest", total: 64.5 }, { client: "Paul", city: "Lyon", total: 210 }, { client: "Inès", city: "Metz", total: 18 }] },
  keep: { name: "Keep", rule: "if total ≥ 50", x: 1, y: 54, work: (rows) => rows.filter((row) => Number(row.total ?? 0) >= 50) },
  compute: { name: "Compute", rule: "gross = total × 1.2", x: 2, y: 5, work: (rows) => rows.map((row) => ({ ...row, gross: cents(Number(row.total ?? 0) * 1.2) })) },
  group: { name: "Group", rule: "by city", x: 3, y: 43, work: (rows) => [...new Set(rows.map((row) => row.city ?? "No city"))].map((city) => { const mine = rows.filter((row) => (row.city ?? "No city") === city); return { city, orders: mine.length, total: total(mine, "total"), ...(mine.some((row) => "gross" in row) && { gross: total(mine, "gross") }) }; }) },
  sort: { name: "Sort", rule: "largest to smallest", x: 4, y: 75, work: (rows) => [...rows].sort((a, b) => Number(b.total ?? 0) - Number(a.total ?? 0)) },
  reply: { name: "Reply", rule: "to the register, and to you", x: 5, y: 8, work: (rows) => [{ status: 200, lines: rows.length, total: total(rows, "total") }] },
};
/** The name of each column in the JSON on screen. */
const HEADS: Readonly<Record<string, string>> = { client: "customer", city: "city", total: "total", gross: "gross", orders: "orders", status: "status", lines: "rows" };
const IDS = Object.keys(NODES) as Id[];
type Links = Partial<Record<Id, Id>>;
const TIED: Links = { receive: "keep", keep: "compute", compute: "group", group: "reply" };
/** Follow the rope from the input: each node receives what the previous one returned. */
function follow(links: Links) {
  const steps: { id: Id; got: readonly Row[]; gave: readonly Row[] }[] = [];
  let id: Id | undefined = "receive";
  let load: readonly Row[] = [];
  while (id && steps.length < IDS.length) {
    const gave: readonly Row[] = NODES[id].work(load);
    steps.push({ id, got: load, gave });
    load = gave;
    id = links[id];
  }
  return steps;
}
const loops = (links: Links, from: Id, to: Id) => {
  let id: Id | undefined = to;
  for (let i = 0; id && i < IDS.length; i++) {
    if (id === from) return true;
    id = links[id];
  }
  return false;
};

/** One line of JSON per object. Whatever wasn't in the input is underlined. */
function Json({ title, rows, before }: { title: string; rows: readonly Row[] | undefined; before?: readonly Row[] }) {
  const known = new Set(before?.flatMap((row) => Object.entries(row).map(([key, value]) => `${key}${value}`)));
  return (
    <div className="min-w-0">
      <p className="flex justify-between gap-4 text-[0.9375rem]"><span className="font-semibold">{title}</span><span className="text-(--soft)">{rows?.length ? `${rows.length} ${rows.length > 1 ? "objects" : "object"}` : "Nothing"}</span></p>
      <pre tabIndex={0} role="group" aria-label={`${title}, as JSON`} className={join(RING, CODE, "mt-2 min-h-38 overflow-x-auto rounded-(--press) bg-[#1b1d20] p-4 text-[0.875rem] leading-[1.7] [scrollbar-width:thin]")}>
        {rows?.length ? <>{"[\n"}{rows.map((row, i) => (
          <span key={i}>{"  { "}{Object.entries(row).map(([key, value], k) => (
            <span key={key}>{k > 0 && ", "}<span className="text-(--soft)">{`"${HEADS[key] ?? key}": `}</span><span className={join(before && !known.has(`${key}${value}`) ? "text-(--tint) underline decoration-2 underline-offset-4" : typeof value === "string" && "text-[#e6cda3]")}>{JSON.stringify(value)}</span></span>
          ))}{` }${i < rows.length - 1 ? "," : ""}\n`}</span>
        ))}{"]"}</> : <span className="text-(--soft)">{rows ? "[]" : "This node is waiting for a rope end."}</span>}
      </pre>
    </div>
  );
}

function Bench() {
  const host = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const ports = useRef(new Map<string, HTMLElement>());
  const knit = useRef(new Map<string, number>());
  const loose = useRef<{ from: Id; x: number; y: number } | null>(null);
  /** A wire pulled then dropped: the click the browser adds afterward does not count. */
  const dropped = useRef(false);
  const beat = useRef(99);
  const [links, setLinks] = useState<Links>(TIED);
  const [armed, setArmed] = useState<Id | null>(null);
  const [picked, setPicked] = useState<Id>("group");
  /** `many`: how many nodes light up one after the other. Zero right after tying: they are all lit already. */
  const [run, setRun] = useState({ n: 0, many: 0 });
  const [reached, setReached] = useState(9);
  const [said, setSaid] = useState("Drag a line from a pale ring to a pink ring. On the keyboard: Enter on one, then on the other.");
  const steps = follow(links);
  const step = steps.find(({ id }) => id === picked);

  const redraw = useDrawing(board, (c, { width: w, height: h, dpr, delta, still }) => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return false;
    const spot = (name: string): Spot => {
      const port = ports.current.get(name)?.getBoundingClientRect();
      return port ? [((port.left + port.width / 2 - box.left) / box.width) * w, ((port.top + port.height / 2 - box.top) / box.height) * h] : [0, 0];
    };
    const thick = 13 * dpr;
    beat.current = still ? 99 : beat.current + delta;
    let moving = beat.current < steps.length * 0.75 + 0.3;
    const shade = (line: readonly Spot[]) => {
      c.strokeStyle = "rgb(10 10 12 / 0.4)";
      c.lineWidth = thick * 1.05;
      c.lineCap = "round";
      c.beginPath();
      line.forEach(([x, y]) => c.lineTo(x + thick * 0.25, y + thick * 0.75));
      c.stroke();
    };
    for (const id of IDS) {
      const to = links[id];
      const a = spot(`${id}-out`);
      if (to) {
        const key = `${id}-${to}`;
        const tied = still ? 1 : Math.min(1, (knit.current.get(key) ?? (run.n ? 0 : 1)) + delta * 1.5);
        knit.current.set(key, tied);
        if (tied < 1) moving = true;
        const b = spot(`${to}-in`);
        const line = curve(a, b, (26 + Math.sin(tied * 16) * 16 * (1 - tied)) * dpr);
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const half = Math.min(0.24, (58 * dpr) / Math.max(1, long)) * tied;
        const at = steps.findIndex((one) => one.id === id);
        const pulse = at < 0 ? -1 : (beat.current - at * 0.75) / 0.75;
        shade(line);
        lay(c, line, thick, (part, turn) => {
          const near = Math.abs(part - 0.5) / Math.max(0.001, half);
          return { wide: near < 1 ? 1 + 0.42 * Math.cos((near * Math.PI) / 2) : 1, tones: near < 1 ? (turn % 2 ? HEMP : SALMON) : part < 0.5 ? HEMP : SALMON, lit: Math.max(0, 1 - Math.abs(part - pulse) * 9) };
        });
        if (pulse > 0 && pulse < 1) {
          const [x, y] = line[Math.round(pulse * 48)] ?? a;
          const glow = c.createRadialGradient(x, y, 0, x, y, thick * 3.4);
          glow.addColorStop(0, "rgb(255 236 214 / 0.95)");
          glow.addColorStop(0.25, "rgb(255 170 140 / 0.5)");
          glow.addColorStop(1, "rgb(255 157 128 / 0)");
          c.fillStyle = glow;
          c.fillRect(x - thick * 4, y - thick * 4, thick * 8, thick * 8);
        }
      } else if (id !== "reply") {
        const held = loose.current?.from === id && loose.current.x >= 0 ? loose.current : null;
        const end: Spot = held ? [held.x * dpr, held.y * dpr] : [a[0] + 30 * dpr, a[1] + 16 * dpr];
        const line = held ? curve(a, end, 34 * dpr) : ([a, [a[0] + 14 * dpr, a[1] + 4 * dpr], end] as const);
        shade(line);
        lay(c, line, thick, () => ({ wide: 1, tones: HEMP }));
        fray(c, end, thick, HEMP, 1);
      }
      if (id !== "receive" && !Object.values(links).includes(id)) {
        const b = spot(`${id}-in`);
        const end: Spot = [b[0] - 26 * dpr, b[1] + 14 * dpr];
        lay(c, [b, [b[0] - 12 * dpr, b[1] + 3 * dpr], end], thick, () => ({ wide: 1, tones: SALMON }));
        fray(c, end, thick, SALMON, -1);
      }
    }
    return moving;
  });

  const tie = (from: Id, to: Id) => {
    setArmed(null);
    loose.current = null;
    if (from === to || loops(links, from, to)) return setSaid("A rope can’t be tied to itself: pick a node further along.");
    if (!run.n) IDS.forEach((id) => links[id] && knit.current.set(`${id}-${links[id]}`, 1));
    setRun({ n: run.n + 1, many: 0 });
    knit.current.set(`${from}-${to}`, 0);
    // One rope per ring: the one already there lets go.
    setLinks((all) => ({ ...(Object.fromEntries(Object.entries(all).filter(([, end]) => end !== to)) as Links), [from]: to }));
    setPicked(to);
    setReached(9);
    beat.current = 99;
    setSaid(`${NODES[from].name} and ${NODES[to].name} are spliced.`);
  };
  const release = () => {
    loose.current = null;
    setArmed(null);
    setSaid("The end dropped. Pick it up again whenever you like.");
  };
  const grab = (from: Id) => {
    if (armed === from) return release();
    setLinks((all) => ({ ...all, [from]: undefined }));
    setArmed(from);
    setSaid(`You’re holding the ${NODES[from].name} end. Pick the pink ring to tie it to, or press Esc to let go.`);
  };
  const launch = () => {
    beat.current = 0;
    setReached(0);
    setRun({ n: run.n + 1, many: steps.length });
    setSaid(steps.at(-1)?.id === "reply" ? "The rope is whole: the reply has gone out." : `The rope stops at ${NODES[steps.at(-1)?.id ?? "receive"].name}. Nothing comes out.`);
  };
  useEffect(() => {
    const timers = Array.from({ length: run.many }, (_, i) => window.setTimeout(() => setReached(i + 1), i * 750 + 80));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [run]);
  const drag = (event: PointerEvent<HTMLButtonElement>, from: Id) => {
    const box = board.current?.getBoundingClientRect();
    if (!box || !event.buttons || !loose.current) return;
    // A shaky click is still a click: the wire only follows once it has left the ring.
    if (loose.current.x < 0 && event.currentTarget.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
    if (armed !== from) grab(from);
    loose.current = { from, x: event.clientX - box.left, y: event.clientY - box.top };
    redraw();
  };
  const drop = (event: PointerEvent<HTMLButtonElement>, from: Id) => {
    const moved = loose.current && loose.current.x >= 0;
    loose.current = null;
    if (!moved) return;
    dropped.current = true;
    const to = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-node]")?.dataset.node as Id | undefined;
    if (to && to !== "receive") tie(from, to);
    else release();
  };
  useTour(host, [
    [1400, launch],
    [5200, () => tie("group", "sort")],
    [1500, () => tie("sort", "reply")],
    [1600, launch],
    [2600, () => setPicked("sort")],
  ], 0.3);
  const ring = "absolute top-1/2 flex size-11 -translate-y-1/2 cursor-pointer touch-none items-center justify-center rounded-full after:size-5 after:rounded-full after:border-[5px] after:bg-[#1b1d20] after:transition-[scale] hover:after:scale-125 motion-reduce:after:transition-none";
  return (
    <div ref={host} data-part="demo" id="demo" onKeyDown={(event) => { if (event.key === "Escape" && armed) release(); }} className="scroll-mt-20 border-y border-(--line) bg-[#1f2124]">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-(--line) px-5 py-3 sm:px-8 lg:px-10">
        <Act onClick={launch}>Run</Act>
        <p aria-live="polite" className="min-w-0 flex-1 basis-72 leading-snug text-(--soft)">{said}</p>
        <Act kind="bare" onClick={() => { setLinks(TIED); setArmed(null); setRun({ ...run, many: 0 }); beat.current = 99; setReached(9); setSaid("The nodes are back where they started."); }}>Put it all back</Act>
      </div>
      <div ref={board} className="relative flex flex-col gap-9 overflow-hidden px-5 py-8 sm:px-8 lg:mx-10 lg:my-6 lg:block lg:h-[25rem] lg:p-0 lg:overflow-visible">
        {IDS.map((id) => {
          const { name, rule, x, y } = NODES[id];
          const at = steps.findIndex((one) => one.id === id);
          const lit = at >= 0 && at < reached;
          return (
            <div key={id} data-node={id} style={{ left: `calc((100% - max(14.5%, 9rem)) * ${x / 5})`, top: `${y}%` }} className={join("relative z-10 w-[13rem] rounded-[12px] border-2 bg-(--card) transition-colors duration-200 max-lg:left-auto! max-lg:top-auto! max-lg:even:self-end lg:absolute lg:w-[14.5%] lg:min-w-36", picked === id ? "border-(--tint)" : "border-(--line)", at < 0 && "border-dashed")}>
              <button type="button" aria-pressed={picked === id} onClick={() => (armed && id !== "receive" ? tie(armed, id) : setPicked(id))} className={join(RING, "block w-full cursor-pointer rounded-[10px] px-5 py-3 text-start lg:px-3.5")}>
                <span className="flex items-baseline justify-between gap-2"><b className="text-[1.125rem] font-semibold">{name}</b><span className={join("text-[0.9375rem] tabular-nums", lit ? "text-(--tint)" : "text-(--soft)")}>{at < 0 ? "Loose" : lit ? steps[at]?.gave.length : "…"}</span></span>
                <span className="block text-[0.9375rem] leading-snug text-(--soft)">{rule}</span>
              </button>
              {id !== "receive" && <button type="button" ref={(el) => { if (el) ports.current.set(`${id}-in`, el); }} aria-label={`${name} input`} disabled={!armed} onClick={() => armed && tie(armed, id)} className={join(RING, ring, "-start-5.5 after:border-[#ff9d80]", armed !== null && armed !== id && "after:scale-140")} />}
              {id !== "reply" && <button type="button" ref={(el) => { if (el) ports.current.set(`${id}-out`, el); }} aria-label={`${name} output`} aria-pressed={armed === id} onClick={(event) => { if (event.detail === 0 || !dropped.current) grab(id); dropped.current = false; }} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); dropped.current = false; loose.current = { from: id, x: -1, y: -1 }; }} onPointerMove={(event) => drag(event, id)} onPointerUp={(event) => drop(event, id)} onPointerCancel={() => { if (armed) release(); }} className={join(RING, ring, "-end-5.5 after:border-[#e6cda3]")} />}
            </div>
          );
        })}
      </div>
      <div className="grid gap-5 border-t border-(--line) px-5 py-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-10">
        <Json title={`What ${NODES[picked].name} gets`} rows={step?.got} />
        <Json title={`What ${NODES[picked].name} returns`} rows={step?.gave} before={step?.got} />
      </div>
    </div>
  );
}

// --- The splice, step by step ----------------------------------------------------
const PASSES = [
  ["Unlay both ends: three strands on one side, three on the other.", "Two apps that ignore each other."],
  ["Marry them: each strand goes between two neighbors.", "They talk, with the right permissions and nothing more."],
  ["Second tuck. One strand over, one strand under.", "The fields have the same name on both sides."],
  ["Third tuck. For hemp, that’s enough.", "A delivery that fails is tried again, three times, a little later each time."],
  ["Fourth. Thin the strands, to finish in a taper.", "Whatever really won’t go through is set aside, and you’re told."],
  ["Five tucks: what a synthetic rope needs, because it slips.", "Every exchange can be read back, months later."],
] as const;
function Splice() {
  const host = useRef<HTMLDivElement>(null);
  const [passes, setPasses] = useState(3);
  const now = useGlide(passes, 800);
  useDrawing(host, (c, { width: w, height: h }) => {
    const thick = Math.min(h * 0.32, w * 0.085);
    const [mid, y] = [w / 2, h * 0.5];
    const half = now * thick * 0.92;
    const line = (from: number, to: number): Spot[] => Array.from({ length: 40 }, (_, i) => { const x = from + ((to - from) * i) / 39; return [x, y + Math.sin((x / w) * Math.PI * 2 + 0.6) * h * 0.05] as const; });
    if (now < 1) {
      const gap = (1 - now) * thick * 1.5 + thick * 0.4;
      const [left, right] = [line(-thick, mid - gap), line(mid + gap, w + thick)];
      fray(c, left.at(-1) ?? [0, 0], thick, HEMP, 1);
      fray(c, right[0] ?? [0, 0], thick, SALMON, -1);
      lay(c, left, thick, () => ({ wide: 1, tones: HEMP }));
      lay(c, right, thick, () => ({ wide: 1, tones: SALMON }));
      return false;
    }
    const whole = line(-thick, w + thick);
    for (const [side, tones] of [[-1, SALMON], [1, HEMP]] as const) for (const lift of [-0.42, 0.42]) fray(c, [mid + side * half, y + lift * thick], thick * 0.3, tones, side, 1.3);
    lay(c, whole, thick, (part, turn) => {
      const off = part * (w + thick * 2) - thick - mid;
      const near = Math.abs(off) / Math.max(1, half);
      return { wide: near < 1 ? 1 + 0.36 * Math.cos((near * Math.PI) / 2) ** 0.6 : 1, tones: near < 1 && turn % 2 ? (off < 0 ? SALMON : HEMP) : off < 0 ? HEMP : SALMON };
    });
    return false;
  });
  const [rope, soft] = PASSES[passes] ?? PASSES[0];
  return (
    <>
      <div ref={host} aria-hidden className="relative -mx-5 mt-10 h-[13rem] overflow-hidden sm:-mx-8 sm:h-[19rem] lg:-mx-12" />
      <div className="mt-6 grid items-start gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.7fr]">
        <Dial label="Tucks" shown={String(passes)} value={passes} min={0} max={5} onChange={setPasses} />
        <dl aria-live="polite" className="grid gap-x-10 gap-y-5 text-[1.125rem] leading-snug sm:grid-cols-2">
          <div><dt className="text-[0.9375rem] text-(--soft)">On the rope</dt><dd className="mt-1.5">{rope}</dd></div>
          <div><dt className="text-[0.9375rem] text-(--soft)">Between two apps</dt><dd className="mt-1.5 font-semibold">{soft}</dd></div>
        </dl>
      </div>
    </>
  );
}

export function EpissurePage() {
  const mark = <svg viewBox="0 0 32 32" aria-hidden className="size-7 fill-none stroke-[3.4] [stroke-linecap:round]"><path d="M2 11C9 11 9 21 16 21s7-10 14-10" stroke="#e6cda3" /><path d="M2 21c7 0 7-10 14-10" stroke="#ff9d80" /><path d="M20.5 15C23 18 25 21 30 21" stroke="#ff9d80" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Épissure" mark={mark} links={[["The bench", "#demo"], ["The nodes", "#fonctions"], ["Your place", "#tarifs"], ["Questions", "#questions"]]} act={["Install", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="pt-12 lg:pt-14">
            <div className="grid items-end gap-x-12 gap-y-6 px-5 pb-9 sm:px-8 lg:px-10 xl:grid-cols-[1.75fr_1fr]">
              <h1 className="text-[clamp(3.25rem,6.9vw,6.5rem)] leading-[0.9] font-[620] tracking-[-0.05em]">Finally, make ends meet</h1>
              <div className="pb-1"><Lead>Épissure joins your software like two ropes, strand by strand. You see every node, you read what it returns, and it all runs on your own machine.</Lead><Go href="#debut" className="mt-6">Install Épissure</Go></div>
            </div>
            <Bench />
          </section>
          <Part name="extra">
            <Title className="max-w-[15em]">A knot squeezes the rope, a splice carries it on</Title>
            <Lead className="mt-6">A knot can cost a rope half its strength. A good splice leaves it almost all of it, because no strand is bent double. We kept the method: tuck, tuck again, then stop thinking about it.</Lead>
            <Splice />
          </Part>
          <ProofLedger
            tone="ink"
            title="Ropes already in service"
            heads={["Workshop", "The two ends", "Holding for"]}
            rows={[
              ["Kerlou Seafood", "The morning fish auction and the restaurants’ orders", "26 months"],
              ["Old Washhouse Clinic", "The switchboard and the nurses’ schedule", "14 months"],
              ["Low Sun Festival", "The box office and the entry wristbands", "3 summers"],
              ["Vandaele Sawmill", "The scale and the invoices", "9 months"],
            ]}
            note="Sample workshops: none of them exist."
          />
          <Spec
            title="One node, one job"
            lead="You understand a rope by running a finger along it. Same with a flow."
            items={[
              { title: "Read", text: "Every node shows what it received and what it returned, line by line, for every run you keep." },
              { title: "Try", text: "Pin a real message, change a rule, compare. Nobody is notified during the test." },
              { title: "Write", text: "When no rule fits, a node takes a few lines of JavaScript or Python." },
              { title: "Repair", text: "A fallen flow picks up at the node that let go, with the data it was holding." },
              { title: "Keep", text: "A flow is a text file. It lives in your repo and gets reviewed like code." },
              { title: "Hold", text: "A small machine is enough: two cores and two gigabytes carry a team’s daily load." },
            ]}
          />
          <PlanTable
            tone="card"
            title="Your place first"
            lead="The same Épissure everywhere. You pay when you’d rather someone else looked after it."
            heads={[{ name: "Your machine", price: "€0" }, { name: "Ours", price: "€22" }, { name: "Several teams", price: "€90" }]}
            rows={[
              { label: "Flows and runs", cells: ["Unlimited", "10,000 runs per month", "100,000 runs per month"] },
              { label: "Your data leaves home", cells: [false, "To the European Union", "Wherever you decide"] },
              { label: "Updates", cells: ["Whenever you like", "Every Tuesday", "Every Tuesday, after testing"] },
              { label: "Per-person permissions", cells: [false, false, true] },
              { label: "Someone on the phone", cells: [false, "On weekdays", "Day and night"] },
            ]}
            act="Install Épissure"
            note="Prices per month, before tax. You move from one column to another and take your files with you."
          />
          <FaqLines
            title="Before you cut the rope"
            items={[
              ["What happens if my machine restarts?", "Runs in progress are written to disk before each node. On waking, they pick up where they left off."],
              ["I’m coming from another tool, do I have to redo everything?", "Flows exported as JSON can mostly be read back in. Whatever has no equivalent is laid on the bench, in dotted lines, with an explanation."],
              ["Can I really see the code?", "Yes, all of it, and it compiles on your machine. The license allows any use inside your company."],
              ["Can a node call an AI model?", "Yes, the way it would call any other service. What it asks and what it gets back stay readable, like everything else."],
            ]}
          />
          <EndField title="What are your two ends?" lead="Give them a name, and we’ll set up the bench with two nodes and a rope between them." label="What needs to talk" hint="The register and the accountant" act="Set up the bench" done={(value) => `“${value}”: two nodes laid out, one rope cut to the right length. Nothing left this page.`} />
        </main>
        <FootLine name="Épissure" mark={mark} links={[["The bench", "#demo"], ["The nodes", "#fonctions"], ["Your place", "#tarifs"]]} note="Demo page. Épissure, its workshops and its prices are imaginary. The nodes at the top really do transform the five sample orders, in your browser. The number of tucks comes from the ropemaker’s trade." />
      </div>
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

/** A rail on the left on large screens, a bar at the top elsewhere. The page shifts to match: `RAILED` on its content. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Main" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
    const hover = (event: globalThis.PointerEvent) => {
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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

/** A register: who uses it, and for what. Proof by use rather than by logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
