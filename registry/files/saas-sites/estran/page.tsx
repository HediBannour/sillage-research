"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
      </div>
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
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
