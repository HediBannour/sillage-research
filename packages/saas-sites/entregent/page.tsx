"use client";

import { useRef, useState } from "react";
import { EndField, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Choice, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f6ff",
  ink: "#101a33",
  soft: "#56617a",
  line: "#dbe2f0",
  tint: "#1f4fd8",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 10,
  press: 8,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 3.75,
  wide: 80,
};

/** Un échange : les jours écoulés, et qui a parlé (1 : vous). */
type Talk = readonly [number, 0 | 1];
interface Person {
  name: string;
  house: string;
  talks: readonly Talk[];
}
const PEOPLE: readonly Person[] = [
  { name: "Vous", house: "", talks: [] },
  { name: "Awa Sarr", house: "Fonds Garance", talks: [[61, 0], [63, 1]] },
  { name: "Bastien Le Goff", house: "Chantiers Le Goff", talks: [] },
  { name: "Colette Marchetti", house: "Théâtre du Quai", talks: [[1, 1], [6, 0], [22, 1], [58, 0]] },
  { name: "Élise Vanneau", house: "Mairie de Vaubrun", talks: [] },
  { name: "Ilse Brandt", house: "Halles de Vaubrun", talks: [] },
  { name: "Jun Morita", house: "Papiers Morita", talks: [[25, 1], [47, 0], [49, 1], [82, 0]] },
  { name: "Naïma Kessel", house: "Atelier Kessel", talks: [[3, 0], [8, 1], [15, 0], [29, 1], [44, 0], [71, 1]] },
  { name: "Paul Arnoux", house: "Imprimerie Arnoux", talks: [[34, 0], [36, 1], [78, 0]] },
  { name: "Samir Oukaci", house: "Radio Lisière", talks: [[12, 0], [13, 1], [14, 0], [19, 1]] },
  { name: "Tomás Reyes", house: "Cartes Reyes", talks: [] },
];
/** Qui connaît qui, par leur rang dans le carnet. */
const KNOWN = [[0, 7], [0, 9], [0, 3], [0, 6], [0, 8], [0, 1], [7, 8], [6, 7], [9, 10], [8, 10], [3, 9], [3, 5], [5, 6], [1, 4], [4, 5], [2, 10], [2, 4]] as const;
const first = (id: number) => PEOPLE[id]?.name.split(" ")[0] ?? "";
/** Un échange noté fait un lien direct, même avec quelqu'un que l'on joignait par d'autres. */
const tied = (book: readonly (readonly Talk[])[]): readonly (readonly [number, number])[] => [...KNOWN, ...PEOPLE.flatMap((_, id) => (book[id]?.length && !KNOWN.some(([a, b]) => a === 0 && b === id) ? [[0, id] as const] : []))];

/** Un échange apporte dix degrés, et en perd la moitié toutes les trois semaines. */
const warmth = (talks: readonly Talk[]) => talks.reduce((sum, [ago]) => sum + 10 * 0.5 ** (ago / 21), 0);
/** Le plus court chemin de vous à chacun. À longueur égale, il commence par la relation la plus chaude. */
function routes(book: readonly (readonly Talk[])[]): number[][] {
  const way: number[][] = PEOPLE.map(() => []);
  way[0] = [0];
  const queue = [0];
  const links = tied(book);
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    const here = at;
    const next = links.flatMap(([a, b]): number[] => (a === here ? [b] : b === here ? [a] : []));
    for (const id of next.sort((a, b) => warmth(book[b] ?? []) - warmth(book[a] ?? []))) {
      if (way[id]?.length) continue;
      way[id] = [...(way[here] ?? []), id];
      queue.push(id);
    }
  }
  return way;
}

const COLUMNS = {
  last: ["Dernier échange", "Le plus récent des échanges, en jours."],
  heat: ["Chaleur", "Un échange apporte dix degrés, et en perd la moitié toutes les trois semaines."],
  turn: ["À qui d’écrire", "À la personne qui n’a pas parlé en dernier."],
  path: ["Par qui passer", "Le plus court chemin. À longueur égale, il part de la relation la plus chaude."],
} as const;
type Column = keyof typeof COLUMNS;
const ORDER = Object.keys(COLUMNS) as Column[];
const latest = (talks: readonly Talk[]) => talks.reduce<Talk | null>((best, talk) => (!best || talk[0] < best[0] ? talk : best), null);
const since = (days: number) => (days === 0 ? "aujourd’hui" : days === 1 ? "hier" : `il y a ${days} jours`);

/** Le rang de chacun une fois le carnet trié. Vous restez en tête : tout part de vous. */
function ranked(by: Column, book: readonly (readonly Talk[])[]): number[] {
  const way = routes(book);
  const key = (id: number) => {
    const talks = book[id] ?? [];
    const end = latest(talks);
    if (by === "heat") return -warmth(talks);
    if (by === "path") return way[id]?.length ?? 99;
    if (by === "turn") return end ? (end[1] ? 1000 : 0) - end[0] : 2000;
    return end ? end[0] : 999;
  };
  const order = PEOPLE.map((_, id) => id).slice(1).sort((a, b) => key(a) - key(b) || a - b);
  return PEOPLE.map((_, id) => (id ? order.indexOf(id) + 1 : 0));
}

const TALL = 56;
/** Le point où les liens s'attachent à la ligne. */
const SPOT = "before:absolute before:top-1/2 before:-start-1 before:size-2 before:-translate-y-1/2 before:rounded-full";
const DEEP = (PEOPLE.length / 2) * TALL;
/** Les liens, en demi-cercles d'une ligne à l'autre. Plus une relation est chaude, plus son trait est épais. */
function Ties({ at, way, over, book }: { at: number[]; way: readonly number[]; over: number; book: readonly (readonly Talk[])[] }) {
  return (
    <svg viewBox={`0 0 ${DEEP} ${PEOPLE.length * TALL}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full fill-none">
      {tied(book).map(([a, b]) => {
        const [top = 0, end = 0] = [at[a] ?? 0, at[b] ?? 0].sort((x, y) => x - y).map((slot) => (slot + 0.5) * TALL);
        const step = way.indexOf(a);
        const on = step >= 0 && (way[step + 1] === b || way[step - 1] === b);
        const near = over > 0 && (a === over || b === over);
        const calm = way.length > 0 || over > 0;
        return (
          <path
            key={`${a}-${b}`}
            d={`M${DEEP} ${top}A${(end - top) / 2} ${(end - top) / 2} 0 0 0 ${DEEP} ${end}`}
            pathLength="1"
            vectorEffect="non-scaling-stroke"
            className={join("transition-[stroke,opacity,stroke-width] duration-300 motion-reduce:transition-none [stroke-dasharray:1]", "animate-[entregent-lien_1.4s_cubic-bezier(0.3,0,0.2,1)_backwards] motion-reduce:animate-none", on || near || a === 0 ? "stroke-(--tint)" : "stroke-(--ink)")}
            style={{ strokeWidth: a === 0 ? 1.25 + warmth(book[b] ?? []) / 5.5 : on || near ? 3 : 1.25, opacity: on || near ? 1 : calm ? 0.16 : a === 0 ? 1 : 0.42 }}
          />
        );
      })}
    </svg>
  );
}
/** Quatre-vingt-dix jours sur une ligne : au-dessus vos messages, au-dessous les leurs. */
const Pulse = ({ talks }: { talks: readonly Talk[] }) => (
  <svg viewBox="0 0 90 24" preserveAspectRatio="none" aria-hidden className="h-6 w-full stroke-(--line) [&_path]:[vector-effect:non-scaling-stroke]">
    <path d="M0 12H90" />
    {talks.map(([ago, me], i) => <path key={i} d={`M${89 - ago} 12V${me ? 2 : 22}`} strokeWidth="2.5" className={me ? "stroke-(--tint)" : "stroke-(--ink)"} />)}
  </svg>
);

function Book() {
  const host = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Column[]>(["last"]);
  const [sorted, setSorted] = useState<Column>("last");
  const [noted, setNoted] = useState<number[]>([]);
  const [picked, setPicked] = useState(0);
  const [over, setOver] = useState(0);
  const [move, setMove] = useState(() => {
    const to = ranked("last", PEOPLE.map(({ talks }) => talks));
    return { from: to, to, start: 0, end: 0 };
  });
  // Un seul curseur va d'un tri au suivant : lignes et liens lisent la même position.
  const run = useGlide(move.end, 1100);
  const part = move.end === move.start ? 1 : (run - move.start) / (move.end - move.start);
  const at = move.to.map((to, id) => (move.from[id] ?? to) + (to - (move.from[id] ?? to)) * part);
  const book = PEOPLE.map(({ talks }, id): readonly Talk[] => (noted.includes(id) ? [[0, 1], ...talks] : talks));
  const way = routes(book);
  const sort = (by: Column, from = book) => {
    setSorted(by);
    setMove({ from: at, to: ranked(by, from), start: run, end: move.end + 1 });
  };
  const toggle = (by: Column) => {
    // Sur un petit écran, une seule colonne se voit : toucher une colonne déjà ajoutée l’amène devant.
    if (shown.includes(by) && by !== sorted && !matchMedia("(min-width: 64rem)").matches) return sort(by);
    if (!shown.includes(by)) setShown([...shown, by]);
    else if (shown.length > 1) setShown(shown.filter((one) => one !== by));
    if (!shown.includes(by)) sort(by);
    else if (shown.length > 1 && sorted === by) sort(shown.find((one) => one !== by) ?? "last");
  };
  const note = (id: number) => {
    const list = book.map((talks, one): readonly Talk[] => (one === id ? [[0, 1], ...talks] : talks));
    setNoted([...noted, id]);
    sort(sorted, list);
  };
  useTour(host, [
    [1500, () => toggle("heat")],
    [2300, () => toggle("path")],
    [2000, () => setPicked(2)],
  ], 0.3);
  const cell = (by: Column, id: number) => {
    const talks = book[id] ?? [];
    const end = latest(talks);
    const road = way[id] ?? [];
    if (by === "last") return end ? since(end[0]) : <span className="text-(--soft)">jamais</span>;
    if (by === "turn") return !end ? <span className="text-(--soft)">à personne encore</span> : end[1] ? `à ${first(id)}` : <b className="font-semibold text-(--tint)">à vous</b>;
    if (by === "path") return road.length < 3 ? <span className="text-(--soft)">en direct</span> : road.slice(1, -1).map(first).join(", puis ");
    const heat = warmth(talks);
    return <span className="flex items-center gap-3"><span className="w-8 tabular-nums">{Math.round(heat)}°</span><span aria-hidden className="h-1.5 rounded-full bg-(--tint) transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `calc(${heat} * min(1.9px, 0.5vw))` }} /></span>;
  };
  const rows = PEOPLE.map((person, id) => ({ ...person, id })).slice(1).sort((a, b) => (move.to[a.id] ?? 0) - (move.to[b.id] ?? 0));
  // Sous 1024 px, une seule colonne à la fois : celle qui trie. La ligne des trois mois attend un écran large.
  const grid = "grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center gap-x-3 pe-4 sm:pe-8 lg:grid-cols-[minmax(11.5rem,15.5rem)_repeat(var(--many),minmax(6.5rem,1fr))] lg:gap-x-5 lg:pe-[max(1.25rem,calc(50vw-var(--wide)/2))] xl:grid-cols-[15.5rem_minmax(7rem,1fr)_repeat(var(--many),minmax(6.5rem,1fr))]";
  const road = way[picked] ?? [];
  return (
    <div ref={host} data-part="demo" id="demo" className="scroll-mt-16 border-y border-(--line)" style={{ "--many": shown.length } as Record<string, string | number>}>
      <style href="entregent" precedence="low">{"@keyframes entregent-lien{from{stroke-dashoffset:1}}"}</style>
      <div className="flex flex-wrap items-center gap-2 border-b border-(--line) px-5 py-3 sm:px-8 lg:px-[max(3rem,calc(50vw-var(--wide)/2))]">
        <p className="me-2 text-[0.9375rem] text-(--soft)">Ajouter une colonne</p>
        {ORDER.map((by) => (
          <button key={by} type="button" aria-pressed={shown.includes(by)} onClick={() => toggle(by)} className={join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-(--press) border px-3.5 text-[0.9375rem] font-medium transition-colors duration-150 motion-reduce:transition-none", shown.includes(by) ? "border-(--tint) bg-(--card) text-(--tint)" : "border-(--line) hover:border-(--ink)")}>
            <Glyph name={shown.includes(by) ? "check" : "plus"} />
            {COLUMNS[by][0]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[3.75rem_1fr] ps-3 sm:ps-8 md:grid-cols-[clamp(4rem,21vw,18.5rem)_1fr] lg:ps-[max(3rem,calc(50vw-var(--wide)/2))]">
        <div className="relative mt-11"><Ties at={at} way={picked ? road : []} over={over} book={book} /></div>
        <div role="table" aria-label="Le carnet" onPointerLeave={() => setOver(0)} className="min-w-0 text-[1rem]">
          <div role="row" className={join(grid, "h-11 ps-4 text-(--soft)")}>
            <span role="columnheader">Personne</span>
            <span role="columnheader" className="max-xl:hidden">Trois mois</span>
            {shown.map((by) => (
              <span key={by} role="columnheader" aria-sort={sorted !== by ? "none" : by === "heat" ? "descending" : "ascending"} className={by === sorted ? "" : "max-lg:hidden"}>
                <button type="button" onClick={() => sort(by)} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-1 rounded-(--press) text-start leading-tight", sorted === by && "font-semibold text-(--ink)")}>{COLUMNS[by][0]}{sorted === by && <Glyph name="down" />}</button>
              </span>
            ))}
          </div>
          <div role="row" className={join(grid, "relative h-14 border-t border-(--line) ps-4 before:bg-(--tint)", SPOT)}><span role="cell" className="text-[1.5rem] font-semibold tracking-[-0.03em] [font-stretch:84%]">Vous</span></div>
          {rows.map(({ id, name, house }) => (
            <div key={id} role="row" onPointerEnter={() => setOver(id)} className={join(grid, SPOT, "relative h-14 border-t border-(--line) ps-4 transition-colors duration-200 motion-reduce:transition-none", picked === id ? "z-10 bg-(--card)" : "bg-(--paper)", road.includes(id) ? "before:bg-(--tint)" : "before:bg-(--ink)")} style={{ translate: `0 ${((at[id] ?? 0) - (move.to[id] ?? 0)) * TALL}px` }}>
              <span role="cell" className="min-w-0">
                <button type="button" aria-pressed={picked === id} onClick={() => setPicked(picked === id ? 0 : id)} className={join(RING, "flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-(--press) text-start leading-tight after:absolute after:inset-0")}><span className="truncate text-[1.125rem] leading-[1.05] font-semibold tracking-[-0.03em] [font-stretch:84%] min-[23rem]:text-[1.25rem] md:text-[1.5rem]">{name}</span><span className="truncate text-[0.875rem] text-(--soft)">{house}</span></button>
              </span>
              <span role="cell" className="max-xl:hidden"><Pulse talks={book[id] ?? []} /></span>
              {shown.map((by) => <span key={by} role="cell" className={join("leading-tight transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:-translate-x-3 starting:opacity-0", by === sorted ? "" : "max-lg:hidden")} style={{ transitionDelay: `${(move.to[id] ?? 0) * 55}ms` }}>{cell(by, id)}</span>)}
            </div>
          ))}
        </div>
      </div>
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-(--line) px-5 py-2.5 sm:px-8 lg:px-[max(3rem,calc(50vw-var(--wide)/2))]">
        <p aria-live="polite" className="max-w-[44em] leading-snug">
          {picked ? <><b className="font-semibold">Pour joindre {PEOPLE[picked]?.name}&nbsp;:</b> {road.length < 3 ? "vous vous parlez déjà, appelez." : road.length === 3 ? `demandez à ${first(road[1] ?? 0)}.` : `${first(road[1] ?? 0)} connaît ${first(road[2] ?? 0)}, qui connaît ${first(picked)}.`}</> : <><b className="font-semibold">{COLUMNS[sorted][0]}.</b> <span className="text-(--soft)">{COLUMNS[sorted][1]}</span></>}
        </p>
        {picked > 0 && <Act kind="line" aria-disabled={noted.includes(picked)} onClick={() => !noted.includes(picked) && note(picked)} className="aria-disabled:cursor-default aria-disabled:border-transparent">{noted.includes(picked) ? "Échange noté" : "Noter un échange aujourd’hui"}</Act>}
      </div>
    </div>
  );
}

/** Cent cinquante personnes en cercles de cinq, quinze, cinquante. Celles que l'on peut garder s'allument du centre vers le bord. */
const CROWD = [[5, 13], [10, 28], [16, 46], [19, 58], [22, 78], [24, 90], [26, 102], [28, 114]].flatMap(([many = 0, far = 0], ring) =>
  Array.from({ length: many }, (_, i) => {
    const turn = ((i + (ring % 2) / 2) / many) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far };
  }),
);
function Circles() {
  const [minutes, setMinutes] = useState(60);
  // Cinq minutes par échange, un échange toutes les trois semaines : la chaleur ne descend alors jamais sous dix degrés.
  const kept = Math.min(CROWD.length, Math.floor((minutes / 5) * 3));
  const time = minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? ` ${String(minutes % 60).padStart(2, "0")}` : ""}`;
  return (
    <Part name="extra" tone="tint" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <div>
        <Title><span aria-live="polite">Avec {time} par semaine, on garde <span className="tabular-nums">{kept}</span> personnes au chaud</span></Title>
        <Lead className="mt-6">Cinq minutes chacune, une fois toutes les trois semaines&nbsp;: la chaleur ne descend alors jamais sous dix degrés. C’est la formule du carnet, prise à l’envers.</Lead>
        <Dial className="mt-8 max-w-md" label="Votre temps, chaque semaine" shown={time} value={minutes} min={10} max={250} step={10} onChange={setMinutes} />
        <p className="mt-6 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">Les cercles de 5, 15, 50 et 150 viennent de l’anthropologue Robin Dunbar, qui plaçait la limite à 150 en 1992. En 2021, trois chercheurs de Stockholm ont refait le calcul&nbsp;: de 2 à 520, selon la méthode. Nous comptons donc votre temps, pas votre cerveau.</p>
      </div>
      <svg viewBox="-122 -122 244 244" role="img" aria-label={`${kept} points allumés sur ${CROWD.length}`} className="mx-auto w-full max-w-[34rem] fill-none stroke-(--ink)">
        {[20, 37, 68].map((far) => <circle key={far} r={far} strokeWidth="0.5" opacity="0.45" strokeDasharray="1.5 2.5" />)}
        {CROWD.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="4.1" strokeWidth="0.8" className={join("transition-[fill,opacity] duration-300 motion-reduce:transition-none", i < kept ? "fill-(--ink)" : "opacity-50")} />)}
      </svg>
    </Part>
  );
}

/** La même durée, dite de trois façons : une colonne parle comme son métier. */
const UNITS = { days: "En jours", weeks: "En semaines", words: "Avec des mots" } as const;
type Unit = keyof typeof UNITS;
const tell: Record<Unit, (days: number) => string> = {
  days: (days) => `${days} jours`,
  weeks: (days) => `${(days / 7).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} semaine${days >= 14 ? "s" : ""}`,
  words: (days) => (days < 7 ? "tout frais" : days < 21 ? "encore tiède" : days < 45 ? "à rappeler" : "on se perd de vue"),
};
function Shape() {
  const [unit, setUnit] = useState<Unit>("words");
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 sm:p-7">
      <Choice label="Comment dire la durée" options={Object.entries(UNITS) as [Unit, string][]} value={unit} onChange={setUnit} />
      <dl className="mt-5">{[7, 6, 1].map((id) => {
        const end = latest(PEOPLE[id]?.talks ?? []);
        return <div key={id} className="flex justify-between gap-4 border-t border-(--line) py-3.5"><dt className="font-semibold">{PEOPLE[id]?.name}</dt><dd className="tabular-nums">{tell[unit](end?.[0] ?? 0)}</dd></div>;
      })}</dl>
    </div>
  );
}
const Letter = () => (
  <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 leading-relaxed sm:p-7">
    <p className="flex justify-between gap-4 border-b border-(--line) pb-3"><mark className="rounded-[4px] bg-(--tint) px-1.5 text-(--on-tint)">Naïma Kessel</mark><mark className="rounded-[4px] bg-(--tint) px-1.5 text-(--on-tint)">il y a 3 jours</mark></p>
    <p aria-hidden className="mt-4 text-(--soft) blur-[5px] select-none">Merci pour le contact, j’ai eu la mairie au téléphone et tout le monde est d’accord sur la date. On se voit jeudi à l’atelier, je ferai du café, et tu me diras si le devis te semble juste.</p>
    <p className="mt-4 text-[0.9375rem]">Entregent garde les deux mots en bleu. Le reste ne quitte pas votre boîte.</p>
  </div>
);
const Asked = () => (
  <ol className="grid gap-3">
    {[["Vous demandez à Samir", "«\u00a0Tu connais bien Tomás\u00a0? J’aimerais lui montrer nos plans.\u00a0»", "Lundi"], ["Samir demande à Tomás", "«\u00a0Un ami dessine des ports. Je peux lui donner ton numéro\u00a0?\u00a0»", "Mardi"], ["Tomás dit oui", "Son numéro arrive dans votre carnet, pas avant.", "Jeudi"]].map(([who, what, when], i) => (
      <li key={who} className="rounded-(--round) border border-(--line) bg-(--card) p-5" style={{ marginInlineStart: `${i * 7}%` }}><p className="flex justify-between gap-4 font-semibold">{who}<span className="font-normal text-(--soft)">{when}</span></p><p className="mt-1 text-(--soft)">{what}</p></li>
    ))}
  </ol>
);

export function EntregentPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--tint) stroke-2"><path d="M18 3A9 9 0 0018 21M18 3a4 4 0 000 8M18 11a5 5 0 000 10" /><path d="M18 3v.01M18 11v.01M18 21v.01" className="stroke-(--ink) stroke-5 [stroke-linecap:round]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="relative min-h-svh overflow-x-clip text-balance [&_h1]:[font-stretch:80%] [&_h2]:[font-stretch:84%]">
      <NavBar name="Entregent" mark={mark} links={[["Le carnet", "#demo"], ["Ce qu’il lit", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un carnet", "#debut"]} />
      <main>
        <section data-part="hero" className="pt-10 sm:pt-14">
          <div className="mx-auto grid max-w-(--wide) items-end gap-x-16 gap-y-7 px-5 pb-10 sm:px-8 lg:grid-cols-[1.75fr_1fr] xl:px-0">
            <h1 className="text-[clamp(2.75rem,7vw,6.25rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em]">Vous connaissez quelqu’un qui connaît quelqu’un</h1>
            <div>
              <Lead>Entregent est un carnet de relations qui prend la forme de votre métier. Il manque une colonne&nbsp;? Ajoutez-la&nbsp;: elle se remplit avec ce que vous vous êtes déjà dit.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un carnet</Go><Go kind="bare" href="#fonctions">Ce qu’il lit</Go></p>
            </div>
          </div>
          <Book />
        </section>
        <ProofLedger
          title="Chacun sa colonne"
          heads={["Maison", "La colonne ajoutée", "Ce qu’elle leur a appris"]}
          rows={[
            ["Pépinières Oudart", "Dernière floraison vue ensemble", "On ne rappelle pas un jardinier en mai"],
            ["Fanfare de Brissac", "Qui prête un camion", "Trois personnes, toujours les mêmes"],
            ["Cabinet Tessier", "A-t-on répondu sous deux jours", "Neuf fois sur dix, sauf le vendredi"],
            ["Éditions du Pas", "Présenté par", "La moitié du catalogue vient de deux amis"],
          ]}
          note="Maisons d’exemple&nbsp;: aucune n’existe, leurs colonnes non plus."
        />
        <Rows
          tone="card"
          title="Le carnet se plie à vous, pas l’inverse"
          items={[
            { title: "Une colonne est une question", text: "Vous choisissez ce qu’elle demande et comment elle répond. Un luthier compte en saisons, un avocat en jours ouvrés.", figure: <Shape /> },
            { title: "Qui, quand, et c’est tout", text: "Entregent lit le nom et la date de vos messages. Jamais leur texte\u00a0: il n’en a pas besoin pour savoir qui vous manque.", figure: <Letter /> },
            { title: "Une présentation, ça se demande", text: "Le chemin montre à qui parler, il ne force aucune porte. Chacun dit oui avant que son nom circule.", figure: <Asked /> },
          ]}
        />
        <Circles />
        <PlanTable
          title="Le prix, par personne"
          heads={[{ name: "Poche", price: "0\u00a0€" }, { name: "Équipe", price: "14\u00a0€" }, { name: "Maison", price: "26\u00a0€" }]}
          rows={[
            { label: "Personnes dans le carnet", cells: ["200", "Sans limite", "Sans limite"] },
            { label: "Colonnes calculées", cells: ["2", "Sans limite", "Sans limite"] },
            { label: "Chemins entre collègues", cells: [false, true, true] },
            { label: "Plusieurs carnets, plusieurs métiers", cells: [false, "3", "Sans limite"] },
            { label: "Partir avec tout son carnet", cells: [true, true, true] },
          ]}
          act="Ouvrir un carnet"
          note="Par mois. Un carnet partagé à dix coûte dix fois le prix, pas une ligne de plus."
        />
        <FaqSplit
          tone="card"
          title="On nous demande souvent"
          items={[
            ["Mes contacts savent-ils qu’ils y sont\u00a0?", "Vous pouvez le leur dire, et la page qui l’explique tient en dix lignes. Une personne qui demande à sortir du carnet en sort, avec ses dates."],
            ["La chaleur, c’est une note\u00a0?", "C’est une durée déguisée\u00a0: elle dit depuis quand vous n’avez pas parlé, et à quel rythme avant. Vous pouvez changer les dix degrés et les trois semaines."],
            ["Et si je me trompe de colonne\u00a0?", "Retirez-la. Elle ne contenait rien qui ne soit déjà ailleurs, puisqu’elle se calculait."],
            ["Je viens d’un tableur.", "Collez-le. Chaque colonne reconnue garde son nom, les autres attendent que vous leur en donniez un."],
          ]}
        />
        <EndField title="À qui devez-vous un appel&nbsp;?" lead="Commencez par ce nom-là. Le carnet s’ouvre dessus." label="Son prénom" hint="Naïma" act="L’écrire en tête" done={(name) => `${name} est en première ligne. Il reste à appeler, ça, le carnet ne sait pas le faire.`} />
      </main>
      <FootLine name="Entregent" mark={mark} links={[["Le carnet", "#demo"], ["Ce qu’il lit", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Entregent, ses clients, ses tarifs et les dix personnes du carnet sont imaginaires. Les colonnes se calculent vraiment, à partir des échanges tracés dans le tableau, et rien de ce que vous tapez ne quitte cette page." />
    </div>
  );
}
