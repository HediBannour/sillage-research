"use client";

import "@fontsource-variable/jost/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
        <Drawer links={links} act={act} className="md:hidden" />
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

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** Une bande qui défile. Elle s'arrête sous le pointeur, ou d'un bouton pour le doigt et le clavier. En mouvement réduit, une liste posée. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // Une rangée couvre au moins l'écran : plus courte, elle laisserait un trou à droite à la fin de chaque tour.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
