"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#faf3f0",
  card: "#ffffff",
  ink: "#2a0d12",
  soft: "#6d484c",
  line: "#e6d2cd",
  tint: "#b5122f",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 14,
  press: 999,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 4,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

// --- Trois cent trente-deux erreurs d'exemple, et leurs trois causes ---------
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(17);
const hex = (long: number) => Array.from({ length: long }, () => "0123456789abcdef"[Math.floor(roll() * 16)]).join("");
/** Quarante-huit heures, d'avant-hier 10 h à ce matin 10 h. */
const HOURS = 48;
const oclock = (hour: number) => `${hour < 14 ? "avant-hier" : hour < 38 ? "hier" : "ce matin"}, ${Math.floor(10 + hour) % 24}\u00a0h ${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
interface Tear {
  name: string;
  says: string;
  plain: string;
  from: number;
  spread: number;
  origin: string;
  line: number;
  code: readonly string[];
  steps: readonly string[];
  /** Où le tissu a craqué, en part de sa surface, puis l'angle de la déchirure. */
  at: readonly [number, number, number];
  hue: string;
}
const TEARS: readonly Tear[] = [
  {
    name: "Paiement impossible", says: "TypeError: remise is null", plain: "La remise est vide, et le code la lit quand même.", from: 31, spread: 17, origin: "remise.ts", line: 42,
    code: ["function total(panier, remise) {", "  const base = somme(panier);", "  return base * (1 - remise.taux);", "}"],
    steps: ["Ouvre son panier", "Tape un code promo", "L’efface", "Touche «\u00a0Payer\u00a0»"], at: [0.36, 0.42, 0.1], hue: "#b5122f",
  },
  {
    name: "Photo illisible", says: "RangeError: Invalid typed array length: -1", plain: "La photo arrive vide, sa taille devient négative.", from: 7, spread: 41, origin: "vignette.ts", line: 17,
    code: ["async function vignette(photo) {", "  const taille = photo.size - ENTETE;", "  const pixels = new Uint8Array(taille);", "  return reduire(pixels);"],
    steps: ["Ouvre son album", "Choisit douze photos", "Perd le réseau", "Touche «\u00a0Réessayer\u00a0»"], at: [0.74, 0.3, -0.35], hue: "#b87d00",
  },
  {
    name: "Rappel muet", says: "RangeError: invalid date", plain: "Un rappel posé pour le 29 février, une année qui n’en a pas.", from: 14, spread: 34, origin: "rappel.ts", line: 8,
    code: ["function prochain(rappel, annee) {", "  const jour = `${annee}-${rappel.jour}`;", "  return new Date(jour).toISOString();", "}"],
    steps: ["Ouvre l’agenda", "Passe à l’année suivante", "Attend"], at: [0.68, 0.7, 0.5], hue: "#1b7fae",
  },
];
const RELEASES = [
  { hour: 6.4, name: "envoi 41", text: "Photos allégées", who: "Idrissa Kone" },
  { hour: 24.2, name: "envoi 42", text: "Nouvelle police des prix", who: "Selma Vautrin" },
  { hour: 30.7, name: "envoi 43", text: "Code promo facultatif", who: "Selma Vautrin" },
] as const;
interface Fault {
  cause: number;
  hour: number;
  who: number;
  message: string;
  stack: readonly string[];
}
const FAULTS: readonly Fault[] = Array.from({ length: 332 }, () => {
  const luck = roll();
  const cause = luck < 0.645 ? 0 : luck < 0.907 ? 1 : 2;
  const { from, spread, origin } = TEARS[cause] ?? { from: 0, spread: 1, origin: "" };
  const message = [`remise est vide (panier ${10000 + Math.floor(roll() * 90000)})`, `image /photos/${hex(6)}.jpg illisible`, `date impossible, dossier ${1000 + Math.floor(roll() * 9000)}`][cause] ?? "";
  const near = ["caisse.ts", "album.ts", "agenda.ts"][cause] ?? "";
  const library = `vendor.${["4f2a", "91bc", "c07e"][Math.floor(roll() * 3)]}.js`;
  // Une extension du navigateur, une bibliothèque : la pile change, la cause non.
  const stack = [...(roll() < 0.3 ? [`extension/${hex(4)}.js`] : []), origin, near, library, ...(roll() < 0.5 ? [] : ["navigateur"])];
  return { cause, message, stack, hour: from + spread * roll() ** 0.9, who: Math.floor(roll() * 260) };
});
/** Ce que l'on sait d'un accroc : compté, pas écrit. */
const KNOWN = TEARS.map(({ from }, cause) => {
  const mine = FAULTS.filter((fault) => fault.cause === cause);
  const first = Math.min(...mine.map(({ hour }) => hour));
  const bars = Array.from({ length: HOURS }, (_, hour) => mine.filter((fault) => Math.floor(fault.hour) === hour).length);
  // Le suspect est l'envoi qui précède la première erreur, s'il date de moins de deux heures.
  return { many: mine.length, people: new Set(mine.map(({ who }) => who)).size, first, bars, from, suspect: RELEASES.find(({ hour }) => hour <= first && first - hour < 2) };
});

// --- Le tissu -----------------------------------------------------------------
const CLOTH = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes, uState[3];
uniform float uTime, uDpr;
uniform vec4 uBox, uGrab, uTear[3];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 3; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
// Une déchirure vue de près : le coin en (0, 0), un bras vers le haut, un bras vers la droite.
vec2 local(vec2 q, vec4 t) { vec2 p = q - t.xy; float c = cos(t.w), s = sin(t.w); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) / t.z; return vec2(p.x, -p.y); }
// Le relief des plis. Ils naissent aux attaches, s'ouvrent en descendant, et se tendent autour des accrocs.
float fold(vec2 p) {
  float grow = .42 + .58 * clamp((p.y - uBox.y) / (uBox.w - uBox.y), 0., 1.), sway = uTime * .42;
  float x = p.x + 30. * sin(p.y * .0041 + 1.3);
  float h = sin(x * .0158 + .6 * sin(p.y * .0030 + sway * .6) + sway * .3);
  h += .58 * sin(x * .0291 + 1.7 + .8 * sin(p.y * .0044 - sway * .5));
  h += .24 * sin(x * .0630 + 4.1 + 1.2 * sin(p.y * .0068 + 2.));
  h += .9 * (fbm(vec2(x * .017, p.y * .0042 + sway * .04)) - .5);
  h *= grow;
  for (int i = 0; i < 3; i++) {
    vec2 l = local(p, uTear[i]); float r = length(l - vec2(.2, .2));
    h += uState[i].x * .34 * exp(-r * 1.5) * sin(atan(l.y - .2, l.x - .2) * 6. + r * 2.);
  }
  vec2 g = p - uGrab.xy; float pull = length(uGrab.zw) / 90.;
  h += pull * (.9 * exp(-dot(g, g) / 5200.) + .4 * exp(-length(g) / 130.) * sin(atan(g.y, g.x) * 9.));
  return h;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr, g = px - uGrab.xy;
  vec2 q = px - uGrab.zw * exp(-dot(g, g) / 30000.);
  vec3 wall = vec3(.9804, .9529, .9412) * (1. - .02 * noise(px * .8));
  float h = fold(q);
  float left = uBox.x + 13. * sin(q.y * .0085 + uTime * .5) + 6. * sin(q.y * .021 - uTime * .33);
  float hem = uBox.w + 17. * h, roof = uBox.y;
  float inside = min(q.x - left, min(hem - q.y, q.y - roof));
  // Son ombre sur le mur : la lumière vient d'en haut à droite.
  float shade = min(px.x + 26. - left, min(uBox.w + 10. * h - px.y + 34., px.y - roof));
  wall *= 1. - .30 * smoothstep(-46., 34., shade);
  if (inside < -1.) { color = vec4(wall, 1.); return; }

  vec2 e = vec2(1.4, 0.);
  vec2 slope = vec2(fold(q + e.xy) - h, fold(q + e.yx) - h) / e.x;
  vec3 n = normalize(vec3(-slope * 40., 1.));
  float light = max(0., dot(n, normalize(vec3(.54, -.42, .73))));
  vec3 c = mix(vec3(.27, .012, .052), vec3(.7, .062, .176), smoothstep(.06, .74, light));
  c = mix(c, vec3(.93, .3, .35), smoothstep(.70, 1., light) * .62);
  c *= .70 + .30 * smoothstep(-1.4, 1.1, h);
  c += vec3(.55, .13, .17) * pow(1. - n.z, 2.6) * .5;
  // La toile : un sergé, et des fils pas tout à fait égaux.
  c *= 1. + .05 * sin((q.x + q.y) * 1.55) + .075 * (noise(vec2(q.x * .9, q.y * .05)) - .5) + .075 * (noise(vec2(q.x * .05, q.y * .9)) - .5);
  float edge = hem - q.y, side = q.x - left;
  c = mix(c, c * 1.3 + .03, step(edge, 25.) * .35);
  c = mix(c, vec3(.98, .70, .68), smoothstep(1.6, .8, abs(edge - 25.)) * step(fract(q.x / 12.), .6) * .75);
  c *= 1. + .25 * smoothstep(9., 7., side) - .25 * smoothstep(1.6, .4, abs(side - 9.));

  for (int i = 0; i < 3; i++) {
    float size = uTear[i].z, wide = uState[i].x, sewn = uState[i].y;
    vec2 l = local(q, uTear[i]);
    if (l.x > -.3 && l.y > -.3 && l.x < 1.5 && l.y < 1.5) {
      vec2 a = max(l, vec2(.0008)); float k = mix(.13, .60, wide);
      vec2 powed = pow(a, vec2(k));
      float f = powed.x + powed.y - 1.;
      float away = f / length(k * powed / a) * size;            // vers le rabat, en pixels
      float near = min(l.x, l.y) * size;                         // depuis les deux bords droits
      bool tall = l.x < l.y;
      float along = (tall ? l.y : l.x) * size / 2.7, id = floor(along);
      float fringe = hash(vec2(id, float(i) + (tall ? 3. : 9.))) * 17. * wide * step(fract(along), .60);
      float turn = atan(l.y, l.x) * size * .42, mate = hash(vec2(floor(turn), float(i) + 21.)) * 13. * wide * step(fract(turn), .56);
      // Le rabat s'enroule : on en voit l'envers, plus clair, et l'ombre qu'il porte.
      float curl = step(0., near) * step(0., away);
      c = mix(c, vec3(.85, .43, .44) * (.62 + .5 * smoothstep(0., 13. * wide + 1., away)), curl * smoothstep(17. * wide + .5, 13. * wide, away) * wide);
      c *= 1. - .45 * curl * wide * smoothstep(34. * wide + 1., 17. * wide, away) * smoothstep(13. * wide, 17. * wide, away);
      c *= 1. - .30 * wide * smoothstep(-9., 0., near) * step(near, 0.) * step(f, .12);
      if (near > 0. && away < 0.) {
        float deep = smoothstep(4., 46. * wide + 5., -away);
        vec3 behind = vec3(.9804, .9529, .9412) * mix(.40, .80, deep);
        behind = mix(behind, vec3(.55, .32, .33), .22 * (1. - deep));
        c = mix(c, behind, smoothstep(0., 1.6, near) * smoothstep(0., 1.6, -away));
        // Quelques fils tiennent encore, d'un bord à l'autre.
        for (int j = 0; j < 4; j++) {
          float m = float(j), at = .16 + .17 * m + .05 * hash(vec2(m, float(i)));
          vec2 w = j < 2 ? l : l.yx; float line = abs(w.y - at - .06 * sin(w.x * (7. + m) + m * 2.) - .10 * w.x * w.x) * size;
          c = mix(c, vec3(.76, .11, .2), smoothstep(1.6, .7, line) * .95);
        }
        if (near < fringe || -away < mate) c = mix(vec3(.56, .04, .13), vec3(.88, .26, .31), hash(vec2(id + floor(turn), 4.)));
      }
      // Les points de couture, l'un après l'autre.
      float across = (tall ? l.x : l.y) * size, run = (tall ? 1. - l.y : 1. + l.x) * size;
      if (sewn > 0. && run > -4. && run < min(2., sewn * 2.06) * size && abs(across) < 16.) {
        float stitch = abs((fract(run / 14.) - .5) * 14. + across * .42);
        c *= 1. - .5 * smoothstep(4.2, 2., abs((fract((run - 2.) / 14.) - .5) * 14. + (across + 2.) * .42)) * smoothstep(13., 11., abs(across + 2.));
        c = mix(c, vec3(1., .925, .86) * (.86 + .14 * cos(across * .5)), smoothstep(2.3, 1.4, stitch) * smoothstep(12., 10.5, abs(across)));
      }
    }
  }
  // La tringle, quand le tissu ne monte pas jusqu'en haut de la page.
  if (roof > 0.) c *= 1. - .55 * smoothstep(16., 0., q.y - roof);
  color = vec4(mix(wall, c, smoothstep(-1., .6, inside)), 1.);
}`;

/** Le chemin de la personne, cousu d'un seul fil. Il casse à l'endroit de l'erreur. */
function Trail({ steps, says }: { steps: readonly string[]; says: string }) {
  const [high, end] = [50, steps.length * 50];
  return (
    <div className="relative ps-10">
      <svg aria-hidden viewBox={`0 0 28 ${end + 44}`} style={{ height: end + 44 }} className="absolute start-0 top-0 w-7 fill-none stroke-(--tint) stroke-[2.6px]" strokeLinecap="round">
        <path d={`M14 0${steps.map((_, i) => `C${i % 2 ? 6 : 22} ${i * high + 6} ${i % 2 ? 22 : 6} ${i * high + 14} 14 ${i * high + 22}C${i % 2 ? 4 : 24} ${i * high + 32} ${i % 2 ? 20 : 8} ${i * high + 40} 14 ${(i + 1) * high}`).join("")}`} />
        <path d={`M14 ${end}l-5 9M14 ${end}l0 11M14 ${end}l6 8M14 ${end + 40}l-6-8M14 ${end + 40}l1-12M14 ${end + 40}l7-7`} strokeWidth="1.7" />
        {steps.map((step, i) => <circle key={step} cx="14" cy={i * high + 22} r="6.5" className="fill-(--card)" />)}
      </svg>
      <ol>
        {steps.map((step) => <li key={step} style={{ height: high }} className="flex items-center text-[1.0625rem] leading-tight">{step}</li>)}
        <li style={{ height: 52 }} className="flex items-center leading-tight font-semibold [overflow-wrap:anywhere] text-(--tint)">{says}</li>
      </ol>
    </div>
  );
}

function Fitting({ children }: { children: ReactNode }) {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const cloth = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const [chosen, setChosen] = useState(0);
  const [sewn, setSewn] = useState<readonly boolean[]>([false, false, false]);
  const [hour, setHour] = useState<number | null>(null);
  const grab = useRef({ x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, held: false });
  const state = useRef({ open: [0.62, 0.55, 0.5], thread: [0, 0, 0] });
  useShader(scene, CLOTH, ({ gl, uniform, delta, dpr }) => {
    const [zone, g, s] = [cloth.current, grab.current, state.current];
    if (!zone) return;
    const [x, y, w, h] = [zone.offsetLeft, zone.offsetTop, zone.offsetWidth, zone.offsetHeight];
    const beside = x > 40;
    if (!g.held) {
      g.vx += (-g.dx * 120 - g.vx * 8) * delta;
      g.vy += (-g.dy * 120 - g.vy * 8) * delta;
      g.dx = calm ? 0 : g.dx + g.vx * delta;
      g.dy = calm ? 0 : g.dy + g.vy * delta;
    }
    const tears = TEARS.flatMap(({ at }, i) => {
      const size = 11.2 * Math.sqrt(KNOWN[i]?.many ?? 1) * (beside ? Math.min(1, w / 720) : 0.62);
      const [tx, ty] = [x + w * at[0], y + h * at[1]];
      const pull = Math.hypot(g.dx, g.dy) * Math.exp(-(((g.x - tx) ** 2 + (g.y - ty) ** 2) / 45000)) * 0.004;
      const goal = sewn[i] ? 0 : Math.min(1, 0.36 + (KNOWN[i]?.many ?? 0) / 640 + (i === chosen ? 0.16 : 0) + pull);
      s.open[i] = calm ? goal : (s.open[i] ?? 0) + (goal - (s.open[i] ?? 0)) * (1 - Math.exp(-delta * (sewn[i] ? 2.4 : 6)));
      const thread = sewn[i] ? 1 : 0;
      s.thread[i] = calm ? thread : Math.max(0, Math.min(1, (s.thread[i] ?? 0) + (thread ? 0.55 : -2.4) * delta));
      return [tx, ty, size, at[2]];
    });
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform4f(uniform("uBox"), beside ? x : -60, beside ? -80 : y, x + w + 80, y + h);
    gl.uniform4f(uniform("uGrab"), g.x, g.y, g.dx, g.dy);
    gl.uniform4fv(uniform("uTear[0]"), tears);
    gl.uniform2fv(uniform("uState[0]"), [0, 1, 2].flatMap((i) => [s.open[i] ?? 0, s.thread[i] ?? 0]));
  });
  useTour(host, [
    [2600, () => setChosen(1)],
    [2600, () => setChosen(2)],
    [2600, () => setChosen(0)],
    [1900, () => setSewn([true, false, false])],
  ], 0.2);

  const pull = (event: PointerEvent<HTMLDivElement>, held: boolean) => {
    const g = grab.current;
    const box = scene.current?.getBoundingClientRect();
    if (!box) return;
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    if (event.type === "pointerdown") Object.assign(g, { x, y, dx: 0, dy: 0, vx: 0, vy: 0 });
    g.held = held;
    if (!held) return;
    const [dx, dy] = [x - g.x, y - g.y];
    const long = Math.max(1, Math.hypot(dx, dy) / 95);
    [g.dx, g.dy] = [dx / long, dy / long];
  };
  const tear = TEARS[chosen] ?? TEARS[0];
  const known = KNOWN[chosen] ?? KNOWN[0];
  if (!tear || !known) return null;
  const top = Math.max(...known.bars);
  const left = sewn.filter((one) => !one).length;
  return (
    <section ref={host} data-part="hero" className="relative isolate -mt-17 px-5 pb-(--air) sm:px-8 lg:px-12">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[linear-gradient(90deg,#faf3f0_46%,#8f0e26_46%)] max-lg:bg-[linear-gradient(#faf3f0_40%,#8f0e26_40%)]" />
      <div className="mx-auto grid max-w-(--wide) lg:min-h-[min(50rem,94svh)] lg:grid-cols-[1fr_1.12fr]">
        <div className="self-center pt-32 pb-10 lg:pe-10 lg:pb-16">{children}</div>
        {/* La place du tissu : le shader lit ce cadre, les étiquettes s'y accrochent. */}
        <div ref={cloth} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); pull(event, true); }} onPointerMove={(event) => grab.current.held && pull(event, true)} onPointerUp={(event) => pull(event, false)} onPointerCancel={(event) => pull(event, false)} className="h-[27rem] cursor-grab touch-pan-y active:cursor-grabbing max-lg:-mx-5 sm:max-lg:-mx-8 lg:-me-12 lg:h-auto xl:me-[calc(38rem-50vw)]">
          <div className="relative size-full">
            {TEARS.map(({ name, at }, i) => (
              <button key={name} type="button" aria-pressed={i === chosen} onPointerDown={(event) => event.stopPropagation()} onClick={() => setChosen(i)} style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }} className={join(RING, "absolute min-h-11 -translate-x-[55%] translate-y-4 cursor-pointer rounded-[8px] px-3.5 py-1.5 text-start text-[0.9375rem] leading-tight whitespace-nowrap shadow-[0_10px_20px_-8px_rgb(40_0_8/0.8)] outline-[#fff]! transition-[background-color,color] duration-200", i === chosen ? "bg-[#fff] text-(--ink)" : "bg-[#4d0613] text-[#ffe4e0] hover:bg-[#6b0a1d]")}>
                <b className="font-semibold">{name}</b><br /><span className={i === chosen ? "text-(--soft)" : "text-[#f0b9b4]"}>{sewn[i] ? "recousu" : `${KNOWN[i]?.many} fois`}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={bench} id="demo" data-part="demo" className="relative mx-auto max-w-(--wide) scroll-mt-24 rounded-(--round) bg-(--card) shadow-[0_40px_70px_-34px_rgb(60_4_16/0.6)] lg:-mt-14">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-(--line) p-5 sm:px-8 sm:py-6">
          <div><h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.03em]">{tear.name}</h2><p aria-live="polite" className="mt-1 text-[1.0625rem] text-(--soft)">{known.many} erreurs, {known.people} personnes, une seule cause. {tear.plain}</p></div>
          <Act kind={sewn[chosen] ? "line" : "solid"} onClick={() => setSewn((all) => all.map((one, i) => (i === chosen ? !one : one)))} className="min-h-13! px-7! text-[1.0625rem]!">{sewn[chosen] ? "Découdre, pour voir" : "Recoudre"}</Act>
        </div>
        <div className="grid gap-x-10 gap-y-9 p-5 sm:p-8 lg:grid-cols-[1.05fr_0.95fr_1.15fr]">
          <div className="min-w-0">
            <h3 className="text-[1.125rem] font-semibold">Où ça casse</h3>
            <p className="mt-1 text-(--soft)">{tear.origin}, ligne {tear.line}</p>
            <pre tabIndex={0} role="group" aria-label="Où ça casse" className={join(RING, CODE, "mt-4 overflow-x-auto rounded-[10px] bg-(--paper) py-3 text-[0.9375rem] leading-[1.9] [scrollbar-width:thin]")}>{tear.code.map((line, i) => <span key={line} className={join("block w-max min-w-full pe-4 ps-3", i === 2 && "bg-[#b5122f1f] font-bold shadow-[inset_4px_0_0_#b5122f]")}><span className="inline-block w-9 text-(--soft)">{tear.line + i - 2}</span>{line}</span>)}</pre>
          </div>
          <div className="min-w-0">
            <h3 className="mb-3 text-[1.125rem] font-semibold">Ce qu’elle faisait juste avant</h3>
            <Trail key={chosen} steps={tear.steps} says={tear.says} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[1.125rem] font-semibold">Depuis quand</h3>
            <p className="mt-1 min-h-6 text-(--soft)">{hour === null ? `Première erreur ${oclock(known.first)}` : `${oclock(hour)}\u00a0: ${known.bars[hour] ?? 0} erreur${(known.bars[hour] ?? 0) > 1 ? "s" : ""}`}</p>
            <div className="relative mt-4 h-28 border-b border-(--ink)">
              <svg viewBox="0 0 480 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">{known.bars.map((many, i) => many > 0 && <rect key={i} x={i * 10} width="8" y={100 - (many / top) * 96} height={(many / top) * 96} fill={i === hour ? "#2a0d12" : "#b5122f"} />)}</svg>
              {RELEASES.map(({ hour: at, name }) => <span key={name} aria-hidden style={{ left: `${(at / HOURS) * 100}%` }} className={join("absolute -top-1 -bottom-2 border-s-2", name === known.suspect?.name ? "border-(--ink)" : "border-dashed border-(--line)")} />)}
              <input type="range" min={0} max={HOURS - 1} value={hour ?? HOURS - 1} onChange={(event) => setHour(event.currentTarget.valueAsNumber)} onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); if (event.pointerType === "mouse") setHour(Math.max(0, Math.min(HOURS - 1, Math.floor(((event.clientX - box.left) / box.width) * HOURS)))); }} onPointerLeave={() => setHour(null)} aria-label="Heure des erreurs" aria-valuetext={hour === null ? "aucune heure" : `${oclock(hour)}, ${known.bars[hour] ?? 0} erreur${(known.bars[hour] ?? 0) > 1 ? "s" : ""}`} className="peer absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0" />
              <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-[4px] peer-focus-visible:outline-2 peer-focus-visible:outline-(--ink)" />
            </div>
            <p aria-hidden className="mt-2 flex justify-between text-[0.9375rem] text-(--soft)"><span>avant-hier, 10&nbsp;h</span><span>ce matin, 10&nbsp;h</span></p>
            <p className="mt-4 rounded-[10px] bg-(--paper) p-4 leading-snug">{known.suspect ? <><b className="font-semibold">Suspect&nbsp;: {known.suspect.name}, «&nbsp;{known.suspect.text}&nbsp;»</b><br /><span className="text-(--soft)">Parti {oclock(known.suspect.hour)}, {Math.round((known.first - known.suspect.hour) * 60)} minutes avant la première erreur. Demandez à {known.suspect.who}.</span></> : <><b className="font-semibold">Aucun envoi dans les deux heures d’avant</b><br /><span className="text-(--soft)">Elle commence dans la nuit, avec la nouvelle date. Ce n’est pas quelqu’un, c’est le calendrier.</span></>}</p>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-5 max-w-(--wide) text-(--soft)">{left ? "Tirez sur le tissu, choisissez un accroc, recousez-le. Plus il est grand, plus il revient souvent." : "Tout est recousu. Jusqu’au prochain envoi."}</p>
    </section>
  );
}

// --- L'écheveau : trois cents erreurs, trois pelotes ---------------------------
/** L'empreinte d'une erreur : ce qui reste quand on retire ce qui change à chaque fois. */
function print({ message, stack }: Fault, numbers: boolean, codes: boolean, ours: boolean): string {
  let say = message;
  if (codes) say = say.replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{6}\b/g, "…");
  if (numbers) say = say.replace(/\d+/g, "#");
  let sum = 0x811c9dc5;
  for (const letter of [say, ...(ours ? stack.filter((file) => file.endsWith(".ts")) : stack)].join("|")) sum = Math.imul(sum ^ letter.charCodeAt(0), 0x01000193);
  return (sum >>> 0).toString(16).padStart(8, "0");
}
/** Les pelotes se posent en spirale, de la plus grosse à la plus petite, sans se toucher. */
function settle(radii: readonly number[], wide: number, tall: number) {
  const done: { x: number; y: number; r: number }[] = [];
  let from = 0;
  for (const r of radii) {
    for (let k = from; ; k++) {
      // L'angle d'or : les essais couvrent le plan sans laisser de bras vides.
      const [turn, far] = [k * 2.39996, 2.6 * Math.sqrt(k)];
      const [x, y] = [wide / 2 + Math.cos(turn) * far * Math.sqrt(wide / tall), tall / 2 + Math.sin(turn) * far * Math.sqrt(tall / wide)];
      if (k > 9000 || done.every((one) => (one.x - x) ** 2 + (one.y - y) ** 2 > (one.r + r + 5) ** 2)) {
        done.push({ x, y, r });
        if (r < 9) from = Math.max(0, k - 60);
        break;
      }
    }
  }
  return done;
}

function Skein() {
  const host = useRef<HTMLDivElement>(null);
  const [numbers, setNumbers] = useState(false);
  const [codes, setCodes] = useState(false);
  const [ours, setOurs] = useState(false);
  const groups = useMemo(() => {
    const all = new Map<string, number[]>();
    FAULTS.forEach((fault, i) => {
      const key = print(fault, numbers, codes, ours);
      const group = all.get(key);
      if (group) group.push(i);
      else all.set(key, [i]);
    });
    return [...all].map(([key, members]) => ({ key, members })).sort((a, b) => b.members.length - a.members.length);
  }, [numbers, codes, ours]);
  const wool = useRef<{ of: unknown; at: { x: number; y: number; r: number }[] }>({ of: null, at: [] });
  const goals = useRef<{ x: number; y: number; r: number }[]>([]);
  useDrawing(host, (c, { width, height, dpr, delta, still }) => {
    c.scale(dpr, dpr);
    const [w, h, s] = [width / dpr, height / dpr, wool.current];
    const stamp = `${groups.length}${groups[0]?.key}${Math.round(w)}`;
    if (s.of !== stamp) {
      s.of = stamp;
      const unit = Math.min(8.4, w / 74, h / 52);
      settle(groups.map(({ members }) => unit * Math.sqrt(members.length)), w, h).forEach((spot, i) => groups[i]?.members.forEach((member) => (goals.current[member] = spot)));
    }
    let moving = false;
    const k = still ? 1 : 1 - Math.exp(-delta * 4.2);
    groups.forEach(({ members }) => {
      members.forEach((i, order) => {
        const goal = goals.current[i] ?? { x: w / 2, y: h / 2, r: 6 };
        const now = (s.at[i] ??= { ...goal });
        now.x += (goal.x - now.x) * k;
        now.y += (goal.y - now.y) * k;
        now.r += (goal.r - now.r) * k;
        moving ||= Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) + Math.abs(goal.r - now.r) > 0.4;
        const fault = FAULTS[i];
        const hue = TEARS[fault?.cause ?? 0]?.hue ?? "#b5122f";
        if (order === 0 && members.length > 4) {
          c.fillStyle = hue;
          c.beginPath();
          c.arc(now.x, now.y, now.r * 0.985, 0, 7);
          c.fill();
          c.fillStyle = "rgb(30 4 10 / 0.42)";
          c.fill();
        }
        // Chaque erreur est un tour de fil : un grand cercle de la pelote, vu de face.
        const [tilt, turn, tone] = [((i * 61) % 97) / 97, ((i * 37) % 89) / 89, ((i * 23) % 31) / 31];
        c.strokeStyle = hue;
        c.lineWidth = Math.max(1.5, Math.min(3.4, now.r * 0.045 + 1.3));
        c.beginPath();
        c.ellipse(now.x, now.y, now.r, Math.max(0.5, now.r * Math.abs(Math.cos(tilt * Math.PI))), turn * Math.PI * 2, 0, members.length > 1 ? Math.PI : 4.4);
        c.stroke();
        c.strokeStyle = tone > 0.5 ? `rgb(255 255 255 / ${(tone - 0.5) * 0.75})` : `rgb(20 0 6 / ${(0.5 - tone) * 0.6})`;
        c.stroke();
      });
    });
    return moving;
  });
  return (
    <Part name="extra" tone="card">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.55fr]">
        <div>
          <Title>Trois cents alertes, c’est souvent trois pelotes</Title>
          <Lead className="mt-5">Chaque bout de fil est une erreur. Leur empreinte dit lesquelles vont ensemble, à condition d’oublier ce qui change à chaque fois.</Lead>
          <div className="mt-7 divide-y divide-(--line) border-y border-(--line)">
            <Flip label={<>Oublier les numéros <span className="text-(--soft)">panier 48213</span></>} on={numbers} onChange={setNumbers} className="min-h-14! rounded-none!" />
            <Flip label={<>Oublier les codes <span className="text-(--soft)">/photos/8f3ac2.jpg</span></>} on={codes} onChange={setCodes} className="min-h-14! rounded-none!" />
            <Flip label={<>Ne garder que nos fichiers <span className="text-(--soft)">sans extension ni bibliothèque</span></>} on={ours} onChange={setOurs} className="min-h-14! rounded-none!" />
          </div>
          <p aria-live="polite" className="mt-6 text-[1.5rem] leading-snug tracking-[-0.02em]"><b className="font-semibold tabular-nums">{groups.length} {groups.length > 1 ? "pelotes" : "pelote"}</b> pour {FAULTS.length} erreurs. <span className="text-(--soft)">{groups.length === 3 ? "Une par cause, exactement." : groups.length === FAULTS.length ? "Autant dire aucune." : "Encore un effort."}</span></p>
        </div>
        <div>
          <div ref={host} aria-hidden className="relative h-[clamp(20rem,40vw,30rem)]" />
          <ul className="mt-4 grid gap-x-8 gap-y-2 text-[0.9375rem] sm:grid-cols-3">{groups.slice(0, 3).map(({ key, members }) => { const one = FAULTS[members[0] ?? 0]; return <li key={key} className="border-t border-(--line) pt-2 leading-snug"><b className="font-semibold tabular-nums">{members.length} erreur{members.length > 1 ? "s" : ""}</b> <span className={join(CODE, "text-(--soft)")}>{key}</span><br />{one && TEARS[one.cause]?.name}</li>; })}</ul>
        </div>
      </div>
    </Part>
  );
}

const scrap = "flex h-44 flex-col justify-center rounded-[10px] bg-(--paper) p-5 text-[1rem] leading-snug";
export function AccrocPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><rect x="1" y="1" width="22" height="22" rx="6" className="fill-(--tint)" /><path d="M7 5v9.5h10c-5.5-.5-8.5-3.5-10-9.5z" fill="#fff" /><path d="M4.5 8h5M4.5 11.5h5M10 12v5M14 12v5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Accroc" mark={mark} links={[["Les accrocs", "#demo"], ["La trousse", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser le fil", "#debut"]} />
      <main>
        <Fitting>
          <h1 className="text-[clamp(3rem,6.6vw,6.25rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em]">Un fil a lâché, on vous montre lequel</h1>
          <Lead className="mt-6 max-w-[27em]!">Accroc attrape les erreurs de votre application, réunit celles qui viennent du même endroit, et remonte jusqu’à la ligne qui a cédé.</Lead>
          <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Poser le fil</Go><Go kind="bare" href="#demo">Voir les trois accrocs</Go></p>
        </Fitting>
        <Skein />
        <Strip
          title="La trousse de couture"
          items={[
            { title: "Le code tel que vous l’avez écrit", text: "Même réduit et mélangé pour la mise en ligne. Le vrai nom, le vrai numéro de ligne.", figure: <div className={join(scrap, CODE, "gap-3")}><span className="text-(--soft) line-through">n(e,t){"{"}return r(e)*(1-t.a){"}"}</span><span className="font-bold">total(panier, remise)</span></div> },
            { title: "Un message, pas deux cents", text: "Le premier accroc vous prévient. Les suivants s’ajoutent au compteur, en silence.", figure: <div className={scrap}><span className="text-[2.5rem] leading-none font-semibold tabular-nums">{KNOWN[0]?.many} erreurs</span><span className="mt-2 text-(--soft)">un message, à une personne</span></div> },
            { title: "La bonne personne, tout de suite", text: "Celle qui connaît ce fichier, d’après vos propres règles. Pas toute l’équipe.", figure: <dl className={join(scrap, "gap-2")}>{[["remise.ts", "Selma"], ["vignette.ts", "Idrissa"], ["rappel.ts", "personne, encore"]].map(([file, who]) => <div key={file} className="flex justify-between gap-4 border-b border-(--line) pb-2 last:border-0 last:pb-0"><dt className={CODE}>{file}</dt><dd className="text-(--soft)">{who}</dd></div>)}</dl> },
            { title: "Un mot pour ceux qui ont vu le trou", text: "Une fois recousu, Accroc sait qui prévenir. Vous relisez, vous envoyez.", figure: <div className={scrap}><p className="rounded-[14px] rounded-es-[4px] bg-(--card) p-4">«&nbsp;C’était nous, pas vous. Votre panier vous attend, la remise aussi.&nbsp;»</p></div> },
            { title: "S’il se rouvre, on vous le dit", text: "Un accroc recousu qui revient n’est pas un nouvel accroc. Il garde son histoire.", figure: <ol className={join(scrap, "gap-2")}>{["Recousu le 3 novembre", "Revenu le 19, avec l’envoi 57", "Recousu le 19, test ajouté"].map((step) => <li key={step} className="border-s-3 border-(--tint) ps-3">{step}</li>)}</ol> },
          ]}
        />
        <ProofWall
          title="Des nouvelles de l’atelier"
          voices={[
            { text: "La moitié de nos alertes venaient d’une extension qui changeait la page. On a coupé un bouton, et le téléphone s’est tu.", who: "Yann Le Goff", role: "développeur chez Marée Bleue" },
            { text: "Je sais enfin répondre à «\u00a0ça ne marche pas\u00a0».", who: "Fatou Ndiaye", role: "service client de La Malle" },
            { text: "Trois ans qu’on cherchait ce bogue du 29 février. Il s’était caché dans un rappel d’anniversaire. Le mien.", who: "Colette Bruyère", role: "directrice technique, Agenda Pivoine" },
            { text: "Le fil des gestes nous a appris que nos clients effacent toujours leur code promo. Maintenant, on le leur garde.", who: "Selim Arslan", role: "produit chez Bazar du Port" },
            { text: "On a remercié la personne qui avait trouvé l’accroc. Elle ne savait pas qu’elle l’avait trouvé.", who: "Hanne Vos", role: "Studio Brindille" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes et ces maisons sont imaginaires."
        />
        <PlanTable
          tone="card"
          title="Au nombre d’erreurs, qu’on vous souhaite petit"
          heads={[{ name: "Aiguille", price: "0\u00a0€" }, { name: "Trousse", price: "26\u00a0€ par mois" }, { name: "Atelier", price: "80\u00a0€ par mois" }]}
          rows={[
            { label: "Erreurs par mois", cells: ["5\u00a0000", "50\u00a0000", "500\u00a0000"] },
            { label: "Personnes dans l’équipe", cells: ["1", "sans limite", "sans limite"] },
            { label: "Le fil des gestes", cells: [true, true, true] },
            { label: "L’envoi suspect", cells: [false, true, true] },
            { label: "Mémoire", cells: ["30 jours", "90 jours", "un an"] },
            { label: "Hébergé chez vous", cells: [false, false, true] },
          ]}
          act="Poser le fil"
          note="Un mauvais jour ne vous coûte rien&nbsp;: au-delà du compte, on garde un exemplaire de chaque accroc et on cesse de compter."
        />
        <FaqLines
          title="Avant de poser le fil"
          items={[
            ["Combien de temps pour l’installer\u00a0?", "Deux lignes dans votre application. La première erreur arrive en général avant le café."],
            ["Que voyez-vous de nos clients\u00a0?", "Des gestes, jamais ce qu’ils écrivent. Un champ rempli devient «\u00a0un champ rempli\u00a0», avant de quitter leur appareil."],
            ["Et si votre service tombe\u00a0?", "Votre application ne s’en aperçoit pas. Les erreurs attendent sur l’appareil et repartent plus tard."],
            ["Faut-il tout recoudre\u00a0?", "Non. Un accroc que personne ne touche peut attendre. Vous le mettez de côté, il reviendra s’il grandit."],
          ]}
        />
        <EndCard
          title="Un trou se voit. Autant le voir avant eux."
          lead="Posez le fil aujourd’hui, vous saurez demain où l’application fatigue."
          act={["Poser le fil", "#haut"]}
          art={<svg viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-4 h-12 w-full"><path d="M-10 48C160 20 320 70 520 44S900 18 1210 50" fill="none" stroke="#b5122f" strokeWidth="3" strokeDasharray="26 15" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>}
        />
      </main>
      <FootGiant name="Accroc" tone="tint" mark={mark} links={[["Les accrocs", "#demo"], ["La trousse", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Accroc, ses clients, ses tarifs et les 332 erreurs sont imaginaires. Les comptes, l’envoi suspect et les empreintes sont calculés dans la page à partir de ces erreurs." />
    </div>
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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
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

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
          </li>
        ))}
      </ul>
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: globalThis.PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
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
