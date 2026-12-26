"use client";

import { useRef, useState } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#dfe6e1",
  card: "#f4f7f4",
  ink: "#1a2a24",
  soft: "#475950",
  line: "#b9c8bf",
  tint: "#b32724",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 8,
  press: 6,
  weight: 700,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const euros = (value: number, digits = 0) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace("-", "−")}\u00a0€`;

/** Douze tickets d'exemple : la dépense, le poste, les centimes, la longueur du papier. */
const SLIPS = [
  ["Traiteur Bassam", "Repas", 13200, 2.1],
  ["Station Ouest", "Route", 5410, 1.6],
  ["Quincaillerie Morel", "Atelier", 3890, 2.3],
  ["Café du Passage", "Repas", 640, 1.4],
  ["Hôtel des Quais", "Route", 9600, 1.9],
  ["Papeterie Lune", "Bureau", 1235, 1.7],
  ["Restaurant Le Tilleul", "Repas", 4750, 2.2],
  ["Parking Gambetta", "Route", 700, 1.3],
  ["Câbles et Cie", "Atelier", 1870, 1.8],
  ["Fleuriste Anouk", "Bureau", 2500, 1.5],
  ["Boulangerie Sainte", "Repas", 980, 1.5],
  ["Pressing Rapide", "Bureau", 1420, 2],
] as const;
/** Le bord d'un ticket arraché : des dents, en bas. */
const TORN = "bg-[#fffef9] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_bottom/14px_51%_repeat-x,linear-gradient(#000_0_0)_top/100%_calc(100%-7px)_no-repeat]";
/** Un hasard qui se répète : la même graine donne toujours le même pli. */
const grain = (seed: number) => Math.abs(Math.sin(seed * 91.7) * 43758.5453) % 1;
type Spot = readonly [number, number, number];

/** Un ticket est une feuille de facettes. `fold` va de 1, froissé en boule, à 0, posé à plat. */
function paint(c: CanvasRenderingContext2D, i: number, x: number, y: number, w: number, turn: number, fold: number) {
  const tall = SLIPS[i]?.[3] ?? 2;
  const [across, rows] = [6, Math.round(tall * 5)];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const spots = Array.from({ length: (across + 1) * (rows + 1) }, (_, k): Spot => {
    const [u, v] = [(k % (across + 1)) / across - 0.5, Math.floor(k / (across + 1)) / rows - 0.5];
    const off = (n: number) => (grain(i * 57.3 + k * 3.17 + n) - 0.5) * w * fold;
    const px = u * w * (1 - 0.14 * fold) + off(1) * 0.2 + Math.sin(v * 5 + i) * w * 0.09 * fold;
    const py = v * w * tall * (1 - 0.3 * fold) + off(2) * 0.2 + Math.sin(u * 4 + i * 2) * w * 0.08 * fold;
    return [x + px * cos - py * sin, y + px * sin + py * cos, off(3) * 0.36];
  });
  const spot = (a: number, b: number): Spot => spots[b * (across + 1) + a] ?? [0, 0, 0];
  const face = (p: Spot, q: Spot, r: Spot) => {
    const [ax, ay, az, bx, by, bz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2], r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const n: Spot = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const up = (n[2] < 0 ? -1 : 1) / (Math.hypot(...n) || 1);
    // La lumière vient d'en haut à gauche ; une facette à plat est presque blanche.
    const tone = Math.max(0.6, Math.min(1, 0.965 + 0.56 * ((-0.42 * n[0] - 0.58 * n[1] + 0.7 * n[2]) * up - 0.7)));
    c.fillStyle = c.strokeStyle = `rgb(${tone * 255} ${tone * 250 + 4} ${tone * 240 + 12})`;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(q[0], q[1]);
    c.lineTo(r[0], r[1]);
    c.closePath();
    c.fill();
    c.stroke();
  };
  // L'ombre d'abord, d'un seul tenant.
  c.save();
  c.shadowColor = "rgb(16 36 28 / 0.42)";
  c.shadowBlur = w * 0.16;
  c.shadowOffsetY = w * 0.07;
  c.beginPath();
  const round = across + rows;
  for (let n = 0; n < round * 2; n++) {
    const [a, b] = [Math.max(0, Math.min(across, n < round ? n : round + across - n)), Math.max(0, Math.min(rows, n < round ? n - across : round * 2 - n))];
    c.lineTo(spot(a, b)[0], spot(a, b)[1]);
  }
  c.fill();
  c.restore();
  c.lineWidth = 1;
  c.setLineDash([]);
  for (let b = 0; b < rows; b++) for (let a = 0; a < across; a++) {
    const [p, q, r, s] = [spot(a, b), spot(a + 1, b), spot(a + 1, b + 1), spot(a, b + 1)];
    if ((a + b) % 2) { face(p, q, r); face(p, r, s); } else { face(p, q, s); face(q, r, s); }
  }
  // L'impression suit les plis : un trait haché par ligne de texte, un autre pour le prix.
  const print = (from: number, to: number, v: number, thick: number) => {
    c.lineWidth = w * thick;
    c.beginPath();
    for (let u = from; u <= to + 0.001; u += 0.1) {
      const [a, b] = [Math.min(across - 1, Math.floor(u * across)), Math.min(rows - 1, Math.floor(v * rows))];
      const [fu, fv] = [u * across - a, v * rows - b];
      const mixAt = (k: 0 | 1) => (spot(a, b)[k] * (1 - fu) + spot(a + 1, b)[k] * fu) * (1 - fv) + (spot(a, b + 1)[k] * (1 - fu) + spot(a + 1, b + 1)[k] * fu) * fv;
      c.lineTo(mixAt(0), mixAt(1));
    }
    c.stroke();
  };
  c.strokeStyle = "rgb(24 40 34 / 0.78)";
  const lines = Math.round(tall * 8);
  for (let n = 1; n < lines - 1; n++) {
    const [v, first, last] = [(n + 0.4) / lines, n === 1, n === lines - 2];
    if (n === 2 || n === lines - 3) continue;
    c.setLineDash(first || last ? [] : [w * 0.09, w * 0.025, w * 0.05, w * 0.03, w * 0.13, w * 0.03]);
    print(first ? 0.25 : 0.1, first ? 0.75 : 0.35 + grain(n + i * 7) * 0.25, v, first || last ? 0.055 : 0.027);
    if (!first) print(0.75, 0.9, v, last ? 0.055 : 0.027);
  }
}

/** D'un côté le tiroir, de l'autre le registre. Un ticket rangé se défroisse en route et devient une ligne. */
function Sorting() {
  const hero = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [kept, setKept] = useState(3);
  const went = useRef<number[]>(SLIPS.map((_, i) => (i < 3 ? 1 : 0)));
  const sum = SLIPS.slice(0, kept).reduce((all, [, , cents]) => all + cents, 0);
  const total = useGlide(sum, 700);
  useDrawing(host, (c, { width, delta, still }) => {
    const [all, box] = [host.current?.getBoundingClientRect(), drawer.current?.getBoundingClientRect()];
    if (!all || !box) return false;
    const k = width / all.width;
    const w = Math.min(158, box.width * 0.27);
    let moving = false;
    // Le dessus du tas part le premier : il se dessine donc en dernier.
    for (let i = SLIPS.length - 1; i >= 0; i--) {
      const goal = i < kept ? 1 : 0;
      const was = went.current[i] ?? 0;
      const now = still ? goal : goal > was ? Math.min(1, was + delta / 0.8) : Math.max(0, was - delta / 0.8);
      went.current[i] = now;
      moving ||= now !== goal;
      const row = list.current?.children[i]?.getBoundingClientRect();
      if (!row) continue;
      const [turn, far] = [i * 2.4 + 0.5, Math.sqrt((i + 0.3) / SLIPS.length)];
      const from = [box.left - all.left + box.width * (0.5 + Math.cos(turn) * far * 0.34), box.top - all.top + box.height * (0.42 + Math.sin(turn) * far * 0.25)] as const;
      const e = now * now * (3 - 2 * now);
      const to = [row.left - all.left + 20, row.top - all.top + row.height / 2] as const;
      paint(c, i, (from[0] + (to[0] - from[0]) * e) * k, (from[1] + (to[1] - from[1]) * e - Math.sin(now * Math.PI) * 70) * k, (w + (15 - w) * e) * k, (grain(i + 3) - 0.5) * 2.6 * (1 - e), Math.max(0, 1 - now * 1.7) * (0.72 + grain(i + 9) * 0.28));
    }
    return moving;
  });
  // Quatre tickets restent au tiroir : à la fin, l'avant et l'après se voient encore tous les deux.
  useTour(hero, [4, 5, 6, 7, 8].map((many, i) => [i ? 420 : 1300, () => setKept(many)] as const), 0.2);
  return (
    <section ref={hero} data-part="hero" className="px-5 pt-8 pb-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <h1 className="grid gap-x-14 text-[clamp(3.25rem,7.6vw,7rem)] leading-[0.9] font-(--title-weight) tracking-[-0.06em] lg:grid-cols-2"><span>Avant, un&nbsp;tiroir.</span> <span>Après, un&nbsp;total.</span></h1>
        <div className="relative isolate mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div ref={drawer} className="relative h-[24rem] sm:h-[30rem] lg:h-auto">
            <span aria-hidden className="absolute inset-x-[3%] top-[38%] bottom-6 rounded-t-[10px] bg-[#16261f]" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 z-10 h-[31%] rounded-[8px] bg-[linear-gradient(#456a5b,#355548)] shadow-[inset_0_2px_0_rgb(255_255_255/0.28),0_24px_34px_-18px_rgb(16_36_28/0.7)]">
              <span className="absolute inset-3 rounded-[4px] border border-[#fff]/25" />
              <span className="absolute inset-x-0 top-5 mx-auto w-fit rounded-[4px] bg-[#f4f7f4] px-4 py-1.5 text-[1rem] font-semibold text-(--ink) sm:top-6">Tickets, à trier un jour</span>
              <span className="absolute inset-x-0 bottom-6 mx-auto h-5 w-32 rounded-full bg-[linear-gradient(#e05a50,#b32724_45%,#7d1513)] shadow-[0_7px_10px_-3px_rgb(8_20_15/0.8)]" />
            </div>
          </div>
          <div className="rounded-(--round) border border-(--line) bg-(--card) px-4 pt-2 pb-5 sm:px-6">
            <ol ref={list} aria-label="Dépenses rangées">
              {SLIPS.map(([what, kind, cents], i) => (
                <li key={what} aria-hidden={i >= kept} className="grid h-10 grid-cols-[2.25rem_1fr_auto] items-center whitespace-nowrap sm:grid-cols-[3rem_1fr_auto] border-b border-(--line) text-[1.0625rem]">
                  <span />
                  <span className={join("transition-opacity duration-300 motion-reduce:transition-none", i < kept ? "opacity-100 delay-500" : "opacity-0")}>{what} <span className="text-(--soft) max-sm:hidden">{kind}</span></span>
                  <span className={join("font-semibold tabular-nums transition-opacity duration-300 motion-reduce:transition-none", i < kept ? "opacity-100 delay-500" : "opacity-0")}>{euros(cents / 100, 2)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 flex items-baseline justify-between gap-4"><span className="text-[1.125rem] font-semibold">Total</span><span className="text-[clamp(2.25rem,4.6vw,3.75rem)] leading-none font-bold tracking-[-0.05em] text-(--tint) tabular-nums">{euros(total / 100, 2)}</span></p>
          </div>
          <div ref={host} aria-hidden className="pointer-events-none absolute inset-0" />
        </div>
        <div className="mt-10 grid items-center gap-x-14 gap-y-8 lg:grid-cols-2">
          <div>
            <Lead>Économat range les dépenses de l’équipe pendant qu’elles se font. Le ticket se photographie à table, la ligne est écrite avant le dessert.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Vider le tiroir</Go><Go kind="bare" href="#demo">Faire le calcul</Go></p>
          </div>
          <Dial label="Tickets rangés" shown={`${kept} sur ${SLIPS.length}`} value={kept} min={0} max={SLIPS.length} onChange={setKept} />
        </div>
      </div>
    </section>
  );
}

/** Une machine à calculer et sa bande : chaque ligne imprimée est une opération du résultat. */
const FEE = 7;
function Tape() {
  const host = useRef<HTMLDivElement>(null);
  const [people, setPeople] = useState(12);
  const [slips, setSlips] = useState(9);
  const [minutes, setMinutes] = useState(6);
  const [hour, setHour] = useState(32);
  const back = (people * slips * (minutes - 1) * hour) / 60;
  // Le tiroir est gratuit : trois personnes, trente tickets par mois.
  const each = people <= 3 && people * slips <= 30 ? 0 : FEE;
  const rest = Math.round(back) - people * each;
  useTour(host, [
    [1400, () => setPeople(28)],
    [1500, () => setSlips(3)],
    [1500, () => setMinutes(2)],
    [2600, () => { setPeople(12); setSlips(9); setMinutes(6); }],
  ], 0.4);
  const lines: readonly (readonly [string, string, string])[] = [["", String(people), people > 1 ? "personnes" : "personne"], ["×", String(slips), `ticket${slips > 1 ? "s" : ""} chacune, par mois`], ["×", String(minutes - 1), `${minutes > 2 ? "minutes gagnées" : "minute gagnée"}, une reste pour relire`], ["÷", "60", "minutes dans une heure"], ["×", euros(hour), "l’heure de travail"], ["=", euros(Math.round(back)), "de temps rendu"], ["−", euros(people * each), `d’abonnement, ${people} fois ${each}\u00a0€`]];
  return (
    <div ref={host} data-part="demo" id="demo" className="scroll-mt-16 border-y border-(--line) bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[1fr_30rem] lg:gap-20">
        <div>
          <Title>Faites le calcul, la bande est à vous</Title>
          <Lead className="mt-5">Rien n’est caché dans la machine&nbsp;: chaque ligne est une opération. Si le résultat est négatif, elle l’imprime aussi.</Lead>
          <div className="mt-9 grid gap-3">
            <Dial label="Personnes qui dépensent" shown={String(people)} value={people} min={1} max={80} onChange={setPeople} />
            <Dial label="Tickets par personne et par mois" shown={String(slips)} value={slips} min={1} max={30} onChange={setSlips} />
            <Dial label="Minutes par ticket aujourd’hui" shown={String(minutes)} value={minutes} min={1} max={15} onChange={setMinutes} />
            <Dial label="Coût d’une heure" shown={euros(hour)} value={hour} min={15} max={90} onChange={setHour} />
          </div>
        </div>
        <div className="self-center">
          <div aria-hidden className="relative z-10 h-7 rounded-full bg-[linear-gradient(#456a5b,#2c473c)] shadow-[inset_0_-8px_0_-2px_#10201a]" />
          <div className={join(TORN, "mx-2 -mt-3 px-4 pt-9 pb-8 sm:mx-5 sm:px-7")}>
            <dl>{lines.map(([sign, value, what]) => <div key={what} className={join("grid grid-cols-[1.25rem_4.5rem_1fr] items-baseline gap-2.5 py-1.5 text-[1.0625rem] sm:grid-cols-[1.25rem_5rem_1fr] sm:gap-3 sm:text-[1.125rem]", sign === "=" && "mt-2 border-t border-(--ink) pt-3")}><dt className="sr-only">{what}</dt><dd aria-hidden className="text-(--soft)">{sign}</dd><dd className="text-end font-semibold tabular-nums">{value}</dd><dd aria-hidden className="leading-snug text-(--soft)">{what}</dd></div>)}</dl>
            <p aria-live="polite" className="mt-4 border-t-4 border-double border-(--ink) pt-4"><span className={join("block text-[3.75rem] leading-none font-bold tracking-[-0.05em] tabular-nums", rest < 0 && "text-(--tint)")}>{euros(rest)}</span><span className="mt-3 block min-h-12 leading-snug">{rest >= 0 ? "restent dans la caisse chaque mois." : "À votre taille, gardez le tableur\u00a0: nous vous coûterions plus que nous ne rendons."}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Le même ticket, sur papier et en copie. Seul le papier vieillit. */
function Fading() {
  const [months, setMonths] = useState(14);
  const ticket = (fade: number, label: string) => (
    <figure>
      <div className={join(TORN, "px-6 pt-7 pb-9 text-center text-[1.0625rem] text-[#1a2a24]")} style={{ background: `color-mix(in oklab, #fffef9, #ead9ae ${(1 - fade) * 45}%)` }}>
        <div aria-hidden={fade < 1} style={{ opacity: fade }}><b className="text-[1.375rem]">Quincaillerie Morel</b><p>5 janvier, 9&nbsp;h 12</p><p className="mt-4 flex justify-between"><span>Charnières, 4</span><span>23,60&nbsp;€</span></p><p className="flex justify-between"><span>Vis, une boîte</span><span>15,30&nbsp;€</span></p><p className="mt-3 flex justify-between border-t border-current pt-3 text-[1.375rem] font-bold"><span>Total</span><span>38,90&nbsp;€</span></p></div>
      </div>
      <figcaption className="mt-4 text-center text-(--soft)">{label}</figcaption>
    </figure>
  );
  return (
    <div>
      <div className="grid gap-6 sm:grid-cols-2">{ticket(Math.exp(-months / 11), months ? `Le papier, après ${months}\u00a0mois` : "Le papier, tout neuf")}{ticket(1, "La copie, le même jour")}</div>
      <Dial className="mt-6" label="Temps passé au tiroir" shown={`${months}\u00a0mois`} value={months} min={0} max={36} onChange={setMonths} />
    </div>
  );
}

const Stub = ({ lines }: { lines: readonly (readonly [string, string])[] }) => (
  <dl className={join(TORN, "border-t-6 border-(--tint) px-5 pt-3 pb-5 text-[1rem]")}>
    {lines.map(([what, much]) => <div key={what} className="flex justify-between gap-4 border-b border-(--line) py-2 last:border-b-0"><dt className="text-(--soft)">{what}</dt><dd className="text-end font-semibold tabular-nums">{much}</dd></div>)}
  </dl>
);

export function EconomatPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 9h20v12H2z" className="fill-(--ink)" /><path d="M6 9V2l2 2 2-2 2 2 2-2 2 2 2-2v7z" fill="#fff" className="stroke-(--ink)" strokeWidth="1.5" /><path d="M9 15h6" className="stroke-(--tint) stroke-3" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Économat" mark={mark} links={[["Le calcul", "#demo"], ["Le métier", "#fonctions"], ["Les prix", "#tarifs"]]} notes={["Ce que vous y gagnez, ou pas", "De la photo à l’export", "Par personne, au mois"]} act={["Vider le tiroir", "#debut"]} />
      <main>
        <Sorting />
        <Tape />
        <Strip
          title="Un ticket, du comptoir au comptable"
          items={[
            { title: "Une photo, et on l’oublie", text: "Le commerçant, la date et la somme se lisent seuls. Vous corrigez si le papier avait pris la pluie.", figure: <Stub lines={[["Lu", "Quincaillerie Morel"], ["Le", "5 janvier"], ["Somme", "38,90\u00a0€"]]} /> },
            { title: "La règle parle avant", text: "Un repas pour six\u00a0? La limite se calcule à table, pas trois semaines plus tard au téléphone.", figure: <Stub lines={[["Couverts", "6"], ["Limite, 25\u00a0€ chacun", "150\u00a0€"], ["Addition", "132\u00a0€, accordée"]]} /> },
            { title: "Le mois se ferme le 2", text: "Ce qui manque est demandé au fil des jours. Le dernier soir, il n’y a presque plus rien à demander.", figure: <Stub lines={[["Prêtes", "84"], ["Sans ticket", "1"], ["À relire", "3"]]} /> },
            { title: "Des comptes déjà rangés", text: "Chaque ligne part avec son numéro du plan comptable. Votre comptable ouvre le fichier et le reconnaît.", figure: <Stub lines={[["6251", "Déplacements"], ["6257", "Réceptions"], ["6064", "Fournitures"]]} /> },
          ]}
        />
        <Part name="extra" tone="ink" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
          <div>
            <Title>Un ticket de caisse s’efface tout seul</Title>
            <Lead className="mt-6">Il est imprimé sans encre, par la chaleur, sur un papier qui noircit. La lumière, l’été et le portefeuille le font pâlir. En France, depuis 2017, une copie numérique faite dans les règles peut le remplacer.</Lead>
          </div>
          <Fading />
        </Part>
        <ProofStories
          title="Trois tiroirs vidés"
          stories={[
            { who: "Charpentes Loubet", before: "Les tickets voyageaient dans la boîte à gants. La moitié arrivait illisible.", after: "Ils sont pris en photo à la caisse. La boîte à gants a retrouvé ses gants." },
            { who: "Festival des Rives", before: "Quarante bénévoles avançaient l’argent, et attendaient octobre pour le revoir.", after: "Chacun a sa carte, plafonnée au jour. Plus personne n’avance rien." },
            { who: "Cabinet Ito-Renard", before: "Fermer le mois prenait quatre soirées et une dispute.", after: "Cela prend la matinée du 2. Les soirées sont revenues, les disputes ont changé de sujet." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons n’existent pas."
        />
        <PlanTable
          tone="card"
          title="Le prix d’un café par semaine"
          lead="Par personne et par mois. Celles qui ne dépensent rien ne comptent pas."
          heads={[{ name: "Tiroir", price: "0\u00a0€" }, { name: "Caisse", price: "7\u00a0€" }, { name: "Intendance", price: "12\u00a0€" }]}
          rows={[
            { label: "Personnes", cells: ["3", "Sans limite", "Sans limite"] },
            { label: "Tickets photographiés", cells: ["30 par mois", "Sans limite", "Sans limite"] },
            { label: "Règles et accords", cells: [false, true, true] },
            { label: "Cartes de l’équipe", cells: [false, true, true] },
            { label: "Plusieurs sociétés", cells: [false, false, true] },
          ]}
          act="Vider le tiroir"
        />
        <FaqTalk
          title="On nous demande"
          items={[
            ["Et si le ticket est perdu\u00a0?", "La carte se souvient de la somme et du lieu. La personne ajoute une phrase, et l’affaire est close. Au troisième du mois, on l’aide à trouver une poche."],
            ["Qui voit mes dépenses\u00a0?", "Vous, la personne qui accorde, et celle qui tient les comptes. Vos collègues ne voient que le total de l’équipe."],
            ["Faut-il des cartes neuves\u00a0?", "Non. Gardez les vôtres\u00a0: les relevés arrivent chaque nuit, et les tickets retrouvent leur ligne."],
            ["Combien de temps pour commencer\u00a0?", "Une demi-heure pour écrire vos règles. Elles tiennent en général sur une page, et la page existe déjà quelque part."],
          ]}
        />
        <EndBand title="Ouvrez le tiroir une dernière fois" lead="Envoyez tout en vrac, même froissé. Il vous revient en lignes." act={["Vider le tiroir", "#haut"]} second={["Refaire le calcul", "#demo"]} />
      </main>
      <FootColumns name="Économat" mark={mark} line="La caisse de l’équipe, tenue sans y penser." links={[["Le calcul", "#demo"], ["Le métier", "#fonctions"], ["Les prix", "#tarifs"]]} note="Page de démonstration. Économat, ses clients, ses tickets et ses prix sont imaginaires. Le calcul est celui de la bande, rien de plus. Le papier thermique pâlit pour de vrai&nbsp;; la vitesse du dessin, elle, est inventée." />
    </div>
  );
}
