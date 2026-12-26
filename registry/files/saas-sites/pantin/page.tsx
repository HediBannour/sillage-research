"use client";

import "@fontsource/dela-gothic-one/index.css";
import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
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

/** Des billets de longueurs inégales, posés en colonnes. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
