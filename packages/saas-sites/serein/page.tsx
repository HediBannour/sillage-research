"use client";

import { useRef, useState, type PointerEvent } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, TONES, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useGlide, useShader, useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#f7efe9",
  card: "#fffaf6",
  ink: "#23303f",
  soft: "#566070",
  line: "#e2d3c8",
  tint: "#2c4a63",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 22,
  press: 999,
  weight: 420,
  track: -0.05,
  lead: 1.04,
  size: 3.75,
};
const euros = (value: number) => `${Math.round(value).toLocaleString("fr-FR").replace("-", "−")}\u00a0€`;

/** Douze semaines, à partir du lundi 4 janvier 2027. */
const DAYS = 84;
const dateOf = (day: number) => new Date(Date.UTC(2027, 0, 4 + day)).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).replace(/^1 /, "1er ");
const NOW = 23_400;
const RESERVE = 10_000;
interface Move {
  day: number;
  much: number;
}
const INVOICES: readonly Move[] = [{ day: 9, much: 14_800 }, { day: 26, much: 11_200 }, { day: 40, much: 14_800 }, { day: 58, much: 9_600 }, { day: 71, much: 14_800 }];
/** Loyer, cotisations, TVA, salaires : trois mois de sorties connues d'avance. */
const BILLS: readonly Move[] = [1, 32, 60].map((day) => ({ day, much: -1_350 })).concat([11, 42, 70].map((day) => ({ day, much: -4_100 })), [15, 46, 74].map((day) => ({ day, much: -2_900 })), [24, 53, 81].map((day) => ({ day, much: -9_400 })));
/** Tout ce qui entre et sort. `late` décale les factures, `hire` ajoute un salaire à partir de février. */
const moves = (late: number, hire: number, wire: Move): readonly Move[] => [...INVOICES.map(({ day, much }) => ({ day: day + late, much })), ...BILLS, { day: 53, much: -5_300 * hire }, { day: 81, much: -5_300 * hire }, wire];
const balance = (all: readonly Move[], day: number) => all.reduce((sum, move) => (move.day <= day ? sum + move.much : sum), NOW);
/** Le même solde, dont chaque marche est adoucie : une mer n'a pas d'escalier. */
const tide = (all: readonly Move[], day: number) => all.reduce((sum, move) => sum + move.much / (1 + Math.exp((move.day - day) * 0.75)), NOW);
/** De zéro à cinquante mille euros, la hauteur dans la mer, de 0 à 1. */
const height = (value: number) => Math.min(0.8, Math.max(0.03, 0.17 + value / 96_000));

/** L'aube, une mer au loin, et au premier plan l'eau coupée comme derrière une vitre : son niveau est le solde. */
const DAWN = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uSea;
uniform float uTide[85];
uniform float uReef;
out vec4 color;
const float HOR = .87;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float tideAt(float x) {
  float f = clamp(x, 0., 1.) * 84.;
  int i = int(min(f, 83.));
  return mix(uTide[i], uTide[i + 1], f - float(i));
}
vec3 sky(float a, float x, float sun) {
  vec3 c = mix(vec3(.996, .835, .72), vec3(.984, .925, .888), smoothstep(0., .4, a));
  c = mix(c, vec3(.81, .87, .915), smoothstep(.25, 1.9, a));
  float veil = noise(vec2(x * .8 + uTime * .008, a * 11.)) * .6 + noise(vec2(x * 2.1 - uTime * .01, a * 26.)) * .4;
  c = mix(c, vec3(.905, .765, .775), smoothstep(.45, .8, veil) * exp(-a * 3.) * .6);
  float d = length(vec2(x - sun, a - .075));
  c = mix(c, vec3(1., .82, .6), exp(-d * 2.6) * .85);
  c = mix(c, vec3(1., .93, .78), exp(-max(d - .13, 0.) * 14.) * .7);
  return mix(c, vec3(1., .992, .965), smoothstep(.142, .136, d));
}
void main() {
  float x = (gl_FragCoord.x - uRes.x * .5) / uSea.y, v = (gl_FragCoord.y - uSea.x) / uSea.y, wide = uRes.x / uSea.y;
  float sun = min(1.12, wide * .3), a = v - HOR;
  vec3 c = sky(max(a, 0.), x, sun);
  // Deux rives dans la brume, plus pâles à mesure qu'elles s'éloignent.
  float back = .02 + .11 * noise(vec2(x * 1.1 + 4., 1.)) * smoothstep(.5, -1.2, x), front = .008 + .06 * noise(vec2(x * 1.9 + 9., 5.)) * smoothstep(-.3, -1.6, x);
  c = mix(c, vec3(.79, .775, .8), smoothstep(.004, -.004, a - back) * .5 * smoothstep(-.02, .09, a));
  c = mix(c, vec3(.6, .64, .7), smoothstep(.004, -.004, a - front) * .55);
  if (a < 0.) {
    float d = -a, z = 1. / (d + .016);
    float n = noise(vec2(x * z * .9, z * 2.4 + uTime * .3)) - .5, m = noise(vec2(x * z * 2.7 + 5., z * 7. - uTime * .45)) - .5;
    c = sky(d * 1.3 + (n * .22 + m * .1) * (.12 + d), x + m * .04, 9.) * mix(vec3(.93, .95, .97), vec3(.72, .83, .89), smoothstep(0., .5, d));
    // Le soleil fait un chemin sur l'eau, plus large vers nous.
    float path = exp(-pow((x - sun) / (.09 + d * .55), 2.));
    c = mix(c, vec3(1., .915, .79), path * smoothstep(-.12, .22, n * .8 + m) * .95);
  }
  float level = tideAt(gl_FragCoord.x / uRes.x) + .0045 * sin(x * 13. + uTime * .9) + .003 * sin(x * 23. - uTime * 1.25);
  // Les rochers de la réserve : leur sommet est au seuil. Ils sont posés là où l'argent baisse d'habitude.
  float rock = 0., rough = (noise(vec2(x * 9., 4.)) - .5) * .06 + (noise(vec2(x * 27., 7.)) - .5) * .03;
  for (int i = 0; i < 7; i++) {
    float n = float(i), from = abs(gl_FragCoord.x / uRes.x - vec4(.055, .3, .335, .47)[i % 4] - (i > 3 ? .345 : 0.)) * wide;
    rock = max(rock, uReef + .012 - .06 * hash(vec2(n, 3.)) * step(.5, mod(n, 2.)) - pow(from, 1.25) * (1.5 + hash(vec2(n, 8.))));
  }
  rock += rough;
  float stone = smoothstep(.005, -.005, v - rock);
  c = mix(c, mix(vec3(.3, .33, .39), vec3(.62, .55, .54), noise(vec2(x * 16., v * 34.)) * smoothstep(-.1, .02, v - rock)), stone);
  if (v < level) {
    float s = level - v, lean = x + s * .6;
    vec3 deep = mix(vec3(.56, .71, .765), vec3(.1725, .29, .388), 1. - exp(-s * 4.2));
    deep += vec3(.55, .47, .34) * noise(vec2(lean * 4.5, uTime * .15)) * noise(vec2(lean * 11., 3. - uTime * .2)) * exp(-s * 5.) * .75 * exp(-pow((x - sun) * .55, 2.));
    deep = mix(deep, vec3(.105, .19, .27), stone * .72 * smoothstep(-.35, .3, v));
    c = mix(deep, vec3(1., .975, .94), smoothstep(.0085, .002, s) * .8);
  }
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) * .012, 1.);
}`;

function Outlook() {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const sea = useRef<HTMLDivElement>(null);
  const [day, setDay] = useState(24);
  const [late, setLate] = useState(0);
  const [hire, setHire] = useState(false);
  const [amount, setAmount] = useState(3_200);
  // Annulé, le virement garde son jour : sa somme glisse vers zéro sans quitter sa place.
  const [wire, setWire] = useState<Move>({ day: 0, much: 0 });
  const known = moves(late, hire ? 1 : 0, wire);
  const days = Array.from({ length: DAYS + 1 }, (_, i) => balance(known, i));
  const lowest = Math.min(...days);
  const under = days.filter((value) => value < RESERVE).length;
  // L'eau suit les réglages avec un temps de retard ; les chiffres, eux, sont exacts tout de suite.
  const slow = moves(useGlide(late, 900), useGlide(hire ? 1 : 0, 900), { day: wire.day, much: useGlide(wire.much, 900) });
  const at = useGlide(day, 600);
  const levels = Float32Array.from(days, (_, i) => height(tide(slow, i)));
  useShader(scene, DAWN, ({ gl, uniform, height: tall }) => {
    const [whole, water] = [scene.current?.getBoundingClientRect(), sea.current?.getBoundingClientRect()];
    if (!whole || !water) return;
    const ratio = tall / whole.height;
    gl.uniform2f(uniform("uSea"), (whole.bottom - water.bottom) * ratio, water.height * ratio);
    gl.uniform1fv(uniform("uTide"), levels);
    gl.uniform1f(uniform("uReef"), height(RESERVE));
  }, 1.25);
  useTour(host, [
    [1500, () => setLate(21)],
    [2600, () => setHire(true)],
    [1800, () => setDay(60)],
    [2600, () => setLate(7)],
    [1500, () => { setHire(false); setDay(24); }],
  ], 0.3);
  const steer = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    setDay(Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * DAYS));
  };
  const lean = Math.max(-14, Math.min(14, (tide(slow, at - 1) - tide(slow, at + 1)) / 700));
  return (
    <section ref={host} data-part="hero" className="relative isolate -mt-20 overflow-hidden pt-20">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(#dfe7ec,#f9d8c2_45%,#2c4a63_70%)]" />
      <div className="mx-auto max-w-(--wide) px-5 pt-8 text-center sm:px-8 sm:pt-14">
        <h1 className="text-[clamp(3.5rem,10.2vw,9.25rem)] leading-[0.9] font-(--title-weight) tracking-[-0.07em]">De quoi voir venir</h1>
        <Lead className="mx-auto mt-6 text-(--ink)!">Serein tient le compte de votre société et le prolonge de trois mois. L’eau, c’est votre argent. Poussez une facture, embauchez&nbsp;: vous voyez la mer descendre avant d’avoir signé.</Lead>
        <p className="mt-6 flex flex-wrap justify-center gap-3"><Go href="#debut">Ouvrir un compte</Go><Go kind="bare" href="#fonctions" className="px-3">Ce qu’il fait d’autre</Go></p>
      </div>
      <div data-part="demo" id="demo">
        <div ref={sea} onPointerDown={steer} onPointerMove={steer} className="relative h-[23rem] cursor-ew-resize touch-pan-y select-none sm:h-[27rem]">
          <p aria-hidden className="absolute inset-x-0 border-t border-dashed border-[#fff]/70 px-5 pt-1 text-[0.9375rem] text-[#fff] sm:px-8" style={{ bottom: `${height(RESERVE) * 100}%`, translate: "0 100%" }}>Réserve, {euros(RESERVE)}</p>
          {[["Janvier", 0], ["Février", 28], ["Mars", 56]].map(([month, from]) => <span key={month} aria-hidden className="absolute bottom-0 border-s border-[#fff]/50 ps-2 pt-6 text-[0.9375rem] text-[#fff]" style={{ insetInlineStart: `calc(${(Number(from) / DAYS) * 100}% + ${from ? 0 : 1.25}rem)` }}>{month}</span>)}
          <div aria-hidden className="absolute flex w-36 -translate-x-1/2 flex-col items-center" style={{ left: `clamp(4.5rem, ${(at / DAYS) * 100}%, calc(100% - 4.5rem))`, bottom: `calc(${height(tide(slow, at)) * 100}% - 0.7rem)` }}>
            <span className="rounded-full bg-[#fffaf6] px-3.5 py-1.5 text-center text-[0.9375rem] leading-tight whitespace-nowrap shadow-[0_10px_24px_-12px_rgb(35_48_63/0.7)]">{dateOf(day)}<br /><b className="font-semibold tabular-nums">{euros(days[day] ?? 0)}</b></span>
            <svg viewBox="0 0 80 84" className="mt-1.5 w-20" style={{ rotate: `${lean}deg` }}>
              <path d="M38 4v58" className="stroke-(--ink) stroke-2" />
              <path d="M35 8C33 30 24 46 9 57h26z" fill="#fff" />
              <path d="M42 14c1 17 8 31 24 43H42z" fill="#f2a98a" />
              <path d="M8 62h62c-3 9-9 15-17 15H26C16 77 10 71 8 62z" className="fill-(--ink)" />
            </svg>
          </div>
        </div>
        <div style={{ ...TONES.tint, background: "transparent" }} className="mx-auto grid max-w-(--wide) gap-x-16 gap-y-8 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-[1fr_1.35fr] xl:px-0">
          <div aria-live="polite">
            <p className="text-(--soft)">Au plus bas</p>
            <p className="mt-1 text-[clamp(2.75rem,5vw,4.25rem)] leading-none tracking-[-0.05em] tabular-nums">{euros(lowest)}</p>
            <p className="mt-3 text-[1.125rem] leading-snug">{`le ${dateOf(days.indexOf(lowest))}. `}{lowest < 0 ? "Il manquera de l’argent\u00a0: mieux vaut le savoir aujourd’hui." : under ? `La réserve est entamée pendant ${under}\u00a0jour${under > 1 ? "s" : ""}\u00a0: les rochers sortent de l’eau.` : "La réserve tient jusqu’à fin mars."}</p>
            <p className="mt-3 text-[0.9375rem] text-(--soft)">Compte d’exemple&nbsp;: {euros(NOW)} aujourd’hui, {known.filter((move) => move.much).length}&nbsp;mouvements connus.</p>
          </div>
          <div className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
            <Dial label="Le jour du voilier" shown={dateOf(day)} value={day} min={0} max={DAYS} onChange={setDay} />
            <Dial label="Les clients paient en retard de" shown={`${late}\u00a0jour${late > 1 ? "s" : ""}`} value={late} min={0} max={45} onChange={setLate} />
            <Dial label="Virement à l’imprimeur" shown={euros(amount)} value={amount} min={200} max={12_000} step={200} onChange={(much) => { setAmount(much); if (wire.much) setWire({ ...wire, much: -much }); }} />
            <Flip label="Embaucher en février" on={hire} onChange={setHire} className="self-start pt-1" />
            <Act className="justify-self-start" onClick={() => setWire(wire.much ? { ...wire, much: 0 } : { day, much: -amount })}>{wire.much ? `Annuler le virement du ${dateOf(wire.day)}` : `Virer ${euros(amount)} le ${dateOf(day)}`}</Act>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Plus l'œil est haut, plus l'horizon recule : la tangente au globe. Le dessin exagère la courbure, le nombre est juste. */
function Lighthouse() {
  const [high, setHigh] = useState(40);
  const far = Math.sqrt(2 * 6371 * (high / 1000));
  const rise = 12 + useGlide(high, 400) * 1.75;
  const turn = Math.acos(1500 / (1500 + rise));
  const [x, y] = [90 + 1500 * Math.sin(turn), 1720 - 1500 * Math.cos(turn)];
  return (
    <div>
      <svg viewBox="0 0 800 430" aria-hidden className="h-auto w-full rounded-(--round) bg-[linear-gradient(#cfdde5,#f8e3d6_50%,#fcc9a8)]">
        <circle cx="640" cy="150" r="34" fill="#fffaf0" />
        <circle cx="90" cy="1720" r="1500" className="fill-(--tint)" stroke="#a9c6d1" strokeWidth="7" />
        <path d={`M90 ${213 - rise}L${x + 10} ${y - 9}L${x} ${y}z`} fill="#fffaf0" />
        <path d={`M${78 - rise * 0.06} 226L81 ${220 - rise}h18L${102 + rise * 0.06} 226z`} fill="#fff" />
        {high > 9 && <path d={`M80 ${219 - rise}h20v-14H80zM76 ${205 - rise}h28l-14-13zM${80 - rise * 0.028} ${220 - rise * 0.52}h${20 + rise * 0.056}l1.5 ${rise * 0.16}H${78.5 - rise * 0.028}z`} fill="#e07f5c" />}
        <g transform={`translate(${x} ${y}) rotate(${(turn * 180) / Math.PI})`}><path d="M-14 0h30l-5 8H-9zM0-3v-26l-13 23zM4-3v-20l11 17z" className="fill-(--ink)" /></g>
      </svg>
      <div className="mt-6 grid items-end gap-6 sm:grid-cols-[1fr_auto] sm:gap-12">
        <Dial label="Hauteur des yeux" shown={`${high}\u00a0m`} value={high} min={2} max={100} onChange={setHigh} />
        <p aria-live="polite" className="text-end"><span className="text-[3rem] leading-none tracking-[-0.05em] tabular-nums">{far.toLocaleString("fr-FR", { maximumFractionDigits: far < 10 ? 1 : 0 })}&nbsp;km</span><br /><span className="text-(--soft)">jusqu’à l’horizon</span></p>
      </div>
    </div>
  );
}

export function SereinPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><circle cx="12" cy="11" r="6" fill="#f2a98a" /><path d="M1 13c4-3 7 3 11 0s7 3 11 0v8H1z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Serein" mark={mark} links={[["La mer", "#demo"], ["Le compte", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un compte", "#debut"]} />
      <main>
        <Outlook />
        <ProofVoice voice={{ text: "J’ouvrais la banque en retenant mon souffle. Je l’ouvre maintenant le lundi, avec mon café, et je la referme avant qu’il soit froid.", who: "Solène Marchetti", role: "imprimeuse à Nantes" }} note="Témoignage d’exemple&nbsp;: cette personne est imaginaire." />
        <Columns
          tone="card"
          title="Le reste du temps, il ne se passe rien"
          lead="C’est le but. Un compte bien tenu ne donne pas de nouvelles."
          items={[
            { title: "Ce qui n’est pas à vous", text: "La TVA et les cotisations sont mises de côté le jour où l’argent entre. Ce que vous voyez, vous pouvez le dépenser." },
            { title: "Un bulletin, le lundi", text: "Cinq lignes à huit heures\u00a0: le solde, ce qui arrive, ce qui part, le jour le plus bas, rien d’autre à signaler." },
            { title: "Deux clés pour les grosses sommes", text: "Au-delà du montant que vous fixez, un virement attend une seconde personne. Même si la première est pressée." },
            { title: "Les factures se retrouvent", text: "Un paiement arrive, la facture se ferme. S’il manque dix euros, on vous montre lesquels." },
            { title: "Une carte par usage", text: "Une pour le train, une pour les logiciels. On en coupe une sans déranger les autres." },
            { title: "Quelqu’un décroche", text: "La même équipe, du matin au soir, qui a votre compte sous les yeux et le droit de décider." },
          ]}
        />
        <Part name="extra" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <Title>Voir loin, c’est d’abord monter</Title>
            <Lead className="mt-6">Debout sur la plage, l’horizon est à cinq kilomètres. En haut d’un phare de quarante mètres, il recule à vingt-trois. Un relevé vous laisse sur le sable&nbsp;; une prévision vous prête l’escalier.</Lead>
          </div>
          <Lighthouse />
        </Part>
        <PlanSingle
          tone="tint"
          title="Un prix, tous les mois le même"
          price="14&nbsp;€"
          per="par mois, pour toute la société"
          lead="Que vous soyez deux ou trente à regarder la mer."
          points={["Virements compris, sans compter", "Six comptes séparés, dont la TVA", "Prévision à trois mois, refaite chaque nuit", "Export pour votre comptable"]}
          act="Ouvrir un compte"
          note="Sans engagement. Si vous partez, le compte se ferme en deux jours et l’historique vous suit."
        />
        <FaqStack
          title="Avant de poser vos affaires"
          items={[
            ["Serein, c’est une banque\u00a0?", "Non. Votre argent est gardé par un établissement agréé, sur un compte séparé du nôtre. Serein s’occupe de ce que vous voyez et de ce que vous signez."],
            ["Et si la prévision se trompe\u00a0?", "Elle se trompera un peu\u00a0: elle ne connaît que ce qui est écrit. Chaque mouvement compté est visible, et vous corrigez une date d’un geste."],
            ["Dois-je tout ressaisir\u00a0?", "Non. Les factures et les salaires viennent de vos outils. Le reste s’ajoute une fois, puis se répète."],
            ["Est-ce un conseil financier\u00a0?", "Non plus. Serein additionne et montre. La décision, et la personne à qui en parler, c’est vous."],
          ]}
        />
        <EndQuiet title="La mer est belle, prenez le temps de choisir" act={["Ouvrir un compte", "#haut"]} />
      </main>
      <FootColophon name="Serein" mark={mark} links={[["La mer", "#demo"], ["Le compte", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Serein, sa cliente, ses prix et le compte montré sont imaginaires. La prévision est vraiment calculée, jour par jour, à partir de mouvements d’exemple&nbsp;; la distance de l’horizon aussi, sans la réfraction de l’air." />
    </div>
  );
}
