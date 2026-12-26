"use client";

import { useEffect, useRef, useState } from "react";
import { EndPoster, FootLine } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#0a0f24",
  card: "#141b3a",
  ink: "#f5f2ea",
  soft: "#aeb5d3",
  line: "#2c3763",
  tint: "#ff9f2e",
  onTint: "#1d0f00",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  dark: true,
  round: 12,
  press: 8,
  weight: 760,
  track: -0.045,
  lead: 1.02,
  size: 3.5,
};
const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`;
/** Le tarif : 1,3 % et vingt centimes, arrondi au centime. */
const toll = (cents: number) => Math.round(cents * 0.013) + 20;

/** L'autoroute en pose longue. Chaque voiture laisse deux traits ; celle qui vient de payer en laisse deux plus vifs. */
const ROAD = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uGone;
out vec4 color;
const float HY = .44;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
// L'axe de la route : w vaut 1 au ras de l'image et 0 à l'horizon, où elle s'en va vers la gauche.
float axis(float w) { return .13 + (uPointer.x - .5) * .05 - .4 * w + .09 * sin(min(w, .95) * 4.6) - .02 / (w + .05); }
float spread(float d, float r) { return exp(-d * d / (r * r)) + .3 * r * r / (d * d + r * r * 3.); }
void main() {
  vec2 p = vec2(gl_FragCoord.x - uRes.x * .5, gl_FragCoord.y) / uRes.y;
  float up = max(0., p.y - HY), down = (HY - p.y) / HY;
  vec3 c = mix(vec3(.075, .1, .23), vec3(.036, .055, .137), smoothstep(0., .42, up));
  c += vec3(.62, .27, .1) * exp(-up * 13.) * (.35 + .65 * exp(-pow((p.x + .12) * 1.5, 2.)));
  float ridge = HY + .008 + .05 * noise(p.x * 2.7 + 7.) + .012 * noise(p.x * 13.);
  if (p.y < ridge) {
    c = mix(vec3(.02, .027, .066), c, .22);
    vec2 grid = vec2(p.x * 150., (p.y - HY) * 210.), at = fract(grid) - .5;
    float pick = hash(floor(grid.x) * 1.7 + floor(grid.y) * 57.3);
    c += step(.83, pick) * exp(-dot(at, at) * 26.) * vec3(1., .68, .32) * (.4 + .8 * hash(pick * 91.)) * smoothstep(ridge, HY, p.y + .012);
  }
  if (down > 0.) {
    float z = 1. / down, u = (p.x - axis(down)) / down;
    c = mix(vec3(.018, .024, .056), vec3(.045, .05, .088), smoothstep(.9, .84, abs(u)));
    // Le bitume mouillé garde un peu de chaque file.
    c += vec3(.2, .18, .14) * exp(-pow((u + .4) / .27, 2.)) * .5 + vec3(.26, .03, .02) * exp(-pow((u - .4) / .27, 2.)) * .5;
    float thin = .007 + .0011 / down, dash = smoothstep(.02, .08, abs(fract(z * .6) - .5) - .2);
    float mark = (smoothstep(thin, 0., abs(abs(u) - .3)) + smoothstep(thin, 0., abs(abs(u) - .5))) * dash;
    mark += smoothstep(thin, 0., abs(abs(u) - .1)) + smoothstep(thin, 0., abs(abs(u) - .72));
    c += mark * vec3(.36, .38, .44) * smoothstep(.02, .3, down);
  }
  vec3 light = vec3(0.);
  for (int i = 0; i < 44; i++) {
    float n = float(i), side = i < 22 ? -1. : 1., car = floor(n * .5);
    float high = .07 + .09 * hash(car + 40.) + (hash(car + 9.) > .78 ? .2 : 0.);
    float w = down / (1. - high);
    if (w < .003) continue;
    float z = 1. / w, lane = floor(hash(car + 2.) * 3.);
    float off = side * (.2 + lane * .2 + (hash(car + 70.) - .5) * .07) + (mod(n, 2.) - .5) * .085 + .03 * sin(z * .2 + car * 2.);
    float run = fract(z * .05 - side * uTime * (.09 + .08 * hash(car + 20.)) + hash(car + 5.));
    float lit = mix(.7, .28 + 1.5 * pow(side > 0. ? run : 1. - run, 2.6), smoothstep(.015, .05, w));
    // Un clignotant, en pose longue, devient un pointillé.
    bool turning = i == 30 || i == 9;
    if (turning) lit = 1.1 * smoothstep(.1, .16, abs(fract(z * 1.1 - side * uTime * .3) - .5) - .08);
    vec3 tone = turning ? vec3(1., .5, .08) : side > 0. ? vec3(1., .1, .045) : mix(vec3(1., .88, .7), vec3(.74, .86, 1.), step(.62, hash(car + 31.)));
    light += tone * lit * spread(abs(p.x - axis(w) - off * w), .0012 + .0036 * w) * smoothstep(0., .035, w);
  }
  if (uGone < 5.) {
    float ahead = .7 + 9. * pow(uGone, 2.1), w = down / .88, z = 1. / max(w, .001);
    float lit = step(z, ahead) * exp(-(ahead - z) * .035) * smoothstep(5., 1.6, uGone);
    for (int i = 0; i < 2; i++) light += vec3(1., .6, .2) * 2.2 * lit * spread(abs(p.x - axis(w) - (.4 + (float(i) - .5) * .11) * w), .0018 + .0075 * w) * smoothstep(0., .03, w);
  }
  // Les lampadaires suivent le bord droit : à petite ouverture, chacun fait une étoile.
  for (int k = 0; k < 9; k++) {
    float n = float(k), w = 1. / (1.7 + n * 1.1 + n * n * .5);
    vec2 q = p - vec2(axis(w) + .86 * w, HY + HY * w * .8);
    float far = length(q), star = pow(abs(cos(atan(q.y, q.x) * 3.)), 40.);
    light += vec3(1., .56, .2) * (.00055 * w / (far * far + .00002 + .0002 * w * w) + star * .0016 * w / (far + .002) * smoothstep(.16 * w + .03, 0., far));
    if (q.y < 0. && q.y > -HY * w * 1.8) c = mix(c, vec3(.1, .1, .16), smoothstep(.0035 * w + .0006, 0., abs(q.x)) * .8);
  }
  color = vec4(1. - exp(-(c + light) * 1.15), 1.);
}`;

type Reply = "yes" | "ask" | "no";
const REPLIES = [["yes", "Accepte"], ["ask", "Vérifie"], ["no", "Refuse"]] as const;
interface Crossing {
  n: number;
  reply: Reply;
  cents: number;
  confirmed: boolean;
}
type Event = readonly [name: string, detail: string, ms: number];
/** Ce que votre serveur reçoit, dans l'ordre. Les durées sont des exemples. */
function eventsOf({ reply, cents, confirmed }: Crossing): readonly Event[] {
  const open: Event = ["paiement.ouvert", euros(cents), 0];
  if (reply === "no") return [open, ["paiement.refusé", "plafond de la carte atteint", 310], ["client.prévenu", "une autre carte est proposée", 340]];
  const ask: readonly Event[] = reply === "ask" ? [["vérification.demandée", "sur le téléphone du client", 260]] : [];
  if (reply === "ask" && !confirmed) return [open, ...ask];
  const late = reply === "ask" ? 4200 : 0;
  return [open, ...ask, ["paiement.encaissé", euros(cents), 290 + late], ["reçu.envoyé", "à client@exemple.fr", 420 + late], ["virement.prévu", `${euros(cents - toll(cents))} demain`, 430 + late]];
}

function Poste() {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [amount, setAmount] = useState(48);
  const [reply, setReply] = useState<Reply>("yes");
  const [passage, setPassage] = useState<Crossing | null>(null);
  const [seen, setSeen] = useState(0);
  const events = passage ? eventsOf(passage) : [];
  const shown = events.slice(0, seen);
  const up = shown.some(([name]) => name === "paiement.encaissé");
  const refused = shown.some(([name]) => name === "paiement.refusé");
  const waiting = passage?.reply === "ask" && !passage.confirmed && seen >= 2;
  const pay = (answer: Reply, cents: number) => {
    setReply(answer);
    setSeen(0);
    setPassage((last) => ({ n: (last?.n ?? 0) + 1, reply: answer, cents, confirmed: false }));
  };
  useEffect(() => {
    if (seen >= events.length) return;
    const timer = setTimeout(() => setSeen(seen + 1), seen === 0 ? 120 : 420);
    return () => clearTimeout(timer);
  }, [seen, events.length, passage]);
  // Le temps écoulé depuis que la barrière s'est levée : le shader en fait une traînée.
  const gone = useRef(99);
  const was = useRef(false);
  useShader(scene, ROAD, ({ gl, uniform, delta }) => {
    gone.current = up && !was.current ? 0 : gone.current + delta;
    was.current = up;
    gl.uniform1f(uniform("uGone"), gone.current);
  }, 1.25);
  useTour(host, [
    [1300, () => pay("yes", 4800)],
    [5200, () => pay("no", 4800)],
    [3600, () => setAmount(126)],
    [900, () => pay("yes", 12600)],
  ], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden px-5 pt-24 pb-10 sm:px-8 lg:min-h-[max(100svh,52rem)] lg:px-12 lg:pt-28">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-20 bg-(--paper)" />
      <div className="mx-auto grid max-w-(--wide) gap-14 lg:grid-cols-[1fr_24.5rem] lg:gap-10">
        <div className="relative z-10">
          <h1 className="text-[clamp(3.75rem,9.6vw,8.5rem)] leading-[0.94] font-(--title-weight) tracking-[-0.06em]">Payer sans ralentir</h1>
          <Lead className="mt-7 max-w-[30em]! text-(--ink)!">Péage encaisse sur votre site, par carte, virement ou prélèvement. La barrière se lève, le client passe, et l’argent arrive avec ses papiers.</Lead>
          <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir une voie</Go><Go kind="bare" href="#tarifs">Combien ça coûte</Go></p>
        </div>
        <div data-part="demo" id="demo" className="relative">
          {/* La barrière part du guichet et passe derrière le titre ; sur téléphone, levée, elle se range dans la marge. */}
          <div aria-hidden className={join("absolute -end-2.5 bottom-[calc(100%+0.75rem)] -z-10 h-4 w-[94vw] origin-right transition-[rotate] duration-1000 ease-[cubic-bezier(0.34,1.3,0.5,1)] motion-reduce:transition-none lg:end-full lg:bottom-28 lg:h-8 lg:w-[74vw]", up ? "rotate-90 lg:rotate-80" : "rotate-0")}>
            <span className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.45),transparent_35%,transparent_55%,rgb(5_8_20/0.6)),repeating-linear-gradient(90deg,#f4efe4_0_7rem,#d9271f_7rem_14rem)] [clip-path:polygon(0_30%,100%_0,100%_100%,0_70%)]" />
            {[6, 38, 70].map((x) => <span key={x} className="absolute -top-1 size-3 rounded-full bg-[#ff5a3c] shadow-[0_0_16px_5px_rgb(255_70_40/0.75)]" style={{ insetInlineStart: `${x}%` }} />)}
          </div>
          <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)] sm:p-6">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 48 48" aria-hidden className="size-14 shrink-0 rounded-full bg-[#04060f] fill-none stroke-5 [stroke-linecap:round] [stroke-linejoin:round]">
                {up ? <path d="M24 12v22M14 25l10 10 10-10" className="stroke-[#4be08a]" /> : <path d="M15 15l18 18M33 15L15 33" className="stroke-[#ff5a47]" />}
              </svg>
              <p aria-live="polite"><b className="text-[1.25rem] font-bold">{up ? "Passez" : "Barrière fermée"}</b><br /><span className="text-(--soft)">{up ? "Bonne route" : waiting ? "Le client confirme sur son téléphone" : refused ? "Carte refusée par sa banque" : "Voie 4, carte d’essai ···· 0000"}</span></p>
            </div>
            <Dial className="mt-5" label="Montant" shown={euros(amount * 100)} value={amount} min={2} max={400} step={2} onChange={setAmount} />
            <p className="mt-1 mb-2 text-[0.9375rem]">La banque du client</p>
            <Choice label="La banque du client" options={REPLIES} value={reply} onChange={setReply} item="flex-1 px-2!" />
            {waiting && passage ? <Act className="mt-4 w-full" onClick={() => setPassage({ ...passage, confirmed: true })}>Confirmer à la place du client</Act> : <Act className="mt-4 w-full" onClick={() => { if (!passage || seen >= events.length) pay(reply, amount * 100); }}>Payer {euros(amount * 100)}</Act>}
            <h2 className="mt-6 flex justify-between gap-4 border-b border-(--line) pb-2 text-[0.9375rem]"><span>Reçu par votre serveur</span><span className="whitespace-nowrap text-(--soft)">{passage ? `Passage ${passage.n}` : "En attente"}</span></h2>
            <ol aria-live="polite" className="min-h-[13.5rem]">
              {!passage && <li className="py-3 text-(--soft)">Les évènements s’écriront ici, dans l’ordre.</li>}
              {shown.map(([name, detail, ms]) => (
                <li key={`${passage?.n}-${name}`} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-1.5 text-[0.9375rem] leading-snug transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">
                  <span><b className="font-semibold">{name}</b><br /><span className="text-(--soft)">{detail}</span></span><span className="whitespace-nowrap text-(--soft) tabular-nums">{ms}&nbsp;ms</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Quatre voies vues d'en haut. La longueur du trait est le délai, sur une échelle où chaque pas multiplie par dix. */
const LANES = [
  { name: "Virement instantané", say: "Arrivé en dix secondes au plus, nuits et dimanches compris.", mark: "10\u00a0s", seconds: 10 },
  { name: "Virement SEPA", say: "Arrivé le jour ouvré suivant.", mark: "1 jour", seconds: 86_400 },
  { name: "Prélèvement SEPA", say: "Remboursable sur simple demande pendant huit semaines.", mark: "8 semaines", seconds: 4_838_400 },
  { name: "Carte", say: "Contestable treize mois, si le porteur n’a rien autorisé.", mark: "13 mois", seconds: 34_200_000 },
] as const;

/** Votre serveur ne répond plus : les évènements font la queue, puis passent dans l'ordre. */
function Queue() {
  const [on, setOn] = useState(false);
  const [sent, setSent] = useState(3);
  const [got, setGot] = useState(0);
  const late = sent - got;
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <Flip label="Votre serveur répond" on={on} onChange={(now) => { setOn(now); if (now) setGot(sent); }} />
      <div className="mt-4 flex items-center gap-4 rounded-(--press) bg-[#1b2242] py-5 ps-4 pe-6">
        <ol aria-label="Évènements en route" className="flex min-h-20 flex-1 flex-row-reverse flex-wrap content-center justify-start gap-2">
          {Array.from({ length: sent }, (_, i) => <li key={i} className={join("flex h-9 w-14 items-center justify-center rounded-[8px_14px_14px_8px] border-e-4 font-bold tabular-nums transition-[background-color,translate] duration-500 motion-reduce:transition-none", i < got ? "border-[#e8fff2] bg-[#7fdca6] text-[#07351c]" : "border-[#ffe3bd] bg-[#ff9f2e] text-[#1d0f00]")} style={{ transitionDelay: `${i * 90}ms` }}>{i + 1}</li>)}
        </ol>
        <span aria-hidden className={join("h-20 w-2.5 origin-bottom rounded-full bg-[repeating-linear-gradient(#f4efe4_0_1rem,#d9271f_1rem_2rem)] transition-[rotate] duration-700 motion-reduce:transition-none", on && "rotate-80")} />
      </div>
      <p aria-live="polite" className="mt-4 min-h-12 leading-snug text-(--soft)">{on ? `${got}\u00a0évènements reçus, du premier au dernier. Aucun n’a doublé l’autre.` : `${late ? `${late}\u00a0évènement${late > 1 ? "s attendent" : " attend"}` : "Rien n’attend encore"}. On réessaie après 1, 5, 30 et 120 minutes, puis chaque jour pendant trois jours.`}</p>
      <Act kind="line" disabled={sent >= 14} className="mt-3" onClick={() => { setSent(sent + 1); if (on) setGot(sent + 1); }}>Un client de plus</Act>
    </div>
  );
}
/** Quarante paiements d'exemple, et la note de doute de chacun, de 0 à 99. */
const DOUBTS = Array.from({ length: 40 }, (_, i) => Math.round(99 * ((i * 0.618034 + 0.13) % 1) ** 3.2));
function Doubt() {
  const [limit, setLimit] = useState(55);
  const held = DOUBTS.filter((doubt) => doubt >= limit).length;
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <Dial label="Vérifier à partir de" shown={`${limit} sur 100`} value={limit} min={5} max={95} step={5} onChange={setLimit} />
      <ul aria-hidden className="mt-3 grid grid-cols-8 gap-1.5 sm:grid-cols-10 sm:gap-2">{DOUBTS.map((doubt, i) => <li key={i} className={join("flex aspect-square items-center justify-center rounded-full text-[0.8125rem] tabular-nums transition-colors duration-200", doubt >= limit ? "bg-[#d9271f] text-[#fff]" : "border border-(--line) text-(--soft)")}>{doubt}</li>)}</ul>
      <p aria-live="polite" className="mt-5 text-(--soft)"><b className="font-semibold text-(--ink)">{held}&nbsp;client{held > 1 && "s"} sur 40</b> confirme{held > 1 && "nt"} sur {held > 1 ? "leur" : "son"} téléphone. Les {40 - held}&nbsp;autres ne voient rien.</p>
    </div>
  );
}

export function PeagePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M4 21V9h4v12zM7 13L22 4" className="fill-(--ink) stroke-(--tint) stroke-[3.5]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Péage" mark={mark} links={[["Le poste", "#demo"], ["Après la barrière", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une voie", "#debut"]} />
      <main>
        <Poste />
        <ProofBand names={["Cidre Kerloc", "Vélos Arpège", "Théâtre du Canal", "Épicerie Ndiaye", "Camping des Aulnes", "Lunettes Okoye"]} note="Clients d’exemple&nbsp;: aucune de ces maisons n’existe." />
        <Part name="extra">
          <Title className="max-w-[15em]">Tous les paiements ne roulent pas sur la même voie</Title>
          <Lead className="mt-5">Ces délais sont ceux des règles européennes, pas les nôtres. Le trait dit combien de temps garder l’œil dessus&nbsp;; chaque pas de l’échelle multiplie par dix.</Lead>
          <ul className="mt-12 overflow-hidden rounded-(--round) bg-[#1b2242]">
            {LANES.map(({ name, say, mark: shown, seconds }, i) => {
              const far = (Math.log10(seconds) / Math.log10(34_200_000)) * 100;
              const tone = i === 3 ? "255 90 60" : i === 2 ? "255 159 46" : "255 246 226";
              return (
                <li key={name} className="relative border-b-3 border-dashed border-[#f5f2ea]/35 px-5 pt-5 pb-10 last:border-b-0 sm:px-8">
                  <span aria-hidden className="absolute bottom-4.5 left-0 h-2.5 border-y-3" style={{ width: `calc(${far}% * 0.86)`, borderImage: `linear-gradient(90deg, rgb(${tone} / 0), rgb(${tone}) 92%) 1`, filter: `drop-shadow(0 0 7px rgb(${tone} / 0.8))` }} />
                  <span className="absolute bottom-3 text-[0.9375rem] font-semibold tabular-nums max-sm:hidden" style={{ insetInlineStart: `calc(${far}% * 0.86 + 0.8rem)` }}>{shown}</span>
                  <p className="grid gap-x-8 sm:grid-cols-[15rem_1fr]"><b className="text-[1.125rem] font-bold">{name}</b><span className="text-(--soft)">{say}</span></p>
                </li>
              );
            })}
          </ul>
        </Part>
        <Rows
          tone="ink"
          title="Après la barrière, tout se retrouve"
          items={[
            { title: "Votre serveur dort, la file attend", text: "Une mise à jour, une coupure\u00a0: les évènements s’arrêtent au péage et gardent leur rang. Au réveil, ils passent un par un.", figure: <Queue /> },
            { title: "Un doute n’arrête que le douteux", text: "Chaque paiement reçoit une note. Vous réglez à partir de quand demander une vérification, et vous voyez combien de gens elle dérange.", figure: <Doubt /> },
          ]}
        />
        <PlanMeter
          title="On ne paie que ce qui passe"
          lead="Ni abonnement, ni ouverture de dossier. Une barrière qui reste baissée ne coûte rien."
          dial={{ label: "Encaissé dans le mois", min: 0, max: 60_000, step: 500, from: 12_000, show: (value) => `${value.toLocaleString("fr-FR")}\u00a0€` }}
          price={(value) => euros(Math.round(value * 1.3) + Math.round(value / 48) * 20)}
          lines={(value) => [
            ["Paiements, à 48\u00a0€ en moyenne", Math.round(value / 48).toLocaleString("fr-FR")],
            ["1,3\u00a0% du montant", euros(Math.round(value * 1.3))],
            ["20 centimes par paiement", euros(Math.round(value / 48) * 20)],
            ["Il vous reste", euros(value * 100 - Math.round(value * 1.3) - Math.round(value / 48) * 20)],
          ]}
          act="Ouvrir une voie"
          note="Un remboursement rend aussi nos 1,3&nbsp;%. Les vingt centimes restent dus à la banque."
        />
        <FaqLines
          title="Questions posées au poste"
          items={[
            ["Et si le client clique deux fois\u00a0?", "Il paie une fois. Chaque tentative porte un numéro\u00a0; deux demandes avec le même numéro ne font qu’un paiement, même quand le réseau bégaie."],
            ["Où passent les numéros de carte\u00a0?", "Jamais par vos serveurs. La page de paiement est chez nous, à vos couleurs. Vous recevez un jeton qui ne sert qu’à vous."],
            ["Quand l’argent arrive-t-il\u00a0?", "Le jour ouvré suivant pour les cartes. Un virement instantané est à vous tout de suite."],
            ["Puis-je partir\u00a0?", "Oui. Vos clients et leurs abonnements s’exportent vers un autre prestataire agréé, et la barrière reste levée pendant le transfert."],
          ]}
        />
        <EndPoster tone="tint" title="La voie est libre" act={["Ouvrir une voie", "#haut"]} />
      </main>
      <FootLine name="Péage" mark={mark} links={[["Le poste", "#demo"], ["Après la barrière", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Péage, ses clients, ses tarifs et ses durées de réponse sont imaginaires&nbsp;; aucun paiement n’a lieu et la carte est fictive. Les quatre délais européens, eux, sont réels." />
    </div>
  );
}
