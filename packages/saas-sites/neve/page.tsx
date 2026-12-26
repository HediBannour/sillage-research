"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useShader, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#f3f9fd",
  card: "#ffffff",
  ink: "#0b2a3d",
  soft: "#3a5868",
  line: "#cbe0ec",
  tint: "#10618c",
  onTint: "#ffffff",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  round: 18,
  press: 999,
  weight: 500,
  track: -0.035,
  lead: 1.02,
  size: 4,
};

// --- Une journée d'exemple : cent trente-neuf requêtes, tirées toujours de la même façon ---
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(29);
/** Combien de requêtes à chaque heure : la nuit, presque rien ; un creux à midi. */
const PACE = [0, 0, 1, 0, 0, 1, 1, 4, 11, 16, 14, 12, 5, 8, 15, 17, 14, 10, 5, 2, 1, 2, 0, 0];
const ASKED = PACE.flatMap((many, hour) => Array.from({ length: many }, () => ({ at: hour * 3600 + Math.floor(roll() * 3600), long: Math.round(20 * Math.exp(roll() * 2.9)) }))).sort((a, b) => a.at - b.at);
const QUARTERS = Array.from({ length: 96 }, (_, i) => ASKED.filter(({ at }) => Math.floor(at / 900) === i).length);
const [RATE, SHELF, MONTH] = [2, 23, 30];
interface Spell {
  from: number;
  busy: number;
  to: number;
}
/** Une taille double le prix et divise la durée par deux. La machine se réveille, travaille, attend `wait` minutes, se rendort. */
function run(size: number, wait: number) {
  const fast = 2 ** size;
  const spells: Spell[] = [];
  let work = 0;
  for (const { at, long } of ASKED) {
    const end = at + Math.max(1, long / fast);
    const last = spells.at(-1);
    if (last && at <= last.to) {
      work += Math.max(0, end - Math.max(at, last.busy));
      last.busy = Math.max(last.busy, end);
      last.to = Math.max(last.to, last.busy + wait * 60);
    } else {
      work += end - at;
      spells.push({ from: at, busy: end, to: end + wait * 60 });
    }
  }
  // Chaque réveil est dû au moins une minute.
  for (const spell of spells) spell.to = Math.min(86400, Math.max(spell.to, spell.from + 60));
  const awake = spells.reduce((sum, { from, to }) => sum + to - from, 0);
  const price = (RATE * fast * MONTH) / 3600;
  // Arrondis ici : le total est la somme des lignes que l'on lit.
  return { spells, awake, used: Math.round(work * price), idle: Math.round((awake - work) * price) };
}
const euros = (value: number) => `${Math.round(value).toLocaleString("fr-FR")}\u00a0€`;
const clock = (minute: number) => `${Math.floor(minute / 60)}\u00a0h\u00a0${String(Math.floor(minute % 60)).padStart(2, "0")}`;

// --- La montagne, coupée net : le ciel, la neige, la glace ---
const SNOW = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes;
uniform float uTime, uDpr, uLine, uHour, uAwake, uBusy, uSnow;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
// Une crête : des pics nets, sans jamais se répéter.
float ridge(float x, float seed) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * (1. - abs(2. * noise(vec2(x + seed, seed * 3.1)) - 1.)); x *= 2.07; a *= .47; } return s; }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr, size = uRes / uDpr;
  float line = uLine - uSnow * 60.;
  float way = clamp((uHour - 5.) / 16., 0., 1.);
  vec2 sun = vec2(size.x * mix(.05, .95, way), line - 20. - sin(way * 3.14159) * min(400., line * .66) * uAwake + (1. - uAwake) * 160.);
  float off = length(px - sun), up = clamp(px.y / line, 0., 1.);

  // Le champ de neige, et la lèvre de la coupe. Rien ne se calcule sous ce qui le cache : ni ciel sous la neige, ni neige sous la glace.
  float hill = line + (fbm(vec2(px.x * .0023, 4.)) - .5) * 74.;
  float lip = hill + 62. + (fbm(vec2(px.x * .011, 7.)) - .5) * 52. + (noise(vec2(px.x * .08, 1.)) - .5) * 7.;
  float d = px.y - lip;
  vec3 c = vec3(0.);
  if (px.y < hill + 1.4) {
    vec3 sky = mix(mix(vec3(.655, .745, .855), vec3(.7, .86, .96), uAwake), mix(vec3(.885, .87, .925), vec3(.995, .965, .89), uAwake), pow(up, 1.5));
    sky = mix(sky, vec3(1., .885, .6), (exp(-off / 100.) * .85 + exp(-off / 430.) * .32) * uAwake);
    float ring = smoothstep(.55, .75, fbm(px * vec2(.0022, .009) + vec2(uTime * .006, 0.)));
    sky = mix(sky, vec3(1.), ring * .34 * (1. - up * .5));
    c = mix(sky, vec3(1., .99, .915), smoothstep(41., 38., off));

    // Trois chaînes, de la plus lointaine à la plus proche. Chaque sommet est un cône ; le plus bas passe devant.
    for (int i = 0; i < 3; i++) {
      float k = float(i), seed = 3. + k * 11., cell = 230. - k * 34., tall = 380. - k * 92., foot = line + 34. + k * 4.;
      float x = px.x + (noise(vec2(px.x * .035, seed)) - .5) * 26. + (noise(vec2(px.x * .11, seed)) - .5) * 9.;
      float high = 1e3, at = 0., top = 0., many = 0.;
      for (int j = -2; j < 3; j++) {
        float n = floor(x / cell) + float(j), a = (n + .2 + .6 * hash(vec2(n, seed))) * cell;
        // Le sommet reste borné : hors du cadre d’un téléphone, une montagne deviendrait géante et couvrirait le ciel.
        float tip = tall * mix(.58, 1., smoothstep(360., 1000., size.x)) * (.36 + 1.25 * min(.56, abs(a / size.x - .5))) * (.55 + .45 * hash(vec2(n, seed + 5.)));
        float y = foot - tip + abs(x - a) * (.62 + .30 * hash(vec2(n, seed + 9.)));
        if (px.y < y) continue;
        many += 1.;
        if (tip < high) { high = tip; at = a; top = y; }
      }
      if (many < 1.) continue;
      // L'arête descend du sommet en zigzag : d'un côté le soleil, de l'autre l'ombre bleue, et les couloirs entre les deux.
      float fall = max(1., px.y - foot + high);
      float crest = at + ((noise(vec2(fall * .03, at)) - .5) * 1.1 + (noise(vec2(fall * .11, at + 3.)) - .5) * .35) * fall * .8;
      float u = (px.x - crest) / (fall + 12.);
      float gully = noise(vec2(u * 9. + at, fall * .016)) * .65 + noise(vec2(u * 23. + at, fall * .03)) * .35;
      float side = smoothstep(-.05, .05, u * sign(sun.x - at) + (gully - .5) * .55);
      vec3 rock = mix(mix(vec3(.53, .67, .83), vec3(.42, .59, .77), k * .5), mix(vec3(.78, .84, .92), vec3(1., .975, .925), uAwake), side);
      rock = mix(rock, vec3(.27, .37, .49), smoothstep(.60, .70, noise(vec2(u * 14. + at, fall * .045))) * smoothstep(4., 26., px.y - top) * smoothstep(150., 60., fall) * .7);
      c = mix(mix(rock, sky, .50 - k * .20), c, smoothstep(1.2, 0., px.y - top) * step(many, 1.));
    }
  }
  if (px.y > hill && d < 1.6) {
    float far = (px.y - hill) / 62.;
    float dune = fbm(vec2(px.x * .0052 + far * .7, far * 2.4));
    vec3 snow = mix(vec3(.78, .88, .955), vec3(1.), smoothstep(.34, .58, dune));
    snow += vec3(.16, .07, -.10) * exp(-pow((px.x - sun.x) / 300., 2.)) * uAwake * (1. - far * .5);
    snow = mix(snow, vec3(.80, .85, .93), (1. - uAwake) * .45);
    float spark = step(.9965, hash(floor(px / 1.8)));
    snow += spark * (.4 + .6 * sin(uTime * 2. + hash(floor(px / 1.8) + 3.) * 40.)) * uAwake * .5;
    c = mix(c, snow, smoothstep(0., 1.4, px.y - hill));
  }
  if (d > 0.) {
    // La tranche : poudreuse, névé, glace. Les couches s'amincissent en descendant, comme dans un vrai glacier.
    float s = max(0., d + ((fbm(px * vec2(.0032, .0060)) - .5) * 96. + (noise(px * vec2(.028, .05)) - .5) * 8.) * smoothstep(0., 90., d));
    float t = d / max(200., size.y - lip);
    vec3 ice = mix(vec3(.985, .995, 1.), vec3(.8, .91, .965), smoothstep(0., .10, t));
    ice = mix(ice, vec3(.47, .735, .885), smoothstep(.06, .34, t));
    ice = mix(ice, vec3(.19, .505, .705), smoothstep(.28, .66, t));
    ice = mix(ice, vec3(.063, .38, .549), smoothstep(.6, .97, t));
    float q = s * .032 + s * s * .000050, id = floor(q), f = fract(q);
    ice *= 1. + (hash(vec2(id, 5.)) - .5) * .13;
    ice *= 1. - .20 * smoothstep(.80, 1., f) * smoothstep(1., .985, f);
    float dust = step(.84, hash(vec2(id, 9.))) * smoothstep(.0, .25, f) * smoothstep(1., .55, f);
    ice = mix(ice, ice * vec3(.80, .74, .66), dust * .55);
    // Le jour traverse la glace sous le soleil, et file en rayons quand on calcule.
    float reach = exp(-d / 330.) * exp(-pow((px.x - sun.x) / 420., 2.)) * uAwake;
    float ray = pow(fbm(vec2((px.x - sun.x) / (d + 190.) * 8., uTime * .07)), 2.4) * 3.2;
    ice += vec3(.30, .30, .18) * reach * (.55 + ray * uBusy);
    float vein = abs(noise(vec2(px.x * .0052 + fbm(px * .006) * 1.6, px.y * .0013 + 3.)) - .5);
    float open = smoothstep(26., 150., d);
    ice += .15 * smoothstep(.04, .012, vein) * open;
    ice = mix(ice, ice * vec3(.34, .52, .66), smoothstep(.0125, .002, vein) * open * .85);
    vec2 g = floor(px / 13.); vec2 at = (g + .25 + .5 * vec2(hash(g), hash(g + 5.))) * 13.;
    ice += step(.86, hash(g + 11.)) * smoothstep(1.7, .8, length(px - at)) * .30 * smoothstep(.10, .4, t);
    ice *= 1. - .22 * exp(-d / 9.);
    ice = mix(ice, vec3(.063, .38, .549), smoothstep(size.y - 130., size.y - 4., px.y));
    c = mix(c, ice, smoothstep(0., 1.6, d));
  }
  // Il neige toujours un peu : des données arrivent.
  for (int i = 0; i < 3; i++) {
    float k = float(i), wide = 74. - k * 18.;
    vec2 p = px / wide + vec2(sin(uTime * .35 + k * 2.) * .35 + k * .37, -uTime * (.62 - k * .11));
    vec2 g = floor(p); float h = hash(g + k * 31.);
    vec2 at = .5 + (vec2(hash(g + 1.7), hash(g + 8.3)) - .5) * .7; at.x += .12 * sin(uTime * 1.3 + h * 30.);
    c = mix(c, vec3(1.), step(h, .42) * smoothstep(.034, .012, length(fract(p) - at)) * smoothstep(12., 0., d) * .92);
  }
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) * .012, 1.);
}`;

const SIZES = [["0", "XS"], ["1", "S"], ["2", "M"], ["3", "L"]] as const;

function Glacier() {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const [size, setSize] = useState<(typeof SIZES)[number][0]>("1");
  const [wait, setWait] = useState(10);
  const [store, setStore] = useState(8);
  const [minute, setMinute] = useState(585);
  const day = useMemo(() => run(Number(size), wait), [size, wait]);
  const awake = day.spells.some(({ from, to }) => minute * 60 >= from && minute * 60 < to);
  const asked = QUARTERS[Math.floor(minute / 15)] ?? 0;
  const seen = useRef({ hour: 9.75, awake: 1, busy: 0.6, snow: 0.13 });
  useShader(scene, SNOW, ({ gl, uniform, width, delta, dpr }) => {
    const [s, k] = [seen.current, calm ? 1 : 1 - Math.exp(-delta * 2.6)];
    s.hour += (minute / 60 - s.hour) * (calm ? 1 : 1 - Math.exp(-delta * 5));
    s.awake += ((awake ? 1 : 0) - s.awake) * k;
    s.busy += ((awake ? Math.min(1, 0.25 + asked / 7) : 0) - s.busy) * k;
    s.snow += (Math.sqrt(store / 60) - s.snow) * k;
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uLine"), (panel.current?.offsetTop ?? 800) - Math.min(230, (width / dpr) * 0.5));
    gl.uniform1f(uniform("uHour"), s.hour);
    gl.uniform1f(uniform("uAwake"), s.awake);
    gl.uniform1f(uniform("uBusy"), s.busy);
    gl.uniform1f(uniform("uSnow"), s.snow);
  }, 1.25);
  useTour(panel, [
    [1600, () => setMinute(690)],
    [900, () => setMinute(810)],
    [1500, () => setWait(5)],
    [500, () => setWait(1)],
    [2300, () => setStore(24)],
    [600, () => setStore(40)],
    [2300, () => setMinute(1290)],
    [2600, () => { setStore(8); setMinute(945); }],
  ], 0.25);

  const shelf = store * SHELF;
  const parts = [
    { name: "Stockage", text: `${store}\u00a0To, soleil ou pas`, cost: shelf, fill: "#3f8fc0" },
    { name: "Calcul utile", text: "le temps où l’on répond", cost: day.used, fill: "#c28500" },
    { name: "Calcul à vide", text: "le temps où l’on attend", cost: day.idle, fill: "repeating-linear-gradient(115deg,#c28500 0 3px,#f7e2ae 3px 7px)" },
  ];
  const sum = shelf + day.used + day.idle;
  const shown = useGlide(sum, 600);
  const larger = run(Number(size) + 1, wait);
  const point = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === "mouse") setMinute(Math.min(1425, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * 96) * 15)));
  };
  const state = awake ? `réveillé, ${asked ? `${asked} requête${asked > 1 ? "s" : ""} dans le quart d’heure` : "en train d’attendre"}` : "endormi, rien ne se paie";
  return (
    <section ref={host} data-part="hero" className="relative isolate -mt-20 bg-[linear-gradient(#cfe6f5_0,#fdf6e6_30%,#d8ebf6_38%,#79bade_60%,#10618c)] px-5 pt-32 pb-36 sm:px-8 lg:px-12 lg:pt-34">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-10 overflow-hidden" />
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-[clamp(2.75rem,8vw,7rem)] leading-[1.03] font-(--title-weight) tracking-[-0.045em]">Stockez la neige, louez le soleil</h1>
        <p className="mx-auto mt-5 max-w-[34em] text-[1.125rem] leading-snug sm:text-[1.25rem]">Un entrepôt de données où garder coûte peu, et où l’on ne paie le calcul que le temps qu’il brille.</p>
        <p className="mt-6"><Go href="#debut">Ouvrir un entrepôt</Go></p>
      </div>
      <div ref={panel} id="demo" data-part="demo" className="mx-auto mt-[clamp(20rem,31vw,28rem)] grid max-w-(--wide) scroll-mt-40 gap-x-12 gap-y-9 rounded-(--round) bg-(--card) p-5 shadow-[0_50px_90px_-30px_rgb(4_34_54/0.75)] sm:p-9 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
            <h2 className="text-[1.625rem] leading-tight font-medium tracking-[-0.02em]">Un jour ordinaire, {ASKED.length} requêtes</h2>
            <p className="text-[1.0625rem] tabular-nums"><b className="me-2 font-semibold">{clock(minute)}</b>{state}</p>
          </div>
          <div className="relative mt-5 h-36">
            <svg viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
              <rect width="1440" height="100" fill="#dbeaf4" />
              {day.spells.map(({ from, to }) => <rect key={from} x={from / 60} width={Math.max(1, (to - from) / 60)} height="100" fill="#ffd76a" />)}
              {QUARTERS.map((many, i) => many > 0 && <rect key={i} x={i * 15 + 3} width="9" y={100 - many * 11} height={many * 11} fill="#0b2a3d" />)}
            </svg>
            <span aria-hidden style={{ left: `${(minute / 1440) * 100}%` }} className="absolute -top-2 bottom-0 w-0.5 bg-(--tint) transition-[left] duration-200 motion-reduce:transition-none"><span className="absolute -top-2 -left-[7px] size-4 rounded-full border-3 border-[#fff] bg-(--tint)" /></span>
            <input type="range" min={0} max={1425} step={15} value={minute} onChange={(event) => setMinute(event.currentTarget.valueAsNumber)} onPointerMove={point} aria-label="Heure de la journée" aria-valuetext={`${clock(minute)}, ${state}`} className="peer absolute inset-0 size-full cursor-ew-resize appearance-none opacity-0" />
            <span aria-hidden className="pointer-events-none absolute -inset-1 rounded-[6px] peer-focus-visible:outline-2 peer-focus-visible:outline-(--ink)" />
          </div>
          <p aria-hidden className="mt-2 flex justify-between text-[0.9375rem] text-(--soft) tabular-nums">{[0, 6, 12, 18, 24].map((hour) => <span key={hour}>{`${hour}\u00a0h`}</span>)}</p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem]">
            {[["#ffd76a", `réveillé, ${clock(day.awake / 60)} en tout`], ["#dbeaf4", "endormi"], ["#0b2a3d", `requêtes par quart d’heure, ${Math.max(...QUARTERS)} au plus`]].map(([fill, text]) => <li key={text} className="flex items-center gap-2"><span aria-hidden style={{ background: fill }} className="size-3.5 rounded-[3px]" />{text}</li>)}
          </ul>
          <table className="sr-only"><caption>Requêtes par heure</caption><tbody>{PACE.map((many, hour) => <tr key={hour}><th scope="row">{`${hour}\u00a0h`}</th><td>{many}</td></tr>)}</tbody></table>
          <div className="mt-8 grid gap-x-10 gap-y-6 border-t border-(--line) pt-7 md:grid-cols-[auto_1fr_1fr]">
            <div>
              <p className="mb-2 text-[0.9375rem]">Puissance, {RATE * 2 ** Number(size)}&nbsp;€ l’heure</p>
              <Choice label="Puissance" options={SIZES} value={size} onChange={setSize} item="px-3.5! min-w-12" />
            </div>
            <Dial label="S’endort après" shown={`${wait}\u00a0min`} value={wait} min={1} max={60} onChange={setWait} />
            <Dial label="Neige stockée" shown={`${store}\u00a0To`} value={store} min={1} max={60} onChange={setStore} />
          </div>
        </div>
        <div className="flex flex-col lg:border-s lg:border-(--line) lg:ps-10">
          <p className="text-[1.0625rem]">À ce rythme, par mois</p>
          <p className="mt-1 font-(family-name:--display) text-[clamp(3rem,5vw,4.25rem)] leading-none font-medium tracking-[-0.045em] tabular-nums">{euros(shown)}</p>
          <div aria-hidden className="mt-5 flex h-6 gap-0.5 overflow-hidden rounded-[4px]">{parts.map(({ name, cost, fill }) => <span key={name} style={{ background: fill, flexGrow: cost }} className="min-w-0.5 transition-[flex-grow] duration-500 motion-reduce:transition-none" />)}</div>
          <dl className="mt-4">
            {parts.map(({ name, text, cost, fill }) => (
              <div key={name} className="grid grid-cols-[1fr_auto] items-baseline gap-x-2 border-b border-(--line) py-2.5">
                <dt className="relative ps-7 leading-snug"><span aria-hidden style={{ background: fill }} className="absolute start-0 top-1 size-3.5 rounded-[3px]" /><b className="font-semibold">{name}</b><br /><span className="text-[0.9375rem] text-(--soft)">{text}</span></dt>
                <dd className="text-[1.125rem] font-semibold tabular-nums">{euros(cost)}</dd>
              </div>
            ))}
          </dl>
          <p aria-live="polite" className="mt-auto pt-4 leading-snug">{day.idle > day.used ? (wait > 1 ? "Vous payez surtout l’attente. Endormez plus tôt." : "Vous payez surtout l’attente. Prenez plus petit.") : "Vous payez surtout du travail. C’est le but."}{" "}<span className="text-(--soft)">Une taille de plus répondrait deux fois plus vite, pour {euros(larger.used + larger.idle - day.used - day.idle)} de plus.</span></p>
        </div>
      </div>
    </section>
  );
}

// --- La carotte : dix mille ventes, tassées pour de vrai --------------------
const LANDS = ["France", "Belgique", "Suisse", "Canada", "Luxembourg"];
const SOLD = Array.from({ length: 10000 }, () => ({ day: `2026-11-${String(1 + Math.floor(roll() * 30)).padStart(2, "0")}`, country: LANDS[Math.min(4, Math.floor(roll() ** 2.2 * 5))] ?? "France", rating: String(1 + Math.floor(roll() ** 0.5 * 5)), amount: (Math.round(roll() ** 2 * 40000) / 100).toFixed(2) }));
type Field = keyof (typeof SOLD)[number];
const FIELDS = [["day", "Jour"], ["country", "Pays"], ["rating", "Note"], ["amount", "Montant"]] as const;
const ORDERS = { arrival: [], country: ["country"], day: ["day", "country"] } as const satisfies Record<string, readonly Field[]>;
type Order = keyof typeof ORDERS;
const SORTS = [["arrival", "Comme elles arrivent"], ["country", "Rangées par pays"], ["day", "Par jour, puis par pays"]] as const;

/** Les trois façons de tasser une colonne ; on garde la plus petite. Un octet de séparation par valeur dans le texte d'origine. */
function squeeze(values: readonly string[], number: boolean) {
  const words = [...new Set(values)].sort();
  const bytes = (list: readonly string[]) => list.reduce((sum, one) => sum + one.length + 1, 0);
  const runs = values.reduce((sum, one, i) => sum + (one === values[i - 1] ? 0 : 1), 0);
  const raw = bytes(values);
  const ways = [
    { size: number ? values.length * 2 : raw, how: number ? "en centimes, sur deux octets" : "tel quel" },
    { size: bytes(words) + Math.ceil((values.length * Math.ceil(Math.log2(words.length))) / 8), how: `un lexique de ${words.length.toLocaleString("fr-FR")} mots` },
    { size: bytes(words) + runs * 3, how: `${runs.toLocaleString("fr-FR")} répétitions` },
  ].sort((a, b) => a.size - b.size);
  const rank = new Map(words.map((word, i) => [word, words.length > 1 ? i / (words.length - 1) : 0]));
  return { raw, size: ways[0]?.size ?? raw, how: ways[0]?.how ?? "", shades: values.map((one) => rank.get(one) ?? 0) };
}
/** Dix mille valeurs, un pixel chacune, de bas en haut : triées, elles font des strates. */
function layers(shades: readonly number[]): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [40, 250];
  const ink = sheet.getContext("2d");
  const image = ink?.createImageData(40, 250);
  if (!ink || !image) return sheet;
  shades.forEach((shade, i) => {
    const at = ((249 - Math.floor(i / 40)) * 40 + (i % 40)) * 4;
    image.data.set([255 - shade * 150, 255 - shade * 78, 255 - shade * 26, 255], at);
  });
  ink.putImageData(image, 0, 0);
  return sheet;
}

function Cores() {
  const host = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<Order>("arrival");
  const columns = useMemo(() => {
    const keys: readonly Field[] = ORDERS[order];
    const rows = [...SOLD].sort((a, b) => keys.reduce((found, key) => found || a[key].localeCompare(b[key]), 0));
    return FIELDS.map(([key]) => squeeze(rows.map((row) => row[key]), key === "amount"));
  }, [order]);
  const most = Math.max(...columns.map(({ raw }) => raw));
  const drawn = useRef<{ of: unknown; sheets: HTMLCanvasElement[]; before: HTMLCanvasElement[]; high: number[]; at: number }>({ of: null, sheets: [], before: [], high: [], at: 1 });
  useDrawing(host, (c, { width, height, dpr, delta, still }) => {
    c.scale(dpr, dpr);
    const [w, h, s] = [width / dpr, height / dpr, drawn.current];
    if (s.of !== columns) Object.assign(s, { of: columns, before: s.sheets, sheets: columns.map(({ shades }) => layers(shades)), at: s.sheets.length ? 0 : 1 });
    s.at = still ? 1 : Math.min(1, s.at + delta / 1.3);
    const lane = w / 4;
    const r = Math.min(52, lane * 0.2);
    const [flat, base, room] = [r * 0.3, h - r * 0.3 - 4, h - r * 0.6 - 12];
    const tube = (x: number, high: number, sheet: HTMLCanvasElement | undefined, from: number, fill: string) => {
      // Par tranches verticales : le bas de chaque strate suit la rondeur de la carotte.
      for (let i = 0; i < 40; i++) {
        const at = ((i + 0.5) / 20 - 1) * r;
        const drop = flat * Math.sqrt(1 - (at / r) ** 2);
        c.fillStyle = fill;
        if (sheet) c.drawImage(sheet, i, 250 * (1 - from), 1, 250 * from, x + at - r / 40, base + drop - high * from, r / 20 + 0.6, high * from);
        else c.fillRect(x + at - r / 40, base + drop - high, r / 20 + 0.6, high);
      }
      const round = c.createLinearGradient(x - r, 0, x + r, 0);
      [[0, "rgb(4 40 66 / 0.55)"], [0.28, "rgb(255 255 255 / 0.16)"], [0.62, "rgb(4 40 66 / 0.06)"], [1, "rgb(4 40 66 / 0.62)"]].forEach(([stop, tone]) => round.addColorStop(Number(stop), String(tone)));
      c.fillStyle = round;
      c.beginPath();
      c.moveTo(x - r, base - high);
      c.lineTo(x - r, base);
      c.ellipse(x, base, r, flat, 0, Math.PI, 0, true);
      c.lineTo(x + r, base - high);
      c.ellipse(x, base - high, r, flat, 0, 0, Math.PI);
      c.fill();
    };
    const lid = (x: number, y: number, fill: string) => {
      c.beginPath();
      c.ellipse(x, y, r, flat, 0, 0, 7);
      c.fillStyle = fill;
      c.fill();
    };
    c.imageSmoothingEnabled = false;
    let moving = s.at < 1;
    columns.forEach(({ raw, size }, i) => {
      const [left, right] = [lane * (i + 0.5) - r - 5, lane * (i + 0.5) + r + 5];
      const tall = (raw / most) * room;
      lid(left, base + 7, "rgb(3 34 56 / 0.35)");
      lid(right, base + 7, "rgb(3 34 56 / 0.35)");
      if (s.at < 1) tube(left, tall, s.before[i], 1, "#fff");
      tube(left, tall, s.sheets[i], s.at, "#fff");
      lid(left, base - tall, "#ffffff");
      const goal = (size / most) * room;
      const high = (s.high[i] = still || s.high[i] === undefined ? goal : (s.high[i] ?? 0) + (goal - (s.high[i] ?? 0)) * (1 - Math.exp(-delta * 5)));
      moving ||= Math.abs(goal - high) > 0.3;
      c.setLineDash([3, 5]);
      c.strokeStyle = "rgb(255 255 255 / 0.4)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(right - r, base);
      c.lineTo(right - r, base - tall);
      c.ellipse(right, base - tall, r, flat, 0, Math.PI, Math.PI * 3);
      c.moveTo(right + r, base - tall);
      c.lineTo(right + r, base);
      c.stroke();
      c.setLineDash([]);
      tube(right, Math.max(1.5, high), undefined, 1, "#5db9ea");
      lid(right, base - Math.max(1.5, high), "#c9ecff");
    });
    return moving;
  });
  const [before, after] = [columns.reduce((sum, { raw }) => sum + raw, 0), columns.reduce((sum, { size }) => sum + size, 0)];
  return (
    <Part name="extra" tone="tint">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <Title>Sous son propre poids, la neige devient glace</Title>
        <Lead>Un mètre cube de poudreuse pèse 50 à 70 kilos. Tassé en névé, plus de 400. Devenu glace, 830 à 917. Vos colonnes font pareil&nbsp;: rangées, elles se tassent.</Lead>
      </div>
      <Choice label="Ranger les ventes" options={SORTS} value={order} onChange={setOrder} className="mt-9" />
      <div ref={host} aria-hidden className="relative mt-8 h-[clamp(17rem,38vw,29rem)]" />
      <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-6 text-center sm:grid-cols-4">
        {FIELDS.map(([key, name], i) => <li key={key}><b className="text-[1.25rem] font-semibold">{name}</b><br /><span className="tabular-nums">{columns[i]?.raw.toLocaleString("fr-FR")} octets, puis {columns[i]?.size.toLocaleString("fr-FR")}</span><br /><span className="text-(--soft)">{columns[i]?.how}</span></li>)}
      </ul>
      <p aria-live="polite" className="mt-10 border-t border-(--line) pt-6 text-[clamp(1.375rem,2.6vw,2rem)] leading-snug tracking-[-0.02em]">Dix mille ventes tiennent dans {(after / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ko au lieu de {Math.round(before / 1000)}, soit {(before / after).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} fois moins. <span className="text-(--soft)">Compté ici, sur des ventes d’exemple. Une carotte pour ce qui entre, une pour ce qui reste.</span></p>
    </Part>
  );
}

/** Trois lignes de crête, pour fermer la page comme elle s'est ouverte. */
const CRESTS = [0, 1, 2].map((k) => {
  const next = dice(70 + k * 7);
  let d = "M0 300";
  for (let x = 0; x <= 1440; x += 48 - k * 8) d += `L${x} ${(70 + k * 72 + next() * (120 - k * 26)).toFixed(0)}`;
  return `${d}L1440 300Z`;
});

export function NevePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-8"><circle cx="16.5" cy="7" r="4.5" fill="#e9a600" /><path d="M1 21L9 7l4.5 7.5L16 11l7 10z" className="fill-(--tint)" /><path d="M9 7l3 5-2 1.5-1.5-1.5L6 12.3z" fill="#fff" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Névé" mark={mark} links={[["La journée", "#demo"], ["L’entrepôt", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un entrepôt", "#debut"]} />
      <main>
        <Glacier />
        <Cores />
        <Spec
          title="Une seule montagne, chacun son soleil"
          lead="Le névé est la neige qui a passé l’été&nbsp;: celle que l’on garde. Le reste de l’entrepôt découle de là."
          items={[
            { title: "Un calcul par équipe", text: "La comptabilité clôture son mois pendant que le marketing explore. Même table, deux machines, personne n’attend." },
            { title: "Hier, à midi", text: "Une table effacée à 12\u00a0h\u00a004 se relit telle qu’elle était à 12\u00a0h\u00a003. Les couches d’avant restent là trente jours." },
            { title: "Prêter sans copier", text: "Un partenaire lit votre table, à jour, depuis chez lui, avec son propre soleil. Vous fermez l’accès, il ne garde rien." },
            { title: "Un plafond qui tient", text: "Vous fixez une somme. À 80\u00a0%, un message. À 100\u00a0%, le soleil se couche, et la neige reste au froid." },
            { title: "Des fichiers ouverts", text: "Vos tables sont écrites en Parquet, dans votre propre espace. Le jour où vous partez, elles y sont déjà." },
          ]}
        />
        <ProofBand names={["Refuge du Goléon", "Lunetterie Baud", "Caisse des Alpages", "Radio Verglas", "Transports Mirande", "Musée de l’Hiver"]} note="Ces maisons sont imaginaires, comme la journée et les ventes d’exemple." />
        <PlanTable
          title="Le prix du froid, le prix du chaud"
          heads={[{ name: "Poudreuse", price: "2\u00a0€ l’heure" }, { name: "Névé", price: "3\u00a0€ l’heure" }, { name: "Glacier", price: "Sur devis" }]}
          rows={[
            { label: "Stockage, par To et par mois", cells: ["23\u00a0€", "23\u00a0€", "19\u00a0€"] },
            { label: "Facturé à la seconde", cells: [true, true, true] },
            { label: "Relire une table d’avant", cells: ["7 jours", "30 jours", "90 jours"] },
            { label: "Un calcul par équipe", cells: ["2", "sans limite", "sans limite"] },
            { label: "Plafond de dépense", cells: [true, true, true] },
            { label: "Vos propres clés de chiffrement", cells: [false, false, true] },
          ]}
          act="Ouvrir un entrepôt"
          note="Le tarif horaire est celui de la taille XS&nbsp;; chaque taille au-dessus le double. Un réveil compte au moins une minute."
        />
        <FaqOpen
          title="Avant la première chute"
          tone="card"
          items={[
            ["Faut-il choisir une taille à l’avance\u00a0?", "Non. On la change entre deux requêtes. Deux fois plus grand répond deux fois plus vite\u00a0: à travail égal, la note est la même, c’est l’attente qui la fait grimper."],
            ["Et si tout le monde interroge en même temps\u00a0?", "Chaque équipe a sa machine. Si l’une déborde, une jumelle se lève à côté, puis se recouche."],
            ["Combien de temps prend un réveil\u00a0?", "Une à deux secondes. On le sent sur la première question du matin, pas sur les suivantes."],
            ["Où dorment les données\u00a0?", "Dans la région que vous choisissez, chiffrées, sur trois sites. Elles n’en sortent pas sans votre accord."],
          ]}
        />
        <EndPoster
          title="Laissez neiger"
          act={["Ouvrir un entrepôt", "#haut"]}
          art={<svg viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden className="pointer-events-none relative start-1/2 mt-6 -mb-(--air) block h-[15rem] w-screen max-w-none -translate-x-1/2 sm:h-[max(20rem,21vw)]">{CRESTS.map((d, k) => <path key={k} d={d} fill={["#dcecf6", "#bcdbec", "#8fc3de"][k]} />)}</svg>}
        />
      </main>
      <FootLine name="Névé" mark={mark} links={[["La journée", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration&nbsp;: Névé, ses clients et ses tarifs sont imaginaires. La facture et la compression sont calculées dans la page. Les densités de la neige, du névé et de la glace sont celles des glaciologues." />
    </div>
  );
}
