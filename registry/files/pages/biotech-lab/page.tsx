"use client";

import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { between, clamp, isLying, ramp, stepBack, useBeats, useFreeBands } from "@/lib/sillage/pages/beats";
import { useFilm, type Take } from "@/lib/sillage/pages/film";

const PALETTE = { "--glass": "#faf7fa", "--ink": "#2b1236", "--stain": "#5a3aa0", "--eosin": "#c22766", "--line": "#dccfe0" } as CSSProperties;

/** La coupe de tissu, dessinée en microns : le même calcul sert de deux millimètres à trente microns. Puis la double hélice, en nanomètres. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uAim, uPointer;
uniform vec3 uEye;
uniform float uTime, uField, uTurn, uFocus, uDeep, uSplit, uHelix, uFound, uDpr, uSpin;
uniform vec4 uAxis;
uniform float uSill;
out vec4 color;

const vec3 GLASS = vec3(0.98, 0.969, 0.98);
/* La cellule qui se divise. Autour d'elle, le tissu ne se déforme pas : on sait donc toujours où elle est. */
const vec2 SPOT = vec2(33.6, 15.6);

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fill(float d, float soft) { return 1.0 - smoothstep(-soft, soft, d); }
float oval(vec2 q, vec2 r) { return (length(q / r) - 1.0) * min(r.x, r.y); }
/* Un noyau : une membrane, des amas de chromatine, un ou deux nucléoles. De loin, il n'en reste que la teinte. */
float nucleus(vec2 q, vec2 r, float seed, float soft, float px) {
  float d = oval(q, r), near = 1.0 - smoothstep(0.12, 0.5, max(px, soft));
  float clumps = noise(q * 1.5 + seed * 91.0) * 0.65 + noise(q * 3.6 + seed * 37.0) * 0.35;
  float inner = mix(0.78, 0.42 + 0.62 * clumps, near);
  inner += near * 0.42 * fill(abs(d + 0.28) - 0.16, 0.16);
  inner += near * 0.55 * fill(length(q - (hash2(vec2(seed, 4.0)) - 0.5) * r) - 0.62, 0.2);
  return fill(d, soft) * inner;
}
/* Ce que chaque colorant laisse dans le tissu : x pour l'hématoxyline, violette, qui marque les noyaux ; y pour l'éosine, rose, qui marque le reste. */
vec2 tissue(vec2 p, float px) {
  float soft = max(px * 0.75, 0.09), haze = uDeep * abs(uFocus) * 0.35;
  vec2 raw = p;
  float calm = smoothstep(22.0, 120.0, length(p - SPOT));
  p += (vec2(noise(p / 74.0), noise(p / 74.0 + 31.0)) - 0.5) * 38.0 * calm;

  const float G = 116.0;
  vec2 cell = vec2(p.x / G, p.y / (G * 0.9)), base = floor(cell + 0.5), mid = vec2(0), id = vec2(0);
  float g = 1e5, R = 46.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 at = base + vec2(x, y);
    bool ours = at == vec2(0);
    vec2 c = ours ? vec2(0) : (at + vec2(mod(at.y, 2.0) * 0.5, 0) + (hash2(at) - 0.5) * 0.26) * vec2(G, G * 0.9);
    float roll = hash(at + 9.0), r = ours ? 46.0 : G * (0.36 + 0.075 * roll);
    vec2 q = p - c;
    float a = atan(q.y, q.x);
    float d = length(q) - r * (ours ? 1.0 : 1.0 + 0.055 * sin(3.0 * a + roll * 20.0) + 0.03 * sin(5.0 * a + roll * 47.0));
    if (d < g) { g = d; mid = c; id = at; R = length(q) - d; }
  }
  vec2 dye = vec2(0);
  float swarm = smoothstep(0.62, 0.8, noise(raw / 260.0 + 4.0));

  /* Entre les glandes : des fibres roses, quelques noyaux allongés, d'autres ronds et serrés. */
  float outside = smoothstep(-0.6 - soft, 0.6 + soft, g);
  if (outside > 0.0) {
    float grain = 1.0 - smoothstep(0.6, 3.0, px);
    float lie = noise(p / 34.0) * 5.0;
    vec2 q = turn(lie) * p;
    float fibre = noise(vec2(q.x / 9.0, q.y / 1.5)) * 0.6 + noise(vec2(q.x / 4.0, q.y / 0.55)) * 0.4 * grain + 0.2 * (1.0 - grain);
    float gap = smoothstep(0.5, 0.72, noise(p / 13.0 + 50.0)) * smoothstep(1.0, 5.0, g) * (1.0 - swarm);
    dye += outside * vec2(0.05, (0.34 + 0.75 * fibre) * (1.0 - 0.75 * gap));
    vec2 step2 = p / mix(12.5, 7.4, swarm), at0 = floor(step2);
    float size = mix(12.5, 7.4, swarm), dark = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 at = at0 + vec2(x, y);
      float roll = hash(at + 17.0);
      if (roll < mix(0.42, 0.06, swarm)) continue;
      vec2 c = (at + 0.5 + (hash2(at + 3.0) - 0.5) * 0.7) * size, n = turn(roll * 40.0) * (p - c);
      vec2 r = roll > 0.72 || swarm > 0.5 ? vec2(2.5 + roll * 0.5) : vec2(5.2, 1.35);
      float z = (hash(at + 41.0) - 0.5) * 5.0;
      dark = max(dark, nucleus(n, r, roll, soft + haze + uDeep * abs(uFocus - z) * 0.42, px));
    }
    dye.x += outside * dark * 0.95;
  }

  /* La paroi d'une glande : des cellules en rayons, leur noyau vers l'extérieur, leur goutte de mucus vers le centre. */
  const float WALL = 25.0;
  float wall = (1.0 - outside) * smoothstep(-WALL - 0.7 - soft, -WALL + 0.7 + soft, g);
  if (wall > 0.0) {
    vec2 q = p - mid;
    float count = floor(6.2831853 * (R - 9.0) / 7.3), f = (atan(q.y, q.x) / 6.2831853 + 0.5) * count, k = mod(floor(f), count);
    float roll = hash(id * 7.0 + k), a = ((k + 0.5) / count - 0.5) * 6.2831853, z = (hash(id + k * 3.1) - 0.5) * 5.0;
    vec2 out1 = vec2(cos(a), sin(a)), across = vec2(-out1.y, out1.x);
    float blur = soft + haze + uDeep * abs(uFocus - z) * 0.42;
    vec2 n = q - out1 * (R - 7.6 - 2.6 * roll);
    float goblet = roll > 0.5 ? fill(oval(vec2(dot(q, across), dot(q, out1) - (R - 17.0)), vec2(2.75, 5.0)), 0.35 + blur) : 0.0;
    float close = 1.0 - smoothstep(0.25, 0.9, px);
    vec2 body = vec2(0.13 + 0.07 * noise(p * 0.7), 0.42 + 0.22 * noise(p * vec2(1.1) + 5.0) * close);
    body = mix(body, vec2(0.05, 0.05 + 0.1 * noise(p * 0.9)), goblet * 0.94);
    float border = (0.5 - abs(fract(f) - 0.5)) * 6.2831853 * length(q) / count;
    body.y += 0.34 * fill(border - 0.12, 0.2 + blur) * close;
    body.y += 0.5 * fill(abs(g + WALL - 0.9) - 0.5, 0.5 + soft);
    dye += wall * body;
    dye.x += wall * nucleus(vec2(dot(n, across), dot(n, out1)), vec2(2.35, 4.2) * (0.88 + 0.26 * roll), roll, blur, px);
  }
  dye.y += 0.55 * fill(abs(g - 0.4) - 0.5, 0.5 + soft);
  dye += (1.0 - outside) * (1.0 - smoothstep(-WALL - 1.0, -WALL + 1.0, g)) * vec2(0.015, 0.05 + 0.1 * smoothstep(0.45, 0.8, noise(p / 9.0)));

  /* Celle que l'on cherche. Ses chromosomes sont alignés, puis tirés vers deux pôles. */
  vec2 m = turn(-0.4345) * (raw - SPOT);
  m = vec2(m.y, m.x);
  float apart = uSplit * 3.7, pinch = 2.4 - 1.5 * uSplit;
  float d1 = length(m - vec2(apart, 0)), d2 = length(m + vec2(apart, 0)), h = clamp(0.5 + 0.5 * (d2 - d1) / pinch, 0.0, 1.0);
  float round1 = mix(d2, d1, h) - pinch * h * (1.0 - h) - (6.3 - 1.1 * uSplit);
  if (round1 < 1.5) {
    float blur = soft + haze + uDeep * abs(uFocus - 1.1) * 0.42;
    vec2 own = vec2(0.05, 0.27 + 0.16 * noise(m * 1.3));
    float reach = length(vec2(abs(m.x) - 5.4 - apart * 0.4, m.y)), ray = atan(m.y, 5.6 + apart * 0.4 - abs(m.x));
    own.y += 0.16 * smoothstep(0.35, 0.9, sin(ray * 34.0)) * smoothstep(6.0, 4.0, reach) * smoothstep(0.5, 1.6, reach) * (1.0 - smoothstep(0.04, 0.16, px));
    own.y += 0.6 * fill(abs(round1 + 0.18) - 0.14, 0.14 + blur);
    float rods = 1e5;
    for (float i = 0.0; i < 11.0; i++) for (float s = -1.0; s <= 1.0; s += 2.0) {
      vec2 r = hash2(vec2(i, s + 5.0)) - 0.5;
      vec2 c = vec2(s * (0.38 + apart * 1.02) + r.x * 0.7, (i - 5.0) * 0.82 * (1.0 - 0.16 * uSplit) + r.y * 0.4);
      vec2 dir = normalize(vec2(-s * (0.35 + uSplit * 1.5), r.y * 1.6 + (i - 5.0) * 0.12));
      vec2 w = m - c;
      float t = clamp(dot(w, dir), -0.35, 1.05);
      rods = min(rods, length(w - dir * t) - 0.36 - 0.1 * r.x);
    }
    rods += (noise(m * 5.0) - 0.5) * 0.22;
    own.x += fill(rods, blur) * (1.02 + 0.2 * noise(m * 4.0));
    dye = mix(dye, own, fill(round1, 0.15 + blur));
  }

  /* Le bord de la coupe. Au-delà, il n'y a plus que la lame de verre. */
  float edge = raw.y + 700.0 + 130.0 * noise(vec2(raw.x / 190.0, 2.0)) + 26.0 * noise(raw / 36.0);
  float torn = smoothstep(-2.0, 3.0, edge) * (1.0 - smoothstep(0.76, 0.79, noise(raw / 310.0 + 20.0) + 0.05 * noise(raw / 30.0)) * calm);
  return dye * torn;
}
/* La loi de Beer et Lambert, avec les teintes relevées par Ruifrok et Johnston : chaque colorant retient sa part de lumière. */
vec3 light(vec2 dye) { return GLASS * exp(-2.303 * (dye.x * 0.84 * vec3(0.65, 0.704, 0.286) + dye.y * 0.36 * vec3(0.092, 0.954, 0.283))); }

/* L'ADN, en nanomètres : dix lettres et demie par tour, deux sillons inégaux. x : distance ; y : 0 pour un brin, 1 ou 2 pour les deux moitiés d'une paire ; z : rang de la paire. */
vec3 helix(vec3 p) {
  float rank = floor(p.x / 0.334);
  vec2 q = turn(uSpin - p.x * 1.7946) * p.yz;
  vec2 a = vec2(1.0, 0.0), b = vec2(cos(2.45), sin(2.45));
  float bead = 0.03 * cos(p.x * 18.812);
  float d = min(length(q - a), length(q - b)) - 0.185 - bead;
  vec2 w = q - a, e = b - a;
  float t = clamp(dot(w, e) / dot(e, e), 0.0, 1.0), x = (fract(p.x / 0.334) - 0.5) * 0.334;
  float bar = max(length(vec2(length(w - e * t), x * 1.4)) - 0.105, 0.012 - abs(t - 0.52) * 1.45);
  return bar < d ? vec3(bar, t < 0.52 ? 1.0 : 2.0, rank) : vec3(d, 0.0, rank);
}
vec4 model(vec2 at) {
  vec2 s = (at - uAxis.xy * uRes) / min(uRes.x, uRes.y);
  s = turn(uAxis.w) * s;
  vec3 o = vec3(0.0, 0.0, 12.0), d = normalize(vec3(s * uAxis.z, -1.0));
  float A = dot(d.yz, d.yz), B = dot(o.yz, d.yz), C = dot(o.yz, o.yz) - 1.75, D = B * B - A * C;
  if (D < 0.0) return vec4(0);
  D = sqrt(D);
  float t = (-B - D) / A, end = (-B + D) / A, near = 1.0, px = uAxis.z / min(uRes.x, uRes.y) * 12.0, cover = 0.0;
  vec3 hit = vec3(0);
  for (int i = 0; i < 90; i++) {
    hit = helix(o + d * t);
    near = min(near, hit.x);
    if (hit.x < 0.004) { cover = 1.0; break; }
    t += hit.x * 0.62;
    if (t > end) break;
  }
  if (cover < 0.5) return vec4(vec3(0.5, 0.3, 0.6), (1.0 - smoothstep(0.0, px, near)) * 0.6);
  vec3 p = o + d * t;
  vec2 e = vec2(0.006, 0);
  vec3 n = normalize(vec3(helix(p + e.xyy).x, helix(p + e.yxy).x, helix(p + e.yyx).x) - hit.x);
  float roll = hash(vec2(hit.z, 3.0)), changed = hit.z == 0.0 ? 1.0 : 0.0;
  vec3 pair = roll > 0.5 ? (hit.y < 1.5 ? vec3(0.94, 0.55, 0.72) : vec3(0.72, 0.62, 0.9)) : (hit.y < 1.5 ? vec3(0.78, 0.72, 0.93) : vec3(0.96, 0.72, 0.82));
  vec3 base = hit.y < 0.5 ? vec3(0.36, 0.23, 0.66) : mix(pair, vec3(0.86, 0.06, 0.32), changed);
  vec3 sun = normalize(vec3(-0.45, 0.8, 0.55));
  float wrap = max((dot(n, sun) + 0.35) / 1.35, 0.0), sky = 0.5 + 0.5 * n.y, back = pow(1.0 - max(dot(n, -d), 0.0), 2.5);
  float inside = smoothstep(0.1, 1.1, length(p.yz)), gloss = pow(max(dot(n, normalize(sun - d)), 0.0), 60.0);
  vec3 lit = base * (0.34 + 0.4 * sky + 0.62 * wrap) * mix(0.62, 1.0, inside) + gloss * 0.5 + back * vec3(0.34, 0.28, 0.42);
  float mist = smoothstep(11.2, 13.4, t);
  return vec4(mix(lit, GLASS, mist * 0.62), 1.0);
}

void main() {
  vec2 at = gl_FragCoord.xy, s = (at - uEye.xy) / uEye.z;
  float r = length(s), edge = 1.5 / uEye.z;
  vec3 c = GLASS;
  if (r < 1.0 + edge && uHelix < 1.0) {
    float px = uField / (2.0 * uEye.z);
    vec2 p = uAim + turn(uTurn) * s * uField * 0.5 * (1.0 + 0.05 * r * r);
    /* L'oculaire : un peu flou vers le bord, plus sombre aussi, et deux poussières qui ne bougent jamais. */
    vec3 seen = light(tissue(p, px * (1.0 + 2.4 * r * r * r)));
    float ring = abs(length(p - SPOT) - 8.6) - 0.16 - px;
    seen = mix(seen, vec3(0.76, 0.12, 0.38), uFound * fill(ring, px));
    seen *= 1.0 - 0.15 * smoothstep(0.62, 1.0, r) * r;
    seen *= 1.0 - 0.16 * fill(length((s - vec2(0.42, 0.51)) * vec2(1.0, 1.6)) - 0.008, 0.008) - 0.12 * fill(length(s - vec2(-0.55, 0.22)) - 0.006, 0.006);
    seen += vec3(0.16, 0.02, -0.1) * smoothstep(0.985, 1.0, r) - vec3(0.12, 0.05, -0.04) * smoothstep(0.965, 0.985, r) * (1.0 - smoothstep(0.985, 1.0, r));
    c = mix(c, seen, (1.0 - smoothstep(1.0 - edge, 1.0 + edge, r)) * (1.0 - uHelix));
  }
  /* La bague de l'objectif : elle tourne avec le grossissement. */
  float dial = (r - 1.0) * uEye.z / uDpr;
  if (dial > 0.0 && dial < 60.0 && uHelix < 1.0) {
    float a = (atan(s.y, s.x) - uTurn * 1.6) * 57.29578, tick = abs(fract(a / 3.0 + 0.5) - 0.5) * 3.0 / 57.29578 * r * uEye.z;
    float big = abs(fract(a / 15.0 + 0.5) - 0.5) * 15.0 < 0.8 ? 1.0 : 0.0;
    float mark = fill(tick - 0.55 * uDpr, 0.6) * step(12.0, dial) * step(dial, big > 0.5 ? 26.0 : 19.0);
    c = mix(c, vec3(0.17, 0.07, 0.21), mark * 0.55 * (1.0 - uHelix));
  }
  if (uHelix > 0.0) {
    vec4 m = model(at);
    /* En portrait, la double hélice s'efface avant d'atteindre le texte. */
    c = mix(c, m.rgb, m.a * uHelix * smoothstep(uSill, uSill + 0.3 * uRes.x, at.y));
  }
  color = vec4(c, 1.0);
}`;

/** Largeur du champ à chaque étape, en microns, et l'objectif qui lui correspond. */
const FIELDS = [2300, 520, 128, 31, 12] as const;
const LENSES = ["×4", "×10", "×40", "×100"] as const;
/** Une barre d'échelle est toujours ronde : 1, 2 ou 5, et des zéros. */
function rulerOf(field: number) {
  const goal = field / 4;
  const ten = 10 ** Math.floor(Math.log10(goal));
  const length = ([5, 2, 1].find((n) => n * ten <= goal) ?? 1) * ten;
  return { length, label: length >= 1000 ? `${length / 1000} mm` : `${length} µm` };
}

const TITLE = "max-w-[8.6em] lg:max-w-[8em] text-[clamp(2.25rem,4.3vw,4.125rem)] [@media(max-height:30rem)]:landscape:text-[clamp(1.875rem,9svh,2.25rem)] leading-[1.02] font-[650] tracking-[-0.038em]";
const TEXT = "mt-5 max-w-[27rem] landscape:max-w-[min(27rem,32vw)] text-[1.1875rem] leading-[1.5] [@media(max-height:30rem)]:landscape:max-w-[min(20rem,37vw)] [@media(max-height:30rem)]:landscape:text-[clamp(1rem,4.9svh,1.1875rem)] [@media(max-height:30rem)]:landscape:leading-[1.4]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)";
const PLACE = "sticky top-0 flex h-svh flex-col justify-end px-5 pb-10 [@media(max-height:30rem)]:landscape:pb-3 sm:px-10 lg:justify-center lg:px-16 lg:pb-0";
/** Décalage de la platine au départ, en microns, et réglage exact de la molette. */
const AWAY = { x: -34, y: 22 };
const SHARP = 1.1;
/** La bague graduée de l'oculaire, en pixels : l'écart et les plus longs traits. */
const RING = 28;

/** La page d'un laboratoire de biologie. On descend dans une coupe de tissu, de deux millimètres à trente microns, puis jusqu'à l'ADN. */
export function BiotechLab() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLParagraphElement>(null);
  const dial = useRef<(HTMLElement | null)[]>([]);
  const slide = useRef({ ...AWAY });
  const grip = useRef<{ x: number; y: number } | null>(null);
  const smooth = useRef({ x: AWAY.x, y: AWAY.y, focus: -3.4, found: 0 });
  const [focus, setFocus] = useState(-3.4);
  const [found, setFound] = useState(false);
  const { read } = useBeats(root);
  const bands = useFreeBands(root);

  const draw = ({ gl, uniform, width, height, dpr, time, delta, at, pointer, still }: Take) => {
    const tall = width < height;
    const game = ramp(1.55, 1.95, at) * (1 - ramp(2.08, 2.6, at));
    const now = smooth.current;
    const ease = still ? 1 : 1 - Math.exp(-delta * 9);
    now.x += (slide.current.x - now.x) * ease;
    now.y += (slide.current.y - now.y) * ease;
    now.focus += (focus - now.focus) * ease;
    const spotted = Math.hypot(slide.current.x, slide.current.y) < 22 && Math.abs(focus - SHARP) < 0.75;
    now.found += ((spotted ? 1 : 0) - now.found) * ease;
    if (spotted !== found && game > 0.5) setFound(spotted);

    const field = Math.exp(between(FIELDS.map((f) => Math.log(f)), at));
    const helix = ramp(3.35, 3.8, at);
    // Sur un écran tenu droit, l'oculaire commence sous le premier texte, puis se tient au milieu de ce que les suivants laissent. Sa bague le déborde de `RING` pixels.
    const seats = bands.map(({ top, bottom }, i) => {
      const size = i ? Math.min(0.43 * width, (bottom / 2 - RING) * dpr) : 0.6 * width;
      return { size, y: i ? 1 - (bottom * dpr) / 2 / height : 1 - ((top + RING + 12) * dpr + size) / height };
    });
    const lying = isLying(width / dpr, height / dpr);
    const [cx, cy] = tall ? [0.5, between(seats.map((seat) => seat.y), at)] : [between(lying ? [0.79, 0.77, 0.77, 0.77, 0.7] : [0.79, 0.73, 0.73, 0.73, 0.7], at), between([0.47, 0.5, 0.5, 0.5, 0.5], at)];
    const radius = (tall ? between(seats.map((seat) => seat.size), at) : Math.min(height * between([0.6, 0.43, 0.42, 0.44, 0.44], at), width * between(lying ? [0.27, 0.2, 0.2, 0.2, 0.2] : [0.34, 0.26, 0.26, 0.26, 0.26], at))) * (1 + 5 * helix);
    const drift = still ? 0 : field * 0.02;
    gl.uniform3f(uniform("uEye"), cx * width, cy * height, radius);
    gl.uniform2f(uniform("uAim"), 33.6 + now.x * game + (Math.sin(time * 0.13) * drift + pointer.x * drift * 1.2) * (1 - game), 15.6 + now.y * game + (Math.cos(time * 0.11) * drift + pointer.y * drift * 1.2) * (1 - game));
    gl.uniform1f(uniform("uField"), field);
    gl.uniform1f(uniform("uTurn"), between([0.5, 0.18, 0, -0.35, -0.6], at));
    gl.uniform1f(uniform("uFocus"), now.focus * game + SHARP * (1 - game));
    gl.uniform1f(uniform("uDeep"), game);
    gl.uniform1f(uniform("uSplit"), ramp(2.86, 3.3, at));
    gl.uniform1f(uniform("uFound"), now.found * game);
    gl.uniform1f(uniform("uHelix"), helix);
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uSpin"), 0.35 + (still ? 0 : Math.sin(time * 0.24) * 0.7));
    const tilt = tall ? 1.15 : 0.62;
    const [hx, hy] = tall ? [0.5, seats[4]?.y ?? 0.75] : [lying ? 0.84 : 0.775, 0.5];
    gl.uniform1f(uniform("uSill"), tall ? height - ((bands[4]?.bottom ?? 0) - 8) * dpr : -height);
    gl.uniform4f(uniform("uAxis"), hx, hy, tall ? 0.5 : lying ? 0.58 : 0.46 * stepBack(width / height), tilt);

    if (ruler.current) {
      const { length, label } = rulerOf(field);
      const wide = (length / field) * 2 * (radius / dpr);
      // L'accueil coupe l'oculaire au bas de l'écran : son échelle, elle, y reste entière.
      const low = Math.min(height / dpr - (cy * height) / dpr + (radius / dpr) * 0.72, height / dpr - 56);
      if (ruler.current.firstElementChild) ruler.current.firstElementChild.textContent = label;
      ruler.current.style.cssText = `--bar:${wide}px;left:${(cx * width) / dpr}px;top:${low}px;opacity:${1 - ramp(0, 0.25, helix)}`;
    }
    LENSES.forEach((_, i) => {
      const el = dial.current[i];
      if (!el) return;
      const angle = Math.PI + (i - Math.min(at, 3)) * 0.36;
      const away = radius / dpr + 44;
      el.style.left = `${(cx * width) / dpr + Math.cos(angle) * away}px`;
      el.style.top = `${height / dpr - (cy * height) / dpr - Math.sin(angle) * away}px`;
      el.style.opacity = String((1 - ramp(0, 0.2, helix)) * (tall ? 0 : clamp(1.6 - Math.abs(i - at)) * ramp(0.35, 0.8, at)));
      el.style.fontWeight = Math.round(at) === i ? "700" : "400";
    });
    return !still;
  };
  const status = useFilm(stage, { fragment: FRAGMENT, maxDpr: 1.5, read, draw });

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      e.currentTarget.setPointerCapture(e.pointerId);
      grip.current = { x: e.clientX, y: e.clientY };
    } else if (e.type === "pointermove" && grip.current) {
      const scale = (FIELDS[2] / Math.min(innerHeight, innerWidth * 0.9)) * 1.15;
      slide.current.x = clamp(slide.current.x - (e.clientX - grip.current.x) * scale, -70, 70);
      slide.current.y = clamp(slide.current.y + (e.clientY - grip.current.y) * scale, -70, 70);
      grip.current = { x: e.clientX, y: e.clientY };
    } else if (e.type !== "pointermove") grip.current = null;
  };
  const show = () => {
    slide.current = { x: 0, y: 0 };
    setFocus(SHARP);
  };

  return (
    <div ref={root} style={PALETTE} className="relative bg-(--glass) font-[Atkinson_Hyperlegible_Next_Variable,Atkinson_Hyperlegible_Next,sans-serif] text-(--ink) text-balance antialiased selection:bg-(--stain) selection:text-(--glass)">
      {/* La scène s'arrête avec la dernière section : le pied de page ne fait pas remonter le texte par-dessus. */}
      <div>
        <div className="pointer-events-none sticky top-0 h-lvh overflow-hidden">
          <div ref={stage} aria-hidden="true" className={`absolute inset-x-0 top-0 h-svh transition-opacity duration-700 ${status === "ready" ? "" : "opacity-0"}`} />
          <p ref={ruler} aria-hidden="true" className="absolute flex -translate-x-1/2 flex-col items-center gap-1 rounded-sm bg-(--glass) px-2.5 pt-1 pb-2 text-[1rem] leading-tight font-semibold whitespace-nowrap tabular-nums">
            <span />
            <span className="h-1 w-(--bar) bg-(--ink)" />
          </p>
          {LENSES.map((name, i) => <p key={name} ref={(el) => void (dial.current[i] = el)} aria-hidden="true" className="absolute -translate-1/2 text-[1.125rem] tabular-nums">{name}</p>)}
        </div>
        <main className="relative -mt-[100lvh]">
          <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-6 sm:px-10 lg:px-16">
            <a href="#field" className={`text-[1.5rem] font-bold tracking-[-0.045em] ${FOCUS}`}>Lamelle</a>
            <a href="#write" className={`inline-flex min-h-11 items-center rounded-full bg-(--glass) px-4 text-[1.0625rem] font-semibold transition-colors duration-200 hover:text-(--eosin) ${FOCUS}`}>Envoyer une lame</a>
          </header>
          <section id="field" data-beat className="flex min-h-svh flex-col px-5 pt-28 pb-24 sm:px-10 lg:justify-center lg:px-16 lg:py-0">
            <h1 className="max-w-[7em] text-[13.4vw] sm:text-[clamp(3.25rem,7vw,7.25rem)] max-lg:landscape:text-[min(6.6vw,15svh)] leading-[0.92] font-[750] tracking-[-0.055em]">Une cellule sur cent mille</h1>
            <p className={`${TEXT} max-lg:mt-4 max-lg:max-w-none max-lg:text-[1.0625rem]`}>Lamelle est un laboratoire de biologie. Nous cherchons la cellule qui ne fait pas comme les autres.</p>
          </section>
          <section data-beat className="min-h-[190svh]">
            <div className={PLACE}>
              <h2 className={TITLE}>D’abord, on colore</h2>
              <p className={TEXT}>Une coupe d’intestin de quatre microns est transparente. Un colorant violet s’accroche aux noyaux, un rose à tout le reste. Chaque anneau est une glande.</p>
            </div>
          </section>
          <section data-beat className="min-h-[230svh]">
            <div className={PLACE}>
              <div onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={drag} className="absolute inset-x-0 top-0 h-[52svh] cursor-grab touch-pan-y active:cursor-grabbing lg:inset-y-0 lg:left-[45%] lg:h-auto" />
              <h2 className={TITLE}>À vous de la trouver</h2>
              <p className={`${TEXT} max-lg:mt-3`}>Une seule cellule se divise. Son noyau n’est plus un ovale&nbsp;: c’est un trait sombre. Faites glisser la lame, puis tournez la molette.</p>
              <label className="mt-6 block max-w-[23rem] landscape:max-w-[min(23rem,29vw)] [@media(max-height:30rem)]:landscape:mt-4 [@media(max-height:30rem)]:landscape:max-w-[17rem] text-[1.0625rem] font-semibold">
                Mise au point
                <span className="relative mt-2 block h-14 [@media(max-height:30rem)]:landscape:h-10 overflow-hidden rounded-md bg-(--ink) has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-(--ink)">
                  <span aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(90deg,#2b1236_0_3px,#6d5478_3px_5px,#fff_5px_6px,#4c3358_6px_9px)] mask-[linear-gradient(90deg,transparent,#000_30%,#000_70%,transparent)] opacity-90" style={{ backgroundPositionX: focus * 26 }} />
                  <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-[#ff8fb8]" />
                  <input type="range" min={-4} max={4} step={0.05} value={focus} onChange={(e) => setFocus(e.target.valueAsNumber)} aria-valuetext={`${Math.abs(focus - SHARP).toFixed(1).replace(".", ",")} micron du point net`} className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
                </span>
              </label>
              <div className="mt-3 grid min-h-11 items-center justify-items-start text-[1.0625rem] font-semibold *:col-start-1 *:row-start-1">
                <p role="status" className="text-(--eosin)">{found ? "Trouvée. Elle se divise en ce moment." : ""}</p>
                {!found && <button type="button" onClick={show} className={`min-h-11 underline decoration-1 underline-offset-4 ${FOCUS}`}>Montrez-la-moi</button>}
              </div>
            </div>
          </section>
          <section data-beat className="min-h-[230svh]">
            <div className={PLACE}>
              <h2 className={TITLE}>Dans quelques minutes, elles seront deux</h2>
              <p className={TEXT}>Ses chromosomes se sont alignés. Des fils les tirent vers deux pôles, et la cellule se pince au milieu. Une division réussie copie tout, sans une erreur.</p>
            </div>
          </section>
          <section id="write" data-beat className="flex min-h-svh flex-col justify-end px-5 pb-20 max-lg:landscape:pb-8 sm:px-10 lg:justify-center lg:px-16 lg:pb-0">
            <h2 className={TITLE}>Trois milliards de lettres, et une seule de changée</h2>
            <p className={TEXT}>Il n’en faut pas plus pour la drépanocytose. Nous lisons chaque lettre deux fois, par deux équipes qui ne se parlent pas.</p>
            <p className="mt-7">
              <a href="mailto:lames@lamelle.example" className={`inline-flex min-h-13 items-center rounded-full bg-(--ink) px-7 text-[1.125rem] font-semibold text-(--glass) transition-colors duration-200 hover:bg-(--eosin) ${FOCUS}`}>Envoyer une lame</a>
            </p>
          </section>
        </main>
      </div>
      <footer className="relative border-t border-(--line) bg-(--glass) px-5 py-8 text-[1rem] sm:px-10 lg:px-16">Page de démonstration. Laboratoire inventé, tissu calculé par la page&nbsp;: ce n’est ni une image médicale, ni un avis.</footer>
    </div>
  );
}
