"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndQuiet, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Columns } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavPill, type Way } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useShader, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#232a36",
  card: "#2d3645",
  ink: "#f3efe2",
  soft: "#b3bccb",
  line: "#46536a",
  tint: "#ffdf85",
  onTint: "#2a2107",
  dark: true,
  display: "'Martian Mono Variable', ui-monospace, monospace",
  text: "'Instrument Sans Variable', system-ui, sans-serif",
  round: 14,
  press: 10,
  weight: 600,
  track: -0.07,
  lead: 1.06,
  size: 2.875,
};

// --- La vie d'une tâche -----------------------------------------------------
interface Terms {
  attempts: number;
  first: number;
  factor: number;
  max: number;
}
interface Attempt {
  n: number;
  /** Départ, en secondes depuis le lancement. */
  at: number;
  ok: boolean;
  /** Ce que l'on attend ensuite. Zéro quand c'est fini, dans un sens ou dans l'autre. */
  wait: number;
}
/** Un essai dure une seconde. L'attente grandit à chaque échec, sans dépasser le plafond : c'est la formule du code, et la seule. */
const pause = ({ first, factor, max }: Terms, n: number) => Math.min(max, first * factor ** (n - 1));
function life(terms: Terms, outage: number): Attempt[] {
  const out: Attempt[] = [];
  for (let n = 1, at = 0; n <= terms.attempts; n++) {
    const ok = at >= outage;
    const wait = ok || n === terms.attempts ? 0 : pause(terms, n);
    out.push({ n, at, ok, wait });
    if (ok) break;
    at += 1 + wait;
  }
  return out;
}
const clock = (s: number) => (s < 60 ? `${Math.round(s)}\u00a0s` : `${Math.floor(s / 60)}\u00a0min${Math.round(s % 60) ? ` ${String(Math.round(s % 60)).padStart(2, "0")}` : ""}`);

// --- La nuit ----------------------------------------------------------------
/** La maison, la neige, une seule fenêtre. `uLamp` : ce que fait la tâche. Tout est compté depuis le pied de la maison, une unité vaut sa hauteur. */
const NIGHT = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime, uPx, uLamp; uniform vec3 uAt;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
const vec3 LIGHT = vec3(1., .80, .42);
void main() {
  vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPx;
  vec2 p = vec2(q.x - uAt.x, uAt.y - q.y) / uAt.z;
  float px = 1.3 / uAt.z;
  // Le ciel, puis deux rangs de collines et leurs sapins.
  vec3 c = mix(vec3(.26, .32, .41), vec3(.095, .12, .165), smoothstep(0., 1.5, p.y));
  vec2 cell = floor(q / 26.), at = fract(q / 26.) - .5;
  float seed = hash(cell);
  c += step(.86, seed) * smoothstep(.09, .0, length(at - (vec2(hash(cell + 7.), hash(cell + 3.)) - .5) * .7)) * (.35 + .5 * hash(cell + 1.)) * (.75 + .25 * sin(uTime * (.6 + seed) + seed * 40.)) * smoothstep(.35, 1.1, p.y);
  for (int i = 0; i < 2; i++) {
    float k = float(i), x = p.x * (1.4 - k * .5) + k * 9.;
    float hill = .46 - k * .2 + .2 * noise(vec2(x * .8, k)) + .05 * noise(vec2(x * 3., k));
    float tree = abs(fract(x * 7.) - .5) * 2., tall = hash(vec2(floor(x * 7.), k));
    hill += max(0., (1. - tree) * .13 * tall * step(.35, tall));
    c = mix(c, mix(vec3(.17, .21, .275), vec3(.205, .25, .325), k), smoothstep(px, -px, p.y - hill));
  }
  // La neige au sol, et la lumière qui sort par la fenêtre avec l'ombre de ses barreaux.
  float ground = .015 * noise(vec2(p.x * 3., 1.)) - p.y;
  float deep = max(0., -p.y);
  vec3 snow = mix(vec3(.40, .47, .58), vec3(.137, .165, .212), smoothstep(-.05, 1.35, deep));
  snow *= .93 + .1 * noise(vec2(p.x * 5., p.y * 16.)) + .05 * noise(p * 60.) * smoothstep(.9, 0., deep);
  vec2 pane = p - vec2(-.235, .245);
  float wide = .115 + deep * .42, soft = .012 + deep * .09, slide = pane.x + deep * .16;
  float spill = smoothstep(wide + soft, wide - soft, abs(slide)) * smoothstep(.02, .1, deep) * smoothstep(1.05, .3, deep);
  spill *= 1. - .62 * smoothstep(.016 + soft * .7, .0, abs(slide)) - .55 * smoothstep(.03 + soft * .5, .0, abs(deep - .33));
  snow += LIGHT * spill * uLamp * .78 + LIGHT * uLamp * .12 * exp(-length(vec2(slide, deep * .7)) * 2.6);
  c = mix(c, snow, smoothstep(-px, px, ground));
  // La maison : un pignon, un toit chargé de neige, une cheminée.
  float ax = abs(p.x), roof = .98 - ax * .86;
  float wall = max(max(ax - .5, p.y - roof), -p.y - .01);
  float chimney = box(p - vec2(.27, .92), vec2(.05, .16));
  c = mix(c, vec3(.16, .19, .245), smoothstep(px, -px, chimney));
  c = mix(c, vec3(.62, .69, .79), smoothstep(px, -px, box(p - vec2(.27, 1.095), vec2(.065, .022)) - .012));
  vec3 brick = vec3(.215, .26, .335) * (.94 + .06 * step(.5, fract(p.y * 17.)));
  brick *= mix(.8, 1.08, smoothstep(-.5, .5, p.x));
  brick += LIGHT * uLamp * .2 * exp(-length(pane) * 7.);
  c = mix(c, brick, smoothstep(px, -px, wall));
  float cover = max(abs(p.y - roof - .035) - .042 - .012 * noise(vec2(p.x * 14., 4.)), ax - .6);
  c = mix(c, mix(vec3(.50, .57, .67), vec3(.72, .78, .86), smoothstep(-.06, .06, p.y - roof - .02)), smoothstep(px, -px, cover));
  // Quatre fenêtres éteintes, une porte, et celle qui veille.
  float dark = min(box(p - vec2(.235, .245), vec2(.085, .105)), min(box(vec2(abs(p.x) - .19, p.y - .56), vec2(.07, .09)), length(p - vec2(0., .775)) - .055));
  c = mix(c, vec3(.44, .50, .60), smoothstep(px, -px, dark - .016));
  c = mix(c, vec3(.085, .105, .145), smoothstep(px, -px, dark));
  c = mix(c, vec3(.11, .135, .18), smoothstep(px, -px, box(p - vec2(0., .115), vec2(.07, .13))));
  float lit = box(pane, vec2(.1, .115));
  c = mix(c, vec3(.52, .58, .68), smoothstep(px, -px, lit - .018));
  vec3 room = mix(vec3(.10, .115, .15), LIGHT * (1.12 - .5 * length(pane - vec2(.0, -.02)) * 4. * .35), uLamp);
  // Dans la pièce, une petite lampe : un pied, un abat-jour.
  float shade = max(abs(pane.x - .03) - (.036 - (pane.y + .02) * .38), abs(pane.y + .015) - .032);
  float stem = min(box(pane - vec2(.03, -.08), vec2(.005, .035)), box(pane - vec2(.03, -.112), vec2(.026, .006)));
  room = mix(room, mix(vec3(.2, .2, .22), vec3(1., .96, .8), uLamp), smoothstep(px, -px, shade));
  room = mix(room, vec3(.22, .15, .06), smoothstep(px, -px, stem));
  room = mix(room, vec3(.42, .46, .54), smoothstep(px, -px, min(abs(pane.x) - .007, abs(pane.y - .03) - .006)));
  c = mix(c, room, smoothstep(px, -px, lit));
  c += LIGHT * uLamp * (.34 * exp(-max(lit, 0.) * 9.) + .1 * exp(-max(lit, 0.) * 2.2)) * step(0., lit);
  // La neige qui tombe. Devant la fenêtre, elle prend sa couleur.
  for (int i = 0; i < 3; i++) {
    float k = float(i), size = 38. + k * 30.;
    vec2 f = q / size + vec2(sin(uTime * .25 + k * 2. + q.y * .004) * .5, -uTime * (.34 + k * .1));
    vec2 id = floor(f), g = fract(f) - .5;
    float h = hash(id + k * 31.);
    float flake = smoothstep(.055, .012, length(g - vec2(h - .5, hash(id + 9.) - .5) * .8)) * step(.42, h);
    float warm = uLamp * exp(-length(p - vec2(-.3, .02)) * 3.2);
    c += flake * (vec3(.30, .34, .40) + LIGHT * warm * 1.5) * (.5 + k * .25);
  }
  // Le bas de l'image rejoint le fond de la page.
  c = mix(c, vec3(.1373, .1647, .2118), smoothstep(1., 2.1, deep));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

type Mood = "off" | "low" | "work" | "done";
function House({ mood, stage }: { mood: Mood; stage: { readonly current: HTMLDivElement | null } }) {
  const host = useRef<HTMLDivElement>(null);
  const lamp = useRef(0.85);
  const calm = useReducedMotion(host);
  useShader(host, NIGHT, ({ gl, uniform, time, delta, dpr }) => {
    const box = host.current?.getBoundingClientRect();
    const spot = stage.current?.getBoundingClientRect();
    if (!box || !spot) return;
    const goal = { off: 0.02, low: 0.2 + 0.07 * Math.sin(time * 2.4), work: 1.02 + 0.1 * Math.sin(time * 31) * Math.sin(time * 13), done: 0.85 }[mood];
    // À l'arrêt, une seule image par changement : la lampe va droit à sa valeur.
    lamp.current += (goal - lamp.current) * (calm ? 1 : 1 - Math.exp(-Math.max(delta, 0.016) * (mood === "work" ? 16 : 7)));
    gl.uniform1f(uniform("uLamp"), lamp.current);
    gl.uniform1f(uniform("uPx"), dpr);
    gl.uniform3f(uniform("uAt"), spot.left - box.left + spot.width / 2, spot.bottom - box.top, spot.height / 1.24);
  });
  return <div ref={host} aria-hidden className="absolute inset-0 -z-10" />;
}

// --- Le code, et ce qu'il devient -------------------------------------------
const CODE = "font-['Martian_Mono_Variable',monospace] [font-stretch:75%]";
/** Un nombre dans le code : on le change là où il est écrit. */
function Knob({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void }) {
  const button = join(RING, "grid size-11 cursor-pointer place-items-center rounded-[8px] text-[1.125rem] hover:bg-(--tint) hover:text-(--on-tint) aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent aria-disabled:hover:text-(--tint)");
  // Au bout, le bouton s'éteint sans perdre le focus : « disabled » le lui ôterait.
  const turn = (to: number) => () => to >= min && to <= max && onChange(to);
  return (
    <span role="group" aria-label={label} className="mx-1 my-0.5 inline-flex items-center rounded-[10px] bg-[color-mix(in_oklab,var(--tint)_16%,transparent)] align-middle text-(--tint)">
      <button type="button" aria-label={`${label}\u00a0: moins`} aria-disabled={value - step < min} onClick={turn(value - step)} className={button}>−</button>
      <output aria-live="polite" className="min-w-[2ch] text-center font-semibold tabular-nums">{value}</output>
      <button type="button" aria-label={`${label}\u00a0: plus`} aria-disabled={value + step > max} onClick={turn(value + step)} className={button}>+</button>
    </span>
  );
}
const Row = ({ children, in: deep = 0 }: { children: ReactNode; in?: number }) => <span style={{ paddingInlineStart: `${deep * 1.25}rem` }} className="flex min-h-8 flex-wrap items-center">{children}</span>;

function Watch() {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [terms, setTerms] = useState<Terms>({ attempts: 8, first: 2, factor: 2, max: 60 });
  const [outage, setOutage] = useState(90);
  /** Où en est la lecture : le rang de l'essai, et s'il est en cours ou en attente. Au repos, tout est fini. */
  const [head, setHead] = useState<{ i: number; busy: boolean } | null>(null);
  const story = useMemo(() => life(terms, outage), [terms, outage]);
  const last = story.at(-1);
  const total = (last?.at ?? 0) + 1;
  const ended = head === null;
  const mood: Mood = ended ? (last?.ok ? "done" : "off") : head.busy ? "work" : "low";
  const set = (part: Partial<Terms>) => {
    setTerms({ ...terms, ...part });
    setHead({ i: 0, busy: true });
  };
  // La nuit se rejoue en accéléré : un essai prend une demi-seconde, une attente dure selon sa longueur.
  useEffect(() => {
    if (!head) return;
    const now = story[head.i];
    if (!now) return;
    const timer = window.setTimeout(() => setHead(head.busy ? (now.wait ? { ...head, busy: false } : null) : { i: head.i + 1, busy: true }), head.busy ? 430 : 180 + 190 * Math.log2(1 + now.wait));
    return () => window.clearTimeout(timer);
  }, [head, story]);
  useTour(host, [
    [1500, () => setHead({ i: 0, busy: true })],
    [11000, () => set({ first: 5 })],
    [9000, () => { setOutage(170); setHead({ i: 0, busy: true }); }],
  ]);
  const seen = head?.i ?? story.length;
  const where = head ? (story[head.i]?.at ?? 0) + (head.busy ? 0.5 : 1 + (story[head.i]?.wait ?? 0) / 2) : total;
  const spot = (s: number) => `${(Math.min(s, total) / total) * 100}%`;

  return (
    <div className="relative isolate -mt-17 overflow-hidden px-5 pt-32 pb-16 sm:px-8 lg:px-12 lg:pt-36">
      <House mood={mood} stage={stage} />
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-6 lg:grid-cols-[1.08fr_1fr]">
          <div className="pb-4 lg:pb-14">
            <h1 className="font-(family-name:--display) text-[clamp(2.125rem,5vw,4.25rem)] leading-[1.02] font-(--title-weight) tracking-[-0.085em] [font-stretch:88%]">La maison dort, la tâche veille</h1>
            <p className="mt-6 max-w-[30em] text-[1.1875rem] leading-relaxed">Une facture à envoyer, un serveur qui tousse. Veilleuse réessaie, attend plus longtemps, réessaie encore. Vous lisez la fin de l’histoire au petit-déjeuner.</p>
            <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2"><Go href="#debut">Confier une tâche</Go><Go kind="bare" href="#nuit">Voir la nuit entière</Go></p>
          </div>
          <div ref={stage} className="h-[17rem] sm:h-[21rem] lg:h-[23rem]" />
        </div>

        <div ref={host} id="demo" data-part="demo" className="mt-8 grid scroll-mt-24 overflow-hidden rounded-(--round) border border-(--line) bg-[rgb(27_33_43/0.93)] lg:grid-cols-[1fr_1.12fr]">
          <pre className={join(CODE, "overflow-x-auto border-(--line) p-5 text-[0.9375rem] leading-relaxed text-(--soft) max-lg:border-b sm:p-7 lg:border-e")}>
            <code className="grid">
              <Row><b className="font-semibold text-(--ink)">tâche</b>(<span className="text-(--ink)">{"\"facture-de-nuit\""}</span>, {"{"}</Row>
              <Row in={1}>essais: <Knob label="Nombre d’essais" value={terms.attempts} min={1} max={9} onChange={(attempts) => set({ attempts })} />,</Row>
              <Row in={1}>attente: <Knob label="Première attente, en secondes" value={terms.first} min={1} max={20} onChange={(first) => set({ first })} />, {"// secondes"}</Row>
              <Row in={1}>facteur: <Knob label="Facteur" value={terms.factor} min={1} max={4} onChange={(factor) => set({ factor })} />,</Row>
              <Row in={1}>plafond: <Knob label="Plafond, en secondes" value={terms.max} min={10} max={120} step={10} onChange={(max) => set({ max })} />, {"// secondes"}</Row>
              <Row in={1}><b className="font-semibold text-(--ink)">faire</b>: async (facture) ={">"} {"{"}</Row>
              <Row in={2}>const pdf = await <span className="text-(--ink)">dessiner</span>(facture);</Row>
              <Row in={2}>await <span className="text-(--ink)">courriel.envoyer</span>(facture.client, pdf);</Row>
              <Row in={1}>{"},"}</Row>
              <Row>{"});"}</Row>
            </code>
          </pre>

          <div className="flex flex-col p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <Dial className="min-w-56 flex-1" label="Le serveur tombe pendant" shown={clock(outage)} value={outage} min={0} max={300} step={5} onChange={(value) => { setOutage(value); setHead({ i: 0, busy: true }); }} />
              <Act onClick={() => setHead({ i: 0, busy: true })}><Glyph name="play" />Rejouer</Act>
            </div>

            {/* La nuit en ligne droite : les écarts sont à l'échelle, on les voit doubler. */}
            <div aria-hidden className="relative mt-5 h-16">
              <span style={{ width: spot(outage) }} className="absolute start-0 top-0 h-10 rounded-[6px] bg-[repeating-linear-gradient(-45deg,rgb(255_255_255/0.09)_0_3px,transparent_3px_9px)] transition-[width] duration-300" />
              <span className="absolute inset-x-0 top-10 h-px bg-(--line)" />
              {story.map(({ n, at, ok }, i) => (
                <span key={n} style={{ insetInlineStart: spot(at) }} className={join("absolute top-2.5 grid h-5.5 w-3 -translate-x-1/2 place-items-center rounded-[3px] border-2 transition-[background-color,border-color,box-shadow,opacity] duration-200", i > seen ? join("border-(--line) bg-(--paper)", (head?.busy || i > seen + 1) && "opacity-0") : ok || (i === seen && head?.busy) ? "border-(--tint) bg-(--tint) shadow-[0_0_22px_4px_rgb(255_223_133/0.55)]" : "border-(--soft) bg-(--paper) text-(--soft)")}>
                  {!ok && i <= seen && !(i === seen && head?.busy) && <Glyph name="cross" className="size-2! stroke-[5]" />}
                </span>
              ))}
              <span style={{ insetInlineStart: spot(where) }} className="absolute top-0 h-12 w-0.5 -translate-x-1/2 rounded-full bg-(--tint) transition-[inset-inline-start] duration-300 ease-linear motion-reduce:transition-none" />
              <span className="absolute start-0 top-12 text-[0.875rem] text-(--soft)">0&nbsp;s</span><span className="absolute end-0 top-12 text-[0.875rem] text-(--soft)">{clock(total)}</span>
            </div>

            <ol className={join(CODE, "mt-3 grid gap-px text-[0.875rem] tabular-nums")}>
              {story.map(({ n, at, ok, wait }, i) => {
                const now = i === seen;
                return (
                  <li key={n} className={join("grid min-h-8 grid-cols-[4.25rem_1fr_auto] items-center gap-x-3 rounded-[6px] px-2 transition-[opacity,background-color] duration-200", i > seen && "invisible opacity-0", now && "bg-[color-mix(in_oklab,var(--tint)_14%,transparent)]")}>
                    <span className="text-(--soft)">{clock(at)}</span>
                    <span className="flex items-center gap-2"><Glyph name={ok ? "check" : "cross"} className={ok ? "text-(--tint)" : "text-(--soft)"} /><span>Essai {n}{ok ? ", parti" : <span className="max-sm:sr-only lg:max-xl:sr-only">, sans réponse</span>}</span></span>
                    <span className="text-end text-(--soft)">{wait > 0 ? <><span className="max-sm:hidden">{terms.first} × {terms.factor}<sup>{n - 1}</sup>{terms.first * terms.factor ** (n - 1) > terms.max && ", plafonné"}&nbsp;: </span>attend {clock(wait)}</> : ok ? "fini" : "abandon"}</span>
                  </li>
                );
              })}
            </ol>
            <p role="status" className="mt-auto pt-5 text-[1.0625rem] leading-snug">
              {!ended ? "La tâche est en cours." : last?.ok ? `Facture partie à ${clock(last.at)}, après ${last.n === 1 ? "un seul essai" : `${last.n} essais`}. ${outage > 0 ? (last.at > outage ? `Le serveur était revenu depuis ${clock(last.at - outage)}.` : "Le serveur revenait tout juste.") : "Le serveur n’a rien eu."}` : `${terms.attempts} essai${terms.attempts > 1 ? "s" : ""}, serveur toujours absent. La tâche est rangée avec sa facture\u00a0: on la relance d’un clic.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- La nuit entière --------------------------------------------------------
/** Heures comptées depuis 22 h. */
const SHIFTS = [
  { from: 0.5, long: 0.6, name: "Sauvegarder la base", note: "14\u00a0Go en six morceaux" },
  { from: 1.75, long: 0.25, name: "Refaire les vignettes", note: "les photos du jour" },
  { from: 3.1, long: 1.4, name: "Relancer les paiements", note: "trois essais, deux banques" },
  { from: 5, long: 0.4, name: "Écrire les factures", note: "le PDF puis le courriel" },
  { from: 6.5, long: 0.75, name: "Résumer la nuit", note: "une page, prête à 5\u00a0h\u00a015" },
];
const hour = (h: number) => `${(22 + Math.floor(h + 0.001)) % 24}\u00a0h ${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;
const spread = (n: number) => {
  const s = Math.sin(n * 91.7) * 47453.5453;
  return s - Math.floor(s);
};
/** La place d'une heure sur toute la largeur. Le pouce du curseur garde sa moitié de chaque côté : les barres font comme lui, l'aiguille tombe juste. */
const along = (h: number) => `calc(10px + (100% - 20px) * ${(h / 8).toFixed(4)})`;
/** Une pose longue : le ciel tourne de quinze degrés par heure autour de l'étoile polaire, dans le sens inverse des aiguilles. */
function Sky() {
  const host = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(3.5);
  const eased = useRef(3.5);
  useDrawing(host, (c, { width: w, height, delta, still }) => {
    eased.current += (h - eased.current) * (still ? 1 : 1 - Math.exp(-Math.max(delta, 0.016) * 9));
    const turn = (eased.current * 15.04 * Math.PI) / 180;
    const x = w * (w > 900 ? 0.66 : 0.62);
    const y = height * (w > 900 ? 0.29 : 0.36);
    c.clearRect(0, 0, w, height);
    c.lineCap = "round";
    for (let i = 1; i < 300; i++) {
      const r = 14 + Math.sqrt(i / 300) * Math.hypot(w, height) * 0.68;
      const start = spread(i) * Math.PI * 2;
      const bright = spread(i + 500);
      c.beginPath();
      c.arc(x, y, r, start - turn, start);
      c.globalAlpha = 0.18 + bright * 0.55;
      c.strokeStyle = ["#f3efe2", "#ffdf85", "#a9c4ff", "#f3efe2"][i % 4] ?? "#f3efe2";
      c.lineWidth = 0.7 + bright * 1.6;
      c.stroke();
      c.beginPath();
      c.arc(x + Math.cos(start - turn) * r, y + Math.sin(start - turn) * r, 0.9 + bright * 1.4, 0, 7);
      c.globalAlpha = 0.95;
      c.fillStyle = "#f3efe2";
      c.fill();
    }
    c.globalAlpha = 1;
    c.beginPath();
    c.arc(x, y, 3.2, 0, 7);
    c.fill();
    return Math.abs(h - eased.current) > 0.002;
  });
  const done = SHIFTS.filter(({ from, long }) => h >= from + long).length;
  return (
    <Part name="extra" id="nuit" className="relative overflow-hidden bg-[#171c26]" inner="relative">
      <div ref={host} aria-hidden className="absolute start-1/2 -inset-y-(--air) w-screen -translate-x-1/2" />
      {/* Les étoiles s'effacent autour du texte, sans bord visible. */}
      <div className="relative isolate w-fit before:absolute before:-inset-x-12 before:-inset-y-10 before:-z-10 before:bg-[#171c26]/85 before:blur-2xl">
        <Title className="max-w-[12em]">Pendant que le ciel tourne</Title>
        <Lead className="mt-5 max-w-[25em]! text-(--ink)!">Quinze degrés par heure, autour de l’étoile polaire. Avancez l’heure&nbsp;: la nuit de travail défile avec.</Lead>
      </div>
      <div className="relative mt-52 rounded-(--round) border border-(--line) bg-[rgb(27_33_43/0.94)] p-5 sm:p-7 lg:mt-56">
        <Dial label="Il est" shown={hour(h)} value={h} min={0} max={8} step={0.25} onChange={setH} />
        <div className="relative mt-3 border-t border-(--line) pt-2">
          <ul className="grid">
            {SHIFTS.map(({ from, long, name, note }) => {
              const part = Math.min(1, Math.max(0, (h - from) / long));
              return (
                <li key={name} className="relative h-14">
                  <p style={from > 4 ? { insetInlineEnd: `calc(100% - ${along(from + long)})` } : { insetInlineStart: along(from) }} className="absolute top-2 z-10 flex items-center gap-2 rounded-[4px] bg-[#1b212b] pe-1.5 text-[1rem] whitespace-nowrap max-sm:start-0! max-sm:end-auto!">
                    <b className="font-semibold">{name}</b>
                    <span className="text-(--soft) tabular-nums">{hour(from)}<span className="max-md:hidden">, {note}</span></span>
                    {part === 1 && <Glyph name="check" className="text-(--tint)" />}
                    <span className="sr-only">{part === 1 ? "finie" : part > 0 ? "en cours" : "à venir"}</span>
                  </p>
                  <span aria-hidden style={{ insetInlineStart: along(from), width: `calc((100% - 20px) * ${(long / 8).toFixed(4)})` }} className="absolute bottom-1.5 h-2 overflow-hidden rounded-full bg-(--line)"><span style={{ scale: `${part} 1` }} className="block h-full origin-left bg-(--tint) transition-[scale] duration-300 rtl:origin-right motion-reduce:transition-none" /></span>
                </li>
              );
            })}
          </ul>
          <span aria-hidden style={{ insetInlineStart: along(h) }} className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-(--tint)/70" />
        </div>
        <p role="status" className="mt-4 border-t border-(--line) pt-4 text-[1.1875rem]">{done === SHIFTS.length ? "Tout est fini. Vous dormez encore." : `${done} tâche${done > 1 ? "s" : ""} finie${done > 1 ? "s" : ""} sur ${SHIFTS.length}. Vous dormez.`}</p>
      </div>
    </Part>
  );
}

const SIGNATURE = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6">
    <path d="M12 2l10 9v11H2V11z" className="fill-none stroke-current stroke-2 [stroke-linejoin:round]" /><path d="M9 12h6v6H9z" className="fill-(--tint)" />
  </svg>
);
const LINKS: readonly Way[] = [["La tâche", "#demo"], ["La nuit", "#nuit"], ["Tarif", "#tarifs"], ["Questions", "#questions"]];
const figure = (n: number, digits = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Une tâche moyenne calcule deux secondes. Le reste de sa vie, elle attend, et attendre ne se paie pas. */
const spent = (tasks: number) => (tasks * 2) / 3600;

export function VeilleusePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Veilleuse" mark={SIGNATURE} links={LINKS} act={["Confier une tâche", "#debut"]} />
      <main>
        <section data-part="hero"><Watch /></section>

        <Columns
          title="Ce qu’on n’a plus à surveiller"
          items={[
            { title: "Le temps qui dépasse", text: "Une tâche peut durer trois secondes ou trois jours. Aucune limite ne la coupe au milieu d’une phrase." },
            { title: "La même facture deux fois", text: "Chaque tâche porte une clé. Relancée dix fois, elle n’envoie qu’un seul courriel." },
            { title: "La file qui s’allonge", text: "On fixe combien de tâches travaillent ensemble. Les autres patientent, dans l’ordre, sans bousculer personne." },
            { title: "Le réveil de trois heures", text: "Un échec définitif prévient une personne, une seule, avec la dernière erreur et le bouton pour relancer." },
            { title: "Le code d’hier", text: "Une tâche commencée finit avec la version qui l’a lancée. Vous publiez quand vous voulez." },
            { title: "Le cahier de nuit", text: "Entrées, sorties, durées, essais\u00a0: tout se relit pendant trente jours, tâche par tâche." },
          ]}
        />

        <Sky />

        <PlanMeter
          title="Attendre ne coûte rien"
          lead="On compte les secondes où la lampe est vive. Entre deux essais, le compteur est arrêté."
          dial={{ label: "Tâches par mois", min: 5000, max: 500000, step: 5000, from: 60000, show: (v) => figure(v) }}
          price={(v) => `${figure(Math.max(0, spent(v) - 10) * 0.4, 2)}\u00a0€`}
          lines={(v) => [
            ["Calcul, à 2\u00a0s la tâche", `${figure(spent(v), 1)}\u00a0h`],
            ["Offertes chaque mois", "10\u00a0h"],
            ["L’heure suivante", "0,40\u00a0€"],
            ["Attentes entre deux essais", "0\u00a0€"],
          ]}
          act="Confier une tâche"
          note="Par mois, hors taxes. Deux secondes est une moyenne d’exemple&nbsp;: vos tâches se comptent à la milliseconde."
        />

        <ProofLedger
          tone="card"
          title="Qui dort mieux"
          heads={["Équipe", "Ce qui tourne la nuit", "Dernier réveil"]}
          rows={[
            ["Librairie Vauquelin", "Le stock de quatre magasins, comparé avant l’ouverture", "En mars"],
            ["Labo Coquelicot", "Neuf cents analyses, envoyées une par une aux médecins", "Aucun"],
            ["Radio Garonne-Est", "Les émissions du jour, découpées et sous-titrées", "Un orage"],
            ["Coopérative Hélio", "Les relevés de deux mille toits", "Aucun"],
          ]}
          note="Équipes inventées pour cette page."
        />

        <FaqSplit
          title="Avant d’éteindre"
          lead="Les questions que l’on pose en pyjama."
          items={[
            ["Pourquoi attendre de plus en plus longtemps\u00a0?", "Un serveur qui se relève n’a pas besoin qu’on lui saute dessus. En doublant l’attente, on lui laisse de l’air, et on ne perd que quelques minutes."],
            ["Et si mille tâches réessaient en même temps\u00a0?", "Chacune décale son essai d’un petit hasard. Elles arrivent en file plutôt qu’en foule."],
            ["Où tourne mon code\u00a0?", "Dans un conteneur à vous, chez nous en Europe, ou sur vos machines. Le même code dans les deux cas."],
            ["Dans quels langages\u00a0?", "TypeScript et Python. Pour le reste, une tâche peut lancer n’importe quel programme."],
          ]}
        />

        <EndQuiet tone="tint" title="Éteignez, on garde une lampe" act={["Confier une tâche", "#demo"]} />
      </main>
      <FootColumns name="Veilleuse" mark={SIGNATURE} line="Des tâches de fond qui vont au bout." links={LINKS} note="Page de démonstration. Veilleuse, ses équipes et son tarif sont imaginaires. Les attentes du haut sont calculées par la formule du code, et le ciel tourne à sa vraie vitesse&nbsp;: un tour en 23&nbsp;h&nbsp;56." />
    </div>
  );
}
