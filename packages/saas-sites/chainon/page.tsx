"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { EndBand, FootColophon } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Act, Choice, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofNames } from "../kit/proof";

const LOOK: Look = {
  paper: "#12352b",
  card: "#1a4337",
  ink: "#f6f8ef",
  soft: "#c4d6cb",
  line: "#40685a",
  tint: "#ffd84d",
  onTint: "#12352b",
  display: "B612, sans-serif",
  text: "B612, sans-serif",
  dark: true,
  round: 10,
  press: 8,
  weight: 700,
  track: -0.035,
  lead: 1.12,
  size: 3.25,
};
const WRONG = "#ffa894";

const said = (n: number, digits = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
/** La question posée à l'agent, résolue pour de vrai : quatre murs, moins les ouvertures, deux couches, dix mètres carrés au litre. */
function paint(long: number, large: number, height: number) {
  const walls = Math.max(0, 2 * (long + large) * height - 3.4);
  const litres = (walls * 2) / 10;
  return { height, walls, litres, pots: Math.ceil(litres / 2.5) };
}
type Unit = "m" | "cm";
const ASK = "Combien de pots pour repeindre ma chambre\u00a0? Elle fait 4,20\u00a0m sur 3,60\u00a0m, plafond à 250. Deux couches, une porte et une fenêtre.";

/** Un maillon à la craie. Cassé, il s'ouvre, et tout ce qui pend dessous penche. */
function Link({ broken, slack, side }: { broken: boolean; slack: number; side: boolean }) {
  return (
    <svg viewBox="0 0 40 92" aria-hidden className="absolute -top-2 left-0 h-[calc(100%+22px)] w-10 origin-top overflow-visible fill-none stroke-[5] transition-[rotate,translate] duration-700 ease-[cubic-bezier(0.3,1.5,0.5,1)] [stroke-linecap:round] motion-reduce:transition-none" preserveAspectRatio="none" style={{ rotate: `${slack * 5}deg`, translate: `${slack * -4}px ${slack * 3}px`, stroke: broken ? WRONG : "var(--ink)", filter: "url(#chainon-craie)" }}>
      {broken ? <path d="M28 40V22a8 8 0 00-16 0v48a8 8 0 0014 6" vectorEffect="non-scaling-stroke" /> : side ? <path d="M20 14v64" vectorEffect="non-scaling-stroke" /> : <path d="M12 22a8 8 0 0116 0v48a8 8 0 01-16 0z" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

function Traced() {
  const host = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState<Unit>("m");
  const [open, setOpen] = useState(1);
  const [tries, setTries] = useState(0);
  const now = paint(4.2, 3.6, unit === "m" ? 250 : 2.5);
  const bad = unit === "m";
  useTour(host, [[1600, () => setTries(1)], [1300, () => setTries(2)], [1800, () => setUnit("cm")], [900, () => setOpen(4)]], 0.35);
  const steps: readonly { name: string; out: string; more: ReactNode }[] = [
    { name: "Lire la question", out: "Une chambre, quatre murs", more: "Le modèle repère trois nombres et deux ouvertures. Rien à redire." },
    {
      name: "Relever les mesures",
      out: `4,20\u00a0m, 3,60\u00a0m, ${said(now.height)}\u00a0m`,
      more: (
        <>
          <span className="block">{bad ? "La question dit «\u00a0250\u00a0», sans unité. L’agent a lu 250 mètres\u00a0: plus haut que la tour Montparnasse." : "250 centimètres font 2,50 mètres. Un plafond ordinaire."}</span>
          <Choice className="mt-3" label="Unité du plafond" options={[["m", "250 mètres"], ["cm", "250 centimètres"]]} value={unit} onChange={setUnit} />
        </>
      ),
    },
    { name: "Mesurer les murs", out: `${said(now.walls)}\u00a0m²`, more: `2 × (4,20 + 3,60) × ${said(now.height)}, moins 3,4\u00a0m² d’ouvertures.${bad ? " Le calcul est juste\u00a0; c’est son point de départ qui ne l’est pas." : ""}` },
    { name: "Passer deux couches", out: `${said(now.litres)} litres`, more: "Dix mètres carrés au litre, deux fois." },
    { name: "Choisir les pots", out: `${said(now.pots)} pots de 2,5\u00a0L`, more: `${said(now.litres)} ÷ 2,5, arrondi au pot entier.` },
  ];
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) gap-4 lg:grid-cols-[1fr_1.35fr]">
      <div className="flex flex-col rounded-(--round) border-2 border-dashed border-(--line) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">Sans la trace</h2>
        <p className="mt-5 ms-auto max-w-[92%] rounded-[16px] rounded-ee-[4px] bg-(--card) px-4 py-3 leading-relaxed">{ASK}</p>
        <div aria-live="polite" className="mt-4 grid gap-3">
          {Array.from({ length: Math.min(3, tries + 1) }, (_, i) => <p key={i} className="me-auto rounded-[16px] rounded-es-[4px] border border-(--line) px-4 py-3 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">Il vous faut <b>{said(paint(4.2, 3.6, 250).pots)} pots</b> de peinture.</p>)}
        </div>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><Act kind="line" onClick={() => setTries((n) => n + 1)}>Relancer</Act><span className="text-(--soft)">{tries ? `Relancé ${tries} fois, même réponse.` : "La réponse est absurde. Où est l’erreur\u00a0?"}</span></p>
        <svg viewBox="0 0 300 120" aria-hidden className="mt-auto w-full max-w-sm fill-none pt-8 stroke-(--soft) stroke-3 [stroke-linecap:round]" style={{ filter: "url(#chainon-craie)" }}><path d="M20 100h260M44 100V52h40v48M44 52q20-9 40 0M96 100V52h40v48M96 52q20-9 40 0M148 100V52h40v48M148 52q20-9 40 0M70 50V14h40v36M70 14q20-9 40 0M122 50V14h40v36M122 14q20-9 40 0M212 92c0-26 34-24 34-46 0-20-32-20-34-2M212 108v1" /></svg>
      </div>
      <div className="rounded-(--round) bg-(--card) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">Avec la trace</h2>
        <ol className="mt-5">
          {steps.map((step, i) => (
            <li key={step.name} className="relative min-h-18 pb-1 ps-14">
              <Link broken={bad && i === 1} slack={bad && i > 1 ? (i % 2 ? 1 : 1.6) : 0} side={i % 2 === 0} />
              <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)} className={join(RING, "flex min-h-12 w-full cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-(--press) text-start")}>
                <span className="font-bold">{step.name}</span>
                <span key={step.out} className="tabular-nums transition-[clip-path] duration-500 motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)] [clip-path:inset(0_-4px_0_0)]" style={bad && i > 0 ? { color: WRONG } : i === 4 ? { color: "var(--tint)", fontWeight: 700 } : undefined}>{step.out}{bad && i === 1 && ", à vérifier"}</span>
              </button>
              <div className={join("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><div inert={i !== open} className="overflow-hidden"><div className="pt-1 pb-5 leading-relaxed text-(--soft)">{step.more}</div></div></div>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-3 rounded-(--press) border-2 border-(--tint) px-4 py-3 text-[1.125rem]">{bad ? "Corrigez l’unité dans la deuxième étape\u00a0: tout ce qui suit se refait." : `Il vous faut ${now.pots} pots de peinture. Les étapes trois à cinq ont été rejouées, rien d’autre.`}</p>
      </div>
    </div>
  );
}

const roll = (n: number) => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Soixante chambres tirées au hasard, une fois pour toutes, et la façon dont chacun écrit la hauteur de son plafond. */
const ROOMS = Array.from({ length: 60 }, (_, i) => {
  const height = 2.3 + Math.round(roll(i + 300) * 14) * 0.05;
  const way = roll(i + 600);
  const cm = String(Math.round(height * 100));
  const m = height.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { long: 2.6 + Math.round(roll(i) * 30) / 10, large: 2.4 + Math.round(roll(i + 100) * 20) / 10, height, words: way < 0.3 ? cm : way < 0.5 ? `${cm}\u00a0cm` : way < 0.72 ? m : `${m}\u00a0m` };
});
const RULES = [["m", "Sans unité, des mètres"], ["cm", "Sans unité, des centimètres"], ["size", "Au-dessus de 10, des centimètres"]] as const;
type Rule = (typeof RULES)[number][0];
function readHeight(words: string, rule: Rule) {
  const value = Number.parseFloat(words.replace(",", "."));
  const cm = words.endsWith("cm") || (!words.endsWith("m") && (rule === "cm" || (rule === "size" && value > 10)));
  return cm ? value / 100 : value;
}
function Exam() {
  const [rule, setRule] = useState<Rule>("m");
  const [at, setAt] = useState(0);
  const marks = ROOMS.map((room) => {
    const found = paint(room.long, room.large, readHeight(room.words, rule)).pots;
    return { found, ok: found === paint(room.long, room.large, room.height).pots };
  });
  const good = marks.filter((mark) => mark.ok).length;
  const [room, mark] = [ROOMS[at], marks[at]];
  const walk = (event: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(59, at + step));
    setAt(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="extra" id="examen" tone="card" inner="grid items-start gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
      <div>
        <Title>Une bonne réponse ne prouve rien. Soixante, un peu plus</Title>
        <Lead className="mt-5">Soixante chambres, quatre façons d’écrire un plafond. Changez la règle de lecture, l’examen se refait en entier.</Lead>
        <fieldset className="mt-7 grid gap-2">
          <legend className="sr-only">Règle de lecture</legend>
          {RULES.map(([key, name]) => <label key={key} className={join("flex min-h-12 cursor-pointer items-center gap-3 rounded-(--press) border-2 px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3", rule === key ? "border-(--tint)" : "border-(--line) hover:border-(--soft)")}><input type="radio" name="chainon-regle" checked={rule === key} onChange={() => setRule(key)} className="size-4 accent-(--tint)" />{name}</label>)}
        </fieldset>
      </div>
      <div>
        <p aria-live="polite" className="text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">{good} sur 60</p>
        <ul onKeyDown={walk} aria-label="Les soixante essais, flèches pour passer de l’un à l’autre" className="mt-6 grid grid-cols-10 gap-1 sm:grid-cols-12">
          {marks.map(({ ok }, i) => (
            <li key={i}>
              <button type="button" tabIndex={i === at ? 0 : -1} aria-label={`Essai ${i + 1}, ${ok ? "juste" : "faux"}`} onClick={() => setAt(i)} onPointerEnter={() => setAt(i)} className={join(RING, "flex aspect-square w-full cursor-pointer items-center justify-center rounded-[4px]", i === at && "bg-(--paper)")}>
                <svg key={String(ok)} viewBox="0 0 24 24" aria-hidden className="size-[78%] fill-none stroke-[3] transition-[scale] duration-300 [stroke-linecap:round] motion-reduce:transition-none starting:scale-0" style={{ stroke: ok ? "var(--ink)" : WRONG, transitionDelay: `${i * 7}ms`, filter: "url(#chainon-craie)" }}><path d={ok ? "M4 13l5 6L20 5" : "M5 5l14 14M19 5L5 19"} /></svg>
              </button>
            </li>
          ))}
        </ul>
        {room && mark && <p className="mt-5 min-h-14 leading-relaxed text-(--soft)">Essai {at + 1}&nbsp;: {said(room.long)}&nbsp;m sur {said(room.large)}&nbsp;m, plafond à «&nbsp;{room.words}&nbsp;». L’agent dit <b className="text-(--ink)">{mark.found ? `${said(mark.found)} pots` : "aucun pot"}</b>, {mark.ok ? "c’est juste." : `il en fallait ${paint(room.long, room.large, room.height).pots}.`}</p>}
      </div>
    </Part>
  );
}

export function ChainonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M10 14a4.5 4.5 0 006.4.4l3-3a4.5 4.5 0 00-6.4-6.4L11.5 6.5M14 10a4.5 4.5 0 00-6.4-.4l-3 3a4.5 4.5 0 006.4 6.4L12.5 17.5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* Le grain de la craie : un bruit fin qui mord le trait. */}
      <svg aria-hidden className="absolute size-0"><filter id="chainon-craie" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="bruit" /><feDisplacementMap in="SourceGraphic" in2="bruit" scale="2.4" result="trait" /><feColorMatrix in="bruit" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.5" result="trous" /><feComposite in="trait" in2="trous" operator="in" /></filter></svg>
      <NavIndex name="Chaînon" mark={mark} links={[["La trace", "#demo"], ["L’examen", "#examen"], ["Le chemin", "#fonctions"], ["Tarifs", "#tarifs"]]} notes={["Où l’agent s’est trompé", "Soixante essais d’un coup", "De l’idée à l’alerte", "Gratuit jusqu’à 5\u00a0000"]} act={["Brancher un agent", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto mb-10 grid max-w-(--wide) items-end gap-6 lg:grid-cols-[1.7fr_1fr]">
            <h1 className="text-[clamp(2.75rem,7vw,6rem)] leading-[1.04] font-bold tracking-[-0.055em]">Votre agent s’est trompé. Voici où.</h1>
            <Lead className="lg:pb-2">Chaînon garde chaque étape d’un agent&nbsp;: ce qu’il a lu, calculé, appelé. On ouvre, on corrige un maillon, la suite se refait.</Lead>
          </div>
          <Traced />
        </section>
        <Exam />
        <Steps
          title="Du premier essai à l’alerte de trois heures"
          items={[
            { title: "Construire", text: "Le modèle, ses outils et sa mémoire s’assemblent comme des maillons. Chacun se remplace sans défaire les autres." },
            { title: "Essayer", text: "Vos erreurs passées deviennent des examens. Une version qui en rate un ne part pas." },
            { title: "Mettre en ligne", text: "Une tâche longue survit à une coupure\u00a0: elle reprend au maillon où elle s’était arrêtée." },
            { title: "Surveiller", text: "Quand une étape se met à durer ou à coûter, quelqu’un le sait avant les clients." },
          ]}
        />
        <ProofNames tone="tint" say="Ils préfèrent savoir pourquoi" names={["Assurances Fauvette", "Quincaillerie Nord", "Voyages Mistral", "Clinique des Passereaux", "Régie Bastide"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <PlanTable
          title="On compte les traces, pas les têtes"
          heads={[{ name: "Seul", price: "0\u00a0€" }, { name: "Équipe", price: "35\u00a0€" }, { name: "Maison", price: "Sur devis" }]}
          rows={[
            { label: "Traces par mois", cells: ["5\u00a0000", "50\u00a0000", "Sans limite"] },
            { label: "Gardées", cells: ["14 jours", "13 mois", "Autant que vous voulez"] },
            { label: "Examens automatiques", cells: [true, true, true] },
            { label: "Alertes", cells: [false, true, true] },
            { label: "Installé chez vous", cells: [false, false, true] },
          ]}
          act="Brancher un agent"
          note="Par mois, pour toute l’équipe. Tarifs imaginaires."
        />
        <FaqSplit
          tone="card"
          title="Au tableau"
          items={[
            ["Faut-il réécrire mon agent\u00a0?", "Non. Deux lignes l’enveloppent, quel que soit le modèle ou le langage. Les retirer le laisse intact."],
            ["Que voyez-vous de mes données\u00a0?", "Ce que vous laissez passer. Un filtre masque les noms, les adresses et les numéros avant l’envoi, et vous voyez le résultat."],
            ["Est-ce que cela ralentit les réponses\u00a0?", "Les traces partent après la réponse, en paquet. Si nos serveurs tombent, votre agent ne le remarque pas."],
            ["Peut-on rejouer une vieille erreur\u00a0?", "Oui, avec le modèle du jour ou celui d’alors. C’est même la meilleure façon de savoir si elle est vraiment réglée."],
          ]}
        />
        <EndBand title="Montrez-nous sa dernière bêtise" lead="On vous rend le maillon qui a cédé." act={["Brancher un agent", "#haut"]} />
      </main>
      <FootColophon name="Chaînon" mark={mark} links={[["La trace", "#demo"], ["L’examen", "#examen"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Chaînon, ses clients et ses prix sont imaginaires. Les calculs de peinture et les soixante essais sont faits dans la page, à dix mètres carrés par litre. La tour Montparnasse mesure 210 mètres." />
    </div>
  );
}
