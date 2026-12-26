"use client";

import { useRef, useState, type ReactNode } from "react";
import { EndField, FootColophon } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Columns } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#f7fbf4",
  card: "#e4f0da",
  ink: "#0f2f19",
  soft: "#456150",
  line: "#b9d2ae",
  tint: "#1a6e36",
  onTint: "#ffffff",
  display: "'B612 Mono', monospace",
  text: "'B612', sans-serif",
  round: 6,
  press: 4,
  weight: 700,
  track: -0.06,
  lead: 1.14,
  size: 2.5,
  wide: 74,
};
const MONO = "font-['B612_Mono',monospace]";

/** Du papier à listing : deux lignes vertes, deux lignes blanches, et les trous qui l'entraînent. */
const SHEET = "bg-[repeating-linear-gradient(180deg,#deedd2_0_3.5rem,#f7fbf4_3.5rem_7rem)]";
const HOLES = "w-9 shrink-0 bg-[radial-gradient(circle_at_center,#a9c49c_0_5px,transparent_5.6px)] bg-size-[2.25rem_1.75rem] max-sm:hidden";
const PRINTED = [
  { say: "gousset ouvrir client-0481", back: "client-0481 ouverte à Nantes, 8\u00a0Ko, 11\u00a0ms" },
  { say: "gousset ouvrir --liste clients.csv", back: "9\u00a0518 bases ouvertes, 41\u00a0s" },
  { say: "gousset demander client-0481 \"select sum(total) from factures\"", back: "18\u00a0240,00, lu en 0,4\u00a0ms" },
] as const;

/** Une ligne sort de l'imprimante : la tête passe de gauche à droite, une aiguille à la fois. */
const Line = ({ children, className }: { children: ReactNode; className?: string }) => <span className={join("block animate-[gousset-frappe_700ms_steps(48)_both] motion-reduce:animate-none", className)}>{children}</span>;

/** Une commande passe à la ligne entre deux mots, jamais au milieu de l'un d'eux. */
const spelled = (say: string) => `$ ${say}`.split(" ").flatMap((word, i) => [i ? " " : "", <span key={i} className="whitespace-nowrap">{word}</span>]);

function Listing() {
  const host = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(1);
  const more = () => setLines((n) => Math.min(PRINTED.length, n + 1));
  useTour(host, [[1500, more], [1500, more]], 0.2);
  return (
    <div ref={host} className={join(MONO, "min-h-[17.5rem] text-[0.9375rem] leading-7 sm:text-[1rem]")}>
      <style href="gousset" precedence="low">{"@keyframes gousset-frappe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}@keyframes gousset-avance{from{translate:0 3.5rem}}"}</style>
      <div key={lines} className="animate-[gousset-avance_260ms_steps(4)] motion-reduce:animate-none">
        {PRINTED.slice(0, lines).map(({ say, back }, i) => {
          const fresh = i === lines - 1;
          return (
            <p key={say} className="mb-7 last:mb-0">
              {fresh ? <Line className="font-bold">{spelled(say)}</Line> : <span className="block font-bold">{spelled(say)}</span>}
              {fresh ? <Line className="[animation-delay:500ms]!">{back}</Line> : <span className="block">{back}</span>}
            </p>
          );
        })}
      </div>
      {lines < PRINTED.length && <button type="button" onClick={more} className={join(RING, "mt-7 inline-flex min-h-11 cursor-pointer items-center font-bold underline underline-offset-4")}>Imprimer la suite</button>}
    </div>
  );
}

/** Ce qu'une base pèse : 8 Ko vides, davantage chez les clients anciens. Toujours le même poids pour le même numéro. */
const weight = (i: number) => {
  const x = Math.sin((i + 1) * 91.7) * 43758.5453;
  const part = x - Math.floor(x);
  return 8 + Math.round(part ** 7 * 9000);
};
const named = (i: number) => `client-${String(i + 1).padStart(4, "0")}`;
const short = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const heavy = (ko: number) => (ko < 1e3 ? `${ko}\u00a0Ko` : ko < 1e6 ? `${short(ko / 1e3)}\u00a0Mo` : `${short(ko / 1e6)}\u00a0Go`);

/** Le casier : une poche par client. Plus il y en a, plus elles rétrécissent ; aucune ne touche sa voisine. */
function Wall({ count, chosen, onChoose }: { count: number; chosen: number; onChoose: (i: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const root = useGlide(Math.sqrt(count), 800);
  // Le plus petit nombre de colonnes où la dernière rangée tient encore.
  const across = (w: number, h: number) => {
    const many = root * root;
    let wide = Math.max(1, Math.floor(Math.sqrt((many * w) / h)));
    while (Math.ceil(many / wide - 0.001) * (w / wide) > h) wide++;
    return wide;
  };
  useDrawing(host, (c, { width: w, height: h, dpr }) => {
    const wide = across(w, h);
    const size = w / wide;
    const gap = Math.min(size * 0.14, 8 * dpr);
    for (let i = 0; i < count; i++) {
      const [x, y] = [(i % wide) * size + gap / 2, Math.floor(i / wide) * size + gap / 2];
      if (y > h) break;
      const side = size - gap;
      const full = Math.min(1, Math.log10(weight(i) / 8) / 2.6);
      c.fillStyle = i === chosen ? "#0f2f19" : `color-mix(in oklab, #1a6e36 ${Math.round(16 + full * 84)}%, #ffffff)`;
      c.fillRect(x, y, side, side);
      if (size < 26 * dpr) continue;
      // Assez de place : le rabat du gousset, et sa couture.
      c.strokeStyle = i === chosen || full > 0.5 ? "#f7fbf4" : "#0f2f19";
      c.lineWidth = Math.max(1, size * 0.012);
      c.beginPath();
      c.moveTo(x + side * 0.1, y + side * 0.14);
      c.lineTo(x + side / 2, y + side * 0.42);
      c.lineTo(x + side * 0.9, y + side * 0.14);
      c.stroke();
      c.setLineDash([size * 0.03, size * 0.03]);
      c.strokeRect(x + side * 0.1, y + side * 0.1, side * 0.8, side * 0.8);
      c.setLineDash([]);
      if (size < 90 * dpr) continue;
      c.fillStyle = c.strokeStyle;
      c.font = `700 ${Math.min(size * 0.085, 20 * dpr)}px 'B612 Mono', monospace`;
      c.fillText(named(i), x + side * 0.16, y + side * 0.8);
    }
    // Au milieu de milliers d'autres, la poche choisie se perdrait : un liseré clair la détache.
    if (size < 26 * dpr) {
      const [x, y, r] = [((chosen % wide) + 0.5) * size, (Math.floor(chosen / wide) + 0.5) * size, Math.max(size * 0.7, 6 * dpr)];
      c.fillStyle = "#f7fbf4";
      c.fillRect(x - r - 3 * dpr, y - r - 3 * dpr, (r + 3 * dpr) * 2, (r + 3 * dpr) * 2);
      c.fillStyle = "#0f2f19";
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return false;
  });
  return (
    <div
      ref={host}
      className="relative h-[22rem] cursor-pointer overflow-hidden rounded-(--round) sm:h-[27rem]"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const wide = across(box.width, box.height);
        const size = box.width / wide;
        const i = Math.floor((e.clientY - box.top) / size) * wide + Math.floor((e.clientX - box.left) / size);
        if (i < count) onChoose(i);
      }}
    />
  );
}

const STEPS = [1, 4, 12, 40, 150, 600, 2400, 9999] as const;
function Pockets() {
  const host = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(2);
  const [chosen, setChosen] = useState(4);
  const count = STEPS[step] ?? 1;
  const at = Math.min(chosen, count - 1);
  let total = 0;
  for (let i = 0; i < count; i++) total += weight(i);
  useTour(host, [
    [900, () => setStep(4)],
    [1300, () => setStep(5)],
    [1300, () => setStep(7)],
    [1500, () => setChosen(4821)],
  ]);
  // Un pas premier avec chaque nombre de clients : on passe par tous avant de revoir le même.
  const other = () => setChosen((at + 1237) % count);
  return (
    <div ref={host} className="mt-12 grid gap-5 lg:grid-cols-[1fr_21rem]">
      <Wall count={count} chosen={at} onChoose={setChosen} />
      <div className="flex flex-col gap-6">
        <Dial label="Clients" shown={count.toLocaleString("fr-FR")} value={step} min={0} max={STEPS.length - 1} onChange={setStep} />
        <div className={join("rounded-(--round) border border-(--line) p-5", SHEET)} aria-live="polite">
          <p className={join(MONO, "text-[1.25rem] font-bold")}>{named(at)}</p>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-[0.9375rem]">
            <dt>Poids</dt><dd className="font-bold tabular-nums">{heavy(weight(at))}</dd>
            <dt>Voisins visibles</dt><dd className="font-bold">Aucun</dd>
            <dt>Toutes les bases réunies</dt><dd className="font-bold tabular-nums">{heavy(total)}</dd>
          </dl>
        </div>
        <Act kind="line" onClick={other} disabled={count === 1} className="disabled:opacity-40">Ouvrir un autre client</Act>
      </div>
    </div>
  );
}

/** Rond, un prix se dit sans centimes ; sinon il en montre toujours deux. */
const euros = (n: number) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}\u00a0€`;
const Sew = ({ d }: { d: string }) => <svg viewBox="0 0 64 48" aria-hidden className="h-14 fill-none stroke-(--tint) stroke-2"><path d={d} /><path d="M6 6h52v36H6z" strokeDasharray="4 4" /></svg>;

export function GoussetPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M3 3h18v18H3zm3 4 6 5 6-5-1.3-1.5L12 9.4 7.3 5.5z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Gousset" mark={mark} links={[["Le casier", "#demo"], ["La couture", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une base", "#debut"]} />
      <main>
        <section data-part="hero" className={join("flex border-b border-dashed border-(--ink)", SHEET)}>
          <div aria-hidden className={join(HOLES, "border-e border-dashed border-(--line)")} />
          <div className="min-w-0 flex-1 px-5 py-14 sm:px-10 lg:py-21">
            <div className="mx-auto max-w-[70rem]">
              <h1 className={join(MONO, "max-w-[15em] text-[clamp(2.125rem,5.6vw,5rem)] leading-[1.08] font-bold tracking-[-0.08em]")}>Une base par client, même s’ils sont dix mille</h1>
              <div className="mt-10 grid gap-10 lg:grid-cols-[1.9fr_1fr]">
                <Listing />
                <div>
                  <Lead className="text-(--ink)!">Une grande base partagée finit toujours par montrer à l’un ce qui est à l’autre. Gousset donne à chacun la sienne, dans un fichier qui tient en poche.</Lead>
                  <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir une base</Go><Go kind="bare" href="#demo">Voir le casier</Go></p>
                </div>
              </div>
            </div>
          </div>
          <div aria-hidden className={join(HOLES, "border-s border-dashed border-(--line)")} />
        </section>
        <Part name="demo" id="demo">
          <Title>Le casier</Title>
          <Lead className="mt-5">Chaque carré est une base. Ajoutez des clients, ouvrez l’un d’eux&nbsp;: il ne sait même pas que les autres existent. Plus la poche est foncée, plus elle est pleine.</Lead>
          <Pockets />
        </Part>
        <Columns
          tone="card"
          title="Pourquoi tout découdre"
          items={[
            { title: "Un oubli ne fuit pas", text: "Un filtre manquant dans une requête montre les lignes du client, jamais celles du voisin.", figure: <Sew d="M20 24h24M32 12v24" /> },
            { title: "Partir est une copie", text: "Un client s’en va avec ses données\u00a0? Vous lui remettez un fichier. Il s’ouvre avec SQLite, partout.", figure: <Sew d="M20 16h24v18H20zM26 16v-5h12v5" /> },
            { title: "Vide, elle ne pèse rien", text: "Une base avec une table vide fait 8\u00a0192 octets\u00a0: deux pages. Dix mille clients inscrits hier tiennent dans 80\u00a0Mo.", figure: <Sew d="M18 33h28M18 28h28" /> },
            { title: "Une version par client", text: "Changez le schéma pour dix clients d’abord. S’ils vont bien, les autres suivent pendant la nuit.", figure: <Sew d="M18 32l8-14 8 9 12-13" /> },
            { title: "Près de celui qui lit", text: "La base d’un client de Montréal dort à Montréal. Une copie en lecture suit votre serveur.", figure: <Sew d="M32 13a10 10 0 110 20 10 10 0 010-20zM22 23h20" /> },
            { title: "Remonter le temps d’un seul", text: "Une erreur chez l’un se répare chez l’un. Les autres gardent leur journée de travail.", figure: <Sew d="M24 16a11 11 0 108-4M24 10v7h7" /> },
          ]}
        />
        <ProofStories
          title="Trois ateliers, trois coutures"
          stories={[
            { who: "Cabinet Sauvageot", before: "Une secrétaire avait vu la facture d’un autre cabinet. Une ligne oubliée dans une requête, un vendredi.", after: "340 cabinets, 340 fichiers. L’oubli suivant n’a montré au cabinet que ses propres factures." },
            { who: "Pas à Pas", before: "La restauration d’une école effaçait la journée des quatre-vingts autres.", after: "Chaque école revient seule à l’heure qu’elle choisit." },
            { who: "Relevés du Littoral", before: "Trois serveurs loués pour des balises qui parlent deux fois par jour.", after: "Une base par balise, endormie entre deux marées." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons n’existent pas."
        />
        <PlanMeter
          tone="card"
          title="On compte les octets, pas les bases"
          lead="Ouvrir une base de plus ne change pas la facture. La remplir, un peu."
          dial={{ label: "Données gardées", min: 1, max: 500, step: 1, from: 80, show: (n) => `${n}\u00a0Go` }}
          price={(n) => euros(n <= 5 ? 0 : 5 + Math.round((n - 5) * 20) / 100)}
          lines={(n) => [["Nombre de bases", "Sans limite"], ["L’abonnement, 5\u00a0Go compris", euros(n <= 5 ? 0 : 5)], ["Le reste", euros(Math.round(Math.max(0, n - 5) * 20) / 100)], ["Copies en lecture", "Deux, comprises"]]}
          act="Ouvrir une base"
          note="Par mois. Au-delà de 5&nbsp;Go, 5&nbsp;€ d’abonnement puis 20 centimes par gigaoctet."
        />
        <FaqLines
          title="Les questions qu’on se pose avant de découper"
          items={[
            ["Comment compter sur tous les clients à la fois\u00a0?", "On ne le fait pas en direct. Chaque base verse ses totaux dans une base de rapports, toutes les heures ou à la demande."],
            ["Dix mille bases, donc dix mille connexions\u00a0?", "Non. Une base n’est qu’un fichier\u00a0: elle s’ouvre quand on la lit et se referme ensuite. Votre code ne garde qu’une adresse."],
            ["Peut-on écrire à plusieurs en même temps\u00a0?", "Dans une même base, les écritures passent l’une après l’autre, en général en moins d’une milliseconde. Entre deux clients, elles ne s’attendent jamais."],
            ["Quand vaut-il mieux une seule grande base\u00a0?", "Quand vos utilisateurs partagent les mêmes données\u00a0: un réseau social, une place de marché. Gousset serait le mauvais outil."],
          ]}
        />
        <EndField tone="tint" title="Nommez votre premier client" lead="Nous vous montrons sa base. Elle n’attendra que lui." label="Nom du client" hint="Cabinet Sauvageot" act="Ouvrir sa base" done={(name) => `«\u00a0${name}\u00a0» a sa poche\u00a0: 8\u00a0Ko, personne d’autre dedans. Ici, c’est un exemple\u00a0: rien n’a été créé.`} />
      </main>
      <FootColophon name="Gousset" mark={mark} links={[["Le casier", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Gousset, ses clients, ses tarifs et ses durées sont imaginaires. Le poids d’une base vide, lui, est mesuré&nbsp;: SQLite, une table, 8&nbsp;192 octets." />
    </div>
  );
}
