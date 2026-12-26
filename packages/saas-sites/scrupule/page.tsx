"use client";

import { useRef, useState } from "react";
import { EndQuiet, FootColophon } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#d9dfd1",
  card: "#e8ece1",
  ink: "#232a16",
  soft: "#4c5540",
  line: "#b3bda5",
  tint: "#4a5a1f",
  onTint: "#ffffff",
  display: "'EB Garamond Variable', 'EB Garamond', serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 4,
  press: 3,
  weight: 440,
  track: -0.03,
  lead: 1.04,
  size: 3.75,
  wide: 78,
};

/** Un scrupule d'apothicaire pesait vingt-quatre grains : la certitude se compte ainsi. */
const FULL = 24;
const ASKED = [
  { ask: "Combien d’os a un adulte\u00a0?", grains: 23, say: "206, le plus souvent. Quelques personnes en ont un ou deux de plus, une côte ou une vertèbre.", why: "Les traités d’anatomie s’accordent. L’écart entre les personnes est bien décrit." },
  { ask: "Qui a inventé le croissant\u00a0?", grains: 11, say: "Personne que l’on puisse nommer. Un pain en croissant existait en Autriche dès le Moyen Âge\u00a0; Paris l’adopte vers 1838, avec une boulangerie viennoise. L’histoire du siège de Vienne est une légende.", why: "La mode parisienne est datée. L’origine, elle, se perd\u00a0: je le dis plutôt que d’en choisir une." },
  { ask: "Ce champignon se mange-t-il\u00a0?", grains: 3, say: "Je ne vous le dirai pas. D’après une description, je peux me tromper, et l’erreur se paie cher. Montrez-le à un pharmacien.", why: "Des espèces mortelles ressemblent à des comestibles. Peu de preuves, un grand risque\u00a0: je m’arrête." },
  { ask: "Combien de gens lisent cette page\u00a0?", grains: 0, say: "Je ne sais pas.", why: "Rien dans ce que j’ai lu ne permet de répondre. Il faudrait les mesures du site, que vous seul avez." },
] as const;
const ROWS = [7, 6, 5, 4, 2];

/** Le trébuchet : à gauche les preuves, un grain à la fois ; à droite huit grains, le tiers d'un scrupule. Tant qu'il ne penche pas de leur côté, l'assistant se tait. */
function Scale({ grains }: { grains: number }) {
  const held = useGlide(grains, 900);
  const tilt = ((held - 8) / 16) * 11 * (Math.PI / 180);
  const arm = 214;
  const [lx, ly] = [320 - Math.cos(tilt) * arm, 84 + Math.sin(tilt) * arm];
  const [rx, ry] = [320 + Math.cos(tilt) * arm, 84 - Math.sin(tilt) * arm];
  const pan = (x: number, y: number) => (
    <>
      <path d={`M${x} ${y}L${x - 78} ${y + 148}M${x} ${y}L${x + 78} ${y + 148}`} strokeWidth="1.4" />
      <path d={`M${x - 88} ${y + 148}H${x + 88}C${x + 74} ${y + 178} ${x - 74} ${y + 178} ${x - 88} ${y + 148}Z`} fill="var(--card)" />
    </>
  );
  let seed = 0;
  return (
    <svg viewBox="0 0 640 380" role="img" aria-label={grains === 0 ? "Une balance. Aucune preuve sur le plateau." : `Une balance. Les preuves pèsent ${grains} grains sur ${FULL}.`} className="h-auto w-full fill-none stroke-(--ink) [stroke-linecap:round] [stroke-linejoin:round]" strokeWidth="2">
      <path d="M320 84V340M262 356c0-14 26-16 58-16s58 2 58 16z" fill="var(--paper)" />
      <path d="M306 28h28" strokeWidth="1.4" />
      {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${320 + i * 14} ${18 + Math.abs(i) * 1.5}v8`} strokeWidth={i ? 1 : 2} />)}
      <path d={`M320 84L${320 + Math.sin(-tilt) * 52} ${84 - Math.cos(tilt) * 52}`} strokeWidth="1.6" />
      <path d={`M${lx} ${ly}C${320 - 90} ${70 + Math.sin(tilt) * 60} ${320 - 40} 72 320 72S${320 + 90} ${70 - Math.sin(tilt) * 60} ${rx} ${ry}C${320 + 80} ${92 - Math.sin(tilt) * 70} 350 96 320 96S${320 - 80} ${92 + Math.sin(tilt) * 70} ${lx} ${ly}Z`} fill="var(--tint)" stroke="none" />
      <circle cx="320" cy="84" r="7" fill="var(--paper)" />
      {pan(lx, ly)}
      {pan(rx, ry)}
      {ROWS.flatMap((many, row) =>
        Array.from({ length: many }, (_, i) => {
          const n = seed++;
          const there = Math.min(1, Math.max(0, held - n));
          return <ellipse key={n} cx={lx + (i - (many - 1) / 2) * 19 + ((n * 5) % 3) - 1} cy={ly + 141 - row * 12 - (1 - there) * 46} rx="9" ry="6.2" transform={`rotate(${(n * 47) % 60 - 30} ${lx + (i - (many - 1) / 2) * 19} ${ly + 141 - row * 12})`} opacity={there} fill={n % 4 === 1 ? "#8d9b4e" : n % 3 ? "#6b7a34" : "#4a5a1f"} stroke="none" />;
        }),
      )}
      <path d={`M${rx - 30} ${ry + 147}v-40h60v40zM${rx - 9} ${ry + 107}v-9a9 9 0 0118 0v9`} fill="var(--ink)" />
      <text x={rx} y={ry + 137} textAnchor="middle" className="fill-(--paper) stroke-none font-(family-name:--display) text-[28px]">8</text>
    </svg>
  );
}

function Weigh() {
  const host = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const { grains, say, why } = ASKED[at] ?? ASKED[0];
  useTour(host, [
    [2600, () => setAt(1)],
    [3000, () => setAt(2)],
    [3000, () => setAt(3)],
  ], 0.35);
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-start gap-x-12 gap-y-8 border-t border-(--ink) pt-6 lg:grid-cols-[17rem_1fr_20rem]">
      <ul className="grid gap-1">
        {ASKED.map(({ ask }, i) => (
          <li key={ask}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={join(RING, "min-h-11 w-full cursor-pointer rounded-(--press) py-2 text-start font-(family-name:--display) text-[1.375rem] leading-tight underline-offset-4 transition-colors duration-150", i === at ? "text-(--ink) underline" : "text-(--soft) hover:text-(--ink)")}>{ask}</button></li>
        ))}
      </ul>
      <Scale grains={grains} />
      <div aria-live="polite">
        <div key={at} className="transition-opacity duration-500 starting:opacity-0">
          <p className="font-(family-name:--display) text-[1.5rem] leading-snug">{say}</p>
          <p className="mt-5 text-[0.9375rem] font-semibold tabular-nums">{grains === 0 ? "Aucun grain\u00a0: pas de réponse" : `${grains} grains sur ${FULL}`}</p>
          <p className="mt-1.5 text-[1rem] leading-relaxed text-(--soft)">{why}</p>
        </div>
      </div>
    </div>
  );
}

/** Une consigne, et ce qu'elle change dans une vraie réponse : la version barrée est celle qu'on ne veut pas. */
const Before = ({ no, yes }: { no: string; yes: string }) => (
  <div className="grid gap-x-12 gap-y-3 border-t border-(--line) py-8 md:grid-cols-2">
    <p className="font-(family-name:--display) text-[1.375rem] leading-snug text-(--soft) line-through decoration-1">{no}</p>
    <p className="font-(family-name:--display) text-[1.375rem] leading-snug">{yes}</p>
  </div>
);

export function ScrupulePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Scrupule" links={[["La pesée", "#demo"], ["La charte", "#fonctions"], ["Le prix", "#tarifs"]]} notes={["Quatre questions, essayées", "Ce qu’il fera, ne fera pas", "Par personne, au mois"]} act={["Lui parler", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 sm:pt-16 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className="font-(family-name:--display) text-[clamp(2.75rem,7.6vw,6.75rem)] leading-[1.03] font-(--title-weight) tracking-[-0.045em]">Un assistant qui pèse ses mots, et se tait quand il ne sait pas</h1>
            <p className="mt-7 mb-12 max-w-[44em] text-[1.125rem] leading-relaxed text-(--soft)">Un scrupule, du latin <i>scrupulus</i>, est un petit caillou pointu&nbsp;: celui qui, dans la chaussure, oblige à s’arrêter. C’était aussi un poids d’apothicaire, vingt-quatre grains, à peine plus d’un gramme.</p>
            <Weigh />
          </div>
        </section>
        <Part name="extra" tone="card">
          <Title className="max-w-[14em]">Écrire juste, c’est surtout retirer</Title>
          <div className="mt-10 border-b border-(--line)">
            <Before no="Il est évident que ce contrat ne pose aucun problème." yes="Je vois un point à faire relire&nbsp;: l’article 4 vous engage pour trois ans, sans sortie." />
            <Before no="Les études montrent que cela fonctionne." yes="Deux essais vont dans ce sens, sur peu de personnes. Un troisième dit l’inverse." />
            <Before no="Excellente question&nbsp;! Voici tout ce qu’il faut savoir." yes="Oui, si vous partez avant le 12. Après, non." />
          </div>
        </Part>
        <Columns
          title="La charte tient sur une page"
          lead="Elle est publique, datée, et nous disons ce qui change quand elle change."
          items={[
            { title: "Dire le doute", text: "Une réponse incertaine le montre dans sa première phrase, pas dans une note en bas de page." },
            { title: "Citer, ou s’abstenir", text: "Un fait vient avec l’endroit où il a été lu. Sans endroit, il ne vient pas." },
            { title: "Ne pas flatter", text: "Votre plan a un défaut\u00a0? Vous l’apprenez ici, avant de l’apprendre ailleurs." },
            { title: "Refuser en face", text: "Un refus dit pourquoi, et ce qui reste possible. Jamais de faux-fuyant." },
            { title: "Rendre la main", text: "Pour la santé, le droit ou l’argent, Scrupule prépare vos questions à une personne du métier." },
            { title: "Oublier", text: "Une conversation effacée l’est vraiment, sous trente jours. Elle n’a servi à entraîner personne sans votre accord." },
          ]}
        />
        <ProofLedger
          tone="ink"
          title="Ceux qui ne peuvent pas se tromper"
          heads={["Maison", "Ce qu’ils lui demandent", "Ce qu’ils gardent pour eux"]}
          rows={[
            ["Archives Montcalm", "Relire les notices avant publication", "Trancher une date"],
            ["Pharmacie des Remparts", "Préparer les questions à poser au patient", "Le conseil"],
            ["Revue Lisière", "Chercher la source d’une citation", "La décision de l’imprimer"],
            ["Mairie de Vaubrun", "Résumer un dossier de deux cents pages", "Le vote"],
          ]}
          note="Maisons d’exemple&nbsp;: aucune n’existe."
        />
        <PlanLines
          title="Le prix, sans astérisque"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Curieux", text: "Une trentaine de questions par jour, les mêmes réponses que tout le monde.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Métier", text: "Vos documents, des réponses longues, l’historique que vous choisissez de garder.", prices: ["17\u00a0€", "170\u00a0€"] },
            { name: "Maison", text: "Vos règles ajoutées à la charte, la connexion de l’entreprise, un registre des usages.", prices: ["25\u00a0€ par personne", "250\u00a0€ par personne"] },
          ]}
          act="Lui parler"
        />
        <FaqOpen
          tone="card"
          title="Ce que l’on nous objecte"
          items={[
            ["Un assistant qui doute, est-ce utile\u00a0?", "Demandez-le à quelqu’un qui a suivi une réponse fausse et sûre d’elle. Savoir quand vérifier fait gagner plus de temps que tout croire."],
            ["Comment connaît-il sa propre certitude\u00a0?", "Imparfaitement. Il compare ses réponses à des questions dont on a la clé, et nous publions l’écart entre ce qu’il annonce et ce qui est juste."],
            ["Refuse-t-il trop souvent\u00a0?", "Cela arrive. Chaque refus peut être contesté d’un geste, et ces contestations sont lues par des personnes."],
            ["Lit-il mes conversations pour apprendre\u00a0?", "Non, sauf si vous l’y autorisez, conversation par conversation."],
          ]}
        />
        <EndQuiet title="Posez-lui une question dont vous connaissez la réponse" act={["Commencer", "#haut"]} />
      </main>
      <FootColophon name="Scrupule" links={[["La pesée", "#demo"], ["La charte", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Scrupule, ses clients et ses prix sont imaginaires, et les quatre réponses sont écrites d’avance. Ce qu’elles affirment est vrai&nbsp;; l’étymologie et le poids aussi, dans le système français d’avant 1800." />
    </div>
  );
}
