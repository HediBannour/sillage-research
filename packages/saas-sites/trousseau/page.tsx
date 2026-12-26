"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { EndCard, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavRail, RAILED } from "../kit/nav";
import { Act, Choice, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#efb93f",
  card: "#f8cf6b",
  ink: "#35102f",
  soft: "#5e3350",
  line: "#cf9a22",
  tint: "#4a1942",
  onTint: "#ffe7b0",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 18,
  press: 999,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
  wide: 72,
};

interface Opening {
  name: string;
  /** La couleur de sa tête, et ce qui s'écrit dessus. */
  tint: string;
  ink: string;
  /** Ce qui se fait à l'arrivée, puis au départ. */
  opens: string;
  shuts: string;
}
const KEYS = {
  payroll: { name: "Paie", tint: "#efb93f", ink: "#35102f", opens: "Premier bulletin le 28", shuts: "Solde calculé au jour près" },
  health: { name: "Mutuelle", tint: "#f4a08f", ink: "#35102f", opens: "Couverte dès lundi", shuts: "Suite de ses droits envoyée" },
  email: { name: "Courriel", tint: "#fff3d6", ink: "#35102f", opens: "Une adresse à son nom", shuts: "Fermé, renvoyé à l’équipe" },
  computer: { name: "Ordinateur", tint: "#b892d6", ink: "#2a0b26", opens: "Livré vendredi", shuts: "Étiquette de retour envoyée" },
  badge: { name: "Badge", tint: "#e4602f", ink: "#2a0b26", opens: "Portes de 7\u00a0h à 20\u00a0h", shuts: "Coupé le dernier soir" },
  accounts: { name: "Comptes", tint: "#8fc7b3", ink: "#2a0b26", opens: "Lecture et saisie", shuts: "Accès retiré" },
  drawings: { name: "Dessins", tint: "#7fb4e0", ink: "#2a0b26", opens: "Dossiers partagés", shuts: "Dossiers transmis" },
  truck: { name: "Camion", tint: "#8fc7b3", ink: "#2a0b26", opens: "Réservé du lundi au jeudi", shuts: "Rendu au dépôt" },
  phone: { name: "Téléphone", tint: "#7fb4e0", ink: "#2a0b26", opens: "Ligne ouverte", shuts: "Ligne suspendue" },
  screen: { name: "Écran", tint: "#d8dbe6", ink: "#2a0b26", opens: "Livré chez elle", shuts: "Reprise prévue jeudi" },
} satisfies Record<string, Opening>;
type KeyId = keyof typeof KEYS;
const JOBS = {
  accountant: ["payroll", "health", "email", "computer", "badge", "accounts"],
  gardener: ["payroll", "health", "email", "phone", "badge", "truck"],
  designer: ["payroll", "health", "email", "computer", "badge", "drawings"],
} satisfies Record<string, KeyId[]>;
type Job = keyof typeof JOBS;
const TRADE: Record<Job, string> = { accountant: "Comptable", gardener: "Paysagiste", designer: "Graphiste" };
/** Le métier décide des clés. De chez soi, un écran remplace le badge. */
const due = (job: Job, home: boolean): KeyId[] => JOBS[job].map((id) => (home && id === "badge" ? "screen" : id));

// --- L'anneau ----------------------------------------------------------------
interface Hung {
  id: KeyId;
  /** Sa place sur l'anneau : zéro tout en bas, en radians. */
  slot: number;
  lean: number;
  speed: number;
  /** Tombée : de combien, et à quelle vitesse. */
  drop: number;
  fall: number;
  gone: boolean;
}
const rough = (n: number) => Math.abs(Math.sin(n * 78.233) * 43758.5453) % 1;
/** Une tête par clé : ronde, carrée, à six pans, trèfle, ovale. Le trou de l'anneau est à l'origine. */
function headOf(kind: number): Path2D {
  const path = new Path2D();
  if (kind === 1) path.roundRect(-41, -15, 82, 82, 20);
  else if (kind === 2) for (let i = 0; i < 6; i++) path.lineTo(47 * Math.sin((i * Math.PI) / 3), 29 - 47 * Math.cos((i * Math.PI) / 3));
  // Le contour seul : trois ronds qui se chevauchent se troueraient l'un l'autre.
  else if (kind === 3) path.addPath(new Path2D("M-26 15.3A27 27 0 1 1 26 15.3A27 27 0 1 1 0 57.7A27 27 0 1 1-26 15.3z"));
  else path.ellipse(0, 29, kind === 4 ? 49 : 44, kind === 4 ? 38 : 44, 0, 0, Math.PI * 2);
  path.closePath();
  return path;
}
function paintKey(c: CanvasRenderingContext2D, id: KeyId, order: number) {
  const { tint, ink, name } = KEYS[id];
  const long = 138 + rough(order + 3) * 44;
  const blade = new Path2D();
  blade.moveTo(-15, 58);
  blade.lineTo(-15, 60 + long - 18);
  blade.lineTo(-3, 60 + long);
  blade.lineTo(5, 60 + long);
  for (let i = 0; i < 7; i++) {
    const y = 60 + long - 14 - i * ((long - 46) / 6.4);
    blade.lineTo(15 - 9 * rough(order * 9 + i), y);
    blade.lineTo(15 - 9 * rough(order * 9 + i), y - 5);
    blade.lineTo(14, y - 12);
  }
  blade.lineTo(15, 58);
  blade.closePath();
  c.shadowColor = "rgb(24 4 22 / 0.6)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 18;
  const steel = c.createLinearGradient(-15, 0, 15, 0);
  [["#83879a", 0], ["#f6f7fb", 0.22], ["#c3c7d4", 0.5], ["#eceef5", 0.62], ["#7b7f92", 1]].forEach(([color, at]) => steel.addColorStop(Number(at), String(color)));
  c.fillStyle = steel;
  c.fill(blade);
  const head = headOf(order % 5);
  head.addPath(new Path2D("M10 0a10 10 0 11-20 0a10 10 0 1120 0"));
  const plastic = c.createLinearGradient(-40, -14, 34, 78);
  [["#ffffff", 0, 46], ["#ffffff", 0.3, 8], ["#000000", 0.62, 0], ["#1a0416", 1, 26]].forEach(([mix, at, part]) => plastic.addColorStop(Number(at), `color-mix(in srgb, ${mix} ${part}%, ${tint})`));
  c.fillStyle = plastic;
  c.fill(head, "evenodd");
  c.shadowColor = "transparent";
  c.lineWidth = 1.5;
  c.strokeStyle = "rgb(255 255 255 / 0.4)";
  c.stroke(head);
  c.fillStyle = "rgb(60 64 82 / 0.5)";
  c.fillRect(-6, 74, 3.5, long - 40);
  c.fillStyle = "rgb(255 255 255 / 0.75)";
  c.fillRect(-2.5, 74, 1.5, long - 40);
  c.fillStyle = ink;
  c.font = "700 15.5px 'Albert Sans Variable', sans-serif";
  c.textAlign = "center";
  c.fillText(name, 0, 41, 78);
}
/** L'échelle du dessin, et la hauteur du clou : l'anneau tombe au milieu de la serrure peinte. */
const hang = (width: number, height: number) => {
  const s = Math.min(width / 680, height / 600);
  return [s, Math.max(46 * s, (height - 560 * s) * 0.4)] as const;
};
function Ring({ held }: { held: readonly KeyId[] }) {
  const host = useRef<HTMLDivElement>(null);
  const keys = useRef<Hung[]>([]);
  const hand = useRef({ x: 0, y: 0, push: 0 });
  const rock = useRef({ at: 0, speed: 0 });
  useDrawing(host, (c, { width, height, time, delta, still }) => {
    const [s, nail] = hang(width, height);
    const all = keys.current;
    // En éventail : assez écartées pour que chaque nom se lise.
    const spread = Math.min(0.5, 2.55 / Math.max(1, held.length - 1));
    held.forEach((id) => {
      if (all.some((key) => key.id === id && !key.gone)) return;
      // Une clé s'enfile par la gauche ; les autres tintent.
      all.push({ id, slot: time < 0.2 || still ? 0 : -2.5, lean: 0, speed: 0, drop: 0, fall: 0, gone: false });
      if (time > 0.2) rock.current.speed += 0.35;
    });
    all.forEach((key) => {
      if (key.gone || held.includes(key.id)) return;
      key.gone = true;
      key.fall = -260;
      rock.current.speed -= 0.25;
    });
    const swing = rock.current;
    swing.speed += (-26 * swing.at - 1.7 * swing.speed) * delta;
    swing.at = still ? 0 : swing.at + swing.speed * delta;
    const tilt = swing.at + (still ? 0 : Math.sin(time * 0.9) * 0.012);
    c.setTransform(s, 0, 0, s, width / 2, nail);
    c.rotate(tilt);
    const [cy, R] = [142, 142];
    const chrome = c.createLinearGradient(-R, 0, R, 2 * R);
    [["#f7f8fc", 0], ["#8a8ea3", 0.35], ["#eef0f7", 0.55], ["#6d7187", 0.8], ["#d5d8e4", 1]].forEach(([color, at]) => chrome.addColorStop(Number(at), String(color)));
    // Un anneau brisé : deux spires, l'une contre l'autre.
    const wire = (from: number, to: number) => [[4, 4.5], [-4, 4.5]].forEach(([off = 0, wide = 4]) => {
      c.beginPath();
      c.arc(0, cy, R + off, from, to);
      c.lineWidth = wide + 2.5;
      c.strokeStyle = chrome;
      c.stroke();
      c.lineWidth = 1.4;
      c.strokeStyle = "rgb(255 255 255 / 0.65)";
      c.stroke();
    });
    c.shadowColor = "rgb(24 4 22 / 0.5)";
    c.shadowBlur = 20;
    c.shadowOffsetY = 14;
    wire(0, Math.PI * 2);
    c.shadowColor = "transparent";
    const { x: px, y: py, push } = hand.current;
    hand.current.push = push * Math.exp(-delta * 9);
    all.forEach((key) => {
      const place = held.indexOf(key.id);
      const goal = (place - (held.length - 1) / 2) * spread;
      const before = key.slot;
      if (!key.gone) key.slot = still || (time < 0.2 && key.slot === 0) ? goal : key.slot + (goal - key.slot) * (1 - Math.exp(-delta * 6));
      const rest = -Math.max(-1.1, Math.min(1.1, key.slot)) * 0.84;
      if (time < 0.05 || still) key.lean = rest;
      const [ax, ay] = [Math.sin(key.slot) * R, cy + Math.cos(key.slot) * R];
      // La main qui passe pousse la clé qu'elle touche.
      const near = Math.hypot(px - ax + Math.sin(key.lean) * 120, py - ay - Math.cos(key.lean) * 120) < 95;
      if (near) key.speed -= push * 0.02;
      key.speed += (-48 * (key.lean - rest) - 2.1 * key.speed + (before - key.slot) * 90) * delta;
      key.lean += key.speed * delta;
      if (key.gone) {
        key.fall += 2300 * delta;
        key.drop += key.fall * delta;
        key.lean += (key.slot < 0 ? 1.6 : -1.6) * delta;
      }
      c.save();
      c.translate(ax, ay + key.drop);
      c.rotate(key.lean);
      paintKey(c, key.id, Object.keys(KEYS).indexOf(key.id));
      c.restore();
      // Le fil passe devant la tête d'un côté, derrière de l'autre.
      if (!key.gone) wire(Math.PI / 2 - key.slot, Math.PI / 2 - key.slot + 0.19);
    });
    keys.current = all.filter((key) => key.drop < height / s + 200);
    // Le clou.
    c.fillStyle = "#f3c75c";
    c.beginPath();
    c.arc(0, -6, 17, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#b9831a";
    c.beginPath();
    c.arc(3, -3, 9, 0, Math.PI * 2);
    c.fill();
    return true;
  });
  const touch = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [s, nail] = hang(box.width, box.height);
    const x = (event.clientX - box.left - box.width / 2) / s;
    hand.current = { x, y: (event.clientY - box.top - nail) / s, push: Math.max(-60, Math.min(60, x - hand.current.x)) };
  };
  return <div ref={host} aria-hidden onPointerMove={touch} className="absolute inset-0" />;
}

function Hire() {
  const host = useRef<HTMLElement>(null);
  const [job, setJob] = useState<Job>("accountant");
  const [home, setHome] = useState(false);
  const [here, setHere] = useState(true);
  const list = due(job, home);
  const wanted = here ? list : [];
  const [held, setHeld] = useState<readonly KeyId[]>(list);
  // Une clé à la fois : d'abord celles qui n'ont plus lieu d'être, puis celles qui manquent.
  const extra = held.findLast((id) => !wanted.includes(id));
  const missing = wanted.find((id) => !held.includes(id));
  useEffect(() => {
    if (!extra && !missing) return;
    const timer = window.setTimeout(() => setHeld((old) => (extra ? old.filter((id) => id !== extra) : missing ? [...old, missing] : old)), extra ? 170 : 420);
    return () => window.clearTimeout(timer);
  }, [extra, missing]);
  useTour(host, [[2600, () => setHere(false)], [2700, () => { setJob("gardener"); setHere(true); }], [5200, () => setJob("designer")]], 0.3);
  const busy = Boolean(extra ?? missing);
  return (
    <section ref={host} data-part="hero" className="bg-(--paper)">
      <div id="demo" data-part="demo" className="grid scroll-mt-16 lg:min-h-svh lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <div className="px-5 pt-10 pb-8 sm:px-8 lg:px-10 lg:pt-9 lg:pb-0 xl:px-14">
          <h1 className="text-[clamp(3.25rem,7.3vw,7rem)] leading-[0.88] font-(--title-weight) tracking-[-0.06em]">Donnez<br />les clés.<br />Reprenez<br />les clés.</h1>
          <Lead className="mt-6 text-(--ink)! lg:max-w-[27em]">Une embauche, et Trousseau ouvre tout ce que son métier demande&nbsp;: la paie, l’ordinateur, les portes. Un départ, et chaque clé revient le soir même.</Lead>
        </div>
        {/* Sur téléphone, l’anneau suit le titre : on règle juste dessous, et l’on voit les clés arriver. */}
        <div className="relative isolate min-h-[24rem] overflow-hidden bg-[radial-gradient(80%_60%_at_50%_30%,#6b2a60,#4a1942_60%,#3a1234)] sm:min-h-[38rem] lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <svg viewBox="0 0 200 320" aria-hidden className="absolute inset-0 -z-10 m-auto h-[88%]"><path d="M100 8a78 78 0 0140 145l34 159H26l34-159A78 78 0 01100 8z" fill="#34102e" /></svg>
          <Ring held={held} />
        </div>
        <div className="px-5 pt-7 pb-10 sm:px-8 lg:px-10 lg:pb-9 xl:px-14">
          <Choice label="Métier de Lina" options={(Object.keys(JOBS) as Job[]).map((one) => [one, TRADE[one]] as const)} value={job} onChange={setJob} />
          <Flip label="Lina travaille de chez elle" on={home} onChange={setHome} className="mt-2 max-w-sm" />
          <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2"><Act onClick={() => setHere(!here)}>{here ? "Lina s’en va" : `Embaucher Lina, ${TRADE[job].toLowerCase()}`}</Act><Go kind="bare" href="#debut" className="decoration-(--ink)/40!">Essayer chez vous</Go></p>
          <p aria-live="polite" className="mt-6 min-h-7 text-[1.125rem] font-semibold">{busy ? `${held.length}\u00a0clé${held.length > 1 ? "s" : ""} au trousseau` : here ? `Lina a ses ${held.length}\u00a0clés, sans avoir rien demandé.` : "Plus une clé dehors."}</p>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {list.map((id) => {
              const on = held.includes(id);
              return <li key={id} className="flex items-start gap-3 border-t border-(--ink)/20 py-2 leading-snug"><span className={join("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", on ? "bg-(--tint) text-(--on-tint)" : "border-2 border-(--ink)/45")}>{on && <Glyph name="check" className="size-3!" />}</span><span><b className="font-semibold">{KEYS[id].name}</b><span className="block text-(--soft)">{on ? KEYS[id].opens : here ? "On arrive" : KEYS[id].shuts}</span></span></li>;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STAFF: readonly { name: string; job: Job }[] = [{ name: "Lina", job: "accountant" }, { name: "Karim", job: "gardener" }, { name: "Odette", job: "designer" }, { name: "Yann", job: "gardener" }, { name: "Mei", job: "accountant" }];
const ALL = Object.keys(KEYS).filter((id) => id !== "screen") as KeyId[];
/** Le tableau de la loge : l'ombre de chaque clé y est peinte, on voit ce qui manque. */
function Rack() {
  const [gone, setGone] = useState<readonly string[]>(["Yann"]);
  const [asked, setAsked] = useState<KeyId>("truck");
  const having = (id: KeyId) => STAFF.filter(({ job }) => (JOBS[job] as readonly KeyId[]).includes(id));
  const out = having(asked).filter(({ name }) => !gone.includes(name)).map(({ name }) => name);
  return (
    <Part name="extra" id="tableau" tone="tint" inner="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
      <div>
        <Title>Qui a la clé du camion&nbsp;?</Title>
        <Lead className="mt-5">Sur le tableau de la loge, l’ombre de chaque clé est peinte au mur. Une ombre vide, c’est une clé dehors. Touchez un clou pour savoir chez qui, touchez un nom pour le voir partir.</Lead>
        <div role="group" aria-label="Qui est encore là" className="mt-7 flex flex-wrap gap-2">
          {STAFF.map(({ name, job }) => {
            const here = !gone.includes(name);
            return <button key={name} type="button" aria-pressed={here} onClick={() => setGone(here ? [...gone, name] : gone.filter((one) => one !== name))} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) border px-4 text-start transition-colors duration-150", here ? "border-(--ink)" : "border-dashed border-(--line) text-(--soft)")}><b className="font-semibold">{name}</b>{here ? `, ${TRADE[job].toLowerCase()}` : " a rendu ses clés"}</button>;
          })}
        </div>
        <p aria-live="polite" className="mt-7 text-[1.5rem] leading-snug font-semibold">{KEYS[asked].name}&nbsp;: {out.length ? `${new Intl.ListFormat("fr").format(out)}.` : "toutes les clés sont au clou."}</p>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {ALL.map((id) => (
          <li key={id}>
            <button type="button" aria-pressed={id === asked} onClick={() => setAsked(id)} className={join(RING, "flex w-full cursor-pointer flex-col items-center gap-3 rounded-(--round) border px-2 pt-4 pb-3 transition-colors duration-150", id === asked ? "border-(--ink) bg-(--card)" : "border-(--line) hover:border-(--soft)")}>
              <span aria-hidden className="flex h-20 items-start justify-center">
                {having(id).map(({ name }, i) => {
                  const back = gone.includes(name);
                  return <svg key={name} viewBox="0 0 26 66" className={join("h-18 w-auto origin-top stroke-[1.5] transition-[translate] duration-300 motion-reduce:transition-none max-sm:-mx-1 max-[22rem]:-mx-1.5", back ? "" : "translate-y-1")} style={{ rotate: `${(i - (having(id).length - 1) / 2) * 9}deg`, stroke: back ? "transparent" : "var(--soft)", fill: back ? KEYS[id].tint : "none", strokeDasharray: back ? undefined : "2 2.5" }}><path fillRule="evenodd" d="M13 1a11 11 0 015 20.8V44l-3 2 3 3-3 3 3 3v5l-5 5-5-5V21.8A11 11 0 0113 1zm0 3.5a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z" /></svg>;
                })}
              </span>
              <span className="text-[0.9375rem] font-semibold sm:text-[1.0625rem]">{KEYS[id].name}</span>
              <span className="sr-only">{having(id).filter(({ name }) => gone.includes(name)).length} au clou sur {having(id).length}</span>
            </button>
          </li>
        ))}
      </ul>
    </Part>
  );
}

/** Six euros par personne, quatre et demi à partir de la cinquante et unième. */
const monthly = (people: number) => Math.min(people, 50) * 6 + Math.max(0, people - 50) * 4.5;
const euros = (value: number) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: value % 1 ? 2 : 0 })}\u00a0€`;

export function TrousseauPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><circle cx="9" cy="8" r="6" fill="none" className="stroke-(--ink)" strokeWidth="2.4" /><path d="M11 13.5l3-1.5 5 9-1 2-2.5-.5-.5-2-2-.5-.5-2z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Trousseau" mark={mark} links={[["L’anneau", "#demo"], ["Le tableau", "#tableau"], ["Le premier jour", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Essayer", "#debut"]} />
      <div className={RAILED}>
        <main>
          <Hire />
          <Steps
            tone="card"
            title="Le premier jour commence avant"
            items={[
              { title: "Vous écrivez un nom", text: "Un métier, une date. Le contrat part à signer pendant que vous reposez le stylo." },
              { title: "Le métier choisit", text: "Vous avez décidé une fois ce qu’une comptable ouvre. On ne vous le redemande pas." },
              { title: "Tout arrive avant elle", text: "L’ordinateur est livré, l’adresse répond, la paie connaît son nom." },
              { title: "Un jour, elle rend tout", text: "Une date de départ, et chaque clé retrouve son clou, à la même minute." },
            ]}
          />
          <Rack />
          <ProofStories
            title="Avant, on cherchait"
            note="Histoires d’exemple&nbsp;: ces maisons n’existent pas."
            stories={[
              { who: "Pépinières Vasseur", before: "Un saisonnier parti en août ouvrait encore le portail en novembre.", after: "Le badge s’éteint avec le contrat. Le portail, lui, n’a pas changé." },
              { who: "Agence Trois Points", before: "La nouvelle a passé sa première semaine à demander des mots de passe.", after: "La suivante a passé la sienne à travailler, ce qui l’a presque surprise." },
              { who: "Cabinet Roussel-Diop", before: "Neuf logiciels, neuf listes, et personne pour les relire.", after: "Une seule liste. Elle tient sur un mur, et l’on y voit les trous." },
            ]}
          />
          <PlanMeter
            tone="card"
            title="Le prix d’un double"
            lead="On compte les personnes présentes. Celles qui partent ne coûtent plus rien, le jour même."
            dial={{ label: "Personnes chez vous", min: 3, max: 200, from: 24, show: (value) => `${value}` }}
            price={(value) => euros(monthly(value))}
            lines={(value) => [["Jusqu’à 50 personnes, 6\u00a0€ chacune", euros(Math.min(value, 50) * 6)], ["Au-delà, 4,50\u00a0€ chacune", euros(Math.max(0, value - 50) * 4.5)], ["Arrivées et départs", "Compris"], ["En moyenne, par personne", euros(Math.round((monthly(value) / value) * 100) / 100)]]}
            act="Essayer un mois"
            note="Par mois, hors taxes. Le matériel se loue ou s’achète à part."
          />
          <FaqStack
            title="Au moment de confier les clés"
            items={[
              ["Et si elle change de métier\u00a0?", "Seules les clés qui diffèrent bougent. Essayez plus haut\u00a0: de comptable à graphiste, une seule tombe et une seule arrive."],
              ["Qui peut fermer un accès\u00a0?", "Les personnes que vous nommez, et chaque geste est signé. Pour la paie, il en faut deux."],
              ["Un logiciel n’est pas dans la liste\u00a0?", "Vous lui faites un clou. Trousseau prévient alors la bonne personne, qui ouvre et ferme à la main."],
              ["Que voit Lina\u00a0?", "Ses clés, à quoi elles servent, et jusqu’à quand. Rien sur celles des autres."],
            ]}
          />
          <EndCard title="Faites faire un double" lead="Un mois pour essayer, avec une vraie arrivée. On vous aide à peindre les ombres au mur." act={["Essayer un mois", "#haut"]} />
        </main>
        <FootColumns name="Trousseau" mark={mark} line="Les bonnes clés, aux bonnes personnes, le temps qu’il faut." links={[["L’anneau", "#demo"], ["Le tableau", "#tableau"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Trousseau, son équipe, ses clients et ses prix sont imaginaires. Le choix des clés, le tableau et le prix sont vraiment calculés&nbsp;; les clés, elles, obéissent à peu près à la pesanteur." />
      </div>
    </div>
  );
}
