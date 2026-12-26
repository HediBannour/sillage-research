"use client";

import { useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndField, FootGiant } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Choice, Dial, Go, Lead, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#e9f3fa",
  card: "#f8fcff",
  ink: "#05090d",
  soft: "#3f5160",
  line: "#bfd3e0",
  tint: "#05090d",
  onTint: "#ffffff",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 22,
  press: 999,
  weight: 480,
  track: -0.045,
  lead: 1.02,
  size: 3.5,
};

/** Le soleil traverse une fenêtre en avancée : trois pans, leurs montants, l'ombre d'un arbre. Le mur, c'est la page. */
const WINDOW = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uHour;
out vec4 color;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float leaves(vec2 p) {
  float sway = sin(uTime * .5 + p.y * 2.) * .05;
  float n = noise(p * 5. + sway) * .55 + noise(p * 11. - sway * 2.) * .3 + noise(p * 23. + sway * 4.) * .15;
  return smoothstep(.44, .6, n);
}
float pane(vec2 p, vec2 at, vec2 size, float soft) {
  vec2 d = abs(p - at) - size;
  return smoothstep(soft, -soft, d.x) * smoothstep(soft, -soft, d.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float wide = uRes.x / uRes.y;
  vec2 p = (uv - .5) * vec2(wide, 1.);
  vec2 q = p - vec2(min(.36, wide * .22) + (uPointer.x - .5) * .05 - uHour * .22, .02 - uHour * .1);
  q.x += q.y * (.38 + uHour * .5);
  q.y += q.x * .16;
  float soft = .008 + .02 * length(q);
  float light = 0.;
  // Trois pans : celui du milieu de face, les deux autres tournés, donc plus étroits et penchés.
  for (int side = -1; side <= 1; side++) {
    float s = float(side);
    vec2 r = q - vec2(s * .43, abs(s) * -.03);
    r.y -= r.x * s * .34;
    float w = side == 0 ? .115 : .072;
    for (int col = 0; col < 2; col++) for (int row = 0; row < 3; row++) {
      vec2 at = vec2((float(col) - .5) * (w * 2. + .018), (float(row) - 1.) * .262);
      light += pane(r, at, vec2(w, .122), soft);
    }
  }
  float tree = leaves(q * 1.3 + vec2(uTime * .012, 0.)) * smoothstep(-.5, .35, q.y + q.x * .5);
  light *= 1. - tree * .72;
  float air = noise(p * 2.4 + uTime * .05) * .5 + noise(p * 5. - uTime * .04) * .25;
  vec3 wall = mix(vec3(.913, .953, .98), vec3(.79, .872, .93), smoothstep(-.1, 1.1, uv.x * .75 + (1. - uv.y) * .35));
  vec3 sun = mix(vec3(1., .945, .8), vec3(1., .72, .5), uHour);
  vec3 c = wall - .012 * hash(gl_FragCoord.xy);
  c = mix(c, sun, light * (.86 - uHour * .1));
  c += sun * .05 * air * smoothstep(.9, 0., length(q));
  color = vec4(c, 1.);
}`;

const JOBS = [["words", "Un mot délicat"], ["sums", "Un budget"], ["line", "Une frise"]] as const;
type Job = (typeof JOBS)[number][0];
const COSTS = [["Train, aller et retour", 118], ["Deux nuits", 184], ["Repas", 96], ["Musées", 41]] as const;
const DATES = [[1889, "Inauguration"], [1925, "Façade illuminée"], [1964, "Monument inscrit"], [1997, "Compte à rebours"]] as const;
const ANSWERS: Record<Job, { ask: string; show: ReactNode }> = {
  words: { ask: "Aide-moi à dire à ma voisine que son piano s’entend la nuit. Je l’aime bien.", show: <p className="text-[1.125rem] leading-relaxed">«&nbsp;Bonsoir Odile, j’entends de mieux en mieux la valse, et j’en suis ravi jusqu’à dix heures. Après, je me lève tôt et le mur est mince. Voudrais-tu jouer plutôt en fin de journée&nbsp;? Je t’apporte le café dimanche.&nbsp;»</p> },
  sums: {
    ask: "Trois jours à Marseille à deux, qu’est-ce que ça coûte\u00a0?",
    show: (
      <table className="w-full border-collapse text-[1.0625rem]"><tbody>{COSTS.map(([what, much]) => <tr key={what} className="border-b border-(--line)"><th scope="row" className="py-2.5 text-start font-normal">{what}</th><td className="text-end tabular-nums">{`${much}\u00a0€`}</td></tr>)}<tr><th scope="row" className="py-3 text-start font-semibold">En tout</th><td className="text-end text-[1.375rem] font-semibold tabular-nums">{`${COSTS.reduce((sum, [, much]) => sum + much, 0)}\u00a0€`}</td></tr></tbody></table>
    ),
  },
  line: {
    ask: "Les grandes dates de la tour Eiffel, sur une ligne.",
    show: (
      <svg viewBox="0 0 520 170" role="img" aria-label={DATES.map(([year, what]) => `${year}, ${what}`).join(". ")} className="w-full">
        <path d="M10 92H510" className="stroke-(--ink)" strokeWidth="2" />
        {DATES.map(([year, what], i) => {
          const x = 22 + ((year - 1889) / 110) * 440;
          const up = i % 2 === 0;
          // La dernière légende finit sous son point : plus loin, elle sortirait du dessin.
          const said = i < DATES.length - 1 ? { x: x - 6 } : { x: x + 6, textAnchor: "end" as const };
          return <g key={year}><circle cx={x} cy="92" r="6" className="fill-(--ink)" /><path d={`M${x} 92v${up ? -34 : 34}`} className="stroke-(--ink)" strokeWidth="1" /><text {...said} y={up ? 26 : 146} className="fill-(--ink) text-[19px] font-semibold">{year}</text><text {...said} y={up ? 47 : 165} className="fill-(--soft) text-[15px]">{what}</text></g>;
        })}
      </svg>
    ),
  },
};

function Asked() {
  const host = useRef<HTMLDivElement>(null);
  const [job, setJob] = useState<Job>("words");
  const { ask, show } = ANSWERS[job];
  useTour(host, [[3200, () => setJob("sums")], [3200, () => setJob("line")]], 0.4);
  return (
    <div ref={host} data-part="demo" id="demo" className="w-full max-w-[34rem] rounded-(--round) bg-(--card) p-5 shadow-[0_30px_70px_-34px_rgb(20_50_80/0.6)] sm:p-7">
      <Choice label="Un exemple" options={JOBS} value={job} onChange={setJob} />
      <p className="mt-5 ms-auto w-fit max-w-[90%] rounded-[20px] rounded-ee-[6px] bg-(--paper) px-5 py-3 text-[1.0625rem] leading-snug">{ask}</p>
      <div aria-live="polite">
        <div key={job} className="mt-6 flex min-h-56 flex-col justify-center transition-[opacity,translate] duration-700 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{show}</div>
      </div>
    </div>
  );
}

function Wall({ hour, className }: { hour: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion(host);
  const now = useRef(hour);
  useShader(host, WINDOW, ({ gl, uniform, delta }) => {
    now.current += (hour - now.current) * (calm ? 1 : 1 - Math.exp(-delta * 4));
    gl.uniform1f(uniform("uHour"), now.current);
  });
  return <div ref={host} aria-hidden className={join("absolute inset-0", className)} />;
}
const TIMES = ["Neuf heures", "Dix heures", "Onze heures", "Midi", "Une heure", "Deux heures", "Trois heures", "Quatre heures", "Cinq heures"];
/** La même fenêtre, plus tard : le curseur fait tourner le soleil. */
function Afternoon() {
  const [at, setAt] = useState(6);
  return (
    <section data-part="extra" className="relative overflow-hidden px-5 py-(--air) sm:px-8 lg:px-12">
      <Wall hour={at / 8} />
      <div className="relative mx-auto grid max-w-(--wide) gap-10 lg:min-h-[30rem] lg:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col justify-between gap-10">
          <div><Title>Il se souvient de l’heure qu’il est</Title><Lead className="mt-5 text-(--ink)!">Une question du matin n’appelle pas la réponse du soir. Oriel garde le fil de la journée. À minuit, il ferme les volets, sauf si votre formule garde le fil plus longtemps.</Lead></div>
          <Dial label="Tournez le soleil" shown={TIMES[at] ?? ""} value={at} min={0} max={8} onChange={setAt} className="max-w-xs" />
        </div>
      </div>
    </section>
  );
}

const Stroke = ({ d }: { d: string }) => <svg viewBox="0 0 300 150" aria-hidden className="h-36 w-full rounded-[14px] bg-(--paper) fill-none stroke-(--ink) stroke-3 [stroke-linecap:round] [stroke-linejoin:round]"><path d={d} /></svg>;

export function OrielPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--ink) stroke-2 [stroke-linejoin:round]"><path d="M3 6l5-2v16l-5-2zM8 4h8v16H8zM16 4l5 2v12l-5 2zM8 12h8" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Oriel" mark={mark} links={[["Exemples", "#demo"], ["Ce qu’il sait faire", "#fonctions"], ["Formules", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir la fenêtre", "#debut"]} />
      <main>
        <section data-part="hero" className="relative -mt-17 overflow-hidden px-5 pt-32 pb-(--air) sm:px-8 lg:px-12">
          <Wall hour={0} />
          <div className="relative mx-auto grid max-w-(--wide) items-center gap-12 lg:min-h-[44rem] lg:grid-cols-[1.15fr_1fr]">
            <div>
              <h1 className="text-[clamp(3.25rem,8.6vw,7.5rem)] leading-[0.9] font-(--title-weight) tracking-[-0.065em]">Dites-le comme ça vient</h1>
              <Lead className="mt-7 max-w-[28em]! text-(--ink)!">Oriel est un assistant posé à la fenêtre de votre journée. Il répond par une phrase, un tableau ou un dessin, selon ce qui éclaire le mieux.</Lead>
              <p className="mt-8 flex flex-wrap gap-3"><Go href="#debut">Ouvrir la fenêtre</Go><Go kind="line" href="#fonctions" className="border-(--ink)!">Ce qu’il sait faire</Go></p>
            </div>
            <Asked />
          </div>
        </section>
        <Strip
          tone="card"
          title="Une fenêtre, plusieurs vues"
          items={[
            { title: "Écrire à votre place, comme vous", text: "Donnez-lui trois de vos lettres. Il prend vos tournures, laisse vos fautes préférées et vous rend la plume.", figure: <Stroke d="M30 96c22-60 34-60 30-8s28 26 40-10 18-34 16 4 26 18 36-8 20-24 20 2 40 10 98-6" /> },
            { title: "Compter juste", text: "Les additions passent par une calculatrice, pas par l’intuition. Le détail reste ouvert sous le total.", figure: <Stroke d="M40 30h80M40 62h110M40 94h60M190 30h70M190 62h70M190 94h70M40 122h220" /> },
            { title: "Voir ce que vous voyez", text: "Une photo de l’étiquette, du formulaire ou de la fuite sous l’évier. Il la regarde avant de parler.", figure: <Stroke d="M40 40h220v76H40zM150 58a20 20 0 100 40 20 20 0 000-40zM70 40l14-16h34l12 16" /> },
            { title: "Dessiner pour expliquer", text: "Un trajet, une frise, un plan de table\u00a0: ce qui se comprend mieux d’un regard arrive dessiné.", figure: <Stroke d="M36 112c30-10 30-60 70-60s30 48 70 48 40-60 88-64M106 52v-8M176 100v10" /> },
          ]}
        />
        <Afternoon />
        <ProofStories
          tone="card"
          title="Trois fenêtres allumées"
          stories={[
            { who: "Le Grand Séchoir", before: "Le devis partait le lendemain, quand la personne avait déjà choisi ailleurs.", after: "Il part pendant l’appel. On relit, on corrige un chiffre, on envoie." },
            { who: "École Marguerite", before: "Une directrice passait ses dimanches à écrire aux familles.", after: "Elle dicte en marchant. Le ton est le sien, l’orthographe aussi." },
            { who: "Cordées Alpines", before: "La météo, les refuges et les horaires tenaient dans quatre onglets.", after: "Une frise par sortie, imprimée la veille." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons n’existent pas."
        />
        <PlanCards
          title="Trois ouvertures"
          best={1}
          plans={[
            { name: "Lucarne", price: "0\u00a0€", per: "pour toujours", text: "Pour les questions de tous les jours.", points: ["Texte, tableaux et dessins", "Vingt photos par jour", "Rien n’est gardé après minuit"], act: "Entrouvrir" },
            { name: "Fenêtre", price: "19\u00a0€", per: "par mois", text: "Pour travailler avec.", points: ["Vos documents, vos tournures", "Réponses longues et vérifiées", "Le fil gardé tant que vous voulez"], act: "Ouvrir la fenêtre" },
            { name: "Verrière", price: "24\u00a0€", per: "par personne et par mois", text: "Pour une équipe entière.", points: ["Des dossiers partagés", "La connexion de l’entreprise", "Un tableau des usages"], act: "Voir grand" },
          ]}
        />
        <FaqTalk
          tone="card"
          title="Demandez-lui"
          items={[
            ["Peux-tu te tromper\u00a0?", "Oui. Je dis d’où vient un chiffre et je refais les calculs, mais relisez ce qui engage votre argent, votre santé ou votre nom."],
            ["Où partent mes conversations\u00a0?", "Dans votre fenêtre, chiffrées. Avec la formule gratuite, elles s’effacent à minuit. Avec les autres, quand vous le décidez."],
            ["Remplaces-tu quelqu’un\u00a0?", "Je remplace surtout le moment où l’on fixe une page blanche. Le reste, c’est vous."],
            ["Parles-tu d’autres langues\u00a0?", "Une trentaine. Écrivez dans la vôtre, demandez la réponse dans celle de votre lecteur."],
          ]}
        />
        <EndField title="Une question vous attend depuis ce matin" label="Laquelle&nbsp;?" hint="Comment annoncer la nouvelle à l’équipe&nbsp;?" act="La poser" done={(asked) => `«\u00a0${asked}\u00a0»\u00a0: bonne question à garder. Ici, tout est exemple, rien n’est parti.`} />
      </main>
      <FootGiant tone="card" name="Oriel" links={[["Exemples", "#demo"], ["Ce qu’il sait faire", "#fonctions"], ["Formules", "#tarifs"]]} note="Page de démonstration. Oriel, ses clients et ses prix sont imaginaires. Les trois réponses sont écrites d’avance&nbsp;; les dates de la tour Eiffel sont vraies." />
    </div>
  );
}
