"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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
    const away = ({ target }: Event) => target instanceof Node && !menu.contains(target) && shut();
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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
function Drawer({ links, act, className }: Pick<NavProps, "links" | "act"> & { className?: string }) {
  return (
    <Menu className={className}>
      <summary className={join(RING, "flex size-11 cursor-pointer list-none items-center justify-center rounded-(--press) [&::-webkit-details-marker]:hidden")}>
        <span className="sr-only">Menu</span>
        <span aria-hidden className="grid w-5 gap-1.5">
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:translate-y-1 group-open:rotate-45" />
          <span className="h-0.5 rounded-full bg-current transition-[translate,rotate] duration-200 group-open:-translate-y-1 group-open:-rotate-45" />
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-60 max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain border-y border-(--line) bg-(--paper) px-5 pt-1 pb-5 text-(--ink) shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)]">
        {links.map(([label, href]) => (
          <a key={href} href={href} className={join(RING, "flex min-h-13 items-center border-b border-(--line) text-[1.125rem]")}>{label}</a>
        ))}
        <Go href={act[1]} className="mt-4 w-full">{act[0]}</Go>
      </div>
    </Menu>
  );
}

/** Un rail à gauche sur grand écran, une barre en haut ailleurs. La page se décale d'autant : `RAILED` sur son contenu. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Principale" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Un cadre centré, qui reprend un dessin du haut de la page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

/** Le nom, les liens, la note : trois colonnes. */
function FootColumns({ name, mark, links, note, line }: FootProps & { line: string }) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) gap-10 md:grid-cols-[1.3fr_1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-2.5 font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{mark}{name}</p>
          <p className="mt-3 max-w-xs leading-relaxed text-(--soft)">{line}</p>
        </div>
        <ul>{links.map(([label, href]) => <li key={href}><a href={href} className={EXIT}>{label}</a></li>)}</ul>
        <p className="text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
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

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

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

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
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
    let finger: globalThis.PointerEvent | null = null;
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
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
      if (ours(event)) end();
    };
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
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

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
}

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
