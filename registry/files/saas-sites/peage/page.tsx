"use client";

import "@fontsource-variable/public-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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
    const away = ({ target }: globalThis.Event) => target instanceof Node && !menu.contains(target) && shut();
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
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
  const onLost = (event: globalThis.Event) => {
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
    const ours = ({ isTrusted, target }: globalThis.Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: globalThis.Event) => {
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
