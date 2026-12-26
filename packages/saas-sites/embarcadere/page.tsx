"use client";

import { useRef, useState } from "react";
import { EndPoster, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffe2a8",
  card: "#fff3d6",
  ink: "#083d42",
  soft: "#33605f",
  line: "#e8bf6d",
  tint: "#0b5c63",
  onTint: "#fff6e0",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 28,
  press: 999,
  weight: 720,
  track: -0.045,
  size: 3.75,
};

/** Les quais, avec la latitude et la longitude vraies de chaque ville. */
const QUAYS = [
  { name: "Lyon", lat: 45.76, lon: 4.84 },
  { name: "Dakar", lat: 14.69, lon: -17.45 },
  { name: "Montréal", lat: 45.5, lon: -73.57 },
  { name: "São Paulo", lat: -23.55, lon: -46.63 },
  { name: "Mumbai", lat: 19.08, lon: 72.88 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
] as const;
const rad = Math.PI / 180;
/** Kilomètres entre deux villes, sur la sphère. */
function apart(a: (typeof QUAYS)[number], b: (typeof QUAYS)[number]) {
  const s = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
/** Aller et retour dans le verre d'une fibre, où la lumière fait 200 km par milliseconde. */
const trip = (km: number) => (km * 2) / 200;

const Hull = ({ className, deck, at }: { className?: string; deck: string; at?: string }) => (
  <svg viewBox="0 0 120 56" aria-hidden className={className} style={{ insetInlineStart: at }}>
    <path d="M6 34h108l-12 16a10 10 0 01-8 4H26a10 10 0 01-8-4z" fill="#083d42" />
    <path d="M22 34V20a3 3 0 013-3h60a3 3 0 013 3v14z" fill={deck} />
    <path d="M52 17V6h12v11z" fill="#083d42" />
    <path d="M52 9h12v4H52z" fill="#e4572e" />
    {[30, 42, 54, 66, 78].map((x) => <circle key={x} cx={x} cy="26" r="2.6" fill={deck === "#fff3d6" ? "#083d42" : "#fff3d6"} />)}
  </svg>
);

/** Le port. Une ville choisie est un quai : le bac y va, et le délai de chaque visiteur se recalcule. */
function Harbour() {
  const host = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState<number[]>([0]);
  const toggle = (i: number) => setDocked((all) => (all.includes(i) ? (all.length > 1 ? all.filter((one) => one !== i) : all) : [...all, i]));
  const waits = QUAYS.map((quay) => Math.min(...docked.map((i) => trip(apart(quay, QUAYS[i] ?? QUAYS[0])))));
  const worst = Math.max(...waits);
  useTour(host, [
    [1200, () => setDocked([0, 4])],
    [1200, () => setDocked([0, 4, 2])],
    [1200, () => setDocked([0, 4, 2, 5])],
    [1200, () => setDocked([0, 4, 2, 5, 3])],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="overflow-hidden rounded-(--round) border-2 border-(--ink) bg-[#8fd3d1]">
      <style href="embarcadere" precedence="low">{"@keyframes embarcadere-flotte{50%{translate:0 5px;rotate:-1.2deg}}@keyframes embarcadere-houle{to{translate:-80px 0}}"}</style>
      <div className="flex items-baseline justify-between gap-4 border-b-2 border-(--ink) bg-(--card) px-5 py-4">
        <h2 className="font-semibold">Où accoster&nbsp;?</h2>
        <p aria-live="polite" className="text-[0.9375rem]">{worst === 0 ? "Un quai dans chaque ville" : <>Au pire, <b className="font-semibold tabular-nums">{Math.round(worst)}&nbsp;ms</b> d’attente</>}</p>
      </div>
      <ul>
        {QUAYS.map((quay, i) => {
          const here = docked.includes(i);
          const last = here && docked.length === 1;
          return (
            <li key={quay.name} className="relative h-[4.6rem] overflow-hidden border-b-2 border-(--ink) last:border-b-0" style={{ background: `hsl(${178 + i * 2} ${44 + i}% ${74 - i * 2}%)` }}>
              <svg aria-hidden className="absolute inset-x-0 bottom-0 h-7 w-[calc(100%+80px)] animate-[embarcadere-houle_linear_infinite] motion-reduce:animate-none" style={{ animationDuration: `${7 - i * 0.6}s` }}>
                <defs><pattern id={`houle-${i}`} width="80" height="28" patternUnits="userSpaceOnUse"><path d="M0 14q20-14 40 0t40 0v14H0z" fill="#083d42" opacity={0.1 + i * 0.025} /></pattern></defs>
                <rect width="100%" height="28" fill={`url(#houle-${i})`} />
              </svg>
              <Hull deck={i % 2 ? "#ffd166" : "#fff3d6"} at={here ? `min(${38 + ((i * 5) % 17)}%, calc(100% - 12.75rem))` : "-10rem"} className={join("absolute top-4.5 h-10 transition-[inset-inline-start] duration-1000 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none", "sm:top-1.5 sm:h-13", "animate-[embarcadere-flotte_4s_ease-in-out_infinite] motion-reduce:animate-none")} />
              <button type="button" aria-pressed={here} aria-disabled={last} onClick={() => toggle(i)} className={join(RING, "absolute inset-0 flex items-center justify-between px-5 text-start -outline-offset-4!", last ? "cursor-default" : "cursor-pointer")}>
                <span className="text-[1.25rem] font-semibold">{quay.name}</span>
                <span className="rounded-full bg-(--card) px-3 py-1 text-[0.9375rem] font-semibold tabular-nums">{last ? "Le seul quai" : here ? "À quai" : `${Math.round(waits[i] ?? 0)}\u00a0ms`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const Ticket = ({ lines }: { lines: readonly (readonly [string, string])[] }) => (
  <dl className="relative rounded-[14px] bg-(--paper) p-5 text-[0.9375rem] [mask:radial-gradient(9px_at_0_50%,#0000_98%,#000)_0_0/51%_100%_no-repeat,radial-gradient(9px_at_100%_50%,#0000_98%,#000)_100%_0/51%_100%_no-repeat]">
    {lines.map(([what, much]) => <div key={what} className="flex justify-between gap-4 border-b border-dashed border-(--line) py-2 last:border-b-0"><dt className="text-(--soft)">{what}</dt><dd className="text-end font-semibold">{much}</dd></div>)}
  </dl>
);

export function EmbarcaderePage() {
  const mark = <Hull deck="#e4572e" className="h-6" />;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Embarcadère" mark={mark} links={[["Le port", "#demo"], ["À bord", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Embarquer", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-4 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <h1 className="text-[clamp(3rem,7.4vw,6rem)] leading-[0.93] font-(--title-weight) tracking-[-0.06em]">Votre application accoste près des gens</h1>
              <Lead className="mt-6">Un seul envoi, et elle tourne dans les villes que vous touchez. La distance ne se compresse pas&nbsp;: autant la raccourcir.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Embarquer</Go><Go kind="bare" href="#fonctions">Ce qu’il y a à bord</Go></p>
            </div>
            <Harbour />
          </div>
        </section>
        <ProofBand tone="tint" names={["Vélos Garonne", "Librairie du Port", "Studio Nakamura", "Météo Dakar", "Cartes Boréales", "Thé des Collines"]} note="Passagers d’exemple&nbsp;: ces entreprises n’existent pas." />
        <Strip
          title="Ce qu’il y a à bord"
          lead="Une machine légère, qui démarre pendant qu’on lit cette phrase et s’arrête quand plus personne ne la demande."
          items={[
            { title: "Départ immédiat", text: "Vous envoyez une image, elle répond dans la minute sur chaque quai choisi.", figure: <Ticket lines={[["Image reçue", "0\u00a0s"], ["À quai à Lyon", "11\u00a0s"], ["À quai partout", "38\u00a0s"]]} /> },
            { title: "Cale étanche", text: "Un disque chiffré suit la machine. Il se copie d’un quai à l’autre quand vous le demandez.", figure: <Ticket lines={[["Disque", "20\u00a0Go"], ["Copie", "Chaque nuit"], ["Clé", "La vôtre"]]} /> },
            { title: "Lignes privées", text: "Vos machines se parlent entre elles sans passer par l’internet public, d’un continent à l’autre.", figure: <Ticket lines={[["Lyon et Tokyo", "Reliées"], ["Port ouvert", "Aucun"], ["Chiffrement", "Toujours"]]} /> },
            { title: "Escale de nuit", text: "Sans passager, la machine dort. La première visite la réveille, et vous ne payez pas l’attente.", figure: <Ticket lines={[["Dernière visite", "22\u00a0h\u00a040"], ["Endormie", "22\u00a0h\u00a045"], ["Réveillée", "6\u00a0h\u00a012"]]} /> },
          ]}
        />
        <Part name="extra" tone="ink" inner="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <Title>La lumière met 99 millisecondes pour aller de Lyon à Tokyo et revenir</Title>
            <Lead className="mt-6">C’est de la physique, pas un argument de vente&nbsp;: 9&nbsp;900 kilomètres, deux fois, dans une fibre où la lumière avance à 200&nbsp;000 kilomètres par seconde. Un réseau réel ajoute ses détours. Aucun code ne fera mieux que se rapprocher.</Lead>
          </div>
          <p aria-hidden className="font-(--title-weight) text-[clamp(6rem,20vw,15rem)] leading-[0.8] tracking-[-0.08em] text-[#ffd166]">99</p>
        </Part>
        <PlanCards
          title="Le prix du passage"
          best={0}
          plans={[
            { name: "Barque", price: "4\u00a0€", per: "par mois et par quai", text: "Pour un site, un robot, une petite interface.", points: ["Un cœur partagé, 512\u00a0Mo", "Sommeil automatique", "Adresse et certificat"], act: "Prendre la barque" },
            { name: "Ferry", price: "29\u00a0€", per: "par mois et par quai", text: "Pour une application que des gens attendent le matin.", points: ["Deux cœurs, 4\u00a0Go", "Disque copié chaque nuit", "Renfort aux heures pleines"], act: "Prendre le ferry" },
          ]}
          note="Le trafic sortant est compris jusqu’à 100&nbsp;Go par quai. Au-delà, deux centimes par gigaoctet."
        />
        <FaqStack
          tone="card"
          title="Avant de monter"
          items={[
            ["Faut-il réécrire mon application\u00a0?", "Non, si elle tient dans une image. Si elle garde des fichiers sur son disque, on vous aide à les poser dans la cale."],
            ["Et ma base de données\u00a0?", "Elle reste sur un quai, et des copies en lecture suivent vos machines. Les écritures repartent toutes vers le quai principal."],
            ["Puis-je changer de villes plus tard\u00a0?", "Quand vous voulez. Un quai ouvre en moins d’une minute et ferme sans préavis."],
          ]}
        />
        <EndPoster title="Larguez les amarres" act={["Embarquer", "#haut"]} />
      </main>
      <FootColumns name="Embarcadère" mark={mark} line="Des machines légères, dans la ville d’à côté." links={[["Le port", "#demo"], ["À bord", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Embarcadère, ses clients, ses tarifs et ses durées de lancement sont imaginaires. Les délais du port sont calculés&nbsp;: distance réelle entre les villes, à la vitesse de la lumière dans le verre." />
    </div>
  );
}
