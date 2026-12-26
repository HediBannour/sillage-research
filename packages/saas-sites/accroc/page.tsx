"use client";

import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndCard, FootGiant } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useShader, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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
