"use client";

import "@fontsource-variable/martian-mono/wdth.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { between, clamp, isLying, ramp, useBeats } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--page": "#ffd23f", "--ink": "#1b1810", "--white": "#fdfcf7", "--blue": "#8ec5e8", "--coral": "#ff8e6e" } as CSSProperties;

type Pair = [number, number];
interface Sheet {
  name: string;
  paper: string;
  ink: string;
  /** How many letters fit on a line. */
  cols: number;
  rows: readonly string[];
  /** The call you go through: the window opens just below it, and has its width. */
  call: string;
  value: string;
}
const WRONG = "0.30000000000000004";
/** Five sheets, from the page to the bug. Each call opens a window onto the next. */
const SHEETS: readonly Sheet[] = [
  { name: "", paper: "#ffd23f", ink: "#1b1810", cols: 28, rows: ["", "", "", "        buy(coffee)"], call: "buy(coffee)", value: "" },
  { name: "buy", paper: "#fdfcf7", ink: "#1b1810", cols: 28, rows: ["export function buy(", "  ...cart: Item[]", ") {", "  const due = total(cart)", "  return { cart, due }", "}"], call: "total(cart)", value: WRONG },
  { name: "total", paper: "#8ec5e8", ink: "#1b1810", cols: 28, rows: ["export function total(", "  cart: Item[]", ") {", "  const sum = price(cart)", "  return sum - discount()", "}"], call: "price(cart)", value: WRONG },
  { name: "price", paper: "#ff8e6e", ink: "#1b1810", cols: 28, rows: ["function price(cart) {", "  let sum = 0", "  for (const { p } of cart)", "    sum = add(sum, p)", "  return sum", "}"], call: "add(sum, p)", value: WRONG },
  { name: "add", paper: "#1b1810", ink: "#ffd23f", cols: 22, rows: ["function add(a, b) {", "  // a = 0.1", "  // b = 0.2", "  return a + b", "}"], call: "", value: WRONG },
];
const LAST = SHEETS.length - 1;

/** The sheet measures 1.25 by 1.06. A letter and a line are fixed fractions of it: code is set like a poster. */
const WIDE = 1.25;
const HIGH = 1.06;
const LETTER = (WIDE - 0.14) / 28;
const ROW = 0.072;
const top = (row: number) => HIGH / 2 - 0.065 - row * ROW;
const WINDOWS = SHEETS.map(({ rows, call }) => {
  const row = call ? rows.findIndex((line) => line.includes(call)) : -1;
  if (row < 0) return { x: 0, y: 0, w: 0, h: 0 };
  const h = (11 * LETTER * HIGH) / WIDE / 2;
  return { x: -WIDE / 2 + 0.07 + ((rows[row] ?? "").indexOf(call) + 5.5) * LETTER, y: top(row + 2.5) - h, w: 5.5 * LETTER, h };
});

/** From one sheet to the next: 0.396 times the size, at 0.07 times the distance of the eye. The window then just frames the next sheet. */
const RATIO = 0.396;
const EYE = 2.42;
const GAP = 0.07 * EYE;
const scaleOf = (level: number) => RATIO ** (level - 1);
const depthOf = (level: number) => (GAP / (1 - RATIO)) * (scaleOf(level) - 1);
const CENTERS: Pair[] = [[0, 0]];
WINDOWS.slice(0, LAST).forEach(({ x, y }, k) => {
  const [cx, cy] = CENTERS[k] ?? [0, 0];
  CENTERS.push([cx + x * scaleOf(k), cy + y * scaleOf(k)]);
});

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform vec2 uRes, uMid, uShear;
uniform vec3 uCam, uSun;
uniform mat3 uEye;
uniform float uFocal, uSharp, uStand, uFloor, uBlur, uQuiet;
uniform vec4 uPos[5], uWin[5];
uniform vec3 uPaper[5], uInk[5];
uniform vec2 uHalf[5];
uniform sampler2DArray uText;
out vec4 color;
const vec3 CORE = vec3(1.0, 0.995, 0.975), SHADE = vec3(0.72, 0.745, 0.8);
const float RIM = 0.0042, THICK = 0.017;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

/* Enlarged text keeps sharp edges: sixteen smoothed points, then a threshold, instead of stretched squares. */
vec2 letters(vec3 uv, float spread, float grain) {
  vec2 full = vec2(textureSize(uText, 0).xy);
  if (grain * full.x > 0.9) return texture(uText, uv, log2(1.0 + spread * 0.6)).rg;
  vec2 st = uv.xy * full - 0.5, i = floor(st), f = st - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w3 = f * f * f / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / full, h1 = (i + 1.5 + w3 / g1) / full;
  vec2 c = g0.y * (g0.x * textureLod(uText, vec3(h0.x, h0.y, uv.z), 0.0).rg + g1.x * textureLod(uText, vec3(h1.x, h0.y, uv.z), 0.0).rg)
    + g1.y * (g0.x * textureLod(uText, vec3(h0.x, h1.y, uv.z), 0.0).rg + g1.x * textureLod(uText, vec3(h1.x, h1.y, uv.z), 0.0).rg);
  float w = clamp((0.8 + spread) * grain * full.x * 0.42, 0.06, 0.5);
  return smoothstep(0.5 - w, 0.5 + w, c);
}

/* The distance to the edge of a sheet with a hole: negative inside the paper. */
float sheet(int k, vec2 p, float cut) {
  float d = box(p, uHalf[k], 0.014);
  return uWin[k].z > 0.0 ? max(d, -box(p - uWin[k].xy, uWin[k].zw + cut, 0.01 + cut)) : d;
}

/* The daylight that reaches p: it must pass beside each sheet, or through its window. The shadow softens with distance. */
float day(vec3 p, int from) {
  float seen = 1.0;
  for (int j = 0; j < 5; j++) {
    if (j >= from) break;
    float t = (uPos[j].z - p.z) / uSun.z;
    if (t < 1e-5) continue;
    vec2 q = (p.xy + uSun.xy * t - uPos[j].xy) / uPos[j].w;
    float soft = 0.004 + 0.11 * t / uPos[j].w;
    float open = smoothstep(-soft, soft, sheet(j, q, 0.0));
    seen *= j == 0 ? mix(open, 1.0, uStand) : open;
  }
  return seen;
}

void main() {
  vec2 at = gl_FragCoord.xy;
  vec3 ray = uEye * vec3((at - uMid) / uFocal - uShear, -1.0);
  vec3 sum = vec3(0);
  float left = 1.0, ground = ray.y < -1e-4 ? (uFloor - uCam.y) / ray.y : 1e6;
  vec2 lean = normalize(uSun.xy);
  for (int k = 0; k < 5; k++) {
    vec4 s = uPos[k];
    float t = (s.z - uCam.z) / ray.z;
    vec2 p = (uCam.xy + ray.xy * t - s.xy) / s.w;
    vec2 uv = p / vec2(1.25, 1.06) + 0.5;
    float blur = 0.75 + uBlur * (1.0 - uStand) * abs(uSharp / max(t, 1e-4) - 1.0);
    float px = t / uFocal / s.w;
    vec2 ink = letters(vec3(uv.x, 1.0 - uv.y, float(k)), max(blur - 1.5, 0.0), abs(px) / 1.25);
    if (t < 1e-3 || t > ground || left < 0.004) continue;
    float d = sheet(k, p, 0.0), soft = px * blur, face = 1.0 - smoothstep(-soft, soft, d);

    /* The edge: the back face sticks out from the front one when you look at an angle. */
    float t2 = (s.z - THICK * s.w - uCam.z) / ray.z;
    vec2 p2 = (uCam.xy + ray.xy * t2 - s.xy) / s.w;
    float wall = (1.0 - smoothstep(-soft, soft, sheet(k, p2, 0.0))) * (1.0 - face);
    if (face + wall < 0.003) continue;

    vec3 spot = vec3(p * s.w + s.xy, s.z);
    float sun = day(spot, k);
    vec3 tone = uPaper[k];
    int next = min(k + 1, 4);
    ink *= step(abs(uv.x - 0.5), 0.5) * step(abs(uv.y - 0.5), 0.5);
    /* On a phone, the paper stays white under the text of the page. */
    if (t < uSharp * 0.97) ink *= smoothstep(uQuiet - 2.0, uQuiet, at.y);
    tone = mix(mix(tone, uPaper[next], ink.g), mix(uInk[k], uInk[next], ink.g), ink.r);
    tone *= 0.985 + 0.03 * noise(p * 420.0) * smoothstep(0.004, 0.0015, px);

    /* Around a window, the card is cut at an angle: you can see its white core. */
    vec2 q = p - uWin[k].xy, over = abs(q) - uWin[k].zw;
    vec2 side = over.x > over.y ? vec2(-sign(q.x), 0) : vec2(0, -sign(q.y));
    float rim = uWin[k].z > 0.0 ? smoothstep(-soft, soft, sheet(k, p, RIM)) : 0.0;
    vec3 edge = CORE * (0.86 + 0.14 * dot(side, lean));
    tone = mix(tone, edge, rim);
    vec3 lit = tone * mix(SHADE, vec3(1), sun);

    /* Under the edge of a window, the sky is hidden too. */
    if (k > 0) {
      vec2 up = (spot.xy - uPos[k - 1].xy) / uPos[k - 1].w - uWin[k - 1].xy;
      float in_ = -box(up, uWin[k - 1].zw, 0.01);
      lit *= mix(0.9 + 0.1 * smoothstep(-0.01, 0.035, in_), 1.0, uStand);
    }
    vec2 out_ = abs(p) - uHalf[k];
    vec2 turn = d < 0.0 || max(out_.x, out_.y) < 0.0 ? side : out_.x > out_.y ? vec2(sign(p.x), 0) : vec2(0, sign(p.y));
    vec3 flank = mix(CORE, uPaper[k], 0.25) * (0.8 + 0.2 * dot(turn, lean)) * mix(SHADE, vec3(1), sun);
    vec3 mixed = (lit * face + flank * wall) / (face + wall);
    float cover = min(face + wall, 1.0);
    sum += left * cover * mixed;
    left *= 1.0 - cover;
  }

  /* The ground has the color of the page: you only see it through the shadows and the windows of light. */
  vec3 floor_ = uPaper[0];
  if (uStand > 0.0 && left > 0.004 && ground < 60.0) {
    vec3 spot = uCam + ray * ground;
    float near = 1.0;
    for (int j = 1; j < 5; j++) {
      vec2 q = vec2(abs(spot.x - uPos[j].x) - uHalf[j].x * uPos[j].w, spot.z - uPos[j].z);
      near *= 1.0 - 0.34 * exp(-length(max(q, vec2(0, -1e3)) * vec2(1, 1)) * 16.0);
    }
    floor_ *= mix(vec3(1), mix(SHADE, vec3(1), day(spot, 5)) * near, uStand * smoothstep(9.0, 4.0, length(spot.xz - uPos[2].xz)));
  }
  color = vec4(sum + left * floor_, 1.0);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const FACE = "\"Martian Mono Variable\", ui-monospace, monospace";
const QUIET = /^(export|function|return|const|let|for|of)$/;

/** The code of a sheet: ink in the red channel, highlighter in the green one. */
function write(pen: CanvasRenderingContext2D, { name, cols, rows, call }: Sheet, value: string) {
  const { width, height } = pen.canvas;
  const unit = width / WIDE;
  const letter = (LETTER * 28) / cols;
  const grow = 28 / cols;
  pen.globalCompositeOperation = "source-over";
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, width, height);
  pen.globalCompositeOperation = "lighter";
  pen.textBaseline = "alphabetic";
  pen.font = `500 100px ${FACE}`;
  const size = (letter * unit * 100) / pen.measureText("0").width;
  const put = (text: string, col: number, row: number, weight: number) => {
    pen.font = `${weight} ${size}px ${FACE}`;
    pen.fillStyle = "#f00";
    pen.fillText(text, (0.07 + col * letter) * unit, (HIGH / 2 - top(row) + ROW * 0.72 * grow) * unit);
  };
  if (name) put(`${name}.ts`, 0, 0, 800);
  let row = 1.5;
  for (const line of rows) {
    const from = call ? line.indexOf(call) : -1;
    if (from >= 0) {
      pen.fillStyle = "#0f0";
      pen.fillRect((0.07 + (from - 0.25) * letter) * unit, (HIGH / 2 - top(row) + ROW * 0.06) * unit, (call.length + 0.5) * letter * unit, ROW * 0.92 * unit);
      put(call, from, row, 800);
    }
    const rest = from >= 0 ? line.slice(0, from) : line;
    for (const word of rest.matchAll(/[\w.]+|[^\w\s.]+/g)) put(word[0], word.index, row, QUIET.test(word[0]) ? 300 : word[0] === name ? 800 : 500);
    row += from >= 0 ? 6.15 : grow;
  }
  if (!value) return;
  const [col, end] = [cols - value.length, name === "add" ? 11.4 : row - 1];
  put(value, col, end, 800);
  if (value !== WRONG) return;
  // The wavy line every editor puts under an error.
  pen.strokeStyle = "#f00";
  pen.lineWidth = 0.005 * unit;
  pen.beginPath();
  for (let i = 0; i <= value.length * 8; i++) pen.lineTo((0.07 + (col + i / 8) * letter) * unit, (HIGH / 2 - top(end) + ROW * 0.98 * grow + 0.006 * Math.sin((i * Math.PI) / 4)) * unit);
  pen.stroke();
}

interface Board {
  gl: WebGL2RenderingContext;
  pen: CanvasRenderingContext2D;
  done: string[];
}

const BUTTON = "inline-flex min-h-12 items-center rounded-[3px] px-4 text-[1rem] font-semibold tracking-[-0.03em] font-stretch-[88%] sm:px-5 max-lg:landscape:px-2.5 max-lg:landscape:text-[0.9375rem] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const DARK = `${BUTTON} bg-(--ink) text-(--white) hover:bg-(--white) hover:text-(--ink)`;
const PLAIN = `${BUTTON} border-2 border-(--ink) hover:bg-(--ink) hover:text-(--white)`;
const TITLE = "text-[clamp(1.5rem,min(7.2vw,4.4svh),2rem)] max-lg:landscape:text-[min(3.1vw,1.5rem)] leading-[1.1] font-bold tracking-[-0.05em] font-stretch-[88%] lg:text-[clamp(1.625rem,2.7vw,2.75rem)]";
const TEXT = "mt-[clamp(0.625rem,2svh,1.25rem)] max-w-[30rem] text-[clamp(1rem,2.1svh,1.125rem)] leading-[1.5] tracking-[-0.02em] font-stretch-[75%] lg:max-w-[25rem]";
const PLACE = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-[clamp(1.25rem,4svh,2.5rem)] sm:px-10 max-lg:landscape:w-[50vw] max-lg:landscape:justify-center max-lg:landscape:pe-0 max-lg:landscape:pb-0 lg:w-[34.5vw] lg:justify-center lg:px-0 lg:pb-0 lg:pl-[4.5vw]";

/** The page of a code editor where you step into a call the way you climb through a window. */
export function SpatialIde() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const board = useRef<Board | null>(null);
  const rooms = useRef<number[]>([]);
  const motion = useRef({ mended: 0, lift: SHEETS.map(() => 0) });
  const [inked, setInked] = useState(false);
  const [mended, setMended] = useState(false);
  const [picked, setPicked] = useState(-1);
  const { read } = useBeats(root);

  useEffect(() => {
    let live = true;
    void Promise.all([300, 500, 800].map((weight) => document.fonts.load(`${weight} 40px "Martian Mono Variable"`))).catch(() => []).then(() => live && setInked(true));
    return () => {
      live = false;
    };
  }, []);

  // On a narrow screen, the sheet takes the room each text leaves for it, above it.
  useEffect(() => {
    const beats = [...(root.current?.querySelectorAll<HTMLElement>("[data-room]") ?? [])];
    const watch = new ResizeObserver(() => {
      rooms.current = beats.map((el, i) => (i === 0 ? el.offsetTop + el.offsetHeight : el.offsetTop));
    });
    for (const el of [root.current, ...beats.flatMap((beat) => [...(beat.parentElement?.children ?? [])])]) if (el) watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const setup = (gl: WebGL2RenderingContext) => {
    const pen = document.createElement("canvas").getContext("2d");
    if (!pen) return;
    const width = gl.drawingBufferWidth > 1100 ? 1600 : 1024;
    pen.canvas.width = width;
    pen.canvas.height = Math.round((width * HIGH) / WIDE);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(width)), gl.RG8, pen.canvas.width, pen.canvas.height, SHEETS.length);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE);
    const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharper) gl.texParameteri(gl.TEXTURE_2D_ARRAY, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    board.current = { gl, pen, done: [] };
    return () => {
      board.current = null;
      gl.deleteTexture(texture);
    };
  };

  const draw = ({ gl, uniform, width, height, dpr, time, delta, at, pointer, still }: Take) => {
    const now = motion.current;
    const [w, h] = [width / dpr, height / dpr];
    const lying = isLying(w, h);
    const tall = w < 1024 && !lying;

    // The fix climbs from one call to the next, one sheet every 0.14 seconds.
    now.mended = still ? (mended ? 9 : 0) : clamp(now.mended + (mended ? delta * 7 : -delta * 14), 0, 9);
    const sheets = board.current;
    if (sheets && inked) {
      let fresh = false;
      SHEETS.forEach((sheet, k) => {
        const right = now.mended > LAST - k + 0.5;
        const value = sheet.value && right ? "0.3" : sheet.value;
        if (sheets.done[k] === value) return;
        const rows = k === LAST && right ? sheet.rows.map((row) => row.replace("a + b", "round(a + b)")) : sheet.rows;
        write(sheets.pen, { ...sheet, rows }, value);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, sheets.pen.canvas.width, sheets.pen.canvas.height, 1, gl.RG, gl.UNSIGNED_BYTE, sheets.pen.canvas);
        sheets.done[k] = value;
        fresh = true;
      });
      if (fresh) gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    }

    // You go down one sheet per section, then come out in one go, and the stack stands up.
    const down = between([tall ? 1 : 0.8, 1, 2, 3, 4, 4, 4], at);
    const level = down + (0.7 - down) * ramp(4.1, 4.66, at);
    const stand = ramp(4.6, 4.95, at);
    const close = ramp(5.15, 5.9, at);
    const size = scaleOf(level);
    const k = clamp(Math.floor(level), 0, LAST - 1);
    const [a, b]: [Pair, Pair] = [CENTERS[k] ?? [0, 0], CENTERS[k + 1] ?? [0, 0]];
    const mix = (size - scaleOf(k + 1)) / (scaleOf(k) - scaleOf(k + 1));

    // Where the sheet being read sits, and its width on the screen.
    const room = (i: number) => rooms.current[i] ?? h / 2;
    const fit = (i: number) => Math.min(w * 0.92, (room(i) - 22) / 1.075, 620);
    // The call is written above its window: both fit in together.
    const seat = (i: number) => 8 + fit(i) * 0.62 + Math.max(0, room(i) - 22 - fit(i) * 1.075) / 2;
    const under = h - room(0);
    const first = Math.min(w * 0.92, (under - 24) / 1.09, 620);
    const wide = tall ? between([first, fit(1), fit(2), fit(3), fit(4), Math.min(w * 0.92, room(5) * 1.1, 620), Math.min(w * 0.92, 620)], at) : Math.min(w * 0.5, h * 0.8);
    const x = w * (tall ? 0.5 : between(lying ? [0.76, 0.76, 0.76, 0.76, 0.76, 0.75, 0.76] : [0.7, 0.665, 0.665, 0.665, 0.665, 0.67, 0.69], at));
    const y = tall ? between([room(0) + under / 2 + first * 0.09, ...[1, 2, 3, 4].map(seat), room(5) * 0.53, room(6) * 0.55], at) : h * between([lying ? 0.58 : 0.53, 0.53, 0.53, 0.53, 0.53, 0.54, 0.52], at);
    const focal = (EYE * wide) / WIDE;

    const yaw = (-0.74 + 0.2 * close) * stand + pointer.x * 0.1 * stand;
    const pitch = (0.36 + 0.22 * close) * stand + pointer.y * 0.05 * stand;
    const span = (tall ? 5.7 : 5.1) * (1 - 0.22 * close);
    const reach = EYE * size * (span / (EYE * size)) ** stand;
    const goal = [(b[0] + (a[0] - b[0]) * mix) * (1 - stand), (b[1] + (a[1] - b[1]) * mix) * (1 - stand) - 0.06 * stand, depthOf(level) * (1 - stand) - (1.35 - 1.1 * close) * stand] as const;
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const slip = [pointer.x * 0.1 * (1 - stand), pointer.y * 0.08 * (1 - stand)] as const;
    gl.uniform3f(uniform("uCam"), goal[0] + sy * cp * reach + slip[0] * reach, goal[1] + sp * reach + slip[1] * reach, goal[2] + cy * cp * reach);
    gl.uniform2f(uniform("uShear"), slip[0], slip[1]);
    gl.uniformMatrix3fv(uniform("uEye"), false, [cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp]);
    gl.uniform2f(uniform("uMid"), x * dpr, height - y * dpr);
    gl.uniform1f(uniform("uFocal"), focal * dpr);
    gl.uniform1f(uniform("uSharp"), reach);
    gl.uniform1f(uniform("uStand"), stand);
    gl.uniform1f(uniform("uFloor"), -HIGH / 2 - 0.02 - (1 - stand) * 6);
    gl.uniform1f(uniform("uBlur"), (dpr * wide) / 60);
    gl.uniform1f(uniform("uQuiet"), tall && stand === 0 ? height - (y + wide * 0.455) * dpr : -1e4);
    gl.uniform1i(uniform("uText"), 0);

    // Day breaks on opening: the shadows start long and settle.
    const dawn = 1 + 2.6 * (1 - ramp(0.1, 1.9, time));
    const sun = [between([-0.2, -0.2, -0.2, -0.2, -0.2, 0.95, 0.8], at) * dawn, 0.23 + 0.82 * stand + 0.2 * close, 1 - 0.5 * stand] as const;
    gl.uniform3f(uniform("uSun"), ...sun);

    let moving = now.mended > 0 && now.mended < 9;
    SHEETS.forEach((sheet, i) => {
      const lift = picked === i ? 1 : 0;
      const eased = still ? lift : (now.lift[i] ?? 0) + (lift - (now.lift[i] ?? 0)) * (1 - Math.exp(-delta * 9));
      if (Math.abs(eased - lift) > 0.002) moving = true;
      now.lift[i] = eased;
      const [cx, cyy] = CENTERS[i] ?? [0, 0];
      const small = scaleOf(i);
      const row = -(i - 1) * (0.9 - 0.8 * close);
      const pin = i === 0 ? stand * 9 : 0;
      gl.uniform4f(uniform(`uPos[${i}]`), cx * (1 - stand), cyy * (1 - stand) + eased * 0.4 * stand, depthOf(i) * (1 - stand) + row * stand + pin, i === 0 ? small : small * (1 / small) ** stand);
      const cut = WINDOWS[i] ?? { x: 0, y: 0, w: 0, h: 0 };
      // A window you went through moves aside: its edge does not come back to cast a shadow under the text.
      const wider = 1 + 1.6 * ramp(i + 1.15, i + 1.95, level) * (1 - stand);
      gl.uniform4f(uniform(`uWin[${i}]`), cut.x, cut.y, cut.w * wider, cut.h * wider);
      gl.uniform2f(uniform(`uHalf[${i}]`), i === 0 ? 40 : (WIDE / 2) * (1.45 - 0.45 * stand), i === 0 ? 40 : (HIGH / 2) * (1.45 - 0.45 * stand));
      const [r = 0, g = 0, bl = 0] = rgb(sheet.paper);
      gl.uniform3f(uniform(`uPaper[${i}]`), r, g, bl);
      const [r2 = 0, g2 = 0, b2 = 0] = rgb(sheet.ink);
      gl.uniform3f(uniform(`uInk[${i}]`), r2, g2, b2);
    });
    return moving || time < 2;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, setup, read, draw });

  const go = (beat: number) => {
    const section = root.current?.querySelectorAll("[data-beat]")[beat];
    section?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const steps = (beat: number, into: string) => (
    <p className="mt-[clamp(0.875rem,2.6svh,1.75rem)] flex flex-wrap gap-2.5 max-lg:landscape:gap-1.5">
      <button type="button" onClick={() => go(beat + 1)} className={DARK}>Step into {into}</button>
      {beat > 1 && <button type="button" onClick={() => go(beat - 1)} className={PLAIN}>Step out</button>}
    </p>
  );
  return (
    <div ref={root} style={PALETTE} className="relative bg-(--page) font-[Martian_Mono_Variable,Martian_Mono,ui-monospace,monospace] text-(--ink) text-balance antialiased selection:bg-(--ink) selection:text-(--page)">
      {/* The stage stops with the last section: the footer does not push the text up over it. */}
      <div>
        <div aria-hidden="true" className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-500 ${status === "ready" && inked ? "" : "opacity-0"}`} />
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-5 sm:px-10 lg:px-[4.5vw]">
            <a href="#abyme" className="text-[1.25rem] font-extrabold tracking-[-0.06em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">Abyme</a>
            <a href="#download" className={PLAIN}>Download</a>
          </header>
          <section id="abyme" data-beat className="flex min-h-svh flex-col px-5 pt-28 pb-24 sm:px-10 lg:justify-center lg:px-[4.5vw] lg:py-0">
            <h1 className="text-[11.6vw] leading-[0.98] font-extrabold tracking-[-0.075em] sm:text-[clamp(3rem,6.5vw,7rem)]">Step<br />into the<br />function</h1>
            <p data-room className={`${TEXT} max-lg:landscape:max-w-[42vw]`}>Abyme is an editor where every call is a window. Go through it: the code it calls is behind.</p>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>This coffee costs <span className="block whitespace-nowrap font-stretch-[75%]">{mended ? "€0.30" : "€0.30000000000000004"}</span></h2>
              <p className={TEXT}>{mended ? "The total is right. Follow the path of the fix again, from call to call." : "No line in this file writes that number. It comes from a call, and the call is open before your eyes."}</p>
              {steps(1, "total")}
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>Where you came from stays around you</h2>
              <p className={TEXT}>The previous sheet does not close. It frames the one you are reading, with the call written above it.</p>
              {steps(2, "price")}
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>Each function shows what it returns</h2>
              <p className={TEXT}>The value is written at the end of the last line. Here, the sum of two prices is already wrong.</p>
              {steps(3, "add")}
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>The error fits on one line</h2>
              <p className={TEXT}>In base two, 0.1 and 0.2 do not come out even. Neither does their sum.</p>
              <p className="mt-[clamp(0.875rem,2.6svh,1.75rem)] flex flex-wrap gap-2.5">
                <button type="button" aria-pressed={mended} onClick={() => setMended(!mended)} className={DARK}>{mended ? "Put the error back" : "Round to the cent"}</button>
                <button type="button" onClick={() => go(5)} className={PLAIN}>Climb back up</button>
              </p>
            </div>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 data-room className={TITLE}>The whole stack, standing</h2>
              <p className={TEXT}>{mended ? "One line changed, and all four functions return 0.3." : "Four functions return the same error. Only one makes it."} Touch one to pull it out of line.</p>
              <ul className="mt-[clamp(0.75rem,2.4svh,1.5rem)] max-w-[30rem] border-t-2 border-(--ink) lg:max-w-none">
                {SHEETS.slice(1).map(({ name, value }, i) => (
                  <li key={name}>
                    <button type="button" aria-pressed={picked === i + 1} onClick={() => setPicked(picked === i + 1 ? -1 : i + 1)} className="flex min-h-11 w-full items-center justify-between gap-3 border-b-2 border-(--ink) px-2 text-[0.9375rem] font-semibold tracking-[-0.03em] transition-colors duration-150 font-stretch-[75%] hover:bg-(--white) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink) aria-pressed:bg-(--ink) aria-pressed:text-(--page)">
                      <span>{name}</span>
                      <span>{mended ? "0.3" : value}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section id="download" data-beat className={`${PLACE} relative! min-h-svh`}>
            <h2 data-room className={`${TITLE} lg:text-[clamp(2.25rem,3.9vw,4rem)]! lg:leading-[1.02]`}>Open your project</h2>
            <p className={TEXT}>Abyme reads your repository as it is, in TypeScript, Python, Go or Rust. Nothing to set up, nothing to upload.</p>
            <p className="mt-6 flex flex-wrap gap-2.5">
              <a href="mailto:bonjour@abyme.example" className={DARK}>Download Abyme</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t-2 border-(--ink) bg-(--page) px-5 py-8 text-[0.9375rem] leading-normal tracking-[-0.02em] font-stretch-[75%] sm:px-10 lg:px-[4.5vw]">Demonstration page. The editor and the coffee are invented. The error is not: type 0.1 + 0.2 in the console of your browser.</footer>
    </div>
  );
}
