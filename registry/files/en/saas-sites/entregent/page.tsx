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

/** A conversation: days elapsed, and who spoke (1: you). */
type Talk = readonly [number, 0 | 1];
interface Person {
  name: string;
  house: string;
  talks: readonly Talk[];
}
const PEOPLE: readonly Person[] = [
  { name: "You", house: "", talks: [] },
  { name: "Awa Sarr", house: "Garance Fund", talks: [[61, 0], [63, 1]] },
  { name: "Bastien Le Goff", house: "Le Goff Boatyards", talks: [] },
  { name: "Colette Marchetti", house: "Quayside Theater", talks: [[1, 1], [6, 0], [22, 1], [58, 0]] },
  { name: "Élise Vanneau", house: "Vaubrun Town Hall", talks: [] },
  { name: "Ilse Brandt", house: "Vaubrun Market Hall", talks: [] },
  { name: "Jun Morita", house: "Morita Papers", talks: [[25, 1], [47, 0], [49, 1], [82, 0]] },
  { name: "Naïma Kessel", house: "Kessel Workshop", talks: [[3, 0], [8, 1], [15, 0], [29, 1], [44, 0], [71, 1]] },
  { name: "Paul Arnoux", house: "Arnoux Printing", talks: [[34, 0], [36, 1], [78, 0]] },
  { name: "Samir Oukaci", house: "Radio Lisière", talks: [[12, 0], [13, 1], [14, 0], [19, 1]] },
  { name: "Tomás Reyes", house: "Reyes Maps", talks: [] },
];
/** Who knows whom, by their position in the book. */
const KNOWN = [[0, 7], [0, 9], [0, 3], [0, 6], [0, 8], [0, 1], [7, 8], [6, 7], [9, 10], [8, 10], [3, 9], [3, 5], [5, 6], [1, 4], [4, 5], [2, 10], [2, 4]] as const;
const first = (id: number) => PEOPLE[id]?.name.split(" ")[0] ?? "";
/** A logged conversation makes a direct tie, even with someone you used to reach through others. */
const tied = (book: readonly (readonly Talk[])[]): readonly (readonly [number, number])[] => [...KNOWN, ...PEOPLE.flatMap((_, id) => (book[id]?.length && !KNOWN.some(([a, b]) => a === 0 && b === id) ? [[0, id] as const] : []))];

/** A conversation brings ten degrees, and loses half of them every three weeks. */
const warmth = (talks: readonly Talk[]) => talks.reduce((sum, [ago]) => sum + 10 * 0.5 ** (ago / 21), 0);
/** The shortest path from you to each person. When two are equally short, it starts with the warmest relationship. */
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
  last: ["Last contact", "The most recent conversation, in days."],
  heat: ["Warmth", "A conversation brings ten degrees, and loses half of them every three weeks."],
  turn: ["Whose turn", "Whoever did not have the last word."],
  path: ["Through whom", "The shortest path. When two are equally short, it starts with the warmest relationship."],
} as const;
type Column = keyof typeof COLUMNS;
const ORDER = Object.keys(COLUMNS) as Column[];
const latest = (talks: readonly Talk[]) => talks.reduce<Talk | null>((best, talk) => (!best || talk[0] < best[0] ? talk : best), null);
const since = (days: number) => (days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`);

/** Everyone's rank once the book is sorted. You stay on top: everything starts from you. */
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
/** The point where ties attach to the row. */
const SPOT = "before:absolute before:top-1/2 before:-start-1 before:size-2 before:-translate-y-1/2 before:rounded-full";
const DEEP = (PEOPLE.length / 2) * TALL;
/** The ties, as half circles from one row to another. The warmer the relationship, the thicker its line. */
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
/** Ninety days on one line: your messages above, theirs below. */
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
  // A single cursor runs from one sort to the next: rows and ties read the same position.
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
    // On a small screen, only one column shows: tapping a column already added brings it forward.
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
    if (by === "last") return end ? since(end[0]) : <span className="text-(--soft)">never</span>;
    if (by === "turn") return !end ? <span className="text-(--soft)">nobody’s yet</span> : end[1] ? `${first(id)}’s` : <b className="font-semibold text-(--tint)">yours</b>;
    if (by === "path") return road.length < 3 ? <span className="text-(--soft)">direct</span> : road.slice(1, -1).map(first).join(", then ");
    const heat = warmth(talks);
    return <span className="flex items-center gap-3"><span className="w-8 tabular-nums">{Math.round(heat)}°</span><span aria-hidden className="h-1.5 rounded-full bg-(--tint) transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `calc(${heat} * min(1.9px, 0.5vw))` }} /></span>;
  };
  const rows = PEOPLE.map((person, id) => ({ ...person, id })).slice(1).sort((a, b) => (move.to[a.id] ?? 0) - (move.to[b.id] ?? 0));
  // Below 1024 px, one column at a time: the one that sorts. The three-month line waits for a wide screen.
  const grid = "grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center gap-x-3 pe-4 sm:pe-8 lg:grid-cols-[minmax(11.5rem,15.5rem)_repeat(var(--many),minmax(6.5rem,1fr))] lg:gap-x-5 lg:pe-[max(1.25rem,calc(50vw-var(--wide)/2))] xl:grid-cols-[15.5rem_minmax(7rem,1fr)_repeat(var(--many),minmax(6.5rem,1fr))]";
  const road = way[picked] ?? [];
  return (
    <div ref={host} data-part="demo" id="demo" className="scroll-mt-16 border-y border-(--line)" style={{ "--many": shown.length } as Record<string, string | number>}>
      <style href="entregent" precedence="low">{"@keyframes entregent-lien{from{stroke-dashoffset:1}}"}</style>
      <div className="flex flex-wrap items-center gap-2 border-b border-(--line) px-5 py-3 sm:px-8 lg:px-[max(3rem,calc(50vw-var(--wide)/2))]">
        <p className="me-2 text-[0.9375rem] text-(--soft)">Add a column</p>
        {ORDER.map((by) => (
          <button key={by} type="button" aria-pressed={shown.includes(by)} onClick={() => toggle(by)} className={join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-(--press) border px-3.5 text-[0.9375rem] font-medium transition-colors duration-150 motion-reduce:transition-none", shown.includes(by) ? "border-(--tint) bg-(--card) text-(--tint)" : "border-(--line) hover:border-(--ink)")}>
            <Glyph name={shown.includes(by) ? "check" : "plus"} />
            {COLUMNS[by][0]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[3.75rem_1fr] ps-3 sm:ps-8 md:grid-cols-[clamp(4rem,21vw,18.5rem)_1fr] lg:ps-[max(3rem,calc(50vw-var(--wide)/2))]">
        <div className="relative mt-11"><Ties at={at} way={picked ? road : []} over={over} book={book} /></div>
        <div role="table" aria-label="The book" onPointerLeave={() => setOver(0)} className="min-w-0 text-[1rem]">
          <div role="row" className={join(grid, "h-11 ps-4 text-(--soft)")}>
            <span role="columnheader">Person</span>
            <span role="columnheader" className="max-xl:hidden">Three months</span>
            {shown.map((by) => (
              <span key={by} role="columnheader" aria-sort={sorted !== by ? "none" : by === "heat" ? "descending" : "ascending"} className={by === sorted ? "" : "max-lg:hidden"}>
                <button type="button" onClick={() => sort(by)} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-1 rounded-(--press) text-start leading-tight", sorted === by && "font-semibold text-(--ink)")}>{COLUMNS[by][0]}{sorted === by && <Glyph name="down" />}</button>
              </span>
            ))}
          </div>
          <div role="row" className={join(grid, "relative h-14 border-t border-(--line) ps-4 before:bg-(--tint)", SPOT)}><span role="cell" className="text-[1.5rem] font-semibold tracking-[-0.03em] [font-stretch:84%]">You</span></div>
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
          {picked ? <><b className="font-semibold">To reach {PEOPLE[picked]?.name}:</b> {road.length < 3 ? "you already talk to each other, so call." : road.length === 3 ? `ask ${first(road[1] ?? 0)}.` : `${first(road[1] ?? 0)} knows ${first(road[2] ?? 0)}, who knows ${first(picked)}.`}</> : <><b className="font-semibold">{COLUMNS[sorted][0]}.</b> <span className="text-(--soft)">{COLUMNS[sorted][1]}</span></>}
        </p>
        {picked > 0 && <Act kind="line" aria-disabled={noted.includes(picked)} onClick={() => !noted.includes(picked) && note(picked)} className="aria-disabled:cursor-default aria-disabled:border-transparent">{noted.includes(picked) ? "Conversation logged" : "Log a conversation today"}</Act>}
      </div>
    </div>
  );
}

/** One hundred and fifty people in circles of five, fifteen, fifty. The ones you can keep light up from the center outward. */
const CROWD = [[5, 13], [10, 28], [16, 46], [19, 58], [22, 78], [24, 90], [26, 102], [28, 114]].flatMap(([many = 0, far = 0], ring) =>
  Array.from({ length: many }, (_, i) => {
    const turn = ((i + (ring % 2) / 2) / many) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(turn) * far, y: Math.sin(turn) * far };
  }),
);
function Circles() {
  const [minutes, setMinutes] = useState(60);
  // Five minutes per conversation, one conversation every three weeks: warmth then never drops below ten degrees.
  const kept = Math.min(CROWD.length, Math.floor((minutes / 5) * 3));
  const time = minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? ` ${minutes % 60}\u00a0min` : ""}`;
  return (
    <Part name="extra" tone="tint" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <div>
        <Title><span aria-live="polite">With {time} a week, you keep <span className="tabular-nums">{kept}</span> people warm</span></Title>
        <Lead className="mt-6">Five minutes each, once every three weeks: warmth then never drops below ten degrees. It’s the book’s own formula, run backward.</Lead>
        <Dial className="mt-8 max-w-md" label="Your time, each week" shown={time} value={minutes} min={10} max={250} step={10} onChange={setMinutes} />
        <p className="mt-6 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">The circles of 5, 15, 50 and 150 come from the anthropologist Robin Dunbar, who put the limit at 150 in 1992. In 2021, three researchers in Stockholm redid the math: anywhere from 2 to 520, depending on the method. So we count your time, not your brain.</p>
      </div>
      <svg viewBox="-122 -122 244 244" role="img" aria-label={`${kept} dots lit out of ${CROWD.length}`} className="mx-auto w-full max-w-[34rem] fill-none stroke-(--ink)">
        {[20, 37, 68].map((far) => <circle key={far} r={far} strokeWidth="0.5" opacity="0.45" strokeDasharray="1.5 2.5" />)}
        {CROWD.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r="4.1" strokeWidth="0.8" className={join("transition-[fill,opacity] duration-300 motion-reduce:transition-none", i < kept ? "fill-(--ink)" : "opacity-50")} />)}
      </svg>
    </Part>
  );
}

/** The same length of time, told three ways: a column talks like its trade. */
const UNITS = { days: "In days", weeks: "In weeks", words: "In words" } as const;
type Unit = keyof typeof UNITS;
const tell: Record<Unit, (days: number) => string> = {
  days: (days) => `${days} days`,
  weeks: (days) => `${(days / 7).toLocaleString("en-US", { maximumFractionDigits: 1 })} week${days === 7 ? "" : "s"}`,
  words: (days) => (days < 7 ? "still fresh" : days < 21 ? "still warm" : days < 45 ? "due for a call" : "drifting apart"),
};
function Shape() {
  const [unit, setUnit] = useState<Unit>("words");
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 sm:p-7">
      <Choice label="How to say how long" options={Object.entries(UNITS) as [Unit, string][]} value={unit} onChange={setUnit} />
      <dl className="mt-5">{[7, 6, 1].map((id) => {
        const end = latest(PEOPLE[id]?.talks ?? []);
        return <div key={id} className="flex justify-between gap-4 border-t border-(--line) py-3.5"><dt className="font-semibold">{PEOPLE[id]?.name}</dt><dd className="tabular-nums">{tell[unit](end?.[0] ?? 0)}</dd></div>;
      })}</dl>
    </div>
  );
}
const Letter = () => (
  <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 leading-relaxed sm:p-7">
    <p className="flex justify-between gap-4 border-b border-(--line) pb-3"><mark className="rounded-[4px] bg-(--tint) px-1.5 text-(--on-tint)">Naïma Kessel</mark><mark className="rounded-[4px] bg-(--tint) px-1.5 text-(--on-tint)">3 days ago</mark></p>
    <p aria-hidden className="mt-4 text-(--soft) blur-[5px] select-none">Thanks for the introduction, I got the town hall on the phone and everyone agrees on the date. See you Thursday at the workshop, I’ll make coffee, and you can tell me if the quote looks right to you.</p>
    <p className="mt-4 text-[0.9375rem]">Entregent keeps the two bits in blue. The rest never leaves your inbox.</p>
  </div>
);
const Asked = () => (
  <ol className="grid gap-3">
    {[["You ask Samir", "“Do you know Tomás well? I’d love to show him our plans.”", "Monday"], ["Samir asks Tomás", "“A friend of mine designs harbors. Can I pass on your number?”", "Tuesday"], ["Tomás says yes", "His number arrives in your book, and not before.", "Thursday"]].map(([who, what, when], i) => (
      <li key={who} className="rounded-(--round) border border-(--line) bg-(--card) p-5" style={{ marginInlineStart: `${i * 7}%` }}><p className="flex justify-between gap-4 font-semibold">{who}<span className="font-normal text-(--soft)">{when}</span></p><p className="mt-1 text-(--soft)">{what}</p></li>
    ))}
  </ol>
);

export function EntregentPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--tint) stroke-2"><path d="M18 3A9 9 0 0018 21M18 3a4 4 0 000 8M18 11a5 5 0 000 10" /><path d="M18 3v.01M18 11v.01M18 21v.01" className="stroke-(--ink) stroke-5 [stroke-linecap:round]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="relative min-h-svh overflow-x-clip text-balance [&_h1]:[font-stretch:80%] [&_h2]:[font-stretch:84%]">
      <NavBar name="Entregent" mark={mark} links={[["The book", "#demo"], ["What it reads", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Start a book", "#debut"]} />
      <main>
        <section data-part="hero" className="pt-10 sm:pt-14">
          <div className="mx-auto grid max-w-(--wide) items-end gap-x-16 gap-y-7 px-5 pb-10 sm:px-8 lg:grid-cols-[1.75fr_1fr] xl:px-0">
            <h1 className="text-[clamp(2.75rem,7vw,6.25rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em]">You know someone who knows someone</h1>
            <div>
              <Lead>Entregent is a relationship book that takes the shape of your trade. Missing a column? Add it: it fills in from the conversations you’ve already had.</Lead>
              <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Start a book</Go><Go kind="bare" href="#fonctions">What it reads</Go></p>
            </div>
          </div>
          <Book />
        </section>
        <ProofLedger
          title="To each their own column"
          heads={["Company", "The column they added", "What it taught them"]}
          rows={[
            ["Oudart Nurseries", "Last bloom seen together", "Never call a gardener in May"],
            ["Brissac Brass Band", "Who lends a truck", "Three people, always the same ones"],
            ["Tessier & Partners", "Did we reply within two days", "Nine times out of ten, except on Fridays"],
            ["Footstep Press", "Introduced by", "Half the catalog comes from two friends"],
          ]}
          note="Sample companies: none of them exist, and neither do their columns."
        />
        <Rows
          tone="card"
          title="The book bends to you, not the other way around"
          items={[
            { title: "A column is a question", text: "You choose what it asks and how it answers. A violin maker counts in seasons, a lawyer in business days.", figure: <Shape /> },
            { title: "Who, when, and that’s all", text: "Entregent reads the name and the date of your messages. Never their text: it doesn’t need that to know who you miss.", figure: <Letter /> },
            { title: "Introductions are asked for", text: "The path shows you who to talk to, it doesn’t force any doors. Everyone says yes before their name gets around.", figure: <Asked /> },
          ]}
        />
        <Circles />
        <PlanTable
          title="The price, per person"
          heads={[{ name: "Pocket", price: "€0" }, { name: "Team", price: "€14" }, { name: "Company", price: "€26" }]}
          rows={[
            { label: "People in the book", cells: ["200", "Unlimited", "Unlimited"] },
            { label: "Calculated columns", cells: ["2", "Unlimited", "Unlimited"] },
            { label: "Paths between colleagues", cells: [false, true, true] },
            { label: "Several books, several trades", cells: [false, "3", "Unlimited"] },
            { label: "Leave with your whole book", cells: [true, true, true] },
          ]}
          act="Start a book"
          note="Per month. A book shared by ten costs ten times the price, and not a line more."
        />
        <FaqSplit
          tone="card"
          title="People often ask us"
          items={[
            ["Do my contacts know they’re in it?", "You can tell them, and the page that explains it is ten lines long. Anyone who asks to leave the book leaves it, dates included."],
            ["Is warmth a score?", "It’s a length of time in disguise: it says how long since you last talked, and how often you did before that. You can change the ten degrees and the three weeks."],
            ["What if I pick the wrong column?", "Remove it. It held nothing that wasn’t already somewhere else, since it was calculated."],
            ["I’m coming from a spreadsheet.", "Paste it in. Every column we recognize keeps its name, the others wait for you to give them one."],
          ]}
        />
        <EndField title="Who do you owe a call?" lead="Start with that name. The book opens on it." label="Their first name" hint="Naïma" act="Put it at the top" done={(name) => `${name} is on the first line. Now you have to call: that part, the book can’t do.`} />
      </main>
      <FootLine name="Entregent" mark={mark} links={[["The book", "#demo"], ["What it reads", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Entregent, its customers, its prices and the ten people in the book are imaginary. The columns really are calculated, from the conversations drawn in the table, and nothing you type leaves this page." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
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

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** A single line. */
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

/** A question, and its answer. */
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

/** The title on the left, the questions on the right, folded. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Large rows, the image on one side then the other. */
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
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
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
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** A register: who uses it, and for what. Proof by use rather than by logo. */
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
