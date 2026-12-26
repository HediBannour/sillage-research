"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#ffffff",
  ink: "#1b1a17",
  soft: "#57554d",
  line: "#1b1a17",
  tint: "#1b1a17",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Newsreader, serif",
  text: "'Newsreader Variable', Newsreader, serif",
  round: 8,
  press: 8,
  weight: 620,
  track: -0.04,
  lead: 1,
  size: 3.75,
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
type Kind = "heading" | "text" | "task" | "frame" | "progress" | "contents";
interface Block {
  kind: Kind;
  text: string;
  done?: boolean;
}
/** What the slash puts down. `alone`: the block fills itself in by reading the page. */
const KINDS: readonly { kind: Kind; name: string; hint: string; alone?: boolean }[] = [
  { kind: "heading", name: "Heading", hint: "Underlined in red, like at school" },
  { kind: "task", name: "Checkbox", hint: "Write a day, it goes into the week" },
  { kind: "frame", name: "Callout", hint: "The part nobody should miss" },
  { kind: "progress", name: "Progress", hint: "Counts the boxes on the page", alone: true },
  { kind: "contents", name: "Contents", hint: "Picks up the headings on the page", alone: true },
];
const DIVIDERS: readonly { name: string; color: string; blocks: Block[] }[] = [
  { name: "Trip", color: "#ffb1c4", blocks: [
    { kind: "heading", text: "Trieste, four days" },
    { kind: "text", text: "One bag each. We walk, we taste things, we do not try to see it all." },
    { kind: "task", text: "Book the hotel Monday", done: true },
    { kind: "task", text: "Tell the neighbors Thursday" },
    { kind: "frame", text: "Coffee is drunk standing up, at the counter." },
  ] },
  { name: "Team", color: "#a6d0ff", blocks: [
    { kind: "heading", text: "Monday meeting" },
    { kind: "task", text: "Review the quote Tuesday" },
    { kind: "task", text: "Call the printer Wednesday", done: true },
    { kind: "task", text: "Send the minutes Friday" },
    { kind: "frame", text: "Decided: two colors, not three." },
  ] },
  { name: "Workshop", color: "#ffd64f", blocks: [
    { kind: "contents", text: "" },
    { kind: "heading", text: "Rebuild the workbench" },
    { kind: "task", text: "Measure the room Monday", done: true },
    { kind: "task", text: "Order the beech Wednesday" },
    { kind: "heading", text: "Once it is dry" },
    { kind: "task", text: "Oil the top Sunday" },
  ] },
  { name: "Recipes", color: "#b4e0a4", blocks: [
    { kind: "heading", text: "Jeanne’s gratin" },
    { kind: "text", text: "She does not give quantities, she shows you with her hand." },
    { kind: "task", text: "Invite Jeanne Friday", done: true },
    { kind: "task", text: "Cream and potatoes Saturday" },
    { kind: "progress", text: "" },
  ] },
];
const bare = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** French school paper: a line every 32 pixels, three paler ones in between and the margin in red. */
const SEYES: CSSProperties = {
  backgroundImage: "linear-gradient(90deg,#f0879a 2px,#0000 0),linear-gradient(#aab7ee 1px,#0000 0),linear-gradient(90deg,#c6cff4 1px,#0000 0),linear-gradient(#e6eafb 1px,#0000 0)",
  backgroundSize: "100% 100%,32px 32px,32px 32px,32px 8px",
  backgroundPosition: "var(--marge) 0,0 0,var(--marge) 0,0 0",
  backgroundRepeat: "no-repeat,repeat,repeat,repeat",
};
/** Sheets under the sheet: their edges stick out, in outline. */
const PILE = "border-2 border-(--ink) shadow-[4px_4px_0_-1px_#fff,4px_4px_0_1px_var(--ink),8px_8px_0_-1px_#fff,8px_8px_0_1px_var(--ink)]";

/** The rings. Each time a block is placed, they open and close. */
const Rings = ({ clack }: { clack: number }) => (
  <div aria-hidden className="pointer-events-none relative z-10 -my-7 flex justify-evenly lg:absolute lg:inset-y-6 lg:start-[46.6%] lg:my-0 lg:w-24 lg:-translate-x-1/2 lg:flex-col lg:items-center">
    <span className="absolute inset-y-0 start-1/2 hidden w-5 -translate-x-1/2 rounded-full border-2 border-(--ink) bg-[#fff] lg:block" />
    {[0, 1, 2, 3].map((i) => (
      <svg key={`${i}-${clack}`} viewBox="0 0 96 64" className="relative w-16 overflow-visible fill-none max-lg:rotate-90 lg:w-24 [stroke-linecap:round]">
        {[12, 84].map((x) => <ellipse key={x} cx={x} cy="50" rx="7" ry="6" className="fill-(--ink)" />)}
        {([["M12 50C10 18 26 8 48 8", "12px 50px", "classeur-left"], ["M84 50C86 18 70 8 48 8", "84px 50px", "classeur-right"]] as const).map(([d, transformOrigin, name]) => (
          <g key={name} style={{ transformOrigin, animationName: clack ? name : "none" }} className="[animation-duration:650ms] [animation-timing-function:cubic-bezier(0.3,0,0.2,1)] motion-reduce:animate-none">
            <path d={d} className="stroke-(--ink)" strokeWidth="12" />
            <path d={d} className="stroke-[#fff]" strokeWidth="7.5" />
            <path d={d} className="stroke-(--ink)" strokeWidth="1.2" strokeDasharray="0 9 22 100" />
          </g>
        ))}
      </svg>
    ))}
  </div>
);

const Tick = ({ on }: { on?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 overflow-visible fill-[#fff] stroke-(--ink) stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M3 3.5L20.5 3l.5 18-17.5-.5z" />
    <path d="M6 12l5 6L23-1" pathLength="1" strokeWidth="3" className={join("fill-none stroke-[#d6304a] transition-[stroke-dashoffset] duration-300 [stroke-dasharray:1] motion-reduce:transition-none", !on && "opacity-0")} strokeDashoffset={on ? 0 : 1} />
  </svg>
);

function Binder() {
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [at, setAt] = useState(0);
  const [pages, setPages] = useState(() => DIVIDERS.map(({ blocks }) => blocks));
  const [line, setLine] = useState("");
  const [kind, setKind] = useState<Kind>("text");
  const [pick, setPick] = useState(0);
  const [clack, setClack] = useState(0);
  const list = useId();
  const blocks = pages[at] ?? [];
  const tasks = blocks.flatMap((block, i) => (block.kind === "task" ? [{ ...block, i, day: DAYS.findIndex((day) => bare(block.text).includes(bare(day))) }] : []));
  const done = tasks.filter((task) => task.done).length;
  const heads = blocks.filter((block) => block.kind === "heading");
  const open = line.startsWith("/");
  const found = open ? KINDS.filter(({ name }) => bare(name).includes(bare(line.slice(1)))) : [];

  const change = (next: (page: Block[]) => Block[]) => setPages((all) => all.map((page, i) => (i === at ? next(page) : page)));
  const tick = (i: number) => change((page) => page.map((block, n) => (n === i ? { ...block, done: !block.done } : block)));
  const write = (text: string) => { setLine(text); setPick(0); };
  const place = (block: Block) => { change((page) => [...page, block]); setClack((n) => n + 1); write(""); };
  const choose = (one = found[pick]) => {
    if (!one) return;
    if (one.alone) place({ kind: one.kind, text: "" });
    setKind(one.alone ? "text" : one.kind);
    write("");
  };
  const enter = () => {
    if (open) choose();
    else if (line.trim()) place({ kind, text: line.trim() });
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length) { event.preventDefault(); setPick((pick + step + found.length) % found.length); }
    if (event.key === "Enter") { event.preventDefault(); enter(); }
    if (event.key === "Escape") write("");
    if (event.key === "Backspace" && !line) setKind("text");
  };
  useTour(host, [
    [1700, () => write("/")],
    [900, () => write("/ch")],
    [900, () => choose()],
    [500, () => write("Buy")],
    [300, () => write("Buy the map")],
    [350, () => write("Buy the map Saturday")],
    [700, () => enter()],
    [1000, () => tick(3)],
    [900, () => write("/pr")],
    [900, () => choose()],
  ], 0.3);

  const drawn = (block: Block, i: number): ReactNode => {
    if (block.kind === "heading") return <h2 className="text-[1.625rem] leading-8 font-semibold tracking-[-0.02em] underline decoration-[#d6304a] decoration-2 underline-offset-[6px]">{block.text}</h2>;
    if (block.kind === "task") return <button type="button" role="checkbox" aria-checked={block.done ?? false} onClick={() => tick(i)} className={join(RING, "relative flex w-full cursor-pointer items-center gap-3 rounded-[4px] text-start leading-8 after:absolute after:-inset-y-1.5 after:inset-x-0")}><Tick on={block.done} /><span className={join("transition-colors duration-200", block.done && "text-(--soft) line-through")}>{block.text}</span></button>;
    if (block.kind === "frame") return <p className="relative -top-2 my-8 w-fit rounded-[14px_5px_16px_6px] border-2 border-(--ink) bg-[#fff] px-4 leading-[60px] max-sm:py-2 max-sm:leading-8">{block.text}</p>;
    if (block.kind === "progress") return (
      <div className="py-8 leading-8">
        <p>{done} {done > 1 ? "boxes checked" : "checked"} out of {tasks.length}, one square inked for each.</p>
        <p aria-hidden className="relative -top-2 ms-[-12px] flex h-8">{tasks.map((task, n) => <span key={task.i} className="size-8 border-2 border-e-0 border-(--ink) bg-[#fff] transition-[background-size] duration-300 last:border-e-2 motion-reduce:transition-none [background-image:repeating-linear-gradient(-45deg,var(--ink)_0_2px,#0000_2px_5px)] bg-no-repeat" style={{ backgroundSize: n < done ? "100% 100%" : "100% 0%" }} />)}</p>
      </div>
    );
    if (block.kind === "contents") return <ol className="pb-8 leading-8">{heads.map((head, n) => <li key={n} className="flex gap-3"><span>{head.text}</span><span aria-hidden className="mb-2.5 flex-1 border-b-2 border-dotted border-(--soft)" /><span className="tabular-nums">{n + 1}</span></li>)}</ol>;
    return <p className="leading-8">{block.text}</p>;
  };

  return (
    <div ref={host} data-part="demo" id="demo" className="relative rounded-[22px] border-[2.5px] border-(--ink) p-3 pb-6 transition-colors duration-500 motion-reduce:transition-none sm:p-4 lg:pe-17" style={{ background: DIVIDERS[at]?.color }}>
      <style href="classeur" precedence="low">{"@keyframes classeur-left{35%,55%{transform:rotate(-30deg)}}@keyframes classeur-right{35%,55%{transform:rotate(30deg)}}"}</style>
      <div className="relative grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-7">
        <div className={join("relative flex flex-col bg-[#fff]", PILE)}>
          <div className="flex-1 p-6 pb-12 sm:p-9 lg:pe-16">
            <h1 className="text-[clamp(3.1rem,6.3vw,5.5rem)] leading-[0.9] font-(--title-weight) tracking-[-0.055em]">No more loose sheets</h1>
            <Lead className="mt-6">A team’s notes, tasks and projects in a single binder. Type a slash, put down whatever you need.</Lead>
            <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Open a binder</Go><Go kind="bare" href="#modeles">Take one that’s already full</Go></p>
          </div>
          <div className="grid border-t-2 border-(--ink) sm:grid-cols-[0.8fr_1fr] max-lg:pb-8">
            <p className="flex items-center gap-4 p-5 leading-snug max-sm:border-b-2 max-sm:border-(--ink) sm:border-e-2 sm:border-(--ink) sm:ps-9"><b className="text-[3.5rem] leading-none font-(--title-weight) tracking-[-0.05em] tabular-nums">{tasks.length - done}</b><span>{tasks.length - done > 1 ? "boxes left to check" : "left to check"}<br /><span className="text-(--soft)">{done} down</span></span></p>
            <ol aria-label="The week" className="grid grid-cols-7 gap-1.5 p-5 lg:pe-14">
              {DAYS.map((day, d) => {
                const own = tasks.filter((task) => task.day === d);
                return (
                  <li key={day} className="flex flex-col items-center gap-1.5">
                    <span aria-hidden className={own.length ? "font-semibold" : "text-(--soft)"}>{day[0]?.toUpperCase()}</span>
                    <span className="flex h-14 w-full flex-col-reverse gap-0.5 rounded-[5px] border-2 border-(--ink) p-0.5">
                      <span className="sr-only">{`${day}: ${own.map((task) => task.text).join(", ") || "nothing"}`}</span>
                      {own.map((task) => <span key={task.i} aria-hidden className="h-4 rounded-[2px] border-2 border-(--ink) transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:-translate-y-6 starting:opacity-0" style={{ background: task.done ? "var(--ink)" : DIVIDERS[at]?.color }} />)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <Rings clack={clack} />
        <div className="relative flex flex-col-reverse lg:block">
          <div role="group" aria-label="Dividers" className="relative z-20 flex gap-1.5 px-3 max-[24rem]:gap-1 max-[24rem]:px-1 lg:absolute lg:start-full lg:top-6 lg:flex-col lg:px-0">
            {DIVIDERS.map(({ name, color }, i) => (
              <button key={name} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setClack((n) => n + 1); write(""); }} style={{ background: i === at ? "#fff" : color }} className={join(RING, "flex min-h-11 min-w-0 flex-1 cursor-pointer border-2 border-(--ink) px-1 text-[1rem] max-[24rem]:flex-auto max-[24rem]:px-0.5 max-[24rem]:text-[0.875rem] transition-[width,background-color] duration-200 items-center justify-center max-lg:-mt-0.5 max-lg:rounded-b-[10px] lg:-ms-0.5 lg:w-11 lg:flex-none lg:rounded-e-[10px] lg:py-5 lg:[writing-mode:vertical-rl]", i === at ? "font-semibold max-lg:border-t-[#fff] lg:border-s-[#fff] lg:w-13" : "lg:hover:w-12")}>{name}</button>
            ))}
          </div>
          <div className={join("min-h-[34rem] bg-[#fff] pt-18 pb-12 lg:h-full lg:min-h-[38rem] text-[1.1875rem] [--marge:2.5rem] sm:[--marge:4.5rem]", PILE)} style={SEYES}>
            <div className="relative ps-[calc(var(--marge)+12px)] pe-5">
              <ul key={at} className="transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">{blocks.map((block, i) => <li key={i} className="transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{drawn(block, i)}</li>)}</ul>
              <div className="relative flex h-8 items-center gap-3 has-[input:focus-visible]:shadow-[0_2px_0_var(--ink)]">
                <button type="button" aria-label="Add a block" onClick={() => { if (!open) enter(); write("/"); field.current?.focus(); }} className={join(RING, "absolute -start-[3.25rem] flex size-11 max-sm:-start-12 cursor-pointer items-center justify-center rounded-full")}><span className="flex size-7 items-center justify-center rounded-full border-2 border-(--ink) bg-[#fff]"><Glyph name="plus" /></span></button>
                {kind === "task" && !open && <Tick />}
                <input ref={field} value={line} onChange={(e) => write(e.currentTarget.value)} onKeyDown={press} role="combobox" aria-expanded={open && found.length > 0} aria-controls={list} aria-activedescendant={open && found[pick] ? `${list}-${found[pick].kind}` : undefined} aria-label="Write on the page" autoComplete="off" placeholder={kind === "text" ? "Write, or type / for a block" : `${KINDS.find((one) => one.kind === kind)?.name}: write, then Enter`} className={join("h-11 min-w-0 flex-1 bg-transparent leading-11 outline-none placeholder:[overflow:clip_visible] placeholder:text-(--soft)", kind === "heading" && "text-[1.625rem] font-semibold")} />
              </div>
              <ul id={list} role="listbox" aria-label="Blocks" className={join("absolute top-full z-30 mt-2 w-[min(21rem,calc(100%-4.5rem))] rounded-[12px] border-2 border-(--ink) bg-[#fff] p-1.5 shadow-[5px_5px_0_var(--ink)]", !(open && found.length) && "hidden")}>
                {found.map((one, i) => (
                  <li key={one.kind} id={`${list}-${one.kind}`} role="option" aria-selected={i === pick} onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setPick(i)} onClick={() => { choose(one); field.current?.focus(); }} style={{ background: i === pick ? DIVIDERS[at]?.color : undefined }} className="cursor-pointer rounded-[8px] px-3 py-1.5 leading-tight"><b className="font-semibold">{one.name}</b><br /><span className="text-[1rem]">{one.hint}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SPINES = [
  { name: "Wedding", color: "#ffb1c4", wide: 96, text: "Guests, caterer, seating chart. Aunt Odile is already in the “keep an eye on” column." },
  { name: "Thesis", color: "#fff", wide: 116, text: "One card per reading, a self-updating table of contents and a page for the days when nothing got written." },
  { name: "Moving", color: "#ffd64f", wide: 86, text: "One page per room, one number per box. The screwdriver stays out, it says so in red." },
  { name: "Condo board", color: "#a6d0ff", wide: 106, text: "Votes, quotes, keys. And the elevator, which has a divider all to itself." },
  { name: "Vegetable patch", color: "#b4e0a4", wide: 78, text: "Sowing and harvests. The slugs have their own page." },
  { name: "Hiring", color: "#ffb37d", wide: 100, text: "Applications, questions, answers. Nobody waits more than three days for news." },
  { name: "Chess club", color: "#fff", wide: 88, text: "The rounds, the clocks and who brings the cake." },
] as const;
/** The shelf: the binders seen from the spine, with their label and their finger hole. You pull one out. */
function Shelf() {
  const [at, setAt] = useState(2);
  return (
    <Part name="extra" id="modeles" className="overflow-hidden" inner="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.9fr]">
      <div className="self-end lg:pb-6">
        <Title>Pull one out, it is already started</Title>
        <p aria-live="polite" className="mt-6 min-h-28 max-w-[26em] text-[1.25rem] leading-snug"><b className="font-semibold">{SPINES[at]?.name}.</b> {SPINES[at]?.text}</p>
      </div>
      {/* On a phone, the shelf scrolls. Elsewhere, everything is in `em`: it shrinks so that it fits whole. */}
      <div className="@container -mx-5 overflow-x-auto px-5 pt-10 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div className="flex w-max min-w-full items-end border-b-[10px] border-(--ink) pe-[4em] sm:text-[min(1rem,2.15cqw)]">
          {SPINES.map(({ name, color, wide }, i) => (
            <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} style={{ width: `${wide / 16}em`, height: `${(372 - ((i * 29) % 46)) / 16}em`, background: color }} className={join(RING, "relative -me-[2.5px] flex shrink-0 origin-bottom-left cursor-pointer flex-col items-center justify-between rounded-[7px_7px_3px_3px] border-[2.5px] border-(--ink) px-[0.75em] pt-[1.25em] pb-[1.5em] transition-[translate] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === at ? "-translate-y-[2.25em]" : "hover:-translate-y-2", i === SPINES.length - 1 && "translate-x-[2.25em] rotate-[6deg]")}>
              <span className="flex w-full max-w-[3.1em] flex-1 items-center justify-center border-2 border-(--ink) bg-[#fff] text-[1.375em] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap [text-orientation:sideways] [writing-mode:vertical-rl]"><span className="rotate-180">{name}</span></span>
              <span aria-hidden className="mt-[1.5em] size-[2.75em] rounded-full border-[2.5px] border-(--ink) bg-(--ink) shadow-[inset_0_0_0_5px_#fff,inset_0_0_0_7px_var(--ink)]" />
            </button>
          ))}
        </div>
      </div>
    </Part>
  );
}

const Sketch = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 160 120" aria-hidden className="h-32 fill-[#fff] stroke-(--ink) stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function ClasseurPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--ink) stroke-2"><path d="M5 2.5h14v19H5zM9.5 2.5v19" /><path d="M2 7h6M2 12h6M2 17h6" strokeLinecap="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* On a phone, the tabs go behind “Menu.” */}
      <div className="contents max-md:[&_nav>a:nth-child(n+2)]:hidden"><NavTabs name="Classeur" mark={mark} links={[["The page", "#demo"], ["Templates", "#modeles"], ["Filing", "#fonctions"], ["Pricing", "#tarifs"]]} act={["Open", "#debut"]} /></div>
      <main>
        <section data-part="hero" className="px-3 pt-6 pb-(--air) sm:px-8 lg:px-12"><div className="mx-auto max-w-(--wide)"><Binder /></div></section>
        <Shelf />
        <ProofLedger
          tone="tint"
          title="What other people keep in theirs"
          heads={["Who", "In the binder", "What disappeared"]}
          rows={[
            ["Montreval Brass Band", "Sheet music, costumes, concert dates", "Four group chats"],
            ["Loizeau & Daughter", "One page per case, one checkbox per missing document", "The whiteboard in the hallway"],
            ["Pipistrelle Daycare", "Menus, allergies, opening shifts", "The papers stuck to the fridge"],
            ["Grand Replat Hut", "Bookings, deliveries, morning weather", "The notebook with the soup stains"],
          ]}
          note="Sample customers: none of them exists, nor do their binders."
        />
        <Columns
          title="Three desk habits, minus the desk"
          items={[
            { title: "Slip a page inside a page", text: "A project holds its meetings, a meeting holds its decisions. Open it, close it, nothing sticks out.", figure: <Sketch><path d="M18 14h70l20 20v72H18z" /><path d="M88 14v20h20" /><path d="M46 44h58l16 16v52H46z" fill="#a6d0ff" /><path d="M104 44v16h16" fill="#fff" /><path d="M60 74h42M60 86h42M60 98h24" /></Sketch> },
            { title: "Clip without copying", text: "A table quoted elsewhere is still the same table. Fix it once, every page is up to date.", figure: <Sketch><path d="M30 8h100v104H30z" /><path d="M46 60h68M46 76h68M46 92h40" /><path d="M66 44V20a11 11 0 0122 0v34a7 7 0 01-14 0V24" className="fill-none stroke-(--ink)" strokeWidth="8" /><path d="M66 44V20a11 11 0 0122 0v34a7 7 0 01-14 0V24" className="fill-none stroke-[#ffd64f]" strokeWidth="3.5" /></Sketch> },
            { title: "Fish it out of the trash", text: "Every version of a page is kept for at least thirty days. A Friday tantrum can be undone on Monday.", figure: <Sketch><path d="M58 36l14-20 20 6 10-10 14 22z" fill="#ffb1c4" /><path d="M72 16l8 20M92 22l4 14" /><path d="M38 36h86l-10 74H48z" /><path d="M34 36h94M56 48l6 50M74 48l2 50M106 48l-6 50M88 48l-2 50M46 66h70M50 86h62" /></Sketch> },
          ]}
        />
        <PlanTable
          title="From a single sheet to the whole cabinet"
          heads={[{ name: "Sheet", price: "€0" }, { name: "Classeur", price: "€7" }, { name: "Cabinet", price: "€12" }]}
          rows={[
            { label: "Per person per month", cells: ["Forever", "No commitment", "No commitment"] },
            { label: "Pages", cells: ["Unlimited", "Unlimited", "Unlimited"] },
            { label: "Writing together", cells: ["Up to three", "The whole team", "The whole company"] },
            { label: "Trash", cells: ["30 days", "90 days", "One year"] },
            { label: "Pages restricted to a few people", cells: [false, true, true] },
            { label: "Company single sign-on", cells: [false, false, true] },
          ]}
          act="Open a binder"
        />
        <FaqStack
          title="In the margin"
          items={[
            ["Do I have to remember the slash?", "No. The plus button, in the margin, opens the same menu. The slash is there for people whose hands never leave the keyboard."],
            ["What if I want to leave with my pages?", "Everything exports in one go, Markdown for the text and CSV for the tables. The images come along."],
            ["Who sees what?", "A new page is yours alone. You share it with one person, with a divider or with the whole company."],
            ["What about on the train?", "The binder keeps your recent pages on your device. What you write in a tunnel arrives at the exit."],
          ]}
        />
        <EndField title="Yours has no name yet" lead="Write it on the spine. You can pick the color later." label="Binder name" hint="Trip, thesis, condo board…" act="Open it" done={(name) => `“${name}” is open to the first page. Nothing has left this site: this is a demo.`} />
      </main>
      <FootLine name="Classeur" mark={mark} links={[["The page", "#demo"], ["Templates", "#modeles"], ["Pricing", "#tarifs"]]} note="Demo page. Classeur, its customers and its prices are imaginary. The page at the top really works: what you write there stays in your browser and disappears when you leave." />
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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

/** A narrow column in the middle: the page tightens before the end. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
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
