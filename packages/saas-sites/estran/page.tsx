"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#d7ebf0",
  card: "#edf7f9",
  ink: "#08303c",
  soft: "#33596a",
  line: "#a6cbd4",
  tint: "#06607a",
  onTint: "#ffffff",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 20,
  press: 999,
  weight: 680,
  track: -0.045,
  lead: 1.02,
  size: 3.75,
};

// --- Le jeu d'exemple : 1 400 personnes tirées au sort, suivies vingt-quatre semaines. ---
const DEEDS = [["opened", "ouvert l’application", 1], ["rated", "noté une recette", 2], ["invited", "invité quelqu’un", 4], ["paid", "payé", 8]] as const;
const SCREENS = [["all", "sur tous les appareils"], ["phone", "sur téléphone"], ["computer", "sur ordinateur"]] as const;
const PATHS = [["all", "d’où qu’elles viennent"], ["friend", "venues par un ami"], ["search", "venues par une recherche"], ["ad", "venues par une annonce"]] as const;
type Deed = (typeof DEEDS)[number][0];
type Screen = (typeof SCREENS)[number][0];
type Path = (typeof PATHS)[number][0];
interface Person {
  id: number;
  on: Screen;
  from: Exclude<Path, "all">;
  /** Sa première semaine, et ce qu'elle a fait chaque semaine : un bit par geste. */
  since: number;
  did: number[];
}
/** Un dé à graine : la même plage pour tout le monde, à chaque visite. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(24);
const STAY = { friend: 0.93, search: 0.87, ad: 0.74 } as const;
const PEOPLE: Person[] = Array.from({ length: 1400 }, (_, id) => {
  const since = Math.floor(roll() ** 0.8 * 34) - 10;
  const on = roll() < 0.62 ? "phone" : "computer";
  const from = roll() < 0.12 + (since + 10) * 0.012 ? "friend" : roll() < 0.6 ? "search" : "ad";
  const taste = 0.75 + roll() * 0.5;
  const did = Array.from({ length: 24 }, (_, week) => {
    const age = week - since;
    if (age < 0 || roll() > (age === 0 ? 1 : (0.22 + 0.78 * STAY[from] ** age) * 0.9)) return 0;
    // L'accident à trouver : une nouvelle page de paiement, mal passée sur téléphone.
    const broken = on === "phone" && week >= 19 ? 0.28 : 1;
    return 1 | (roll() < 0.46 * taste ? 2 : 0) | (roll() < (from === "friend" ? 0.3 : 0.16) * taste ? 4 : 0) | (roll() < 0.24 * taste * broken ? 8 : 0);
  });
  return { id, on, from, since, did };
});
const GESTURES = PEOPLE.reduce((sum, one) => sum + one.did.reduce((all, week) => all + DEEDS.filter(([, , bit]) => week & bit).length, 0), 0);
/** Combien de personnes, semaine par semaine : les douze d'avant, puis les douze dernières. */
const weekly = (deed: Deed, on: Screen, from: Path) => {
  const bit = DEEDS.find(([key]) => key === deed)?.[2] ?? 1;
  const kept = PEOPLE.filter((one) => (on === "all" || one.on === on) && (from === "all" || one.from === from));
  return Array.from({ length: 24 }, (_, week) => kept.filter((one) => (one.did[week] ?? 0) & bit).length);
};
/** Le haut de l'axe : un nombre rond, juste au-dessus du plus grand. */
const roof = (most: number) => [10, 20, 40, 60, 80, 100, 120, 160, 200, 300, 400, 600, 800].find((n) => n >= most) ?? 1000;
const spaced = (n: number) => n.toLocaleString("fr-FR");

/** Où commence le zéro, et la hauteur de l'axe, en part de `uSea`, la hauteur laissée à la mer. Le shader et les étiquettes partagent ces nombres. */
const ZERO = 0.13;
const REACH = 0.46;
const BEACH = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes;
uniform float uTime, uDpr, uSea, uNow[12], uOld[12];
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
// La case la plus proche : sa distance, l'écart avec la suivante, son numéro.
vec3 cells(vec2 p) {
  vec2 i = floor(p), f = fract(p); float a = 8., b = 8., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), r = g + vec2(hash(i + g), hash(i + g + 17.3)) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = hash(i + g + 4.7); } else if (d < b) b = d;
  }
  return vec3(sqrt(a), sqrt(b) - sqrt(a), id);
}
// Une courbe lisse qui passe exactement par les douze valeurs.
float along(float v[12], float x) {
  float s = clamp(x * 12. - .5, 0., 10.999); int i = int(s); float f = s - float(i);
  float b = v[i], c = v[i + 1], a = i > 0 ? v[i - 1] : b, d = i < 10 ? v[i + 2] : c;
  float f2 = f * f, f3 = f2 * f;
  return (2. * f3 - 3. * f2 + 1.) * b + (f3 - 2. * f2 + f) * (c - a) * .5 + (3. * f2 - 2. * f3) * c + (f3 - f2) * (d - b) * .5;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, px = gl_FragCoord.xy / uDpr;
  vec2 size = uRes / uDpr;
  float swash = sin(uTime * .5 + px.x * .005) * 5. + sin(uTime * .83 + px.x * .011) * 2.5;
  float lobes = (fbm(vec2(px.x * .012, uTime * .06)) - .5) * 20. + (noise(vec2(px.x * .06, uTime * .2)) - .5) * 5.;
  float h = (${ZERO} + ${REACH} * along(uNow, uv.x)) * uSea;
  float k = (along(uNow, uv.x + .006) - along(uNow, uv.x - .006)) * ${REACH} * uSea / (.012 * size.x);
  // Près du bord, la distance suit la pente ; vers le large, la courbe s'adoucit, comme le font les vagues.
  float mean = 0.; for (int i = -2; i <= 2; i++) mean += along(uNow, uv.x + float(i) * .09) * .2;
  float loose = smoothstep(10., 240., h - px.y); k *= 1. - loose;
  float d = (px.y - mix(h, (${ZERO} + ${REACH} * mean) * uSea, loose) - (lobes + swash) * (1. - .6 * loose));
  // Côté sable, la pente est bornée : sinon le sable mouillé s'étire en aiguille au-dessus d'une chute.
  d /= sqrt(1. + (d > 0. ? min(k * k, 1.6) : k * k));

  // Le sable : son grain, ses rides, puis la bande mouillée que la dernière vague a laissée.
  float broad = fbm(px * .006);
  vec3 sand = mix(vec3(.945, .878, .745), vec3(.885, .795, .64), broad);
  float ripple = sin(px.y * .2 + fbm(px * .011) * 11. + px.x * .03);
  sand *= 1. + ripple * .016 * smoothstep(.35, .7, fbm(px * .008 + 9.));
  sand *= .965 + .07 * hash(floor(gl_FragCoord.xy / max(1., uDpr * .75)));
  float reach = 46. + (fbm(vec2(px.x * .016, 3.)) - .5) * 44.;
  float wet = smoothstep(reach + 1.5, reach - 1.5, d) * .55 + smoothstep(reach, 0., d) * .45;
  sand = mix(sand, vec3(.69, .585, .435) * (.97 + .05 * broad), clamp(wet, 0., 1.) * .8);
  sand = mix(sand, vec3(.80, .86, .85), smoothstep(26., 0., d) * .4);
  // Une ombre fine au bord : l'eau a une épaisseur.
  sand *= 1. - .22 * smoothstep(9., 0., d);

  // Les algues et les coquilles : la courbe des douze semaines d'avant.
  float old = (${ZERO} + ${REACH} * along(uOld, uv.x)) * uSea;
  float ko = (along(uOld, uv.x + .006) - along(uOld, uv.x - .006)) * ${REACH} * uSea / (.012 * size.x);
  float w = (px.y - old - (fbm(vec2(px.x * .03, 8.)) - .5) * 14.) / sqrt(1. + ko * ko);
  float clump = .45 + .75 * noise(vec2(px.x * .045, 2.));
  float band = exp(-w * w / (52. * clump + 14.));
  vec3 weed = cells(px * vec2(.17, .26) + fbm(px * .05) * 2.4);
  float strand = step(weed.z, band * 1.05) * smoothstep(.62, .42, weed.x);
  vec3 kelp = mix(vec3(.2, .19, .09), vec3(.43, .235, .11), hash(vec2(weed.z * 91., 3.)));
  vec3 shell = cells(px * .062 + 31.);
  float fan = step(shell.z, band * .42) * smoothstep(.36, .30, shell.x);
  float shade = step(cells((px + vec2(-1.5, 2.5)) * .062 + 31.).z, band * .42) * smoothstep(.42, .30, cells((px + vec2(-1.5, 2.5)) * .062 + 31.).x);
  vec3 pearl = mix(vec3(.99, .955, .91), vec3(.95, .74, .66), hash(vec2(shell.z * 57., 1.))) * (.86 + .14 * cos(shell.x * 46.));

  vec3 ground = mix(sand, kelp, strand * .92);
  ground = mix(ground, ground * .62, shade * (1. - fan));
  ground = mix(ground, pearl, fan);

  // L'eau : un film clair sur le sable, puis le turquoise, puis le large.
  float deep = -d;
  vec3 sea = mix(ground, vec3(.60, .86, .82), 1. - exp(-max(deep, 0.) / 34.));
  sea = mix(sea, vec3(.105, .575, .61), smoothstep(14., 170., deep) * .94);
  sea = mix(sea, vec3(.018, .33, .425), smoothstep(110., 470., deep));
  // Ce qui flotte de la ligne d'avant reste lisible sous l'eau.
  sea = mix(sea, mix(kelp, pearl, fan) * .92, max(strand * .62, fan * .8));
  vec2 flow = px + vec2(sin(uTime * .3) * 7., -swash * 1.7);
  vec3 net = cells(flow * .034 + fbm(flow * .012 + uTime * .05) * 2.2);
  sea += (1. - smoothstep(0., .16, net.y)) * .17 * exp(-deep / 120.) * step(0., deep);
  float roll = deep * .052 + uTime * .32 + fbm(vec2(px.x * .007, deep * .009)) * 5.;
  float crest = .5 + .5 * sin(roll);
  sea += (crest - .5) * .075 * smoothstep(6., 90., deep);
  float torn = smoothstep(.44, .68, noise(vec2(px.x * .02 + floor(roll / 6.283) * 5.1, deep * .04)));
  float foam = smoothstep(.86, 1., crest) * torn * exp(-deep / 210.) * .85;
  vec3 lace = cells(flow * .085 + fbm(flow * .03) * 1.6);
  foam = max(foam, (1. - smoothstep(.0, .05 + .34 * exp(-deep / 13.), lace.y)) * exp(-deep / 34.));
  foam = max(foam, smoothstep(7., 1.5, deep));
  sea = mix(sea, vec3(.985, .995, .985), clamp(foam, 0., 1.) * .94);
  sea += pow(noise(px * .32 + vec2(uTime * .5, 0.)), 22.) * 1.3 * crest * smoothstep(50., 260., deep);

  color = vec4(mix(ground, sea, smoothstep(-.8, .8, deep)), 1);
}`;

/** Un mot de la question, qui s'ouvre en menu. */
function Blank<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string, ...unknown[]])[]; value: T; onChange: (value: T) => void }) {
  return (
    <span className="relative inline-flex max-w-full">
      <select aria-label={label} value={value} onChange={(event) => onChange(event.currentTarget.value as T)} className={join(RING, "min-h-11 max-w-full cursor-pointer appearance-none rounded-[4px] border-b-2 border-(--ink) bg-transparent pe-7 font-[inherit] font-bold [field-sizing:content] hover:bg-[#08303c14]")}>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <Glyph name="down" className="pointer-events-none absolute end-0.5 top-1/2 size-[0.9em]! -translate-y-1/2" />
    </span>
  );
}

/** La plage vue du ciel. L'eau s'arrête à la valeur de chaque semaine ; la ligne d'algues est celle des douze semaines d'avant. */
function Beach() {
  const host = useRef<HTMLDivElement>(null);
  const [deed, setDeed] = useState<Deed>("opened");
  const [on, setOn] = useState<Screen>("all");
  const [from, setFrom] = useState<Path>("all");
  const [week, setWeek] = useState(11);
  const all = weekly(deed, on, from);
  const [old, now] = [all.slice(0, 12), all.slice(12)];
  const top = roof(Math.max(...all));
  const canvas = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const water = useRef({ now: now.map(() => 0.02), old: old.map(() => 0.02), from: now.map(() => 0.02), key: "", phase: 1 });
  useShader(canvas, BEACH, ({ gl, uniform, delta, dpr }) => {
    const sea = water.current;
    const key = `${deed}${on}${from}`;
    if (sea.key !== key) [sea.key, sea.phase, sea.from] = [key, sea.key ? 0 : 1, [...sea.now]];
    sea.phase = calm ? 1 : Math.min(1, sea.phase + delta / 1.7);
    now.forEach((value, i) => {
      // La mer se retire d'abord, puis remonte à la nouvelle réponse, une semaine après l'autre.
      const t = Math.min(1, Math.max(0, sea.phase * 1.35 - i * 0.03));
      const ebb = Math.max(0, 1 - t * 2.6);
      const rise = 1 - (1 - Math.max(0, (t - 0.34) / 0.66)) ** 3;
      sea.now[i] = (sea.from[i] ?? 0) * ebb ** 1.6 + (value / top) * rise;
      sea.old[i] = (sea.old[i] ?? 0) + ((old[i] ?? 0) / top - (sea.old[i] ?? 0)) * (sea.phase === 1 ? 1 : 1 - Math.exp(-delta * 7));
    });
    gl.uniform1f(uniform("uDpr"), dpr);
    gl.uniform1f(uniform("uSea"), layer.current?.clientHeight ?? 0);
    gl.uniform1fv(uniform("uNow"), sea.now);
    gl.uniform1fv(uniform("uOld"), sea.old);
  });
  useTour(host, [
    [2600, () => setDeed("paid")],
    [2600, () => setWeek(7)],
    [1500, () => setOn("phone")],
  ], 0.3);
  const point = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === "mouse") setWeek(Math.min(11, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * 12))));
  };
  const high = (value: number) => `${(ZERO + (REACH * value) / top) * 100}%`;
  const [here, before] = [now[week] ?? 0, old[week] ?? 0];
  const said = `Semaine ${week + 1}\u00a0: ${spaced(here)} personnes, contre ${spaced(before)} douze semaines plus tôt`;
  return (
    <div ref={host} data-part="demo" id="demo" className="relative isolate min-h-[45rem] overflow-hidden bg-[linear-gradient(#ecdcb8_0_56%,#8fd0cb_64%,#06607a)] max-lg:rounded-(--round) lg:min-h-[max(46rem,100svh)] lg:rounded-es-[3.5rem]">
      <div ref={canvas} aria-hidden className="absolute inset-0 -z-10" />
      <div className="px-5 pt-6 sm:px-9 lg:pt-28">
        <p className="max-w-[24em] text-[1.375rem] leading-[2.05] max-[359px]:text-[1.1875rem] sm:text-[1.625rem]">
          Combien de personnes ont <Blank label="Ce qu’elles ont fait" options={DEEDS} value={deed} onChange={setDeed} /> chaque semaine, <Blank label="Sur quel appareil" options={SCREENS} value={on} onChange={setOn} /> et <Blank label="D’où elles viennent" options={PATHS} value={from} onChange={setFrom} />&nbsp;?
        </p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem]">
          <span className="flex items-center gap-2"><span aria-hidden className="h-3 w-6 rounded-full border-t-3 border-[#fff] bg-[#1b8f98]" />L’eau&nbsp;: ces douze semaines</span>
          <span className="flex items-center gap-2"><span aria-hidden className="h-1.5 w-6 rounded-full bg-[radial-gradient(circle,#fdf4e8_0_1.5px,#4d3517_2px)] bg-size-[8px_6px]" />Les algues&nbsp;: les douze d’avant</span>
        </p>
      </div>
      {/* La question garde le haut pour elle : la mer n'atteint jamais ses menus. */}
      <div ref={layer} className="pointer-events-none absolute inset-x-0 bottom-0 h-[30rem] lg:h-[88%]">
        {[0, top / 2, top].map((mark) => (
          <span key={mark} aria-hidden style={{ bottom: high(mark) }} className="absolute inset-x-0 h-px bg-[#08303c40]"><span className="absolute start-3 top-0 -translate-y-1/2 rounded-full bg-(--card) px-2 text-[0.8125rem] font-semibold tabular-nums">{spaced(mark)}</span></span>
        ))}
        <input type="range" min={0} max={11} value={week} onChange={(event) => setWeek(event.currentTarget.valueAsNumber)} onPointerMove={point} aria-label="Semaine examinée" aria-valuetext={said} className="peer pointer-events-auto absolute inset-x-0 bottom-0 z-10 h-[60%] w-full cursor-crosshair opacity-0" />
        {/* Le jalon : planté là où l'eau s'arrête cette semaine-là. */}
        <div aria-hidden style={{ left: `${((week + 0.5) / 12) * 100}%`, bottom: high(here) }} className="absolute transition-[left,bottom] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none peer-focus-visible:[&>div]:outline-2">
          <span className="absolute bottom-0 h-15 w-[5px] -translate-x-1/2 rounded-full bg-[repeating-linear-gradient(#d8432a_0_12px,#fff_12px_24px)] shadow-[3px_2px_3px_rgb(8_48_60/0.35)]" />
          <span className="absolute bottom-[-4px] size-3 -translate-x-1/2 rounded-full border-2 border-[#fff] bg-[#d8432a]" />
          <div className={join("absolute w-max max-sm:max-w-[7.5rem] rounded-[12px] bg-(--ink) px-3.5 py-2 text-[#eaf6f8] outline-offset-3 outline-(--ink)", here / top > 0.3 ? "top-4" : "bottom-12", week > 5 ? "right-6" : "left-6")}>
            <p className="text-[1.5rem] leading-none font-bold">{spaced(here)}</p>
            <p className="mt-1 text-[0.875rem]">semaine {week + 1}, <span className="whitespace-nowrap">et {spaced(before)} avant</span></p>
          </div>
        </div>
      </div>
      <p aria-hidden className="pointer-events-none absolute inset-x-5 bottom-5 flex justify-between text-[0.875rem] font-semibold text-[#fff] sm:inset-x-9"><span>Il y a douze semaines</span><span>Cette semaine</span></p>
      <table className="sr-only">
        <caption>Personnes par semaine</caption>
        <thead><tr><th scope="col">Semaine</th><th scope="col">Ces douze semaines</th><th scope="col">Les douze d’avant</th></tr></thead>
        <tbody>{now.map((value, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{value}</td><td>{old[i]}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

const SHELLS = ["#fff6ea", "#f6d3c4", "#fbe7c9", "#e9b8a6"];
/** Les arrivées, une rangée de cinquante coquilles par provenance. La mer reprend celles qui ne sont pas revenues. */
function Left() {
  const [after, setAfter] = useState(4);
  const rows = PATHS.slice(1).map(([key, label]) => {
    const came = PEOPLE.filter((one) => one.from === key && one.since >= 0 && one.since <= 15);
    const back = came.filter((one) => one.did[one.since + after]).length;
    return { key, label: label[0]?.toUpperCase() + label.slice(1), came: came.length, part: back / came.length };
  });
  return (
    <section data-part="extra" style={{ background: "#ecdcb8", "--soft": "#5a4828", "--line": "#c9b182" } as CSSProperties} className="px-5 py-(--air) sm:px-8 lg:px-12">
      <svg aria-hidden className="absolute size-0"><symbol id="estran-coque" viewBox="0 0 32 30"><path d="M16 28C5 25 1 16 3 10 6 3 11 1 16 1s10 2 13 9c2 6-2 15-13 18z" /><path d="M16 27L6 7M16 27l-5-24M16 27V2M16 27l5-24M16 27L26 7" fill="none" stroke="#8a5a45" strokeWidth="1.1" opacity=".55" /></symbol></svg>
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <Title>{after === 0 ? "Le jour où ils arrivent" : after === 1 ? "Une semaine plus tard" : `${["", "", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit"][after]} semaines plus tard`}, qui est encore sur le sable&nbsp;?</Title>
            <Lead className="mt-5">Chaque coquille vaut deux personnes sur cent. Faites passer les semaines&nbsp;: la mer reprend celles qui ne sont pas revenues.</Lead>
          </div>
          <Dial label="Semaines passées" shown={after === 0 ? "aucune" : `${after}`} value={after} min={0} max={8} onChange={setAfter} />
        </div>
        <ul className="mt-12 grid gap-9">
          {rows.map(({ key, label, came, part }, row) => (
            <li key={key}>
              <p className="flex items-baseline justify-between gap-6"><span className="font-semibold">{label} <span className="font-normal text-(--soft)">({came})</span></span><span className="text-[1.25rem] font-bold tabular-nums">{`${Math.round(part * 100)}\u00a0%`}</span></p>
              <div aria-hidden className="mt-3 grid grid-cols-[repeat(17,minmax(0,1fr))] gap-x-1 gap-y-1.5 border-b border-(--line) pb-3 sm:grid-cols-[repeat(25,minmax(0,1fr))] lg:grid-cols-[repeat(50,minmax(0,1fr))]">
                {Array.from({ length: 50 }, (_, i) => {
                  // L'ordre de départ est brassé : la mer ne vide pas la rangée par un bout.
                  const order = (i * 29 + row * 7) % 50;
                  const stays = order < Math.round(part * 50);
                  return <svg key={i} viewBox="0 0 32 30" fill={SHELLS[(i * 7 + row) % 4]} style={{ rotate: `${((i * 53) % 70) - 35}deg`, transitionDelay: `${(order % 12) * 22}ms` }} className={join("w-full transition-[opacity,translate,scale] duration-700 ease-out motion-reduce:transition-none", !stays && "translate-y-7 scale-75 opacity-0")}><use href="#estran-coque" /></svg>;
                })}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[0.9375rem] text-(--soft)">Entre parenthèses, les personnes suivies&nbsp;: celles qui ont eu huit semaines pour revenir.</p>
      </div>
    </section>
  );
}

/** Quatre étapes franchies, dans l'ordre, par les mêmes 1 400 personnes. */
function Steps4() {
  // Chaque étape se cherche à partir de la semaine où la précédente a été franchie.
  const missed = PEOPLE.map((one) => {
    let week = 0;
    return DEEDS.findIndex(([, , bit]) => {
      week = one.did.findIndex((did, k) => k >= week && (did & bit) > 0);
      return week < 0;
    });
  });
  const steps = DEEDS.map(([, name], i) => ({ name, many: missed.filter((step) => step < 0 || step > i).length }));
  return (
    <ol className="grid gap-1.5">
      {steps.map(({ name, many }, i) => {
        const lost = (steps[i - 1]?.many ?? many) - many;
        return (
          <li key={name} className="relative overflow-hidden rounded-[10px] bg-(--card)">
            <span aria-hidden className="absolute inset-y-0 start-0 border-e-3 border-[#fff] bg-[#8fd0cb]" style={{ width: `${(many / PEOPLE.length) * 100}%` }} />
            <span className="relative flex min-h-16 items-center justify-between gap-4 px-5"><span className="font-semibold first-letter:uppercase">{name}</span><span className="text-end tabular-nums"><b className="font-bold">{spaced(many)}</b><span className="block text-[0.875rem]">{lost > 0 ? `${spaced(lost)} s’arrêtent avant` : "le point de départ"}</span></span></span>
          </li>
        );
      })}
    </ol>
  );
}

/** Celles qui payaient sur téléphone, reviennent encore, et ne paient plus. */
const STOPPED = PEOPLE.filter((one) => one.on === "phone" && one.did.slice(12, 19).some((week) => week & 8) && one.did.slice(19).every((week) => !(week & 8)) && one.did.slice(20).filter(Boolean).length > 2);
function Faces() {
  const [page, setPage] = useState(0);
  const shown = Array.from({ length: 5 }, (_, i) => STOPPED[(page * 5 + i) % STOPPED.length]).filter((one) => one !== undefined);
  return (
    <div className="rounded-(--round) bg-(--card) p-5 sm:p-7">
      <ul className="grid gap-4">
        {shown.map(({ id, did }) => (
          <li key={id} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
            <span className="text-[0.9375rem] font-semibold tabular-nums">{`n°\u00a0${id}`}</span>
            <span className="flex h-6 items-center justify-between" role="img" aria-label={`Personne ${id}\u00a0: ${did.slice(12).filter(Boolean).length} semaines de présence sur 12, dernier paiement semaine ${did.slice(12).findLastIndex((week) => week & 8) + 1}`}>
              {did.slice(12).map((week, i) => <span key={i} className={join("rounded-full", week & 8 ? "size-5 bg-(--tint)" : week ? "size-2.5 bg-[#5cb6b8]" : "size-1.5 bg-(--line)")} />)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[0.9375rem]"><span className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="flex items-center gap-1.5"><span className="size-4 rounded-full bg-(--tint)" />a payé</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#5cb6b8]" />est venue</span></span><Act kind="line" onClick={() => setPage(page + 1)}>En voir cinq autres</Act></p>
    </div>
  );
}

const PAID = weekly("paid", "all", "all");
/** Un niveau à ne pas franchir, essayé sur les vingt-quatre semaines connues. */
function Buoy() {
  const [level, setLevel] = useState(80);
  const settled = PAID.findIndex((value) => value >= level);
  const first = settled < 0 ? -1 : PAID.findIndex((value, i) => i > settled && value < level);
  return (
    <div className="rounded-(--round) bg-(--card) p-5 sm:p-7">
      <div className="relative">
        <svg viewBox="0 0 240 90" role="img" aria-label={`Paiements par semaine\u00a0: de ${Math.min(...PAID)} à ${Math.max(...PAID)} personnes. ${PAID.filter((value) => value < level).length} semaines sont sous ${level}.`} className="block h-auto w-full overflow-visible">
          {PAID.map((value, i) => <rect key={i} x={i * 10 + 1} y={90 - (value / 120) * 90} width="7.5" height={(value / 120) * 90} rx="1.6" fill={i === first ? "#d8432a" : value < level ? "#a6cbd4" : "#06607a"}><title>{`Semaine ${i + 1}\u00a0: ${value}`}</title></rect>)}
          <path d={`M0 ${90 - (level / 120) * 90}H240`} stroke="#08303c" strokeWidth="1" strokeDasharray="4 3" />
        </svg>
      </div>
      <Dial className="mt-4" label="Me prévenir sous" shown={`${level} paiements`} value={level} min={40} max={110} step={5} onChange={setLevel} />
      <p aria-live="polite" className="min-h-12 leading-snug">{first < 0 ? "À ce niveau, aucun message ne serait parti." : <>Premier message la <b className="font-semibold">semaine {first + 1}</b>&nbsp;: {PAID[first]} paiements, contre {PAID[first - 1]} la semaine d’avant.</>}</p>
    </div>
  );
}

const million = 1e6;
const over = (n: number) => Math.max(0, Math.min(n, 20) - 2) * 12 + Math.max(0, n - 20) * 8;

export function EstranPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M3 8c3-4 6-4 9 0s6 4 9 0M3 14c3-3 6-3 9 0s6 3 9 0M7 20h.01M12 20h.01M17 20h.01" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Estran" mark={mark} links={[["La plage", "#demo"], ["Ce qu’on y lit", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Commencer", "#debut"]} />
      <main>
        <section data-part="hero" className="-mt-17 grid items-center gap-x-14 max-lg:px-5 max-lg:pt-26 max-lg:pb-10 sm:max-lg:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.28fr)] lg:ps-[max(3rem,calc((100vw-var(--wide))/2))]">
          <div className="max-lg:pb-10 lg:py-28">
            <h1 className="text-[clamp(3.5rem,6.7vw,6.75rem)] leading-[0.9] font-(--title-weight) tracking-[-0.06em]">À marée basse, on voit tout</h1>
            <Lead className="mt-7">Estran compte ce que les gens font dans votre produit. Posez une question en une phrase&nbsp;: la mer monte jusqu’à la réponse, et la ligne d’algues garde celle d’il y a trois mois.</Lead>
            <p className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Poser une question</Go><Go kind="bare" href="#fonctions">Lire la plage</Go></p>
          </div>
          <Beach />
        </section>
        <Left />
        <Rows
          title="Sous la courbe, des gens"
          lead={`Les mêmes ${spaced(PEOPLE.length)} personnes servent à toute la page. Rien n’est recompté à part, donc rien ne se contredit.`}
          items={[
            { title: "Voir où l’on renonce", text: "Vous alignez les étapes, Estran compte celles et ceux qui les franchissent dans l’ordre. Le plus grand écart est souvent le premier à réparer.", figure: <Steps4 /> },
            { title: "Passer du nombre aux personnes", text: `${STOPPED.length} personnes payaient sur téléphone, reviennent encore, et ne paient plus. Estran les montre une par une, sous un numéro, jamais sous un nom.`, figure: <Faces /> },
            { title: "Être prévenu avant la réunion", text: "Vous fixez un niveau, et vous l’essayez sur le passé avant de l’activer. Le message part une fois, avec la question toute prête.", figure: <Buoy /> },
          ]}
        />
        <ProofVoice
          tone="tint"
          voice={{ text: "Avant, chacun arrivait avec son chiffre. Maintenant on pose la question à voix haute, on regarde l’eau monter, et on parle de la suite.", who: "Maëlle Kervella", role: "responsable produit chez Cahier de Cuisine" }}
          note="Témoignage d’exemple&nbsp;: cette personne et cette entreprise sont imaginaires."
        />
        <PlanMeter
          title="On paie ce que la mer apporte"
          lead="Un geste compté est un geste payé, une seule fois. Le regarder mille fois ne coûte rien de plus."
          dial={{ label: "Gestes comptés par mois", min: 1, max: 40, from: 6, show: (n) => (n > 1 ? `${n} millions` : "1 million") }}
          price={(n) => `${spaced(over(n))}\u00a0€`}
          lines={(n) => [["Les deux premiers millions", "0\u00a0€"], ["De 2 à 20 millions, 12\u00a0€ chacun", `${spaced(Math.max(0, Math.min(n, 20) - 2) * 12)}\u00a0€`], ["Au-delà, 8\u00a0€ chacun", `${spaced(Math.max(0, n - 20) * 8)}\u00a0€`], ["Collègues, sans limite", "0\u00a0€"]]}
          act="Commencer sans payer"
          note={`À titre d’échelle, la plage du haut tient en ${spaced(GESTURES)} gestes\u00a0: il en faudrait ${spaced(Math.floor((2 * million) / GESTURES))} comme elle avant le premier euro.`}
        />
        <FaqOpen
          tone="card"
          title="Ce que l’on demande au bord de l’eau"
          items={[
            ["Qu’est-ce qu’un geste\u00a0?", "Ce que vous avez choisi de compter\u00a0: ouvrir, noter, payer. Rien n’est capté sans être nommé, et la liste tient dans un fichier que votre équipe relit."],
            ["Et le consentement\u00a0?", "Sans accord, rien n’est écrit sur l’appareil et la personne n’est pas comptée. Estran vous dit alors combien de visites manquent, pour que vous ne preniez pas la courbe pour toute la mer."],
            ["Nos données peuvent-elles repartir\u00a0?", "Oui, ligne par ligne, dans un format ouvert, sans nous écrire. Le jour où vous partez, elles partent avec vous."],
            ["Faut-il être analyste\u00a0?", "Pour poser une question, non. Pour choisir la bonne, un collègue curieux aide toujours."],
          ]}
        />
        <EndPoster title="La marée n’attend pas" act={["Poser une question", "#haut"]} />
      </main>
      <FootGiant name="Estran" tone="tint" links={[["La plage", "#demo"], ["Ce qu’on y lit", "#fonctions"], ["Tarifs", "#tarifs"]]} note={`Page de démonstration. Estran, sa cliente et ses tarifs sont imaginaires. Les ${spaced(PEOPLE.length)} personnes de la plage sont tirées au sort, toujours de la même façon, et chaque nombre est recompté sur leurs ${spaced(GESTURES)} gestes. L’estran, lui, existe\u00a0: c’est la bande de rivage que la mer couvre et découvre.`} />
    </div>
  );
}
