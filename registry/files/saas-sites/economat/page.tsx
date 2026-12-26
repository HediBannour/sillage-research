"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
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

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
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
    const ours = ({ isTrusted, target }: Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: Event) => {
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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
