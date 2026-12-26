"use client";

import "@fontsource-variable/martian-mono/wdth.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** Le nom, les liens, la note : trois colonnes. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** Du texte en colonnes, sans cadre ni image : pour dire peu de choses, bien. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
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
    let finger: PointerEvent | null = null;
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
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: PointerEvent) => {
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
    const point = (event: PointerEvent) => {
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

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
