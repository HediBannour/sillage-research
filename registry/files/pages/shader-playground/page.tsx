"use client";

import "@fontsource-variable/chivo-mono/index.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { between, clamp, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { framed, useFilm, type Take } from "@/lib/sillage/pages/film";
import { stencil } from "@/lib/sillage/pages/letters";

const PALETTE = { "--wall": "#f3f4f2", "--ink": "#0a0a0a", "--soft": "#4b4d4c", "--red": "#ff2d1c", "--green": "#08b83a", "--blue": "#1f43ff" } as CSSProperties;

/** Le programme que la page construit. Les lectures le règlent, l'atelier le reprend. */
const LESSON = `float shape(vec3 p) {
  p.xz *= turn(time * 0.25 + p.y * 1.60);
  p.z *= 2.10;
  float d = length(p) - 1.00;
  d = max(d, lace(p, 6.00) - 0.05);
  return d * 0.28;
}`;
/** Les nombres du programme, dans l'ordre où ils y sont écrits. */
const [TWIST, SQUASH, RADIUS, KNIT, THREAD] = [1, 2, 3, 4, 5];
const STARTS: readonly { name: string; code: string }[] = [
  { name: "Dentelle", code: LESSON },
  {
    name: "Nœud",
    code: `float shape(vec3 p) {
  p.xz *= turn(time * 0.25);
  p.yz *= turn(1.20);
  float a = atan(p.x, p.z);
  vec2 q = vec2(length(p.xz) - 0.80, p.y);
  q *= turn(a * 1.50);
  q.x = abs(q.x) - 0.26;
  return (length(q) - 0.17) * 0.34;
}`,
  },
  {
    name: "Coquille",
    code: `float shape(vec3 p) {
  p.xz *= turn(time * 0.25);
  p.xy *= turn(0.40);
  float a = atan(p.x, p.z) * 6.0;
  float d = length(p) - 1.05;
  d += 0.07 * sin(a + p.y * 7.00);
  d = abs(d) - 0.04;
  return max(d, p.z - 0.40) * 0.38;
}`,
  },
  {
    name: "Cage",
    code: `float shape(vec3 p) {
  p.xz *= turn(time * 0.25);
  p.xy *= turn(0.62);
  vec3 q = abs(mod(p, 0.44) - 0.22);
  q = max(q, q.yzx);
  float bars = min(q.x, min(q.y, q.z));
  float ball = length(p) - 1.20;
  return max(ball, bars - 0.05) * 0.80;
}`,
  },
];

/* Ce que la page envoie au shader. */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes, uCenter;
uniform float uUnit, uDense, time, uN[32];
uniform vec3 uLamp[3], uOn;
uniform vec4 uBox[2];
uniform sampler2D uSignA, uSignB, uDraft;
uniform bool uFine;
out vec4 frag;

/* Les titres flottent un peu devant le mur : eux aussi ont trois ombres. */
float word(sampler2D sign, vec4 box, vec2 px) {
  vec2 a = (px - box.xy) / box.zw, e = 1.1 * uDense / box.zw;
  if (a != clamp(a, 0.0, 1.0)) return 0.0;
  a.y = 1.0 - a.y;
  return 0.25 * (textureLod(sign, a + e, 1.0).a + textureLod(sign, a - e, 1.0).a + textureLod(sign, a + vec2(e.x, -e.y), 1.0).a + textureLod(sign, a + vec2(-e.x, e.y), 1.0).a);
}
float words(vec2 px) { return max(word(uSignA, uBox[0], px), word(uSignB, uBox[1], px)); }
`;
/* Ce que le programme de l'atelier peut appeler, en plus du GLSL. */
const TOOLS = `mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float lace(vec3 p, float k) { return abs(dot(sin(p * k), cos(p.zxy * k))) * 0.7 / k; }
`;
const CORE = `
const float WALL = -1.75, EYE = 9.0, BOUND = 1.32, BULB = 0.16, LIFT = 0.075;
/* Trois lampes de couleur. Leur somme est blanche. */
const mat3 LIGHT = mat3(0.90, 0.055, 0.03,  0.05, 0.84, 0.09,  0.05, 0.105, 0.88);

float map(vec3 p) { return max(shape(p), length(p) - BOUND); }
/* Entre où et où un rayon traverse la boule qui contient la forme. */
vec2 inside(vec3 o, vec3 d) {
  float b = dot(o, d), h = b * b - dot(o, o) + BOUND * BOUND;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(max(-b - h, 0.0), -b + h);
}
/* Ce qu'il reste d'une lampe vue de ce point. Plus l'obstacle est loin, plus son ombre est douce. */
float seen(vec3 p, vec3 lamp) {
  vec3 d = lamp - p;
  float far = length(d);
  d /= far;
  vec2 t = inside(p, d);
  if (t.y < t.x) return 1.0;
  float least = 1.0, at = max(t.x, 0.02), last = 1e3;
  for (int i = 0; i < 90; i++) {
    float h = map(p + d * at);
    if (h < 0.0014) return 0.0;
    // Le point le plus proche est souvent entre deux pas : on le déduit des deux distances.
    float back = min(h * h / (2.0 * last), h);
    least = min(least, sqrt(h * h - back * back) * far / (max(at - back, 0.01) * BULB));
    last = h;
    at += min(h, 0.3);
    if (at > t.y) break;
  }
  return least * least * (3.0 - 2.0 * least);
}
vec3 wall(vec3 p) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 d = uLamp[i] - p;
    // Sur un écran haut, le bas du mur est loin des lampes : la lumière y tombe moins vite que dans la réalité.
    float far = length(d), base = length(uLamp[i] - vec3(0.0, 0.0, WALL));
    if (uOn[i] < 0.01) continue;
    float light = pow(base / length(d * vec3(1.0, 0.55, 1.0)), 1.6) * mix(1.0, d.z / far / ((uLamp[i].z - WALL) / base), 0.5);
    vec2 px = uCenter + (p.xy + d.xy * LIFT / d.z) * uUnit;
    c[i] = uOn[i] * light * seen(p, uLamp[i]) * (1.0 - 0.93 * words(px));
  }
  return LIGHT * c;
}
vec3 matter(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0016;
  vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  float open = clamp(0.35 + map(p + n * 0.07) / 0.07 * 0.4 + map(p + n * 0.22) / 0.22 * 0.5, 0.0, 1.0);
  vec3 lit = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 l = normalize(uLamp[i] - p);
    float face = max(dot(n, l), 0.0);
    if (face > 0.0 && uOn[i] > 0.01) lit[i] = uOn[i] * face * seen(p + n * 0.012, uLamp[i]);
    // Le mur blanc renvoie un peu de chaque lampe dans le dos de la forme.
    lit[i] += uOn[i] * open * (0.09 + 0.13 * max(-n.z, 0.0) + 0.04 * max(n.y, 0.0));
  }
  return LIGHT * lit * 1.02;
}
/* Un rayon part de l'œil et avance de la distance que le programme lui donne, jusqu'à toucher la forme ou le mur. L'opacité dit lequel des deux. */
vec4 scene(vec2 px) {
  vec3 o = vec3(0.0, 0.0, EYE), w = vec3((px - uCenter) / uUnit, WALL), d = normalize(w - o), c;
  vec2 t = inside(o, d);
  float at = t.x;
  for (int i = 0; i < 160 && at < t.y; i++) {
    float h = map(o + d * at);
    if (h < 0.00012 * at) break;
    at += h;
  }
  bool hit = at < t.y;
  c = hit ? matter(o + d * at) : wall(w);
  return vec4(mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), hit);
}
`;
/** La finesse du premier passage, en part de celle de l'écran. */
const COARSE = 0.6;
const MAIN = `
const float COARSE = ${COARSE};
/* Deux passages. Le premier dessine tout, en plus petit : un dégradé n'y perd rien. Le second agrandit, et ne recalcule que les bords de la forme, trois fois chacun, un peu à côté. */
void main() {
  if (!uFine) { frag = scene(gl_FragCoord.xy / COARSE); return; }
  // L'image du premier passage descend sous le cadre, comme celle-ci.
  vec2 sunk = vec2(0.0, uBelow), at = gl_FragCoord.xy + sunk;
  // Une tache d'encre de moins d'un niveau de gris : sans elle, les dégradés du mur feraient des bandes.
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  ivec2 i = ivec2(at * COARSE), last = textureSize(uDraft, 0) - 1;
  vec4 low = vec4(1.0), high = vec4(0.0);
  for (int k = 0; k < 5; k++) {
    vec4 n = texelFetch(uDraft, clamp(i + ivec2(k == 0 ? 1 : k == 1 ? -1 : 0, k == 2 ? 1 : k == 3 ? -1 : 0), ivec2(0), last), 0);
    low = min(low, n);
    high = max(high, n);
  }
  vec3 gap = high.rgb - low.rgb, c = vec3(0.0);
  if (high.a < 0.5 || max(gap.r, max(gap.g, gap.b)) < 0.14) c = texture(uDraft, at / (uRes + sunk)).rgb;
  else for (int k = 0; k < 3; k++) c += scene(gl_FragCoord.xy + 0.42 * vec2(cos(float(k) * 2.094 + 0.4), sin(float(k) * 2.094 + 0.4))).rgb / 3.0;
  frag = vec4(c + grain, 1.0);
}`;
/** Le même shader, seul, tel que Shadertoy l'attend. */
const toy = (shape: string, lamps: readonly Bulb[]) => `#define time iTime
#define uCenter (iResolution.xy * 0.5)
#define uUnit (iResolution.y * 0.3)
#define words(px) 0.0
const vec3 uLamp[3] = vec3[3](${lamps.map(({ x, y }) => `vec3(${x.toFixed(2)}, ${y.toFixed(2)}, ${LAMP_Z.toFixed(2)})`).join(", ")});
const vec3 uOn = vec3(${lamps.map(({ power }) => power.toFixed(2)).join(", ")});

${TOOLS}
${shape}
${CORE}
void mainImage(out vec4 color, in vec2 px) { color = vec4(scene(px).rgb, 1.0); }
`;

interface Parsed {
  /** Le texte sans ses nombres : ce qui oblige à recompiler s'il change. */
  frame: string;
  numbers: number[];
  /** Où chaque nombre commence et finit dans le texte. */
  spots: readonly (readonly [number, number])[];
  glsl: string;
}
/** Sépare les nombres du reste. Un nombre devient un réglage envoyé à la carte graphique : on peut tirer dessus sans rien recompiler. */
function parse(code: string): Parsed {
  const [numbers, spots]: [number[], [number, number][]] = [[], []];
  let [glsl, frame, from] = ["", "", 0];
  for (const { 0: text, index } of code.matchAll(/(?<![\w.])\d+\.\d+(?![\w.])/g)) {
    const line = code.slice(code.lastIndexOf("\n", index) + 1, index);
    if (numbers.length === 32 || line.includes("//") || line.trimStart().startsWith("const")) continue;
    glsl += `${code.slice(from, index)}uN[${numbers.length}]`;
    frame += `${code.slice(from, index)}#`;
    from = index + text.length;
    numbers.push(Number(text));
    spots.push([index, from]);
  }
  return { frame: frame + code.slice(from), glsl: glsl + code.slice(from), numbers, spots };
}
/** Écrit un nombre à la place d'un autre, avec autant de décimales. */
function write(code: string, i: number, value: number): string {
  const [from, to] = parse(code).spots[i] ?? [0, 0];
  if (to === from) return code;
  const digits = code.slice(from, to).split(".")[1]?.length ?? 2;
  return code.slice(0, from) + Math.max(0, value).toFixed(digits) + code.slice(to);
}
const LESSON_FRAME = parse(LESSON).frame;
const FRAGMENT = HEAD + TOOLS + parse(LESSON).glsl + CORE + MAIN;

interface Engine {
  program: WebGLProgram;
  frame: string;
  find: (name: string) => WebGLUniformLocation | null;
}
/** Compile le programme de l'atelier. Une erreur revient avec le numéro de sa ligne, et l'image d'avant reste. */
function compile(gl: WebGL2RenderingContext, code: string): Engine | { line: number; message: string } {
  const { glsl, frame } = parse(code);
  const program = gl.createProgram();
  let log = "";
  const vertex = "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }";
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, framed(HEAD + TOOLS + glsl + CORE + MAIN)]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return { line: 0, message: "" };
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    log ||= gl.getShaderInfoLog(shader) ?? "";
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const found = new Map<string, WebGLUniformLocation | null>();
    const find = (name: string) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name) ?? null;
    };
    return { program, frame, find };
  }
  gl.deleteProgram(program);
  const [, at = "1", message = "programme refusé"] = /ERROR: \d+:(\d+): (.*)/.exec(log) ?? [];
  const line = Number(at) - framed(HEAD + TOOLS).split("\n").length + 1;
  return { line: clamp(line, 1, code.split("\n").length), message: message.replaceAll("\0", "").replace(/uN\[\d+\]/g, "nombre").trim() };
}

interface Bulb {
  name: string;
  x: number;
  y: number;
  power: number;
  color: string;
}
const LAMPS: readonly Bulb[] = [
  { name: "Rouge", x: -4.6, y: 2.5, power: 1, color: "var(--red)" },
  { name: "Verte", x: 0.7, y: 5.2, power: 1, color: "var(--green)" },
  { name: "Bleue", x: 4.8, y: 1.1, power: 1, color: "var(--blue)" },
];
const LAMP_Z = 5.4;
/** Une lampe est loin hors de l'image : sa poignée en montre la direction, à cette échelle. */
const NEAR = 0.36;

/** Où se tient la forme et sa taille, section par section : gauche, haut, unité, en part de l'écran. */
const PLACE: readonly (readonly [number, number, number])[] = [[0.7, 0.5, 0.29], [0.7, 0.5, 0.25], [0.7, 0.5, 0.27], [0.7, 0.5, 0.31], [0.67, 0.52, 0.2], [0.74, 0.5, 0.25]];
/** Sur un écran haut, la forme se loge dans l'espace que le texte laisse libre : sous lui, ou au-dessus dans l'atelier. */
function lodge(page: HTMLElement, view: DOMRect): (readonly [number, number, number])[] {
  return [...page.querySelectorAll("[data-beat]")].map((section, i, all) => {
    const box = section.getBoundingClientRect();
    /** La hauteur d'un bord quand sa section est au milieu de l'écran. */
    const rest = (el: Element | null, edge: "top" | "bottom") => (el?.getBoundingClientRect()[edge] ?? 0) - box.top - (box.height - view.height) / 2;
    const [title, line] = [section.querySelector("h1, h2"), section.querySelector("code")];
    const [from, to] = i === 0 ? [rest(title, "bottom"), rest(line, "top")] : i === all.length - 1 ? [0, rest(title, "top")] : [rest(line, "bottom") + (i === 4 ? 46 : 12), view.height - 12];
    return [0.5, (from + to) / 2 / view.height, clamp((to - from) / 2.4 / view.width, 0.19, i === 4 ? 0.24 : 0.34)];
  });
}
/** Ce que chaque section fait des nombres : 0, la ligne ne sert pas encore ; 1, elle joue en plein. */
const BENT = [1, 0, 1, 1, 1, 1];
const CARVED = [1, 0, 0, 1, 1, 1];

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const TITLE = "w-fit max-w-[11em] max-lg:landscape:max-w-[min(11em,42vw)] text-[clamp(2.125rem,4.5vw,4.5rem)] leading-[1] font-extrabold tracking-[-0.065em]";
const TEXT = "mt-6 max-w-[29rem] landscape:max-w-[min(29rem,42vw)] text-[1.0625rem] leading-[1.55] tracking-[-0.02em]";
const BUTTON = `inline-flex min-h-12 items-center justify-center border-2 border-(--ink) text-[min(0.9375rem,3.8vw)] sm:px-5 sm:text-[1.0625rem] font-semibold tracking-[-0.03em] transition-colors duration-150 ${FOCUS}`;

/** Les nombres des trois lampes viennent après ceux du programme. */
const POWER = 32;
/** Le nom et l'étendue des nombres que l'on tire dans la page. */
const DIALS: Record<number, { name: string; low: number; high: number }> = {
  [TWIST]: { name: "Torsion", low: 0, high: 5 },
  [SQUASH]: { name: "Aplatissement", low: 1, high: 4 },
  [RADIUS]: { name: "Rayon", low: 0.4, high: 1.3 },
  [KNIT]: { name: "Finesse de la dentelle", low: 2, high: 14 },
  [THREAD]: { name: "Épaisseur du fil", low: 0.02, high: 0.16 },
  ...Object.fromEntries(LAMPS.map(({ name }, i) => [POWER + i, { name: `Lampe ${name.toLowerCase()}`, low: 0, high: 1 }])),
};

/** Un nombre du programme, posé dans une ligne de code. On le tire vers la droite ou la gauche, ou on le règle aux flèches. */
function Dial({ index, value, color, set, hold }: { index: number; value: number; color?: string; set: (index: number, value: number) => void; hold: (index: number, el: HTMLElement) => () => void }) {
  const { name, low, high } = DIALS[index] ?? { name: "", low: 0, high: 1 };
  const grab = useRef<{ x: number; value: number } | null>(null);
  const ref = useCallback((el: HTMLElement | null) => (el ? hold(index, el) : undefined), [hold, index]);
  const step = (high - low) / 260;
  const move = (next: number) => set(index, clamp(next, low, high));
  return (
    <span
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuenow={Number(value.toFixed(2))}
      onPointerDown={(e: PointerEvent<HTMLSpanElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = { x: e.clientX, value };
      }}
      onPointerMove={(e) => grab.current && move(grab.current.value + (e.clientX - grab.current.x) * step)}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
      onKeyDown={(e: KeyboardEvent) => {
        const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!way) return;
        e.preventDefault();
        move(value + way * step * (e.shiftKey ? 20 : 4));
      }}
      style={{ borderColor: color }}
      className={`relative mx-[0.1em] inline-block cursor-ew-resize touch-pan-y bg-(--ink) before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] px-[0.28em] text-center font-semibold text-(--wall) select-none ${color ? "border-b-6" : ""} ${FOCUS}`}
    />
  );
}

/** L'atelier de la page : on y tire des nombres dans un vrai shader, puis on l'écrit soi-même. */
export function ShaderPlayground() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [lesson, setLesson] = useState(LESSON);
  /** Le programme écrit dans l'atelier, dès qu'il n'est plus celui de la page. */
  const [own, setOwn] = useState<string | null>(null);
  const [lamps, setLamps] = useState(LAMPS);
  const [wrong, setWrong] = useState<{ line: number; message: string } | null>(null);
  const [said, setSaid] = useState("");
  const [life, setLife] = useState(0);
  const { read } = useBeats(root);
  const gpu = useRef<WebGL2RenderingContext | null>(null);
  const engine = useRef<Engine | null>(null);
  const draft = useRef<{ frame: WebGLFramebuffer | null; texture: WebGLTexture | null; size: string } | null>(null);
  const dials = useRef(new Map<HTMLElement, number>());
  const lampsAt = useRef(new Map<number, HTMLElement>());
  const signs = useRef(new Map<HTMLElement, { key: string; texture: WebGLTexture | null; pad: number }>());
  const smooth = useRef<number[]>([]);
  const lit = useRef([1, 1, 1]);
  /** Où est la forme à l'écran, en pixels : les poignées des lampes se règlent dessus. */
  const centre = useRef({ x: 0, y: 0, size: 1 });
  const code = own ?? lesson;
  const taught = useMemo(() => parse(lesson).numbers, [lesson]);
  const mine = useMemo(() => (own ? parse(own) : null), [own]);

  const setNumber = useCallback((i: number, value: number) => {
    if (i < POWER) setLesson((old) => write(old, i, value));
    else setLamps((old) => old.map((lamp, k) => (k === i - POWER ? { ...lamp, power: value } : lamp)));
  }, []);
  /** Deux curseurs peuvent montrer le même nombre : chacun s'inscrit, et s'efface en partant. */
  const hold = useCallback((i: number, el: HTMLElement) => {
    dials.current.set(el, i);
    return () => void dials.current.delete(el);
  }, []);
  /** Le texte de l'atelier : tant que sa structure est celle de la page, c'est le même programme. */
  const edit = useCallback((next: string) => {
    const same = parse(next).frame === LESSON_FRAME;
    if (same) setLesson(next);
    setOwn(same ? null : next);
    if (same) setWrong(null);
  }, []);

  const setup = useCallback((gl: WebGL2RenderingContext) => {
    gpu.current = gl;
    engine.current = null;
    signs.current.clear();
    draft.current = null;
    queueMicrotask(() => setLife((n) => n + 1));
    return () => void (gpu.current = null);
  }, []);
  // Compiler prend un instant : on attend une pause dans la frappe.
  useEffect(() => {
    if (!mine || !own) return;
    const timer = setTimeout(() => {
      const gl = gpu.current;
      if (!gl || engine.current?.frame === mine.frame) return setWrong(null);
      const made = compile(gl, own);
      if ("message" in made) return setWrong(made);
      if (engine.current) gl.deleteProgram(engine.current.program);
      engine.current = made;
      setWrong(null);
    }, 200);
    return () => clearTimeout(timer);
  }, [mine, own, life]);

  const draw = ({ gl, uniform, width, height, below, at, time, delta, pointer, still }: Take) => {
    const quick = still ? 1 : 1 - Math.exp(-delta * 9);
    const view = stage.current?.getBoundingClientRect();
    if (!view || !root.current) return false;
    const fine = width / view.width;
    const tall = view.width < view.height;
    const place = tall ? lodge(root.current, view) : PLACE;
    const [x, y, unit] = [0, 1, 2].map((k) => between(place.map((one) => one[k] ?? 0), at)) as [number, number, number];
    centre.current = { x: x * view.width, y: y * view.height, size: unit * (tall ? view.width : Math.min(view.height, view.width * 0.62)) };
    const { size } = centre.current;

    // Le programme de l'atelier ne sert que dans l'atelier. Ailleurs, la page montre le sien, ligne après ligne.
    const free = at > 4.5 && mine && engine.current?.frame === mine.frame ? engine.current : null;
    const [bent, carved] = [between(BENT, at), between(CARVED, at)];
    const goal = free ? (mine?.numbers ?? []) : taught.map((n, i) => (i === TWIST ? n * bent : i === SQUASH ? 1 + (n - 1) * bent : i === THREAD ? n + (0.24 - n) * (1 - carved) : n));
    // À l'ouverture, la dentelle se resserre sous les yeux, et son nombre avec elle : on voit ce que tirer veut dire.
    const pace = still ? 1 : 1 - Math.exp(-delta * (time < 3 ? 1.7 : 9));
    const values = goal.map((n, i) => {
      const old = smooth.current[i] ?? (i === KNIT && !still ? 1.5 : n);
      return Math.abs(n - old) < 0.0005 ? n : old + (n - old) * (free ? 1 : pace);
    });
    smooth.current = values;
    lit.current = lit.current.map((n, i) => n + ((lamps[i]?.power ?? 1) - n) * quick);
    dials.current.forEach((i, el) => {
      const text = ((i < POWER ? values[i] : lit.current[i - POWER]) ?? 0).toFixed(2);
      if (el.textContent !== text && !(free && i < POWER)) el.textContent = text;
    });

    if (free) gl.useProgram(free.program);
    const find = free ? free.find : uniform;
    gl.uniform2f(find("uRes"), width, height);
    gl.uniform2f(find("uCenter"), x * width, (1 - y) * height);
    gl.uniform1f(find("uUnit"), size * fine);
    gl.uniform1f(find("uDense"), fine);
    gl.uniform1f(find("time"), time);
    gl.uniform1fv(find("uN"), [...values, ...new Array<number>(32).fill(0)].slice(0, 32));
    const sway = still ? 0 : 1 - ramp(3.4, 4, at) * (1 - ramp(4.2, 4.8, at));
    gl.uniform3fv(find("uLamp"), lamps.flatMap(({ x: lampX, y: lampY }) => [lampX + pointer.x * 1.1 * sway, lampY + pointer.y * 0.8 * sway, LAMP_Z]));
    gl.uniform3fv(find("uOn"), lit.current);
    const shown = ramp(3.5, 3.9, at) * (1 - ramp(4.2, 4.5, at));
    lampsAt.current.forEach((el, i) => {
      const { x: lampX = 0, y: lampY = 0 } = lamps[i] ?? {};
      const top = tall ? y * view.height - size * 1.3 : 30;
      el.style.transform = `translate(${clamp(x * view.width + lampX * NEAR * size, 30, view.width - 30)}px, ${clamp(y * view.height - lampY * NEAR * size, top, view.height - 40)}px)`;
      el.style.opacity = String(shown);
      el.style.visibility = shown > 0.01 ? "visible" : "hidden";
    });

    // Les deux titres les plus proches du milieu de l'écran projettent leurs ombres.
    const near = [...root.current.querySelectorAll<HTMLElement>("h1, h2")]
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.bottom > view.top - 60 && box.top < view.top + view.height + 60)
      .slice(0, 2);
    const boxes = [-9, -9, 1, 1, -9, -9, 1, 1];
    near.forEach(({ el, box }, i) => {
      const key = `${Math.round(box.width)} ${Math.round(box.height)} ${Math.round(fine * 100)}`;
      let one = signs.current.get(el);
      gl.activeTexture(gl.TEXTURE0 + i);
      if (one?.key !== key) {
        const cut = stencil(el, box, Math.min(fine, 1.5) * 2);
        const texture = one?.texture ?? gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cut.canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        one = { key, texture, pad: -cut.x };
        signs.current.set(el, one);
      }
      gl.bindTexture(gl.TEXTURE_2D, one.texture);
      const [w, h] = [box.width + one.pad * 2, box.height + one.pad * 2];
      boxes.splice(i * 4, 4, (box.left - one.pad - view.left) * fine, height - (box.top - one.pad - view.top + h) * fine, w * fine, h * fine);
    });
    gl.uniform1i(find("uSignA"), 0);
    gl.uniform1i(find("uSignB"), 1);
    gl.uniform4fv(find("uBox"), boxes);

    // Premier passage, dans une image à part. La bibliothèque dessine le second, à l'écran.
    const page = draft.current ?? { frame: gl.createFramebuffer(), texture: gl.createTexture(), size: "" };
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, page.texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, page.frame);
    const [small, low] = [Math.ceil(width * COARSE), Math.ceil((height + below) * COARSE)];
    if (page.size !== `${width} ${height} ${below}`) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, small, low, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, page.texture, 0);
    }
    draft.current = { ...page, size: `${width} ${height} ${below}` };
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.uniform1i(find("uDraft"), 2);
    gl.uniform1i(find("uFine"), 0);
    gl.uniform1f(find("uBelow"), below * COARSE);
    gl.viewport(0, 0, small, low);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height + below);
    gl.bindTexture(gl.TEXTURE_2D, page.texture);
    gl.uniform1i(find("uFine"), 1);
    gl.uniform1f(find("uBelow"), below);
    return true;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, maxDpr: 1.5, floor: 52, setup, read, draw });
  // Sans carte graphique, les nombres restent lisibles et réglables.
  useLayoutEffect(() => {
    if (status !== "ready") dials.current.forEach((i, el) => (el.textContent = (taught[i] ?? lamps[i - POWER]?.power ?? 0).toFixed(2)));
  }, [status, taught, lamps]);

  const dial = (index: number) => <Dial index={index} value={taught[index] ?? lamps[index - POWER]?.power ?? 0} color={lamps[index - POWER]?.color} set={setNumber} hold={hold} />;
  const carry = (i: number) => (e: PointerEvent<HTMLElement>) => {
    const view = stage.current?.getBoundingClientRect();
    if (!view || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { x, y, size } = centre.current;
    const far = size * NEAR;
    setLamps((old) => old.map((lamp, k) => (k === i ? { ...lamp, x: clamp((e.clientX - view.left - x) / far, -7, 7), y: clamp((y + view.top - e.clientY) / far, -6, 6) } : lamp)));
  };
  const copy = async () => {
    const done = await navigator.clipboard.writeText(toy(code, lamps)).then(() => true, () => false);
    setSaid(done ? "Copié, avec vos nombres. Collez-le tel quel dans Shadertoy." : "Le navigateur a refusé la copie\u00a0: sélectionnez le programme à la main.");
  };
  const chance = () => edit(parse(code).numbers.reduce((text, n, i) => (i === parse(code).numbers.length - 1 ? text : write(text, i, n * (0.55 + Math.random() * 0.95))), code));

  const section = "relative min-h-[165svh] px-5 pt-[calc(32.5svh+5.5rem)] sm:px-8 lg:px-[4vw] landscape:pt-[calc(32.5svh+22svh)]";
  const line = "mt-8 block w-fit max-w-full text-[clamp(1.0625rem,2.1vw,2.125rem)] leading-[1.8] font-medium tracking-[-0.06em] whitespace-pre-wrap";
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--wall) font-[Chivo_Mono_Variable,Chivo_Mono,monospace] text-(--ink) text-balance antialiased [font-variant-ligatures:none] selection:bg-(--ink) selection:text-(--wall)">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 text-[1.0625rem] font-semibold tracking-[-0.04em] sm:px-8 lg:px-[4vw]">
        <a href="#number" className={`flex items-center gap-2.5 text-[1.25rem] font-extrabold ${FOCUS}`}>
          <svg viewBox="0 0 30 26" aria-hidden="true" className="h-6 w-7 isolate"><g style={{ mixBlendMode: "multiply" }}><circle cx="15" cy="8" r="7.5" fill="#ff1fd0" /></g><g style={{ mixBlendMode: "multiply" }}><circle cx="9.5" cy="17.5" r="7.5" fill="#ffe600" /></g><g style={{ mixBlendMode: "multiply" }}><circle cx="20.5" cy="17.5" r="7.5" fill="#12d8ff" /></g></svg>
          Primaire
        </a>
        <a href="#workshop" className={`inline-flex min-h-11 items-center underline decoration-2 underline-offset-6 ${FOCUS}`}>L’atelier</a>
      </header>
      <main>
        <div className="relative">
          <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden" aria-hidden="true">
            <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-500 ${status === "ready" ? "" : "opacity-0"}`} />
          </div>
          <div className="relative -mt-[100lvh]">
            <div className="pointer-events-none sticky top-0 z-10 h-0">
              {lamps.map(({ name, power, color }, i) => (
                <button
                  key={name}
                  type="button"
                  ref={(el) => void (el ? lampsAt.current.set(i, el) : lampsAt.current.delete(i))}
                  aria-label={`Lampe ${name.toLowerCase()}, à déplacer avec les flèches`}
                  onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                  onPointerMove={carry(i)}
                  onKeyDown={(e) => {
                    const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
                    if (!way) return;
                    e.preventDefault();
                    const [across = 0, up = 0] = way;
                    setLamps((old) => old.map((lamp, k) => (k === i ? { ...lamp, x: clamp(lamp.x + across * 0.35, -7, 7), y: clamp(lamp.y + up * 0.35, -6, 6) } : lamp)));
                  }}
                  style={{ backgroundColor: `color-mix(in srgb, ${color} ${power * 100}%, var(--wall))`, borderColor: color }}
                  className={`pointer-events-auto invisible absolute top-0 left-0 -mt-6 -ml-6 size-12 cursor-grab touch-none rounded-full border-4 active:cursor-grabbing ${FOCUS}`}
                />
              ))}
            </div>
            <section id="number" data-beat className="relative flex min-h-svh flex-col justify-between px-5 pt-24 pb-20 sm:px-8 lg:px-[4vw]">
              <h1 className="w-fit text-[clamp(3rem,min(10.4vw,17svh),11rem)] leading-[0.88] font-extrabold tracking-[-0.085em] portrait:text-[min(19vw,8.6svh)]">Tirez<br />sur un<br />nombre</h1>
              <div>
                <code className={`${line} mt-0! text-[clamp(1.75rem,3.3vw,3.25rem)]! leading-[1.5]!`}>lace(p, {dial(KNIT)})</code>
                <p className="mt-4 max-w-[31rem] max-lg:landscape:max-w-[min(31rem,46vw)] text-[1.0625rem] leading-[1.5] tracking-[-0.02em]">Cette forme n’est pas un fichier&nbsp;: c’est un calcul, refait soixante fois par seconde. Changez un nombre, tout change.</p>
              </div>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>D’abord, une boule</h2>
              <p className={TEXT}>Un rayon part de chaque point de l’écran. Cette ligne lui dit à quelle distance se trouve la matière. Il avance d’autant, et recommence.</p>
              <code className={line}>float d = length(p) - {dial(RADIUS)};</code>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>Puis on tord l’espace</h2>
              <p className={TEXT}>La boule n’a pas changé. C’est la règle qui sert à la mesurer que l’on aplatit, et que l’on tourne un peu plus à chaque hauteur.</p>
              <code className={line}>p.xz *= turn(p.y * {dial(TWIST)});{"\n"}p.z *= {dial(SQUASH)};</code>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>Puis on creuse</h2>
              <p className={TEXT}>Trois sinus et trois cosinus se croisent. Il ne reste que la matière où ils s’annulent presque&nbsp;: un fil, et du vide autour.</p>
              <code className={line}>d = max(d, lace(p, {dial(KNIT)}) - {dial(THREAD)});</code>
            </section>
            <section data-beat className={section}>
              <h2 className={TITLE}>Un point, trois nombres</h2>
              <p className={`${TEXT} lg:landscape:max-w-[min(27rem,38vw)]! max-lg:landscape:max-w-[min(27rem,41vw)]!`}>Rouge, vert et bleu&nbsp;: les trois lampes ensemble font du blanc. Là où l’une est cachée, il reste la somme des deux autres. On peut les déplacer, ou les baisser ici.</p>
              <code className={line}>vec3({dial(POWER)}, {dial(POWER + 1)}, {dial(POWER + 2)})</code>
            </section>
            <section id="workshop" data-beat className="relative flex min-h-svh flex-col justify-center px-5 pt-24 pb-24 sm:px-8 lg:px-[4vw] portrait:justify-end portrait:pt-[42svh]">
              <h2 className={TITLE}>À vous</h2>
              <Editor code={code} edit={edit} wrong={wrong} />
              <div className="mt-4 grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:gap-2.5" role="group" aria-label="Programmes de départ">
                {STARTS.map(({ name, code: start }) => (
                  <button key={name} type="button" aria-pressed={parse(start).frame === parse(code).frame} onClick={() => edit(start)} className={`${BUTTON} ${parse(start).frame === parse(code).frame ? "bg-(--ink) text-(--wall)" : "bg-(--wall) hover:bg-(--ink) hover:text-(--wall)"}`}>{name}</button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-[2fr_3.4fr] gap-2 sm:mt-2.5 sm:flex sm:flex-wrap sm:gap-2.5">
                <button type="button" onClick={chance} className={`${BUTTON} bg-(--wall) hover:bg-(--ink) hover:text-(--wall)`}>Au hasard</button>
                <button type="button" onClick={copy} className={`${BUTTON} bg-(--wall) hover:bg-(--ink) hover:text-(--wall)`}>Copier pour Shadertoy</button>
              </div>
              <p aria-live="polite" className="mt-3 min-h-6 text-[1rem] tracking-[-0.02em]">{said}</p>
            </section>
          </div>
        </div>
      </main>
      <footer className="border-t-2 border-(--ink) px-5 py-8 text-[1rem] leading-[1.5] tracking-[-0.02em] sm:px-8 lg:px-[4vw]">Page de démonstration. L’atelier Primaire est imaginaire&nbsp;; le shader est vrai, et il tourne sur votre carte graphique.</footer>
    </div>
  );
}

/**
 * Un iPhone agrandit la page quand on touche un champ écrit en moins de 16 px. Sur un petit écran tactile, celui-ci est donc en 16 px,
 * réduit à la taille de son double coloré ; un peu plus grand, tout l'éditeur passe à 16 px.
 */
const TOUCH = {
  field: [
    "pointer-coarse:portrait:max-[35.3rem]:size-[123.077%] pointer-coarse:portrait:max-[35.3rem]:scale-[0.8125] pointer-coarse:portrait:max-[35.3rem]:text-[1rem]",
    "pointer-coarse:landscape:max-[58rem]:size-[123.077%] pointer-coarse:landscape:max-[58rem]:scale-[0.8125] pointer-coarse:landscape:max-[58rem]:text-[1rem]",
  ].join(" "),
  frame: "pointer-coarse:portrait:min-[35.3rem]:max-[43.5rem]:text-[1rem]! pointer-coarse:landscape:min-[58rem]:max-[71.5rem]:text-[1rem]!",
};

/** Un éditeur d'une seule fonction. Un nombre se tire à la souris, ou se règle avec Alt et les flèches. */
function Editor({ code, edit, wrong }: { code: string; edit: (next: string) => void; wrong: { line: number; message: string } | null }) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const grab = useRef<{ x: number; index: number; value: number; moved: boolean } | null>(null);
  const [over, setOver] = useState(false);
  const { spots, numbers } = parse(code);
  const lines = code.split("\n");
  const digits = (i: number) => 10 ** -(code.slice(...(spots[i] ?? [0, 0])).split(".")[1]?.length ?? 2);
  /** Le nombre écrit sous le pointeur : toutes les lettres ont la même largeur. */
  const under = (e: PointerEvent<HTMLTextAreaElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const row = Math.floor(((e.clientY - box.top) / box.height) * lines.length);
    const col = Math.floor(((e.clientX - box.left) / box.width) * wide);
    const at = lines.slice(0, row).reduce((sum, text) => sum + text.length + 1, 0) + col;
    return col <= (lines[row]?.length ?? 0) ? spots.findIndex(([from, to]) => at >= from && at < to) : -1;
  };
  const wide = Math.max(44, ...lines.map((text) => text.length + 2));
  const parts: (string | number)[] = [];
  let from = 0;
  spots.forEach(([start, end], i) => {
    parts.push(code.slice(from, start), i);
    from = end;
  });
  parts.push(code.slice(from));
  return (
    <div className="mt-5 w-fit max-w-full">
      <div className={`max-w-full overflow-x-auto border-2 border-(--ink) bg-[color-mix(in_srgb,var(--wall)_90%,transparent)] py-3 ps-3 text-[clamp(0.8125rem,1.4vw,1.375rem)] leading-[1.7] portrait:text-[clamp(0.8125rem,2.3vw,1.375rem)] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-(--ink) ${TOUCH.frame}`}>
        <div className="relative" style={{ width: `${wide}ch` }}>
          <pre aria-hidden="true" className="font-[inherit]">
            {parts.map((part, i) => (typeof part === "string" ? <span key={i}>{part}</span> : <b key={i} className="bg-(--ink) font-semibold text-(--wall) shadow-[0_0_0_0.12em_var(--ink)]">{code.slice(...(spots[part] ?? [0, 0]))}</b>))}
            {"\n"}
          </pre>
          {wrong && <i aria-hidden="true" className="pointer-events-none absolute -start-3 w-1.5 bg-(--red)" style={{ top: `${(wrong.line - 1) * 1.7}em`, height: "1.7em" }} />}
          <textarea
            ref={editor}
            value={code}
            aria-label="Programme de la forme, en GLSL"
            aria-describedby="shader-help"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            rows={lines.length}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              const way = { ArrowUp: 1, ArrowDown: -1 }[e.key];
              if (!e.altKey || !way) return;
              const caret = e.currentTarget.selectionStart;
              const index = spots.findIndex(([start, end]) => caret >= start && caret <= end);
              if (index < 0) return;
              e.preventDefault();
              edit(write(code, index, (numbers[index] ?? 0) + way * digits(index) * (e.shiftKey ? 50 : 5)));
              requestAnimationFrame(() => editor.current?.setSelectionRange(caret, caret));
            }}
            onPointerDown={(e) => {
              const index = under(e);
              grab.current = index < 0 ? null : { x: e.clientX, index, value: numbers[index] ?? 0, moved: false };
              if (index >= 0) e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const held = grab.current;
              if (!held) return setOver(under(e) >= 0);
              const far = e.clientX - held.x;
              if (!held.moved && Math.abs(far) < 3) return;
              held.moved = true;
              edit(write(code, held.index, held.value + far * digits(held.index)));
              const [start] = spots[held.index] ?? [0];
              e.currentTarget.setSelectionRange(start, start);
            }}
            onPointerUp={() => (grab.current = null)}
            onPointerCancel={() => (grab.current = null)}
            className={`absolute top-0 left-0 block size-full origin-top-left resize-none overflow-hidden bg-transparent p-0 font-[inherit] tracking-[inherit] whitespace-pre text-transparent caret-(--ink) outline-none touch-pan-y ${TOUCH.field} ${over ? "cursor-ew-resize" : ""}`}
          />
        </div>
      </div>
      <p id="shader-help" className="mt-2.5 w-0 min-w-full text-[1rem] leading-[1.45] tracking-[-0.02em]" aria-live="polite">
        {wrong ? `Ligne ${wrong.line}\u00a0: ${wrong.message}. L’image d’avant reste.` : <>Tirez sur un nombre, ou écrivez. <span className="pointer-coarse:hidden">Au clavier, Alt et les flèches règlent le nombre sous le curseur.</span></>}
      </p>
    </div>
  );
}
