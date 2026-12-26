"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#eeeaf7",
  card: "#f9f7fd",
  ink: "#241739",
  soft: "#5e5278",
  line: "#d3c9e8",
  tint: "#51358a",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, Georgia, serif",
  text: "'Newsreader Variable', Newsreader, Georgia, serif",
  round: 6,
  press: 999,
  weight: 400,
  track: -0.035,
  lead: 1,
  size: 4.25,
  wide: 80,
};

// --- Les demandes, et de quoi y répondre --------------------------------------
type Gender = "ms" | "fs" | "fp";
const FORMS: Record<Gender, { it: string; one: string; have: string; went: string; first: string; box: string; blush: string }> = {
  ms: { it: "le", one: "l’aurez", have: "l’ai", went: "est parti", first: "le premier", box: "son carton", blush: "en a" },
  fs: { it: "la", one: "l’aurez", have: "l’ai", went: "est partie", first: "la première", box: "son carton", blush: "en a" },
  fp: { it: "les", one: "les aurez", have: "les ai", went: "sont parties", first: "les premières", box: "leur carton", blush: "en ont" },
};
interface Demand {
  who: string;
  at: string;
  says: string;
  thing: string;
  form: Gender;
  num: number;
  price: number;
  /** Jour du départ, lundi vaut 0. */
  left: number;
}
const DEMANDS: readonly Demand[] = [
  { who: "Lucie Aubry", at: "8\u00a0h\u00a012", says: "La théière est arrivée avec le bec ébréché. C’était un cadeau pour dimanche.", thing: "votre théière bleue", form: "fs", num: 4127, price: 46, left: 2 },
  { who: "Karim Haddad", at: "8\u00a0h\u00a040", says: "Je ne vois toujours rien venir. Où en est mon colis\u00a0?", thing: "vos six assiettes", form: "fp", num: 4098, price: 84, left: 3 },
  { who: "Odile Perrin", at: "9\u00a0h\u00a005", says: "Un petit mot pour dire merci. Le bol est encore plus beau en vrai.", thing: "votre bol rayé", form: "ms", num: 4133, price: 19, left: 1 },
  { who: "Théo Lacroix", at: "9\u00a0h\u00a031", says: "Finalement il est trop grand pour ma table. Puis-je être remboursé\u00a0?", thing: "votre saladier", form: "ms", num: 4101, price: 52, left: 0 },
  { who: "Mina Oster", at: "10\u00a0h\u00a002", says: "L’anse s’est cassée au deuxième lavage. Je suis très déçue.", thing: "votre cruche", form: "fs", num: 4119, price: 38, left: 1 },
  { who: "Samir Colin", at: "10\u00a0h\u00a018", says: "Avez-vous bien expédié les tasses\u00a0? Je pars en voyage.", thing: "vos deux tasses", form: "fp", num: 4140, price: 28, left: 2 },
  { who: "Anouk Weber", at: "10\u00a0h\u00a044", says: "Reçu ce matin, la tarte est déjà au four. Bravo à tout l’atelier\u00a0!", thing: "votre plat à tarte", form: "ms", num: 4090, price: 41, left: 0 },
  { who: "Paul Estève", at: "11\u00a0h\u00a020", says: "Le vase est arrivé en trois morceaux. On dirait un puzzle.", thing: "votre vase", form: "ms", num: 4122, price: 63, left: 1 },
];
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;
/** Un jour ouvré, puis le suivant : après vendredi vient lundi. */
const workday = (day: number) => DAYS[day % 5] ?? "";
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Reply = "sorry" | "where" | "back" | "thanks";
/** Un champ rempli est rangé dans une paire de crochets : la page le souligne. */
type Bit = string | readonly [string];
const REPLIES: Record<Reply, (demand: Demand, first: string) => readonly Bit[]> = {
  sorry: ({ thing, form, num }, first) => ["Bonjour ", [first], ", je suis désolée pour ", [thing], ". Un second envoi part ce soir, sous le même numéro, le ", [`${num}`], ". Gardez ", [FORMS[form].first], ", inutile de ", [FORMS[form].it], " renvoyer."],
  where: ({ thing, form, num, left }, first) => ["Bonjour ", [first], ", ", [thing], " ", [FORMS[form].went], " de l’atelier ", [workday(left)], ". Avec deux jours ouvrés de route, vous ", [FORMS[form].one], " ", [workday(left + 2)], ". Le suivi porte le numéro ", [`${num}`], "."],
  back: ({ thing, form, price }, first) => ["Bonjour ", [first], ", aucun souci. Reposez ", [thing], " dans ", [FORMS[form].box], ", une étiquette est jointe. Dès que je ", [FORMS[form].have], " en main, ", [`${price}\u00a0€`], " repartent vers votre carte."],
  thanks: ({ thing, form }, first) => ["Bonjour ", [first], ", votre mot a fait le tour de l’atelier. ", [upper(thing)], " ", [FORMS[form].blush], " encore les oreilles rouges. À bientôt."],
};
/** Le premier mot reconnu dans la demande propose la réponse. */
const HINTS: readonly (readonly [Reply, readonly string[]])[] = [["sorry", ["cassé", "ébréché", "morceaux"]], ["back", ["remboursé", "trop grand"]], ["thanks", ["merci", "bravo"]], ["where", ["où en est", "expédié"]]];
const guess = (says: string): Reply => HINTS.find(([, clues]) => clues.some((clue) => says.toLowerCase().includes(clue)))?.[0] ?? "where";
const COUNT = ["Aucune", "Une", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit"] as const;

// --- Le fil à linge -----------------------------------------------------------
/** Un linge par demande : sa place sur le fil, sa largeur, sa hauteur, son motif. L'unité est la hauteur d'un grand drap. */
const LINEN: readonly (readonly [number, number, number, number])[] = [
  [0, 0.66, 0.84, 0], [0.8, 0.34, 0.68, 1], [1.27, 0.48, 0.64, 2], [1.88, 0.31, 0.33, 3], [2.32, 0.5, 0.6, 4], [2.95, 0.3, 0.42, 5], [3.38, 0.42, 0.5, 6], [3.93, 0.36, 0.72, 7],
];
const LONG = 4.29;
const pull = (x: number, at: number, span: number) => (x < at ? x * (span - at) : at * (span - x)) / span;
/** Une corde, deux pinces par linge : chaque poids la tire vers le bas. Le shader fait le même calcul. */
const dip = (x: number, end: number, load: readonly number[]) => LINEN.reduce((sum, [at, w, h], i) => sum + 0.075 * (load[i] ?? 0) * w * h * (pull(x + end, at + end, LONG + end * 2) + pull(x + end, at + w + end, LONG + end * 2)), 0.03 * Math.max(0, x + end) * (1 - (x + end) / (LONG + end * 2)));

const CLOTHES = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uUnit, uTop, uShift, uEnd, uPhase, uDrift, uGust, uFly, uLoad[8], uGo[8];
out vec4 color;
const vec4 SET[8] = vec4[8](${LINEN.map((one) => `vec4(${one.map((n) => n.toFixed(3)).join(",")})`).join(",")});
const vec3 WHITE = vec3(.99, .985, 1.), PLUM = vec3(.318, .208, .541), LILAC = vec3(.77, .69, .94), DEEP = vec3(.2, .12, .34);
float pull(float x, float a, float l) { return (x < a ? x * (l - a) : a * (l - x)) / l; }
float rope(float x) {
  float l = ${LONG.toFixed(2)} + uEnd * 2.; x += uEnd;
  float y = uTop + .03 * max(0., x) * (1. - x / l);
  for (int i = 0; i < 8; i++) y += .075 * uLoad[i] * SET[i].y * SET[i].z * (pull(x, SET[i].x + uEnd, l) + pull(x, SET[i].x + SET[i].y + uEnd, l));
  return y;
}
/* On inspire plus vite que l'on ne souffle : quatre temps, puis six. */
float breath(float at) { float f = fract(at); return f < .4 ? smoothstep(0., .4, f) : 1. - smoothstep(.4, 1., f); }
float folds(vec2 b, float s) {
  return (.5 * sin(b.x * 21. + s * 7. + b.y * 2.6 - uDrift * 1.2) + .32 * sin(b.x * 43. + s * 3. - b.y * 4. + uDrift * 1.7) + .16 * sin(b.x * 88. + s * 11. + b.y * 7.)) * (.3 + b.y * 1.3);
}
float band(float x, float at, float w) { return 1. - smoothstep(w, w + 1.4 / uUnit, abs(x - at)); }
/* Huit linges, huit motifs, trois violets. */
vec3 dye(int kind, vec2 b, vec2 s) {
  vec2 c = min(b, s - b);
  if (kind == 0) return mix(WHITE, LILAC, .8 * max(band(b.y, s.y - .075, .004), band(b.y, s.y - .095, .002)));
  if (kind == 1) return mix(WHITE, PLUM, max(max(band(c.x, .045, .011), band(c.x, .068, .003)), max(band(b.y, s.y - .09, .014), band(b.y, s.y - .125, .003))));
  if (kind == 2) return mix(mix(LILAC, PLUM, .5 * band(b.x, s.x * .5 + .012, .0015)), WHITE, 1. - smoothstep(.006, .009, length(vec2(b.x - s.x * .5, mod(b.y - .09, .1) - .05))));
  if (kind == 3) return mix(PLUM, WHITE, .85 * band(min(c.x, c.y), .03, .003));
  if (kind == 4) return mix(WHITE, mix(LILAC, PLUM, .45), smoothstep(-.12, .12, sin(b.y * 52.)));
  if (kind == 5) return mix(DEEP, LILAC, max(band(b.y, .035, .007), max(band(b.y, .062, .007), step(s.y - .035, b.y))));
  if (kind == 6) return mix(WHITE, PLUM, .36 * (smoothstep(-.15, .15, sin(b.x * 105.)) + smoothstep(-.15, .15, sin(b.y * 105.))));
  vec2 g = abs(mod(b + vec2(.0, .03 * mod(floor(b.x / .09), 2.)), .09) - .045);
  return mix(mix(LILAC, WHITE, .62), PLUM, max(.8 * band(min(c.x, c.y), .035, .002), .75 * step(max(min(g.x, g.y) - .0035, max(g.x, g.y) - .013), 0.) * step(.05, min(c.x, c.y))));
}
/* La distance au bord, positive dedans : un rectangle, une chemise, une paire de chaussettes. */
float cut(int kind, vec2 b, vec2 s) {
  float hem = min(b.y, s.y - b.y);
  if (kind == 2) {
    float x = abs(b.x - s.x * .5);
    vec2 r = mat2(.82, -.57, .57, .82) * vec2(x - .165, b.y - .105);
    return min(max(min(.142 + .02 * b.y - x, hem), min(.1 - abs(r.x), .058 - abs(r.y))), length(vec2(x, b.y + .01)) - .06);
  }
  if (kind == 5) {
    float x = b.x < .165 ? b.x - .05 : b.x - .215, y = s.y - .045;
    return max(min(.043 - abs(x), min(b.y, y - b.y)), .045 - length(vec2(x - clamp(x, 0., .068), b.y - y)));
  }
  return min(min(b.x, s.x - b.x), hem);
}
vec4 linen(int i, vec2 p) {
  vec4 k = SET[i];
  float go = uGo[i], h = k.z * (go > 0. ? 1. : uLoad[i]), s = float(i) * 1.7 + .6;
  if (go >= 1. || h < .02) return vec4(0.);
  vec2 mid = vec2(k.x + k.y * .5, rope(k.x + k.y * .5) + h * .5);
  // Décroché, il s'envole : d'abord de côté, puis de plus en plus haut, en tournant un peu.
  vec2 q = p - mid - vec2(.5 * go + 1.9 * go * go, .07 * sin(go * 8.) - .35 * go - 1.55 * go * go);
  float turn = go * (.75 + .5 * sin(s * 5.));
  q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q / (1. - .35 * go) + mid;
  if (abs(q.x - mid.x) > k.y * .5 + .34 || abs(q.y - mid.y) > h * .5 + .12) return vec4(0.);
  float gust = uGust * (breath(uPhase - k.x * .06) - .28) * (.55 + k.z * .6) + go * .5 * sin(go * 14. + s);
  float top = rope(clamp(q.x, k.x, k.x + k.y)), v = (q.y - top) / (h * (1. - .16 * gust * gust));
  vec2 size = k.yz, b = vec2(q.x - k.x - gust * v * abs(v) * h * .55, v * k.z);
  int kind = int(k.w);
  float z = folds(b, s);
  // Entre deux pinces, le haut du linge pend un peu ; en bas, l'ourlet suit les plis.
  vec2 worn = vec2(b.x, b.y - (kind == 2 || kind == 5 ? .008 : .05 * k.y * sin(3.1416 * clamp(b.x / k.y, 0., 1.))) + .014 * z * b.y / k.z);
  float edge = cut(kind, worn, size);
  if (edge < -1. / uUnit) return vec4(0.);
  vec2 e = vec2(.006, 0.);
  vec3 n = normalize(vec3((folds(b - e, s) - folds(b + e, s)) * 2.1 - gust * .45, (folds(b - e.yx, s) - folds(b + e.yx, s)) * 1.6 + .1, .32));
  float lit = dot(n, normalize(vec3(-.62, -.42, .8)));
  vec3 paint = dye(kind, worn, size) * mix(vec3(.6, .53, .82), vec3(1.03, 1.02, 1.04), smoothstep(-.25, .95, lit));
  // Un ourlet, plus épais donc plus sombre.
  paint *= .9 + .1 * smoothstep(.012, .016, edge);
  return vec4(min(paint, 1.), clamp(edge * uUnit + .5, 0., 1.) * (1. - smoothstep(.72, 1., go)));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uUnit - vec2(uShift, 0.);
  color = vec4(0.);
  if (p.y < uTop - .1 && uFly < .5) return;
  float line = clamp(1.4 - abs(p.y - rope(p.x)) * uUnit / max(1., uUnit / 260.), 0., 1.);
  color = vec4(DEEP * line, line);
  for (int i = 0; i < 8; i++) {
    vec4 c = linen(i, p);
    color = vec4(c.rgb * c.a, c.a) + color * (1. - c.a);
  }
  // Les pinces restent : on voit ce qui a déjà été décroché.
  for (int i = 0; i < 16; i++) {
    vec4 k = SET[i / 2];
    float side = k.w == 2. ? .12 : k.w == 5. ? .05 : .025, x = i % 2 == 0 ? k.x + side : k.x + k.y - (k.w == 5. ? .085 : side);
    if (abs(p.x - x) > .03) continue;
    vec2 d = abs(vec2(p.x - x, p.y - rope(x) - .012)) - vec2(.0075, .04);
    float a = clamp(.5 - max(d.x, d.y) * uUnit, 0., 1.);
    color = vec4(PLUM * a, a) + color * (1. - a);
  }
}`;

/** Le titre, le fil, la file et la lettre. Répondre décroche un linge : le fil remonte, le vent se calme. */
function Line({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const air = useRef({ load: LINEN.map(() => 1), go: LINEN.map(() => 0), phase: 0.12, drift: 0, pan: 0, shift: 0 });
  const reduced = useReducedMotion();
  const [gone, setGone] = useState<readonly number[]>([]);
  const [pick, setPick] = useState(0);
  const [form, setForm] = useState<Reply | null>(null);
  const waiting = DEMANDS.map((_, i) => i).filter((i) => !gone.includes(i));
  const demand = waiting.includes(pick) ? DEMANDS[pick] : undefined;
  const reply = demand && (form ?? guess(demand.says));
  /** De quatorze respirations par minute à six : une respiration lente. */
  const pace = 6 + waiting.length;
  useShader(sky, CLOTHES, ({ gl, uniform, width, height, delta, dpr }) => {
    const { current: a } = air;
    const unit = (rail.current?.clientHeight ?? 300) * dpr / 1.32;
    const wide = width / unit;
    const ease = reduced ? 1 : 1 - Math.exp(-delta * 2.4);
    a.phase += (delta * pace) / 60;
    a.drift += delta * (0.4 + waiting.length * 0.09);
    for (let i = 0; i < LINEN.length; i++) {
      const off = gone.includes(i);
      a.load[i] = (a.load[i] ?? 0) + ((off ? 0 : 1) - (a.load[i] ?? 0)) * ease;
      a.go[i] = off ? (reduced ? 1 : Math.min(1, (a.go[i] ?? 0) + delta / 2.8)) : 0;
    }
    const [at = 0, w = 0] = LINEN[pick] ?? [];
    const spare = LONG + 0.5 - wide;
    a.pan += (Math.max(0, Math.min(spare, at + w / 2 + 0.25 - wide / 2)) - a.pan) * ease;
    a.shift = spare > 0 ? 0.25 - a.pan : (wide - LONG) / 2;
    const end = Math.max(0.35, (wide - LONG) / 2 + 0.1);
    const top = height / unit - 1.32 + 0.12;
    gl.uniform1f(uniform("uUnit"), unit);
    gl.uniform1f(uniform("uTop"), top);
    gl.uniform1f(uniform("uShift"), a.shift);
    gl.uniform1f(uniform("uEnd"), end);
    gl.uniform1f(uniform("uPhase"), a.phase);
    gl.uniform1f(uniform("uDrift"), a.drift);
    gl.uniform1f(uniform("uGust"), 0.34 + waiting.length * 0.05);
    gl.uniform1f(uniform("uFly"), a.go.some((one) => one > 0 && one < 1) ? 1 : 0);
    gl.uniform1fv(uniform("uLoad"), a.load);
    gl.uniform1fv(uniform("uGo"), a.go);
    const x = at + w / 2;
    if (tag.current) tag.current.style.transform = `translate(calc(${(((x + a.shift) * unit) / dpr).toFixed(1)}px - 50%), ${(((0.12 + dip(x, end, a.load)) * unit) / dpr - 58).toFixed(1)}px)`;
  });
  const choose = (next: number) => {
    setPick(next);
    setForm(null);
  };
  const send = () => {
    const rest = waiting.filter((i) => i !== pick);
    setGone([...gone, pick]);
    choose(rest[0] ?? pick);
  };
  useTour(host, [[3600, send], [3800, send], [3800, send]], 0.3);
  const touch = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / (box.height / 1.32) - air.current.shift;
    const hit = waiting.find((i) => x >= (LINEN[i]?.[0] ?? 9) && x <= (LINEN[i]?.[0] ?? 0) + (LINEN[i]?.[1] ?? 0));
    if (hit !== undefined) choose(hit);
  };
  const first = demand?.who.split(" ")[0] ?? "";
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="relative">
        <div ref={sky} aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2" />
        {/* Le texte par-dessus : un linge qui s'envole ne doit pas couper la lecture. */}
        <div className="relative">{children}</div>
        <div ref={rail} onClick={touch} className="relative left-1/2 mt-5 h-[calc(clamp(13rem,21.5vw,22rem)*1.32)] w-screen -translate-x-1/2 cursor-pointer">
          <p ref={tag} aria-hidden className={join("absolute top-0 left-0 text-[1.0625rem] whitespace-nowrap text-(--tint) italic transition-opacity duration-300 motion-reduce:transition-none", !demand && "opacity-0")}>{demand?.who}</p>
        </div>
      </div>
      <p aria-live="polite" className="mt-6 text-[1.25rem]">{COUNT[waiting.length]} demande{waiting.length > 1 ? "s" : ""} sur le fil. Le vent souffle {pace} fois par minute{waiting.length ? "." : ". Essayez de le suivre."}</p>
      <div className="mt-8 grid gap-x-16 gap-y-10 lg:min-h-[36rem] lg:grid-cols-[1fr_1.15fr]">
        <div>
          <ul className="border-t border-(--ink)">
            {DEMANDS.map(({ who, at, says }, i) => (
              <li key={who} inert={gone.includes(i)} className={join("grid transition-[grid-template-rows,opacity] duration-700 ease-[cubic-bezier(0.3,0,0.2,1)] motion-reduce:transition-none", gone.includes(i) ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
                <div className="overflow-hidden">
                  <button type="button" aria-pressed={i === pick} onClick={() => choose(i)} className={join(RING, "-outline-offset-2! grid w-full cursor-pointer grid-cols-[1fr_auto] gap-x-4 border-b border-(--line) py-3 text-start transition-[padding] duration-300 motion-reduce:transition-none", i === pick ? "ps-4 shadow-[inset_3px_0_0_var(--tint)]" : "hover:ps-2")}>
                    <span className="text-[1.25rem] leading-tight">{who}</span>
                    <span className="text-(--soft) tabular-nums">{at}</span>
                    <span className="col-span-2 truncate text-[1.0625rem] text-(--soft)">{says}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {gone.length > 0 && <Act kind="bare" className="mt-3" onClick={() => { setGone([]); choose(0); }}>Étendre une nouvelle lessive</Act>}
        </div>
        {/* Au téléphone, la lettre passe avant la file : l'envoi se fait à deux doigts du linge qui s'envole. */}
        {demand && reply ? (
          <article className="self-start max-lg:order-first rounded-(--round) bg-(--card) p-6 sm:p-10">
            <blockquote className="text-[1.125rem] leading-relaxed text-(--soft) italic">«&nbsp;{demand.says}&nbsp;»</blockquote>
            <Choice label="Réponse type" className="mt-6" options={[["sorry", "Casse"], ["where", "Colis"], ["back", "Remboursement"], ["thanks", "Merci"]]} value={reply} onChange={setForm} />
            <p key={`${pick}${reply}`} className="mt-7 min-h-[7.5em] text-[clamp(1.25rem,2vw,1.5625rem)] leading-[1.5] text-pretty transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0">
              {REPLIES[reply](demand, first).map((bit, i) => (typeof bit === "string" ? bit : <b key={i} className="font-[500] text-(--tint) underline decoration-(--line) decoration-2 underline-offset-[0.22em]">{bit[0]}</b>))}
            </p>
            <Act onClick={send} className="mt-7 text-[1.0625rem]!">Envoyer à {first}</Act>
          </article>
        ) : (
          <p className="self-center text-center max-lg:order-first font-(family-name:--display) text-[clamp(2.25rem,5vw,4rem)] leading-[1.05] tracking-[-0.03em] text-(--tint) italic">Plus rien sur le fil. Allez déjeuner.</p>
        )}
      </div>
    </div>
  );
}

// --- La promesse --------------------------------------------------------------
/** Les heures de travail d'un jour : le matin, puis l'après-midi. */
const SLOTS = [[9, 12], [14, 17.5]] as const;
/** Avance de `need` heures travaillées depuis `from`, en heures depuis lundi minuit. */
function promise(from: number, need: number) {
  const used: (readonly [number, number])[] = [];
  let left = need;
  for (let day = Math.floor(from / 24); left > 0 && day < 14; day++) {
    if (day % 7 > 4) continue;
    for (const [open, shut] of SLOTS) {
      const start = Math.max(from, day * 24 + open);
      const much = Math.min(left, day * 24 + shut - start);
      if (much <= 0) continue;
      used.push([start, start + much]);
      left -= much;
      if (left <= 1e-9) return { used, at: start + much };
    }
  }
  return { used, at: from };
}
const clock = (hour: number) => {
  const minutes = Math.round((hour % 24) * 60);
  return `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? `\u00a0${String(minutes % 60).padStart(2, "0")}` : ""}`;
};
const when = (hour: number) => `${DAYS[Math.floor(hour / 24) % 7]} à ${clock(hour)}`;
/** Dix jours sur le même fil. La nuit est repliée : elle ne prend presque pas de place. */
const along = (hour: number) => Math.floor(hour / 24) * 100 + 6 + Math.max(0, Math.min(1, ((hour % 24) - 8) / 10.5)) * 88;

function Pledge() {
  const [from, setFrom] = useState(113.5);
  const [need, setNeed] = useState<"2" | "4" | "8" | "16">("4");
  const { used, at } = promise(from, Number(need));
  const cloth = (a: number, b: number, tall: number) => `M${along(a)} 40H${along(b)}V${tall}Q${(along(a) + along(b) * 3) / 4} ${tall + 7} ${(along(a) + along(b)) / 2} ${tall}T${along(a)} ${tall}z`;
  return (
    <Part name="extra" tone="card">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <Title>Promettez une heure que vous tiendrez</Title>
        <Lead>Les nuits, les repas et les fins de semaine ne comptent pas. Répit fait le calcul, et l’écrit au client dès son message reçu.</Lead>
      </div>
      {/* Au téléphone, le fil glisse jusqu'au jour où l'on écrit. */}
      <div className="@container mt-12 overflow-hidden">
        <svg viewBox="0 0 1000 190" role="img" aria-label={`Écrit ${when(from)}, répondu au plus tard ${when(at)}`} style={{ translate: `max(${Math.min(0, 5 - Math.floor(from / 24) * 10)}%, 100cqw - 100%) 0` }} className="block w-full min-w-[46rem] transition-[translate] duration-500 motion-reduce:transition-none">
          {Array.from({ length: 10 }, (_, day) => (
            <g key={day}>
              <text x={day * 100 + 50} y="182" textAnchor="middle" fontSize="17" fill="var(--soft)">{DAYS[day % 7]}</text>
              {day % 7 < 5 && SLOTS.map(([open, shut]) => <path key={open} d={cloth(day * 24 + open, day * 24 + shut, 134)} fill="var(--paper)" stroke="var(--line)" />)}
            </g>
          ))}
          {used.map(([a, b]) => <path key={a} d={cloth(a, b, 134)} fill="var(--tint)" />)}
          <path d="M0 40H1000" stroke="var(--ink)" strokeWidth="1.5" />
          {[from, at].map((hour, i) => (
            <g key={i}>
              <path d={`M${along(hour)} 30v20`} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
              <text x={Math.max(34, Math.min(966, along(hour)))} y={i ? 160 : 18} textAnchor="middle" fontSize="17" fill="var(--ink)">{i ? "répondu" : "écrit"}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="mt-8 grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.12] tracking-[-0.025em]">Écrit {when(from)}, répondu au plus tard <span className="whitespace-nowrap">{when(at)}</span>.</p>
        <div className="grid gap-5">
          <Dial label="Le message arrive" shown={when(from)} value={from} min={0} max={167.5} step={0.5} onChange={setFrom} />
          <div>
            <p aria-hidden className="mb-2 text-[0.9375rem]">Vous répondez sous</p>
            <Choice label="Vous répondez sous" options={[["2", "2\u00a0h de travail"], ["4", "4\u00a0h"], ["8", "8\u00a0h"], ["16", "16\u00a0h"]]} value={need} onChange={setNeed} />
          </div>
        </div>
      </div>
    </Part>
  );
}

export function RepitPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M1 6q11 3 22 0" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M6 7h12v12q-3 2-6 0t-6 0z" fill="#51358a" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&_figcaption>:first-child]:shrink-0 [&>header>nav>a]:whitespace-nowrap">
      <NavIndex name="Répit" mark={mark} links={[["Le fil", "#demo"], ["Au calme", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} notes={["Huit demandes à décrocher", "Ce que l’on vous épargne", "Neuf euros, ou un peu plus", "Et nos réponses"]} act={["Essayer un mois", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-[clamp(2.5rem,5vw,4.5rem)] pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <Line>
              <h1 className="text-[clamp(3rem,9.3vw,8.75rem)] leading-[0.97] font-[400] tracking-[-0.05em]">Une demande de moins, un peu plus de ciel</h1>
              <div className="mt-7 flex flex-wrap items-center gap-x-10 gap-y-5">
                <p className="max-w-[30em] text-[1.25rem] leading-relaxed">Répit est une boîte commune pour répondre à vos clients, une personne à la fois. Chaque linge est quelqu’un qui attend.</p>
                <Go href="#debut" className="text-[1.0625rem]!">Essayer un mois</Go>
              </div>
            </Line>
          </div>
        </section>
        <Pledge />
        <Columns
          title="Tout ce qui ne clignote pas"
          lead="Un outil d’assistance fait souvent plus de bruit que les clients. Celui-ci s’efface."
          items={[
            { title: "Une à la fois", text: "La plus ancienne d’abord. Les autres restent sur le fil, visibles, sans compteur rouge." },
            { title: "Les accords sont faits", text: "«\u00a0Votre théière est partie, vos assiettes sont parties.\u00a0» Une réponse type qui se relit comme une lettre." },
            { title: "Pas deux fois la même main", text: "Quand un collègue ouvre une demande, sa pince se ferme. Personne ne répond en double." },
            { title: "Un remplacement, vraiment", text: "Vous partez en congé, vos demandes passent sur le fil d’un autre, avec tout ce qui s’est dit." },
            { title: "Le soir, le fil est rentré", text: "Après l’heure que vous fixez, plus rien ne s’affiche. Le client, lui, sait déjà quand vous revenez." },
            { title: "Le mot de la fin", text: "Le vendredi, une page\u00a0: ce que l’on vous a demandé le plus, et ce qu’il vaudrait mieux réparer." },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "«\u00a0Avant, je comptais les messages. Maintenant je regarde par la fenêtre, et je réponds au suivant.\u00a0»", who: "Claire Bastide", role: "faïencière, répond seule à ses clients" }}
          note="Claire, sa faïence et ses huit clients sont inventés pour cette page."
        />
        <PlanLines
          title="Le prix d’un déjeuner"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Seul", text: "Une personne, une adresse, un fil. Les réponses types et la promesse d’heure sont comprises.", prices: ["9\u00a0€", "90\u00a0€"] },
            { name: "À quelques-uns", text: "Jusqu’à cinq personnes sur le même fil, avec les remplacements.", prices: ["29\u00a0€", "290\u00a0€"] },
            { name: "Toute la maison", text: "Autant de monde qu’il faut, plusieurs adresses, et quelqu’un chez nous que vous pouvez appeler.", prices: ["79\u00a0€", "790\u00a0€"] },
          ]}
          act="Essayer un mois"
          note="Tarifs d’exemple, hors taxes. À l’année, deux mois sont offerts&nbsp;: dix fois le prix du mois."
        />
        <FaqSplit
          tone="card"
          title="Vous aussi, vous avez des demandes"
          items={[
            ["Faut-il changer d’adresse\u00a0?", "Non. Vous redirigez la vôtre, les réponses partent de votre nom, et vos clients ne voient aucune différence."],
            ["Une réponse type, cela se sent, non\u00a0?", "Quand elle dit «\u00a0cher client\u00a0», oui. Les nôtres reprennent le prénom, l’objet et le bon accord. Et vous relisez toujours avant d’envoyer."],
            ["Et les jours où tout arrive en même temps\u00a0?", "Le fil plie, il ne rompt pas. Répit regroupe les demandes qui se ressemblent, et vous propose d’y répondre ensemble, une phrase à la fois."],
            ["Puis-je repartir avec mes échanges\u00a0?", "Oui, d’un bouton, dans un format que tout le monde sait lire. Nous les effaçons le lendemain."],
          ]}
        />
        <EndQuiet title="Demain matin, commencez par la plus ancienne" act={["Essayer un mois, sans carte", "#haut"]} />
      </main>
      <FootColophon name="Répit" mark={mark} links={[["Le fil", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration, composée en Newsreader. Répit, Claire et ses clients sont imaginaires. Le fil, lui, plie selon le poids de chaque linge, et la promesse d’heure est calculée sous vos yeux. Aucun message ne part d’ici." />
    </div>
  );
}
