"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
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

/** Une seule ligne. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
