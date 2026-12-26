"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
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

/** L'achevé d'imprimer d'un livre : tout en un paragraphe. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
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
