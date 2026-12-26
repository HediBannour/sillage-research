"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, TONES, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffd91a",
  card: "#ffec8c",
  ink: "#14110a",
  soft: "#4f4410",
  line: "#d9b400",
  tint: "#14110a",
  onTint: "#ffd91a",
  display: "'Dela Gothic One', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 22,
  press: 12,
  weight: 400,
  track: -0.035,
  lead: 1.12,
  size: 3.25,
};
const [BLACK, RED, BLUE, CREAM, BRASS] = ["#14110a", "#e5371f", "#2757d6", "#fff6dc", "#f0a800"];

/** Une pose : épaule et coude droits, puis gauches ; hanche et genou, de même ; tête, hauteur, penché, yeux, bouche. Degrés et unités du dessin. */
type Stance = readonly number[];
const STATES = { rest: "Repos", wave: "Salut", walk: "Marche", jump: "Saut", nap: "Sieste" } as const;
type State = keyof typeof STATES;
/** Ce que fait chaque état, `t` secondes après y être entré. */
const POSES: Record<State, (t: number) => Stance> = {
  rest: (t) => { const s = Math.sin(t * 1.7); return [20 + 5 * s, 14, 20 - 5 * s, 14, 7 + 2 * s, 4, 7 - 2 * s, 4, 4 * s, 0, 1.5 * s, 1, 0.6]; },
  wave: (t) => [142, 18 + 34 * Math.sin(t * 10), 26, 20, 9, 6, 9, 6, 9, 8, -3, 1, 1],
  walk: (t) => { const s = Math.sin(t * Math.PI * 2); const [r, l] = [Math.max(0, s), Math.max(0, -s)]; return [22 + 60 * l, 38, 22 + 60 * r, 38, 4 + 52 * r, -66 * r, 4 + 52 * l, -66 * l, 6 * s, 14 * Math.abs(s), 5 * s, 1, 0.5]; },
  jump: (t) => { const up = Math.sin(((t % 0.8) / 0.8) * Math.PI); return [20 + 138 * up, 12, 20 + 138 * up, 12, 5 + 46 * up, 0, 5 + 46 * up, 0, 0, 78 * up, 0, 1, 1]; },
  nap: (t) => { const s = Math.sin(t * 1.4); return [5, 3, 7, 3, 2, 0, 3, 0, 24 + 3 * s, -20 + 3 * s, 3, 0, -0.3]; },
};
const REST = POSES.rest(0);

/** Les pièces de carton, leur attache à l'origine. Le contour épais est celui d'un jouet découpé. */
const CARDS = {
  torso: "M-62-96C-30-110 30-110 62-96L76-58C58-4 62 48 82 98C40 120-40 120-82 98C-62 48-58-4-76-58Z",
  ruff: "M-66-92l17 32 16-22 16 28 17-28 17 28 16-22 17 22 16-32C32-112-32-112-66-92Z",
  sleeve: "M-23-8C-23-32 23-32 23-8L18 94H-18Z",
  cuff: "M-15-6C-15-22 15-22 15-6L13 62H-13Z",
  glove: "M-14 60H14C26 66 22 100 0 102C-22 100-26 66-14 60ZM15 68C28 60 34 72 20 84Z",
  thigh: "M-26-6C-26-34 26-34 26-6L20 102H-20Z",
  shin: "M-19-6C-19-24 19-24 19-6L16 84H-16Z",
  boot: "M-19 78H19V98C34 98 50 104 48 124H-19Z",
  hat: "M-58-86Q0-122 58-86L11-200Q0-214-11-200Z",
} as const;
interface Extra {
  gaze?: readonly [number, number];
  /** Écarte les pièces, comme sur la planche avant montage. */
  apart?: number;
  /** Montre les os, le carton devenu transparent. */
  bones?: boolean;
}
function puppet(c: CanvasRenderingContext2D, stance: Stance, { gaze = [0, 0], apart = 0, bones = false }: Extra = {}) {
  const [rs = 0, re = 0, ls = 0, le = 0, rh = 0, rk = 0, lh = 0, lk = 0, head = 0, lift = 0, lean = 0, eyes = 1, mouth = 0] = stance;
  const solid = c.globalAlpha;
  const piece = (x: number, y: number, turn: number, draw: () => void) => {
    c.save();
    c.translate(x * (1 + apart), y * (1 + apart));
    c.rotate((turn * Math.PI) / 180);
    draw();
    c.restore();
  };
  const card = (shape: string, fill: string | undefined) => {
    const path = new Path2D(shape);
    c.globalAlpha = bones ? solid * 0.28 : solid;
    c.fillStyle = fill ?? "";
    c.fill(path);
    c.stroke(path);
    c.globalAlpha = solid;
  };
  const dot = (x: number, y: number, r: number, fill: string | undefined, rim = true) => {
    c.beginPath();
    c.ellipse(x, y, r, r, 0, 0, Math.PI * 2);
    c.fillStyle = fill ?? "";
    c.fill();
    if (rim) c.stroke();
  };
  const bone = (long: number) => {
    if (bones) {
      c.save();
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, long);
      c.stroke();
      c.restore();
    }
    dot(0, 0, bones ? 11 : 7, BRASS);
  };
  /** Deux pièces l'une au bout de l'autre. À gauche, tout est en miroir. */
  const limb = (side: number, x: number, y: number, first: number, second: number, long: number, near: () => void, away: () => void) => {
    c.save();
    c.scale(side, 1);
    piece(x, y, -first, () => {
      piece(0, long, -second, () => {
        away();
        bone(long * 0.8);
      });
      near();
      bone(long);
    });
    c.restore();
  };
  c.save();
  c.lineWidth = 5;
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = BLACK ?? "";
  c.translate(0, -lift);
  c.rotate((lean * Math.PI) / 180);
  for (const [side, hip, knee] of [[1, rh, rk], [-1, lh, lk]] as const) limb(side, 42, 94, hip, knee, 98, () => card(CARDS.thigh, BLUE), () => { card(CARDS.shin, CREAM); card(CARDS.boot, BLACK); });
  for (const [side, shoulder, elbow] of [[1, rs, re], [-1, ls, le]] as const) limb(side, 66, -74, shoulder, elbow, 88, () => card(CARDS.sleeve, RED), () => { card(CARDS.cuff, CREAM); card(CARDS.glove, CREAM); });
  card(CARDS.torso, RED);
  if (!bones) for (const y of [-26, 16, 58]) dot(0, y, 10, CREAM);
  card(CARDS.ruff, CREAM);
  piece(0, -92, head, () => {
    for (const side of [-1, 1]) for (const [x, y] of [[60, -50], [55, -28]] as const) dot(x * side, y, 13, BLACK, false);
    c.globalAlpha = bones ? solid * 0.35 : solid;
    dot(0, -58, 58, CREAM);
    c.globalAlpha = solid;
    for (const side of [-1, 1]) {
      dot(side * 33, -40, 11, "#ffa28f", false);
      c.beginPath();
      if (eyes > 0.4) {
        dot(side * 21, -68, 14, "#ffffff");
        dot(side * 21 + gaze[0] * 6, -68 + gaze[1] * 6, 6.5, BLACK, false);
      } else {
        c.arc(side * 21, -70, 12, 0.2, Math.PI - 0.2);
        c.stroke();
      }
    }
    dot(0, -50, 9, RED);
    c.beginPath();
    c.moveTo(-19, -30);
    c.quadraticCurveTo(0, -30 + 26 * mouth, 19, -30);
    if (mouth > 0.8) {
      c.closePath();
      c.fillStyle = BLACK ?? "";
      c.fill();
    }
    c.stroke();
    piece(0, 0, 0, () => card(CARDS.hat, BLUE));
    dot(0, -208 * (1 + apart * 0.3), 15, RED);
  });
  c.restore();
}

/** De, vers, et ce qui décide : un mot que l'on dit, ou une durée en millisecondes. */
const WAYS: readonly (readonly [State, State, string | number])[] = [
  ["rest", "wave", "Bonjour"],
  ["wave", "rest", 2100],
  ["rest", "walk", "Avance"],
  ["walk", "rest", "Stop"],
  ["rest", "jump", "Hop"],
  ["walk", "jump", "Hop"],
  ["jump", "rest", 1600],
  ["rest", "nap", "Chut"],
  ["nap", "rest", "Toc toc"],
];
const WORDS = ["Bonjour", "Avance", "Stop", "Hop", "Chut", "Toc toc"];
const SPOTS: Record<State, readonly [number, number]> = { rest: [180, 142], wave: [54, 48], walk: [306, 48], jump: [306, 236], nap: [54, 236] };
/** La flèche d'un état à l'autre, un peu courbe pour que l'aller et le retour ne se confondent pas. */
const arrow = (from: State, to: State) => {
  const [[ax, ay], [bx, by]] = [SPOTS[from], SPOTS[to]];
  const long = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
  const [mx, my] = [(ax + bx) / 2 - uy * 30, (ay + by) / 2 + ux * 30];
  const end = [bx - ux * 40 - uy * 13, by - uy * 40 + ux * 13] as const;
  const back = Math.atan2(end[1] - my, end[0] - mx);
  const wing = (a: number) => `${end[0] - 9 * Math.cos(back + a)} ${end[1] - 9 * Math.sin(back + a)}`;
  return { d: `M${ax + ux * 36 - uy * 13} ${ay + uy * 36 + ux * 13}Q${mx} ${my} ${end[0]} ${end[1]}M${wing(0.5)}L${end[0]} ${end[1]}L${wing(-0.5)}`, at: [(ax + bx) / 2 - uy * 27, (ay + by) / 2 + ux * 27] as const };
};

function Theatre({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const body = useRef({ at: [...REST], speed: REST.map(() => 0), state: "rest" as State, since: 0, gaze: [0, 0] as [number, number] });
  const from = useRef<number | null>(null);
  const [state, setState] = useState<State>("rest");
  const [last, setLast] = useState(-1);
  const [pull, setPull] = useState(0);
  const take = (way: number) => {
    const next = WAYS[way];
    if (!next) return;
    setState(next[1]);
    setLast(way);
  };
  const wayFor = (word: string) => WAYS.findIndex(([at, , by]) => at === state && by === word);
  // Un état qui a une durée se quitte tout seul.
  useEffect(() => {
    const way = WAYS.findIndex(([at, , by]) => at === state && typeof by === "number");
    const wait = WAYS[way]?.[2];
    if (typeof wait !== "number") return;
    const timer = setTimeout(() => {
      setState("rest");
      setLast(way);
    }, wait);
    return () => clearTimeout(timer);
  }, [state]);
  useDrawing(box, (c, { width, time, delta, still }) => {
    const b = body.current;
    if (b.state !== state) [b.state, b.since] = [state, time];
    const goal = [...POSES[state](still ? 0.25 : time - b.since)];
    // Le fil lève les bras et les jambes, quel que soit l'état.
    [138, 6, 138, 6, 66, 0, 66, 0, 0, -10, 0, 0, 0.5].forEach((much, i) => (goal[i] = (goal[i] ?? 0) + much * pull));
    goal.forEach((to, i) => {
      if (still) b.at[i] = to;
      else {
        // Un ressort par articulation : le carton dépasse un peu, puis se range.
        b.speed[i] = (b.speed[i] ?? 0) + ((to - (b.at[i] ?? 0)) * 150 - (b.speed[i] ?? 0) * 14) * delta;
        b.at[i] = (b.at[i] ?? 0) + (b.speed[i] ?? 0) * delta;
      }
    });
    const pose = b.at.map((value, i) => (i === 11 && !still && time % 3.7 < 0.13 ? 0 : value));
    const lift = pose[9] ?? 0;
    c.scale(width / 620, width / 620);
    c.strokeStyle = BLACK ?? "";
    c.lineCap = "round";
    // Le sol, qui défile quand il marche.
    c.lineWidth = 4;
    const roll = state === "walk" ? ((time - b.since) * 130) % 40 : 0;
    for (let x = 90 - roll; x < 530; x += 40) {
      c.globalAlpha = Math.max(0, Math.min(1, (x - 60) / 60, (530 - x) / 60)) * 0.5;
      c.beginPath();
      c.moveTo(x, 742);
      c.lineTo(x + 18, 742);
      c.stroke();
    }
    c.globalAlpha = 0.16;
    c.beginPath();
    c.ellipse(310, 742, 112 - lift * 0.5, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    // La corde du plafond prend du mou quand il saute.
    c.beginPath();
    c.moveTo(310, 0);
    c.quadraticCurveTo(310 + Math.max(0, lift) * 0.7, 40 - lift * 0.4, 310, 100 - lift);
    c.moveTo(310, 500 - lift);
    c.lineTo(310, 770 + pull * 60);
    c.stroke();
    c.translate(310, 402);
    puppet(c, pose, { gaze: b.gaze });
    if (state === "nap") {
      c.fillStyle = BLACK ?? "";
      for (let i = 0; i < 3; i++) {
        const t = still ? i / 3 : ((time - b.since) * 0.4 + i / 3) % 1;
        c.globalAlpha = Math.sin(t * Math.PI);
        c.font = `${24 + t * 34}px 'Dela Gothic One', sans-serif`;
        c.fillText("z", 96 + t * 96 + Math.sin(t * 9) * 9, -180 - t * 130);
      }
    }
    return true;
  });
  const say = (word: string) => () => take(wayFor(word));
  useTour(host, [[1500, say("Bonjour")], [2800, say("Avance")], [2600, say("Hop")], [2500, say("Chut")], [3000, say("Toc toc")]], 0.3);
  const tug = (event: PointerEvent) => from.current !== null && setPull(Math.max(0, Math.min(1, (event.clientY - from.current) / 70)));
  const free = () => {
    if (from.current === null && pull === 0) return;
    // Tiré à fond puis lâché : il saute, s'il est dans un état d'où l'on saute.
    if (pull > 0.7) take(wayFor("Hop") >= 0 ? wayFor("Hop") : wayFor("Toc toc"));
    from.current = null;
    setPull(0);
  };
  const look = (event: PointerEvent) => {
    const area = box.current?.getBoundingClientRect();
    if (!area) return;
    const [x, y] = [event.clientX - area.left - area.width / 2, event.clientY - area.top - area.height * 0.28];
    const far = Math.max(140, Math.hypot(x, y));
    body.current.gaze = [x / far, y / far];
  };
  return (
    <div ref={host} data-part="demo" id="demo" onPointerMove={look} className="relative mx-auto max-w-(--wide) px-5 pb-10 sm:px-8 lg:h-[51rem] lg:pb-0 xl:px-0">
      <span aria-hidden className="absolute top-24 left-[51%] hidden size-[37rem] -translate-x-1/2 rounded-full bg-(--card) lg:block" />
      <div className="relative pt-10 lg:max-w-[34rem] lg:pt-20">{children}</div>
      <div ref={box} className="pointer-events-none relative mx-auto aspect-[620/850] w-full max-w-[36rem] max-lg:mt-3 max-lg:mb-8 lg:absolute lg:top-0 lg:left-[51%] lg:h-[51rem] lg:w-auto lg:max-w-none lg:-translate-x-1/2">
        <button
          type="button"
          role="slider"
          aria-label="Tirer la ficelle"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pull * 100)}
          onKeyDown={(event: KeyboardEvent) => { if (event.key === "ArrowDown" || event.key === " ") { event.preventDefault(); setPull((now) => Math.min(1, now + 0.25)); } }}
          onKeyUp={free}
          onBlur={free}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); from.current = event.clientY; }}
          onPointerMove={tug}
          onPointerUp={free}
          onPointerCancel={free}
          style={{ top: `${((770 + pull * 60) / 850) * 100}%` }}
          className={join(RING, "pointer-events-auto absolute left-1/2 z-10 size-14 -translate-x-1/2 cursor-grab touch-none rounded-full border-[7px] border-(--ink) bg-[#e5371f] bg-clip-content p-2 active:cursor-grabbing", pull === 0 && "transition-[top] duration-300 ease-[cubic-bezier(0.3,1.8,0.5,1)] motion-reduce:transition-none")}
        />
      </div>
      <div style={TONES.tint} className="relative rounded-(--round) p-4 sm:p-5 lg:absolute lg:end-8 lg:bottom-10 lg:w-[21.5rem] xl:end-0 xl:w-[23.5rem]">
        <svg viewBox="0 0 360 286" aria-hidden className="w-full">
          {WAYS.map(([a, b, by], i) => {
            const { d, at } = arrow(a, b);
            const lit = i === last;
            return (
              <g key={`${a}-${b}`} className={join("transition-opacity duration-300", lit ? "opacity-100" : a === state ? "opacity-80" : "opacity-40")}>
                <path d={d} className={join("fill-none stroke-(--ink) [stroke-linecap:round] [stroke-linejoin:round]", lit ? "stroke-[4]" : "stroke-2")} />
                <text x={at[0]} y={at[1] + 5} textAnchor="middle" className="fill-(--ink) stroke-(--paper) stroke-[6] text-[13px] font-semibold [paint-order:stroke]">{typeof by === "number" ? `${(by / 1000).toFixed(1).replace(".", ",")}\u00a0s` : by}</text>
              </g>
            );
          })}
          {(Object.keys(STATES) as State[]).map((key) => {
            const [x, y] = SPOTS[key];
            return (
              <g key={key} transform={`translate(${x} ${y})`}>
                <circle r="35" className={join("stroke-(--ink) stroke-2", key === state ? "fill-(--ink)" : "fill-(--paper)")} />
                <text y="5" textAnchor="middle" className={join("text-[15px] font-bold", key === state ? "fill-(--paper)" : "fill-(--ink)")}>{STATES[key]}</text>
              </g>
            );
          })}
        </svg>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {WORDS.map((word) => <button key={word} type="button" aria-disabled={wayFor(word) < 0} onClick={say(word)} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) bg-(--ink) font-semibold text-(--paper) transition-[scale,opacity] duration-150 active:scale-95 aria-disabled:cursor-default aria-disabled:bg-(--card) aria-disabled:text-(--soft)")}>{word}</button>)}
        </div>
        <p aria-live="polite" className="sr-only">Le pantin est dans l’état {STATES[state]}.</p>
      </div>
    </div>
  );
}

/** Une seconde de mouvement sur une seule plaque : les mêmes poses que le pantin du haut, posées côte à côte. */
function Plate() {
  const host = useRef<HTMLDivElement>(null);
  const [move, setMove] = useState<"walk" | "jump" | "wave">("jump");
  const [many, setMany] = useState(12);
  useDrawing(host, (c, { width: w, height: h }) => {
    const size = h / 760;
    // La marge est la portée d'un bras tendu : personne n'est coupé au bord de la plaque.
    const room = w - 440 * size;
    for (let i = 0; i < many; i++) {
      const t = many === 1 ? 0 : i / (many - 1);
      c.save();
      c.translate(220 * size + room * t, h * 0.6);
      c.scale(size, size);
      c.globalAlpha = i === many - 1 ? 1 : Math.min(1, 0.22 + (0.55 * t * 12) / many + 1.4 / many);
      puppet(c, POSES[move](t));
      c.restore();
    }
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden" inner="max-w-none!">
      <div className="mx-auto grid max-w-(--wide) items-end gap-x-16 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>Une seconde, sur une seule plaque</Title>
          <Lead className="mt-5">En 1882, le fusil photographique d’Étienne-Jules Marey prenait douze vues par seconde. Pantin montre un geste de la même façon&nbsp;: tout ce qu’il traverse, d’un coup d’œil.</Lead>
        </div>
        <div>
          <Choice label="Mouvement" options={[["jump", "Saut"], ["walk", "Marche"], ["wave", "Salut"]]} value={move} onChange={setMove} />
          <Dial className="mt-4" label="Vues par seconde" shown={`${many}`} value={many} min={3} max={24} onChange={setMany} />
        </div>
      </div>
      <div ref={host} role="img" aria-label={`Le pantin en ${many} poses, mouvement\u00a0: ${STATES[move]}`} className="relative -mx-5 mt-10 h-[clamp(15rem,34vw,31rem)] sm:-mx-8 lg:-mx-12" />
    </Part>
  );
}

/** Le même pantin, à plat sur l'établi. */
function Doll({ stance, label, tall = 760, ...extra }: { stance: Stance; label: string; tall?: number } & Extra) {
  const host = useRef<HTMLDivElement>(null);
  useDrawing(host, (c, { width: w, height: h }) => {
    c.translate(w / 2, h * 0.5);
    c.scale(h / tall, h / tall);
    puppet(c, stance, extra);
    return false;
  });
  return <div ref={host} role="img" aria-label={label} className="relative h-[28rem] rounded-(--round) bg-(--card) bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-size-[28px_28px]" />;
}
/** Les vraies courbes du salut : trois articulations, deux secondes. */
const Curves = () => (
  <svg viewBox="0 0 600 380" role="img" aria-label="Les courbes de l’épaule, du coude et de la tête pendant le salut" className="h-[28rem] w-full rounded-(--round) bg-(--card) p-6">
    {[0, 0.5, 1, 1.5, 2].map((s) => <g key={s}><path d={`M${40 + s * 260} 20V330`} className="stroke-(--line) stroke-2" /><text x={40 + s * 260} y="360" textAnchor="middle" className="fill-(--soft) text-[16px]">{`${s}`.replace(".", ",")}&nbsp;s</text></g>)}
    {([[0, "Épaule", BLACK, 0, -14], [1, "Coude", RED, 2, -14], [8, "Tête", BLUE, 0, 26]] as const).map(([joint, name, tone, when, off]) => {
      const at = (t: number) => 310 - ((POSES.wave(t)[joint] ?? 0) + 20) * 1.7;
      return <g key={name}><path d={Array.from({ length: 81 }, (_, i) => `${i ? "L" : "M"}${40 + i * 6.5} ${at(i / 40)}`).join("")} fill="none" stroke={tone} strokeWidth="6" strokeLinejoin="round" /><text x={when ? 552 : 48} y={at(when) + off} textAnchor={when ? "end" : "start"} fill={tone} className="text-[18px] font-bold">{name}</text></g>;
    })}
  </svg>
);
const Wires = () => <pre tabIndex={0} role="region" aria-label="La machine à états, telle qu’elle s’exporte" className={join(RING, "h-[28rem] overflow-auto rounded-(--round) bg-(--ink) p-6 font-['Commit_Mono',ui-monospace,monospace] text-[0.9375rem] leading-[1.75] text-(--paper)")}>{`pantin = [\n${WAYS.map(([a, b, by]) => `  { de: "${a}", vers: "${b}", ${typeof by === "number" ? `après: ${by}` : `quand: "${by}"`} },`).join("\n")}\n]`}</pre>;

export function PantinPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--ink) stroke-3"><path d="M12 0v8" /><circle cx="12" cy="15" r="6.5" className="fill-[#e5371f]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Pantin" mark={mark} links={[["La scène", "#demo"], ["L’établi", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Monter un pantin", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden">
          <Theatre>
            <h1 className="font-(family-name:--display) text-[clamp(2.75rem,5.7vw,5.25rem)] leading-[0.98] tracking-[-0.05em]">Tirez la ficelle, il comprend</h1>
            <Lead className="mt-6 max-w-[24em]! lg:max-xl:max-w-[21em]!">Pantin anime des personnages qui écoutent. On dessine les gestes, on relie les états, et le dessin répond à ce qui se passe dans la page.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Monter un pantin</Go><Go kind="bare" href="#fonctions">Voir l’établi</Go></p>
          </Theatre>
        </section>
        <Plate />
        <Tabs
          title="Du carton, des attaches, un peu de fil"
          items={[
            { title: "Découper", text: "On apporte un dessin, on le découpe. Chaque morceau garde son nom, et reste modifiable après le montage.", figure: <Doll stance={[34, 10, 34, 10, 14, 0, 14, 0, 0, -26, 0, 1, 0.6]} apart={0.3} tall={790} label="Les pièces du pantin, écartées" /> },
            { title: "Attacher", text: "Une attache par articulation. Le coude sait jusqu’où il plie, et ne se retourne jamais à l’envers.", figure: <Doll stance={[118, 40, 40, 30, 30, -24, 8, 4, -6, -20, 0, 1, 0.6]} bones label="Le pantin transparent, avec ses os" /> },
            { title: "Faire bouger", text: "Chaque articulation a sa courbe. On tire dessus, et le même salut devient pressé, timide ou royal.", figure: <Curves /> },
            { title: "Relier", text: "Les états et leurs flèches s’exportent tels que vous les voyez. Le code n’a plus qu’à dire «\u00a0Bonjour\u00a0».", figure: <Wires /> },
          ]}
        />
        <ProofWall
          tone="card"
          title="Ils ont pris vie quelque part"
          voices={[
            { text: "«\u00a0Notre bouton «\u00a0Payer\u00a0» s’endort quand le panier est vide, et se frotte les yeux dès qu’on y pose un paquet de café. Personne n’a demandé d’explication. Trois clients nous ont demandé son prénom.\u00a0»", who: "Anouk Verdier", role: "épicerie Moka" },
            { text: "«\u00a0Ma fille a tiré la ficelle toute la soirée. J’ai publié la page le lendemain, sans rien changer.\u00a0»", who: "Bastien Lhomme", role: "illustrateur" },
            { text: "«\u00a0Avant, on envoyait une vidéo et on croisait les doigts. Là, le renard regarde où l’on clique.\u00a0»", who: "Yumi Carrel", role: "jeu La Fugue" },
            { text: "«\u00a0Plus personne ne demande «\u00a0et si on clique deux fois\u00a0?\u00a0». On regarde les flèches, la réponse y est.\u00a0»", who: "Salif Diarra", role: "développeur, Tramway de Lune" },
            { text: "«\u00a0Il fait la sieste après 18 heures. Nous avons fini par l’imiter.\u00a0»", who: "Hanne Vos", role: "studio Quatre Bras" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes et ces maisons n’existent pas."
        />
        <PlanCards
          title="Le prix de la ficelle"
          best={1}
          plans={[
            { name: "Carton", price: "0\u00a0€", per: "pour toujours", text: "Pour apprendre à faire un salut correct.", points: ["Trois pantins", "Tous les outils de l’établi", "Export avec notre nom dans un coin"], act: "Découper" },
            { name: "Bois", price: "15\u00a0€", per: "par mois", text: "Pour qui en met dans ses vraies pages.", points: ["Pantins sans limite", "Export sans mention", "Sons et vibrations", "Historique d’un an"], act: "Monter un pantin" },
            { name: "Troupe", price: "39\u00a0€", per: "par mois", text: "Pour cinq marionnettistes, et un seul castelet.", points: ["Bibliothèque commune", "Relecture geste par geste", "Une réponse dans la journée"], act: "Réunir la troupe" },
          ]}
          note="Les pages qui montrent vos pantins ne sont jamais comptées, même le jour où tout le monde vient tirer la ficelle."
        />
        <FaqOpen
          tone="card"
          title="Avant de tirer"
          items={[
            ["Faut-il savoir dessiner\u00a0?", "Il faut un dessin, pas forcément le vôtre. Un rond et quatre traits font déjà un salut très convaincant."],
            ["C’est lourd pour la page\u00a0?", "Un pantin, c’est du texte\u00a0: des formes, des angles, des flèches. Celui du haut est dessiné à la volée, sans une seule image."],
            ["Et pour qui ne supporte pas que ça bouge\u00a0?", "Le réglage de l’appareil est écouté. Le pantin prend la pose, change d’état quand on le lui dit, et ne gigote pas."],
            ["Le clavier suffit-il\u00a0?", "Oui. Les mots sont de vrais boutons, et la ficelle se tire avec la flèche du bas."],
          ]}
        />
        <EndField title={"Donnez-\u2060lui un nom"} lead="C’est la première chose que l’on fait, et la seule qu’on ne change jamais." label="Son nom" hint="Philibert" act="L’accrocher au clou" done={(name) => `Voilà ${name} au clou. Rien n’a été envoyé\u00a0: cette page est une démonstration.`} />
      </main>
      <FootColumns name="Pantin" mark={mark} line="Des personnages qui écoutent avant de bouger." links={[["La scène", "#demo"], ["L’établi", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Pantin, ses clients et ses tarifs sont imaginaires. Le graphe et les gestes sont réels&nbsp;: le pantin suit exactement les flèches que vous voyez. La date et les douze vues du fusil de Marey sont vraies." />
    </div>
  );
}
