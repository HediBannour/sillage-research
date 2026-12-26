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

/** Un rail à gauche sur grand écran, une barre en haut ailleurs. La page se décale d'autant : `RAILED` sur son contenu. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Principale" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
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
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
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
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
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
