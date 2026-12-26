"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EndField, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavRail, RAILED } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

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

// --- La corde ------------------------------------------------------------------
type Spot = readonly [number, number];
type Tones = readonly [string, string, string];
const HEMP: Tones = ["#fff3da", "#e6cda3", "#c3a371"];
const SALMON: Tones = ["#ffd9cb", "#ff9d80", "#d9694a"];
/** Un tour de toron, vu de profil : une amande couchée, son reflet, son ombre. */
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
  // De près, on compte les fils ; de loin, trois suffisent.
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
/** Pose une corde le long d'une ligne : `look` dit, à chaque tour, la grosseur, les tons et l'éclat. */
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
/** Un bout défait : trois torons qui s'ouvrent, et quelques fibres. `side` : de quel côté il regarde. */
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

// --- Les nœuds, et ce qu'ils font aux données -----------------------------------
type Row = Readonly<Record<string, string | number>>;
type Id = "receive" | "keep" | "compute" | "group" | "sort" | "reply";
const cents = (value: number) => Math.round(value * 100) / 100;
const total = (rows: readonly Row[], key: string) => cents(rows.reduce((sum, row) => sum + Number(row[key] ?? 0), 0));
/** `x` : la place, de 0 à gauche jusqu’à 5 à droite. `y` : la hauteur, en centièmes de l’établi. */
const NODES: Record<Id, { name: string; rule: string; x: number; y: number; work: (rows: readonly Row[]) => readonly Row[] }> = {
  receive: { name: "Recevoir", rule: "Une adresse où la caisse écrit", x: 0, y: 6, work: () => [{ client: "Lina", city: "Brest", total: 120 }, { client: "Marc", city: "Lyon", total: 35 }, { client: "Awa", city: "Brest", total: 64.5 }, { client: "Paul", city: "Lyon", total: 210 }, { client: "Inès", city: "Metz", total: 18 }] },
  keep: { name: "Garder", rule: "si total ≥ 50", x: 1, y: 54, work: (rows) => rows.filter((row) => Number(row.total ?? 0) >= 50) },
  compute: { name: "Calculer", rule: "ttc = total × 1,2", x: 2, y: 5, work: (rows) => rows.map((row) => ({ ...row, gross: cents(Number(row.total ?? 0) * 1.2) })) },
  group: { name: "Regrouper", rule: "par ville", x: 3, y: 43, work: (rows) => [...new Set(rows.map((row) => row.city ?? "Sans ville"))].map((city) => { const mine = rows.filter((row) => (row.city ?? "Sans ville") === city); return { city, orders: mine.length, total: total(mine, "total"), ...(mine.some((row) => "gross" in row) && { gross: total(mine, "gross") }) }; }) },
  sort: { name: "Trier", rule: "du plus grand au plus petit", x: 4, y: 75, work: (rows) => [...rows].sort((a, b) => Number(b.total ?? 0) - Number(a.total ?? 0)) },
  reply: { name: "Répondre", rule: "à la caisse, et à vous", x: 5, y: 8, work: (rows) => [{ status: 200, lines: rows.length, total: total(rows, "total") }] },
};
/** Le nom de chaque colonne dans le JSON affiché. */
const HEADS: Readonly<Record<string, string>> = { client: "client", city: "ville", total: "total", gross: "ttc", orders: "commandes", status: "statut", lines: "lignes" };
const IDS = Object.keys(NODES) as Id[];
type Links = Partial<Record<Id, Id>>;
const TIED: Links = { receive: "keep", keep: "compute", compute: "group", group: "reply" };
/** On suit la corde depuis l'entrée : chaque nœud reçoit ce que le précédent a rendu. */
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

/** Une ligne de JSON par objet. Ce qui n'était pas à l'entrée est souligné. */
function Json({ title, rows, before }: { title: string; rows: readonly Row[] | undefined; before?: readonly Row[] }) {
  const known = new Set(before?.flatMap((row) => Object.entries(row).map(([key, value]) => `${key}${value}`)));
  return (
    <div className="min-w-0">
      <p className="flex justify-between gap-4 text-[0.9375rem]"><span className="font-semibold">{title}</span><span className="text-(--soft)">{rows?.length ? `${rows.length} ${rows.length > 1 ? "objets" : "objet"}` : "Rien"}</span></p>
      <pre tabIndex={0} role="group" aria-label={`${title}, en JSON`} className={join(RING, CODE, "mt-2 min-h-38 overflow-x-auto rounded-(--press) bg-[#1b1d20] p-4 text-[0.875rem] leading-[1.7] [scrollbar-width:thin]")}>
        {rows?.length ? <>{"[\n"}{rows.map((row, i) => (
          <span key={i}>{"  { "}{Object.entries(row).map(([key, value], k) => (
            <span key={key}>{k > 0 && ", "}<span className="text-(--soft)">{`"${HEADS[key] ?? key}": `}</span><span className={join(before && !known.has(`${key}${value}`) ? "text-(--tint) underline decoration-2 underline-offset-4" : typeof value === "string" && "text-[#e6cda3]")}>{JSON.stringify(value)}</span></span>
          ))}{` }${i < rows.length - 1 ? "," : ""}\n`}</span>
        ))}{"]"}</> : <span className="text-(--soft)">{rows ? "[]" : "Ce nœud attend un bout de corde."}</span>}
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
  /** Un fil tiré puis lâché : le clic que le navigateur ajoute ensuite ne compte pas. */
  const dropped = useRef(false);
  const beat = useRef(99);
  const [links, setLinks] = useState<Links>(TIED);
  const [armed, setArmed] = useState<Id | null>(null);
  const [picked, setPicked] = useState<Id>("group");
  /** `many` : combien de nœuds s'allument l'un après l'autre. Zéro quand on vient de nouer, tout l'est déjà. */
  const [run, setRun] = useState({ n: 0, many: 0 });
  const [reached, setReached] = useState(9);
  const [said, setSaid] = useState("Tirez un fil d’un anneau clair vers un anneau rose. Au clavier\u00a0: Entrée sur l’un, puis sur l’autre.");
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
    if (from === to || loops(links, from, to)) return setSaid("Une corde ne se noue pas sur elle-même\u00a0: choisissez un nœud plus loin.");
    if (!run.n) IDS.forEach((id) => links[id] && knit.current.set(`${id}-${links[id]}`, 1));
    setRun({ n: run.n + 1, many: 0 });
    knit.current.set(`${from}-${to}`, 0);
    // Une seule corde par anneau : celle qui y était lâche prise.
    setLinks((all) => ({ ...(Object.fromEntries(Object.entries(all).filter(([, end]) => end !== to)) as Links), [from]: to }));
    setPicked(to);
    setReached(9);
    beat.current = 99;
    setSaid(`${NODES[from].name} et ${NODES[to].name} sont épissés.`);
  };
  const release = () => {
    loose.current = null;
    setArmed(null);
    setSaid("Le bout est retombé. Reprenez-le quand vous voulez.");
  };
  const grab = (from: Id) => {
    if (armed === from) return release();
    setLinks((all) => ({ ...all, [from]: undefined }));
    setArmed(from);
    setSaid(`Le bout de ${NODES[from].name} est en main. Choisissez l’anneau rose où le nouer, ou Échap pour lâcher.`);
  };
  const launch = () => {
    beat.current = 0;
    setReached(0);
    setRun({ n: run.n + 1, many: steps.length });
    setSaid(steps.at(-1)?.id === "reply" ? "La corde est entière\u00a0: la réponse est partie." : `La corde s’arrête à ${NODES[steps.at(-1)?.id ?? "receive"].name}. Rien n’en sort.`);
  };
  useEffect(() => {
    const timers = Array.from({ length: run.many }, (_, i) => window.setTimeout(() => setReached(i + 1), i * 750 + 80));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [run]);
  const drag = (event: PointerEvent<HTMLButtonElement>, from: Id) => {
    const box = board.current?.getBoundingClientRect();
    if (!box || !event.buttons || !loose.current) return;
    // Un clic qui tremble reste un clic : le fil ne vient qu'une fois sorti de l'anneau.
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
        <Act onClick={launch}>Lancer</Act>
        <p aria-live="polite" className="min-w-0 flex-1 basis-72 leading-snug text-(--soft)">{said}</p>
        <Act kind="bare" onClick={() => { setLinks(TIED); setArmed(null); setRun({ ...run, many: 0 }); beat.current = 99; setReached(9); setSaid("Les nœuds sont revenus à leur place."); }}>Tout remettre</Act>
      </div>
      <div ref={board} className="relative flex flex-col gap-9 overflow-hidden px-5 py-8 sm:px-8 lg:mx-10 lg:my-6 lg:block lg:h-[25rem] lg:p-0 lg:overflow-visible">
        {IDS.map((id) => {
          const { name, rule, x, y } = NODES[id];
          const at = steps.findIndex((one) => one.id === id);
          const lit = at >= 0 && at < reached;
          return (
            <div key={id} data-node={id} style={{ left: `calc((100% - max(14.5%, 9rem)) * ${x / 5})`, top: `${y}%` }} className={join("relative z-10 w-[13rem] rounded-[12px] border-2 bg-(--card) transition-colors duration-200 max-lg:left-auto! max-lg:top-auto! max-lg:even:self-end lg:absolute lg:w-[14.5%] lg:min-w-36", picked === id ? "border-(--tint)" : "border-(--line)", at < 0 && "border-dashed")}>
              <button type="button" aria-pressed={picked === id} onClick={() => (armed && id !== "receive" ? tie(armed, id) : setPicked(id))} className={join(RING, "block w-full cursor-pointer rounded-[10px] px-5 py-3 text-start lg:px-3.5")}>
                <span className="flex items-baseline justify-between gap-2"><b className="text-[1.125rem] font-semibold">{name}</b><span className={join("text-[0.9375rem] tabular-nums", lit ? "text-(--tint)" : "text-(--soft)")}>{at < 0 ? "Seul" : lit ? steps[at]?.gave.length : "…"}</span></span>
                <span className="block text-[0.9375rem] leading-snug text-(--soft)">{rule}</span>
              </button>
              {id !== "receive" && <button type="button" ref={(el) => { if (el) ports.current.set(`${id}-in`, el); }} aria-label={`Entrée de ${name}`} disabled={!armed} onClick={() => armed && tie(armed, id)} className={join(RING, ring, "-start-5.5 after:border-[#ff9d80]", armed !== null && armed !== id && "after:scale-140")} />}
              {id !== "reply" && <button type="button" ref={(el) => { if (el) ports.current.set(`${id}-out`, el); }} aria-label={`Sortie de ${name}`} aria-pressed={armed === id} onClick={(event) => { if (event.detail === 0 || !dropped.current) grab(id); dropped.current = false; }} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); dropped.current = false; loose.current = { from: id, x: -1, y: -1 }; }} onPointerMove={(event) => drag(event, id)} onPointerUp={(event) => drop(event, id)} onPointerCancel={() => { if (armed) release(); }} className={join(RING, ring, "-end-5.5 after:border-[#e6cda3]")} />}
            </div>
          );
        })}
      </div>
      <div className="grid gap-5 border-t border-(--line) px-5 py-6 sm:px-8 lg:grid-cols-2 lg:gap-8 lg:px-10">
        <Json title={`Ce que ${NODES[picked].name} reçoit`} rows={step?.got} />
        <Json title={`Ce que ${NODES[picked].name} rend`} rows={step?.gave} before={step?.got} />
      </div>
    </div>
  );
}

// --- L'épissure, pas à pas -------------------------------------------------------
const PASSES = [
  ["On détord les deux bouts\u00a0: trois torons d’un côté, trois de l’autre.", "Deux logiciels qui s’ignorent."],
  ["On les marie\u00a0: chaque toron passe entre deux voisins.", "Ils se parlent, avec les bons droits et rien de plus."],
  ["Deuxième passe. Un toron dessus, un toron dessous.", "Les champs portent le même nom des deux côtés."],
  ["Troisième passe. Pour du chanvre, c’est assez.", "Un envoi qui échoue est repris, trois fois, de plus en plus tard."],
  ["Quatrième. On affine les torons, pour finir en fuseau.", "Ce qui ne passe vraiment pas est mis de côté, et vous prévient."],
  ["Cinq passes\u00a0: ce qu’il faut à une corde synthétique, qui glisse.", "Chaque échange se relit, des mois plus tard."],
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
        <Dial label="Passes" shown={String(passes)} value={passes} min={0} max={5} onChange={setPasses} />
        <dl aria-live="polite" className="grid gap-x-10 gap-y-5 text-[1.125rem] leading-snug sm:grid-cols-2">
          <div><dt className="text-[0.9375rem] text-(--soft)">Sur la corde</dt><dd className="mt-1.5">{rope}</dd></div>
          <div><dt className="text-[0.9375rem] text-(--soft)">Entre deux logiciels</dt><dd className="mt-1.5 font-semibold">{soft}</dd></div>
        </dl>
      </div>
    </>
  );
}

export function EpissurePage() {
  const mark = <svg viewBox="0 0 32 32" aria-hidden className="size-7 fill-none stroke-[3.4] [stroke-linecap:round]"><path d="M2 11C9 11 9 21 16 21s7-10 14-10" stroke="#e6cda3" /><path d="M2 21c7 0 7-10 14-10" stroke="#ff9d80" /><path d="M20.5 15C23 18 25 21 30 21" stroke="#ff9d80" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Épissure" mark={mark} links={[["L’établi", "#demo"], ["Les nœuds", "#fonctions"], ["Chez vous", "#tarifs"], ["Questions", "#questions"]]} act={["Installer", "#debut"]} />
      <div className={RAILED}>
        <main>
          <section data-part="hero" className="pt-12 lg:pt-14">
            <div className="grid items-end gap-x-12 gap-y-6 px-5 pb-9 sm:px-8 lg:px-10 xl:grid-cols-[1.75fr_1fr]">
              <h1 className="text-[clamp(3.25rem,6.9vw,6.5rem)] leading-[0.9] font-[620] tracking-[-0.05em]">Enfin joindre les deux bouts</h1>
              <div className="pb-1"><Lead>Épissure relie vos logiciels comme deux cordages, brin à brin. Vous voyez chaque nœud, vous lisez ce qu’il rend, et tout tourne sur votre machine.</Lead><Go href="#debut" className="mt-6">Installer Épissure</Go></div>
            </div>
            <Bench />
          </section>
          <Part name="extra">
            <Title className="max-w-[15em]">Un nœud serre la corde, une épissure la continue</Title>
            <Lead className="mt-6">Un nœud peut coûter à un cordage la moitié de sa force. Une épissure bien faite lui en laisse presque tout, parce qu’aucun brin n’est plié. On en a gardé la méthode&nbsp;: passer, repasser, puis cesser d’y penser.</Lead>
            <Splice />
          </Part>
          <ProofLedger
            tone="ink"
            title="Des cordes déjà en service"
            heads={["Atelier", "Les deux bouts", "Tient depuis"]}
            rows={[
              ["Mareyage Kerlou", "La criée du matin et les commandes des restaurants", "26 mois"],
              ["Clinique du Vieux Lavoir", "Le standard et le planning des infirmières", "14 mois"],
              ["Festival Contre-jour", "La billetterie et les bracelets d’entrée", "3 étés"],
              ["Scierie Vandaele", "La balance et les factures", "9 mois"],
            ]}
            note="Ateliers d’exemple&nbsp;: aucun n’existe."
          />
          <Spec
            title="Un nœud, une chose"
            lead="Une corde se comprend en la suivant du doigt. Un flux aussi."
            items={[
              { title: "Lire", text: "Chaque nœud montre ce qu’il a reçu et ce qu’il a rendu, ligne à ligne, pour tous les passages gardés." },
              { title: "Essayer", text: "On épingle un vrai message, on change une règle, on compare. Personne n’est prévenu pendant l’essai." },
              { title: "Écrire", text: "Quand aucune règle ne convient, un nœud accepte quelques lignes de JavaScript ou de Python." },
              { title: "Réparer", text: "Un flux tombé reprend au nœud qui a lâché, avec les données qu’il tenait." },
              { title: "Garder", text: "Un flux est un fichier de texte. Il se range dans votre dépôt et se relit comme du code." },
              { title: "Tenir", text: "Une petite machine suffit\u00a0: deux cœurs et deux gigaoctets portent le quotidien d’une équipe." },
            ]}
          />
          <PlanTable
            tone="card"
            title="Chez vous d’abord"
            lead="Le même Épissure partout. On paie quand on veut qu’un autre s’en occupe."
            heads={[{ name: "Votre machine", price: "0\u00a0€" }, { name: "La nôtre", price: "22\u00a0€" }, { name: "Plusieurs équipes", price: "90\u00a0€" }]}
            rows={[
              { label: "Flux et passages", cells: ["Sans limite", "10\u00a0000 passages par mois", "100\u00a0000 passages par mois"] },
              { label: "Vos données sortent de chez vous", cells: [false, "Vers l’Union européenne", "Où vous le décidez"] },
              { label: "Mises à jour", cells: ["Quand vous voulez", "Chaque mardi", "Chaque mardi, après essai"] },
              { label: "Droits par personne", cells: [false, false, true] },
              { label: "Quelqu’un au téléphone", cells: [false, "En semaine", "Jour et nuit"] },
            ]}
            act="Installer Épissure"
            note="Prix par mois, hors taxes. On passe d’une colonne à l’autre en emportant ses fichiers."
          />
          <FaqLines
            title="Avant de couper la corde"
            items={[
              ["Que se passe-t-il si ma machine redémarre\u00a0?", "Les passages en cours sont écrits sur le disque avant chaque nœud. Au réveil, ils repartent de là où ils étaient."],
              ["Je viens d’un autre outil, faut-il tout refaire\u00a0?", "Les flux exportés en JSON se relisent en grande partie. Ce qui n’a pas d’équivalent est posé sur l’établi, en pointillé, avec une explication."],
              ["Le code est-il vraiment visible\u00a0?", "Oui, en entier, et il se compile chez vous. La licence permet tout usage à l’intérieur de votre maison."],
              ["Un nœud peut-il appeler un modèle d’IA\u00a0?", "Oui, comme il appellerait n’importe quel service. Ce qu’il demande et ce qu’on lui répond restent lisibles, comme le reste."],
            ]}
          />
          <EndField title="Quels sont vos deux bouts&nbsp;?" lead="Donnez-leur un nom, on prépare l’établi avec deux nœuds et une corde entre les deux." label="Ce qui doit se parler" hint="La caisse et le comptable" act="Préparer l’établi" done={(value) => `«\u00a0${value}\u00a0»\u00a0: deux nœuds posés, une corde coupée à la bonne longueur. Rien n’a quitté cette page.`} />
        </main>
        <FootLine name="Épissure" mark={mark} links={[["L’établi", "#demo"], ["Les nœuds", "#fonctions"], ["Chez vous", "#tarifs"]]} note="Page de démonstration. Épissure, ses ateliers et ses tarifs sont imaginaires. Les nœuds du haut transforment vraiment les cinq commandes d’exemple, dans votre navigateur. Le nombre de passes vient du métier de cordier." />
      </div>
    </div>
  );
}
