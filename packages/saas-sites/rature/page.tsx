"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { EndPoster, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Flip, Glyph, Go, Key, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#eae9e4",
  card: "#f7f6f3",
  ink: "#1d1c19",
  soft: "#5a574f",
  line: "#cbc8bf",
  tint: "#1d1c19",
  onTint: "#f7f6f3",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 10,
  press: 6,
  weight: 620,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
const [RED, GREEN] = ["#a82b19", "#19693a"];

/** Un trait de plume, jamais tout à fait droit : il se dessine de gauche à droite quand la ligne est barrée. */
const Strike = ({ on, seed = 0, color = RED }: { on: boolean; seed?: number; color?: string }) => (
  <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" style={{ clipPath: `inset(-60% ${on ? 0 : 100}% -60% 0)` }} className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.6em] w-full -translate-y-1/2 fill-none transition-[clip-path] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none">
    <path d={seed % 2 ? "M0 6C18 2 30 8 47 5S80 3 100 6" : "M0 4C22 8 41 2 60 5S86 7 100 4"} stroke={color} strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
  </svg>
);

/** Une ligne de code, ou une proposition : ce qui part, ce qui arrive, et pourquoi. */
interface Hunk {
  out: string[];
  into: string[];
  why: string;
}
const FILE: readonly (string | Hunk)[] = [
  "export function total(panier: Article[]) {",
  { out: ["  let somme = 0;", "  for (const a of panier) somme += a.prix;"], into: ["  const somme = panier.reduce(", "    (s, a) => s + a.prix * a.quantite, 0);"], why: "La quantité était oubliée\u00a0: deux bouteilles comptaient pour une." },
  "  const remise = somme > 100 ? 0.1 : 0;",
  { out: ["  return somme - somme * remise;"], into: ["  return Math.round(somme * (1 - remise) * 100) / 100;"], why: "Sans arrondi, le ticket affichait 89,999999." },
  "}",
];
const HUNKS = FILE.filter((line): line is Hunk => typeof line !== "string");
type Choice3 = "open" | "kept" | "barred";
/** La touche de chaque décision : l'initiale du mot écrit sur son bouton. */
const [KEEP, STRIKE] = ["G", "B"];
const BASKET = [{ prix: 4.9, quantite: 3 }, { prix: 38.5, quantite: 2 }, { prix: 17.35, quantite: 1 }];
/** Le fichier tel qu'il sera après vos décisions, exécuté pour de vrai. */
function run(counted: boolean, rounded: boolean) {
  const somme = BASKET.reduce((s, a) => s + a.prix * (counted ? a.quantite : 1), 0);
  const remise = somme > 100 ? 0.1 : 0;
  return rounded ? Math.round(somme * (1 - remise) * 100) / 100 : somme - somme * remise;
}

function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Choice3[]>(HUNKS.map(() => "open"));
  const at = marks.indexOf("open");
  const decide = (choice: Choice3) => at >= 0 && setMarks((all) => all.map((one, i) => (i === at ? choice : one)));
  /** La barre change de boutons après la dernière décision : sans cela, le clavier perdrait sa place. */
  const stay = () => host.current?.focus({ preventScroll: true });
  const answer = (choice: Choice3) => {
    decide(choice);
    if (at === HUNKS.length - 1) stay();
  };
  const press = (event: KeyboardEvent) => {
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    // Sur un bouton, Entrée appartient au bouton. Les deux lettres, elles, marchent partout dans la fenêtre.
    const own = event.target === event.currentTarget;
    const key = event.key.toUpperCase();
    if (key === KEEP || (own && event.key === "Enter")) answer("kept");
    else if (key === STRIKE || (own && event.key === "Backspace")) answer("barred");
    else return;
    event.preventDefault();
  };
  useTour(host, [[1700, () => decide("kept")], [2300, () => decide("barred")], [2600, () => setMarks(HUNKS.map(() => "kept"))]], 0.3);
  let n = -1;
  const says = `total(panier) vaut ${String(run(marks[0] === "kept", marks[1] === "kept")).replace(".", ",")}`;
  return (
    <div ref={host} data-part="demo" id="demo" tabIndex={0} onKeyDown={press} role="group" aria-label="Le fichier et ses propositions" className={join(RING, "overflow-hidden rounded-(--round) border border-(--ink) bg-(--card) shadow-[8px_8px_0_#1d1c19]")}>
      <div className="flex items-center justify-between gap-4 border-b border-(--ink) px-5 py-3 text-[0.9375rem]"><span className={CODE}>panier.ts</span><span aria-live="polite">{at < 0 ? "Relu" : `Proposition ${at + 1} sur ${HUNKS.length}`}</span></div>
      <div tabIndex={0} role="group" aria-label="panier.ts" className={join(RING, CODE, "-outline-offset-2! overflow-x-auto py-4 text-[0.875rem] leading-7 [scrollbar-width:thin] sm:text-[0.9375rem]")}>
        {FILE.map((line, row) => {
          if (typeof line === "string") return <p key={row} className="px-5 whitespace-pre">{line}</p>;
          const i = ++n;
          const mark = marks[i] ?? "open";
          return (
            <div key={row} className={join("my-1.5 border-s-4 py-1 transition-colors duration-300", i === at ? "border-(--ink) bg-[#e3e0d6]" : "border-transparent")}>
              {line.out.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? undefined : RED }}><span className="relative">{words}<Strike on={mark === "kept"} seed={k} /></span></p>)}
              {line.into.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? "#5a574f" : GREEN }}><span className="relative">{words}<Strike on={mark === "barred"} seed={k + 1} color="#5a574f" /></span></p>)}
              {i === at && <p className="px-4 pt-1 font-['Familjen_Grotesk_Variable'] text-[1rem] leading-snug whitespace-normal">{line.why}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-(--ink) p-3">
        {at >= 0 ? (
          <>
            <button type="button" onClick={() => answer("kept")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) bg-[#19693a] px-4 font-semibold text-[#fff]")}><Glyph name="check" />Garder</button>
            <button type="button" onClick={() => answer("barred")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border border-(--ink) px-4 font-semibold")}><Glyph name="cross" />Barrer</button>
            <span className="ms-auto hidden items-center gap-2 text-[0.9375rem] text-(--soft) sm:flex"><Key>{KEEP}</Key><Key>{STRIKE}</Key></span>
          </>
        ) : (
          <>
            <p className={join(CODE, "px-2 text-[0.9375rem]")}>{says}</p>
            <button type="button" onClick={() => (setMarks(HUNKS.map(() => "open")), stay())} className={join(RING, "ms-auto min-h-11 cursor-pointer px-3 font-semibold underline underline-offset-4")}>Relire depuis le début</button>
          </>
        )}
      </div>
    </div>
  );
}

/** Une phrase du titre, avec un mot que l'on barre pour en écrire un meilleur à côté. */
const Edited = () => (
  <h1 className="text-[clamp(3.25rem,7.4vw,6.25rem)] leading-[0.98] font-(--title-weight) tracking-[-0.06em]">
    <style href="rature" precedence="low">{"@keyframes rature-trait{from{clip-path:inset(-60% 100% -60% 0)}to{clip-path:inset(-60% 0 -60% 0)}}@keyframes rature-mot{from{opacity:0;translate:0 0.2em}}"}</style>
    Il propose, vous{" "}
    <span aria-hidden className="relative inline-block text-(--soft)">
      acceptez
      <svg aria-hidden viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute -inset-x-2 top-[32%] h-[0.42em] w-[calc(100%+1rem)] animate-[rature-trait_900ms_cubic-bezier(0.6,0,0.2,1)_500ms_both] fill-none stroke-[#a82b19] motion-reduce:animate-none"><path d="M1 13C20 5 34 15 52 9S80 5 99 10M99 10C78 14 60 8 40 13S16 17 5 14" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>
    </span>{" "}
    <span className="inline-block animate-[rature-mot_400ms_cubic-bezier(0.2,0.8,0.2,1)_1300ms_both] motion-reduce:animate-none">décidez</span>
  </h1>
);

function Rules() {
  const [on, setOn] = useState([true, true, false]);
  const all = ["Ne touche jamais aux tests pour les faire passer", "Une fonction, une seule raison d’exister", "Écris les commentaires en français"];
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) px-5 py-2">
      {all.map((rule, i) => <Flip key={rule} label={rule} on={on[i] ?? false} onChange={(value) => setOn((now) => now.map((one, k) => (k === i ? value : one)))} className="border-b border-(--line) py-2 last:border-b-0" />)}
    </div>
  );
}
const Plan = () => (
  <ol className={join(CODE, "grid gap-3 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[0.9375rem] leading-snug")}>
    {[["Lire panier.ts et ses 4 appels", true], ["Écrire un test qui échoue", true], ["Corriger la somme", true], ["Relancer les 212 tests", false], ["Changer la facture imprimée", null]].map(([what, state]) => (
      <li key={String(what)} className={join("flex items-start gap-3", state === null && "text-(--soft)")}>
        <Glyph name={state ? "check" : state === null ? "cross" : "play"} className={state ? "text-[#19693a]" : ""} />
        <span className="relative">{what}<Strike on={state === null} color="#5a574f" /></span>
      </li>
    ))}
  </ol>
);
const Blame = () => (
  <div className={join(CODE, "overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[0.875rem]")}>
    {[["Mina", "const remise = somme > 100 ? 0.1 : 0;", "#1d1c19"], ["Rature", "const somme = panier.reduce(", "#19693a"], ["Mina", "(s, a) => s + a.prix * a.quantite, 0);", "#1d1c19"]].map(([who, line, tone]) => <p key={line} className="flex gap-4 border-b border-(--line) px-5 py-3 last:border-b-0"><span className="w-16 shrink-0 font-['Familjen_Grotesk_Variable'] font-semibold" style={{ color: tone }}>{who}</span><span className="min-w-0 truncate">{line}</span></p>)}
  </div>
);

export function RaturePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"><path d="M3 7h18M3 17h11" /><path d="M2 14C8 9 14 15 22 10" className="stroke-[#a82b19]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Rature" mark={mark} links={[["Relire", "#demo"], ["Tenir la plume", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Télécharger", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) items-center gap-12 lg:grid-cols-[1fr_1.12fr] lg:gap-14">
            <div>
              <Edited />
              <Lead className="mt-7">Rature est un éditeur de code qui écrit avec vous. Il explique chaque changement, vous gardez ou vous barrez. Rien n’entre dans le fichier sans être passé sous vos yeux.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Télécharger</Go><Go kind="bare" href="#demo">Relire un fichier</Go></p>
            </div>
            <Desk />
          </div>
        </section>
        <Rows
          tone="card"
          title="Vous tenez toujours la plume"
          items={[
            { title: "Un plan, avant la première ligne", text: "Rature écrit ce qu’il compte faire. Barrez une étape, il ne la fera pas. C’est plus rapide que d’annuler.", figure: <Plan /> },
            { title: "Vos règles, en français", text: "Trois phrases dans un fichier du dépôt valent mieux que cent réglages. Toute l’équipe les partage, l’éditeur les suit.", figure: <Rules /> },
            { title: "On sait qui a écrit quoi", text: "Chaque ligne garde le nom de son auteur, le vôtre ou le sien. Dans six mois, vous saurez à qui poser la question.", figure: <Blame /> },
          ]}
        />
        <ProofVoice tone="ink" voice={{ text: "Je barre une proposition sur trois. Les deux autres m’ont fait gagner mes vendredis.", who: "Joachim Sorel", role: "développeur chez Caisse Claire" }} note="Citation d’exemple&nbsp;: cette personne et cette entreprise sont imaginaires." />
        <Part name="extra" inner="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Title>Ce que nous avons barré nous-mêmes</Title>
          <ul className="grid gap-5 font-(family-name:--display) text-[clamp(1.5rem,3.2vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]">
            {["Le bouton «\u00a0tout accepter\u00a0»", "Un score de productivité", "Les envois automatiques", "Les messages du dimanche"].map((what, i) => <li key={what}><span className="relative text-(--soft)">{what}<Strike on seed={i} /></span></li>)}
          </ul>
        </Part>
        <PlanTable
          tone="card"
          title="Trois encriers"
          heads={[{ name: "Carnet", price: "0\u00a0€" }, { name: "Cahier", price: "18\u00a0€" }, { name: "Registre", price: "34\u00a0€" }]}
          rows={[
            { label: "Propositions par mois", cells: ["200", "Sans limite", "Sans limite"] },
            { label: "Plans relus avant d’écrire", cells: [true, true, true] },
            { label: "Changements sur plusieurs fichiers", cells: [false, true, true] },
            { label: "Règles partagées par l’équipe", cells: [false, false, true] },
            { label: "Code gardé sur vos machines", cells: [true, true, true] },
          ]}
          act="Télécharger"
          note="Par personne et par mois. Les étudiants ont le Cahier pour rien, le temps de leurs études."
        />
        <FaqSplit
          title="À la marge"
          items={[
            ["Mon code quitte-t-il ma machine\u00a0?", "Seulement les passages nécessaires à la question, le temps de la réponse. Un dossier peut être exclu, et rien ne sert à entraîner un modèle."],
            ["Dois-je quitter mon éditeur\u00a0?", "Rature ouvre vos projets, vos thèmes et vos raccourcis. L’ancien reste installé\u00a0: beaucoup reviennent le voir la première semaine."],
            ["Et si la proposition est fausse mais jolie\u00a0?", "C’est le vrai danger. Rature lance les tests avant de vous la montrer, et le dit quand il n’y a pas de test pour elle."],
          ]}
        />
        <EndPoster tone="ink" title="À vous la plume" act={["Télécharger", "#haut"]} />
      </main>
      <FootColumns name="Rature" mark={mark} line="L’éditeur qui se laisse barrer." links={[["Relire", "#demo"], ["Tenir la plume", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Rature, ses clients et ses prix sont imaginaires. Le fichier relu en haut est écrit d’avance, vos décisions sont réelles." />
    </div>
  );
}
