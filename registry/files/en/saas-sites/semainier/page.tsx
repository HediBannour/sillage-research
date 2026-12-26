"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#fff0f4",
  card: "#ffffff",
  ink: "#4a0f2b",
  soft: "#86415f",
  line: "#f3c3d4",
  tint: "#d11f6a",
  onTint: "#ffffff",
  display: "'Gabarito Variable', 'Trebuchet MS', sans-serif",
  text: "'Gabarito Variable', 'Trebuchet MS', sans-serif",
  round: 24,
  press: 999,
  weight: 700,
  track: -0.035,
  lead: 1,
  size: 4.25,
};
const LINKS: readonly Way[] = [["The dresser", "#demo"], ["The drawers", "#fonctions"], ["The word", "#mot"], ["Pricing", "#tarifs"]];

const DAYS = [
  ["Monday", "#ffa3c2"],
  ["Tuesday", "#ffb48c"],
  ["Wednesday", "#ffd467"],
  ["Thursday", "#bfe28c"],
  ["Friday", "#93dacb"],
  ["Saturday", "#a6c9ff"],
  ["Sunday", "#cdb6ff"],
] as const;
/** What a day holds, in hours. The rest is coffee. */
const ROOM = 6;
interface Linen {
  id: string;
  hours: number;
  /** The starting drawer; -1, on the pile. */
  from: number;
}
const LINENS: readonly Linen[] = ([
  ["Workshop", 3, -1], ["Roof quote", 2, -1], ["Accounts", 2, -1], ["Piano", 1.5, -1], ["Swim", 1.5, -1], ["Gramps", 1, -1], ["Book", 1, -1],
  ["Meeting", 2, 0], ["Hiring", 3, 1], ["The kids", 4, 2], ["Client in Nantes", 5, 3], ["Team", 1.5, 4], ["Market", 1.5, 5], ["Do nothing", 4.5, 6],
] as const).map(([id, hours, from]) => ({ id, hours, from }));
const spell = (hours: number) => (hours < 1 ? `${hours * 60}\u00a0min` : `${hours}\u00a0h`);
/** One fabric per task: stripes, dots, checks, plain cloth. */
const CLOTHS = [
  "repeating-linear-gradient(90deg,#ffd9e6 0 5px,#fff 5px 13px)",
  "radial-gradient(#ffc9a8 2.2px,transparent 2.6px) 0 0/11px 11px,#fff",
  "repeating-linear-gradient(90deg,rgb(255 212 103/.45) 0 7px,transparent 7px 14px),repeating-linear-gradient(0deg,rgb(255 212 103/.45) 0 7px,transparent 7px 14px),#fff",
  "#fff",
  "repeating-linear-gradient(135deg,#d5ecff 0 4px,#fff 4px 11px)",
  "radial-gradient(#cdb6ff 1.8px,transparent 2.2px) 0 0/9px 9px,#fff",
];

const PETALS = [0, 72, 144, 216, 288];
/** A flower opens for each well-filled day. It closes again when the drawer overflows. */
function Bouquet({ open, className }: { open: readonly boolean[]; className?: string }) {
  return (
    <svg viewBox="0 0 200 170" aria-hidden className={join("overflow-visible", className)}>
      {DAYS.map(([day, tone], i) => {
        const [x, y] = [100 + (i - 3) * 25, 40 - Math.abs(3 - i) * -9 - (i % 2) * 22];
        return (
          <g key={day}>
            <path d={`M100 132C${100 + (x - 100) * 0.3} 96 ${x} 92 ${x} ${y}`} className="fill-none stroke-[#5f9e4a] stroke-[3.5] [stroke-linecap:round]" />
            <g style={{ transformOrigin: `${x}px ${y}px` }} className={join("transition-[scale,rotate] duration-700 ease-[cubic-bezier(0.2,1.5,0.4,1)] motion-reduce:transition-none", open[i] ? "scale-100" : "scale-[0.28] rotate-90")}>
              {PETALS.map((turn) => <ellipse key={turn} cx={x} cy={y - 10} rx="7.5" ry="10.5" fill={tone} stroke="#4a0f2b" strokeOpacity="0.25" transform={`rotate(${turn} ${x} ${y})`} />)}
              <circle cx={x} cy={y} r="5.5" fill="#4a0f2b" />
            </g>
          </g>
        );
      })}
      <path d="M72 122h56c-6 12-4 20 2 30 4 8-2 18-12 18H82c-10 0-16-10-12-18 6-10 8-18 2-30z" fill="#fff" stroke="#f3c3d4" strokeWidth="2" />
      <path d="M69 150c10-6 18 6 31 0s20 6 31 0" className="fill-none stroke-(--tint) stroke-[3]" />
    </svg>
  );
}

function Commode() {
  const stage = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  const before = useRef<Map<string, DOMRect> | null>(null);
  const grip = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const typed = useRef("");
  const [place, setPlace] = useState<Record<string, number>>(() => Object.fromEntries(LINENS.map(({ id, from }) => [id, from])));
  const [held, setHeld] = useState<string | null>(null);
  const [pull, setPull] = useState<{ id: string; x: number; y: number } | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [said, setSaid] = useState("");

  const loads = (map: Record<string, number>) => DAYS.map((_, day) => LINENS.reduce((sum, { id, hours }) => sum + (map[id] === day ? hours : 0), 0));
  const load = loads(place);
  const pile = LINENS.filter(({ id }) => place[id] === -1);
  const linens = () => [...(stage.current?.querySelectorAll<HTMLElement>("[data-linen]") ?? [])];
  // A piece of laundry that changes drawers starts from where it was: measure before, animate after.
  const settle = (next: Record<string, number>) => {
    before.current = new Map(linens().map((el) => [el.dataset.linen ?? "", el.getBoundingClientRect()]));
    setPlace(next);
  };
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    // The laundry changes drawers, hence elements: for keyboard users, focus goes back to it.
    if (typed.current) linens().find((el) => el.dataset.linen === typed.current)?.focus({ preventScroll: true });
    typed.current = "";
    if (!old || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    linens().forEach((el) => {
      const from = old.get(el.dataset.linen ?? "");
      const to = el.getBoundingClientRect();
      if (from && Math.hypot(from.x - to.x, from.y - to.y) > 1) el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) rotate(3deg)`, zIndex: 40 }, { transform: "none", zIndex: 40 }], { duration: 520, easing: "cubic-bezier(0.25, 1.15, 0.35, 1)" });
    });
  }, [place]);

  const put = (id: string, day: number) => {
    const next = { ...place, [id]: day };
    const total = loads(next)[day] ?? 0;
    settle(next);
    setHeld(null);
    setSaid(day < 0 ? `Back on the pile: ${id}.` : total > ROOM ? `${DAYS[day]?.[0]} overflows by ${spell(total - ROOM)}.` : `${id}, ${DAYS[day]?.[0]}. ${total === ROOM ? "Not a minute" : spell(ROOM - total)} left in there.`);
  };
  // The biggest first, always into the lightest day. Sunday is not offered.
  const tidy = () => {
    let next = place;
    for (const { id } of [...pile].sort((a, b) => b.hours - a.hours)) {
      const now = loads(next);
      const best = [0, 1, 2, 3, 4, 5].reduce((a, b) => ((now[b] ?? 0) < (now[a] ?? 0) ? b : a));
      next = { ...next, [id]: best };
    }
    const full = loads(next);
    const most = full.indexOf(Math.max(...full.slice(0, 6)));
    settle(next);
    setHeld(null);
    setSaid(`All put away. The fullest: ${DAYS[most]?.[0]}, ${spell(full[most] ?? 0)}. Sunday has not moved.`);
  };
  const reset = () => {
    settle(Object.fromEntries(LINENS.map(({ id, from }) => [id, from])));
    setSaid("Everything is back out.");
  };
  useTour(stage, [[1500, () => put("Roof quote", 0)], [900, () => put("Accounts", 4)], [1000, () => put("Workshop", 3)], [2200, () => put("Workshop", 5)], [1200, () => put("Gramps", 6)]], 0.45);

  const down = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { id, x: event.clientX, y: event.clientY, moved: false };
  };
  const move = (event: PointerEvent) => {
    const from = grip.current;
    if (!from?.id) return;
    const [x, y] = [event.clientX - from.x, event.clientY - from.y];
    if (!from.moved && Math.hypot(x, y) < 6) return;
    from.moved = true;
    setPull({ id: from.id, x, y });
    const under = slots.current.findIndex((el) => {
      const box = el?.getBoundingClientRect();
      return !!box && event.clientX > box.left - 24 && event.clientX < box.right + 24 && event.clientY > box.top && event.clientY < box.bottom;
    });
    setOver(under < 0 ? null : under);
  };
  const up = () => {
    const from = grip.current;
    // Once put away elsewhere, the laundry is a new element: the click that was meant to close the hand never comes.
    if (from?.moved && over !== null && over !== place[from.id]) {
      put(from.id, over);
      grip.current = null;
    } else if (from) from.id = "";
    setPull(null);
    setOver(null);
  };
  const choose = (id: string) => {
    // The click that ends a drag is not a choice.
    const dragged = grip.current?.moved;
    grip.current = null;
    if (!dragged) setHeld(held === id ? null : id);
  };
  const keys = (event: KeyboardEvent, id: string) => {
    // The key, not the character: on a French keyboard, “1” is typed “&”.
    const day = event.key === "Backspace" ? "0" : /^(?:Digit|Numpad)([1-7])$/.exec(event.code)?.[1];
    if (!day || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    typed.current = id;
    put(id, Number(day) - 1);
  };

  const linen = ({ id, hours }: Linen) => {
    const dragged = pull?.id === id;
    return (
      <button
        key={id}
        type="button"
        data-linen={id}
        aria-pressed={held === id}
        aria-label={`${id}, ${spell(hours)}. Press 1 to 7 to pick the day.`}
        onPointerDown={(e) => down(e, id)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => choose(id)}
        onKeyDown={(e) => keys(e, id)}
        style={{ width: `calc(var(--h) * ${hours})`, background: CLOTHS[id.length % CLOTHS.length], translate: dragged ? `${pull.x}px ${pull.y}px` : undefined }}
        className={join(RING, "relative flex h-12 shrink-0 cursor-grab touch-none flex-col items-start overflow-hidden rounded-[11px] border-2 px-1.5 pt-0.5 text-start leading-[1.05] select-none max-sm:px-0.5 focus-visible:z-20", dragged ? "z-50 scale-105 -rotate-2 cursor-grabbing border-(--ink) shadow-[0_18px_24px_-12px_rgb(74_15_43/0.55)]" : held === id ? "z-20 -translate-y-1 border-(--ink) shadow-[0_10px_16px_-8px_rgb(74_15_43/0.5)]" : "border-[#4a0f2b]/20 hover:border-(--ink)")}
      >
        <span className="block w-fit max-w-full truncate rounded-[5px] bg-[#fff]/85 px-0.5 text-[0.9375rem] leading-[1.25] font-semibold text-[#4a0f2b] max-sm:px-0 max-sm:text-[0.75rem]">{id}</span>
        <span className="block w-fit rounded-[5px] bg-[#fff]/85 px-0.5 text-[0.8125rem] whitespace-nowrap text-[#4a0f2b] max-sm:text-[0.75rem]">{spell(hours)}</span>
      </button>
    );
  };

  return (
    <div ref={stage} id="demo" data-part="demo" className="@container scroll-mt-24">
      {/* An hour of laundry, in width. On the right, the dresser leaves room for whatever overflows. */}
      <div className="grid items-center gap-x-16 gap-y-10 [--h:min(4.75rem,14.4cqw)] lg:grid-cols-[1fr_auto] lg:[--h:min(4.75rem,6.2cqw)]">
        <div>
          <h1 className="text-[clamp(3.25rem,14.6vw,6rem)] leading-[0.88] font-[800] tracking-[-0.05em] lg:text-[min(7.3vw,6.7rem)]">A week <br />has seven drawers</h1>
          <p className="mt-6 max-w-[25em] text-[1.25rem] leading-snug">Fold a task, slide it into its day. When a drawer no longer shuts, you find out on Monday morning. Not on Thursday night.</p>
          <div className="mt-8 min-h-[9.6rem] border-t-2 border-(--ink) pt-4">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-[1.0625rem]"><b className="font-semibold">{pile.length ? `${spell(pile.reduce((sum, { hours }) => sum + hours, 0))} to put away` : "The pile is empty"}</b><span className="text-(--soft)">{held ? `${held}: into which drawer?` : "Drag, or tap then choose"}</span></p>
            <div className="mt-3 flex flex-wrap gap-1.5">{pile.map(linen)}</div>
          </div>
          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {pile.length ? <Act onClick={tidy}>Tidy up for me</Act> : <Go href="#debut">Open my dresser</Go>}
            <Act kind="bare" onClick={reset} className="decoration-(--soft)/50!">Take it all out again</Act>
          </p>
          <p aria-live="polite" className="mt-3 min-h-6 text-[1.0625rem] font-semibold">{said}</p>
        </div>
        <div className="relative mt-22 w-[calc(var(--h)*6+1.75rem)] sm:mt-16 max-lg:mx-auto lg:me-[10cqw] lg:mt-24">
          <Bouquet open={load.map((hours) => hours > 0 && hours <= ROOM)} className="absolute right-6 bottom-[calc(100%-0.4rem)] w-40" />
          <div className="relative rounded-t-[22px] rounded-b-[14px] bg-(--tint) p-3.5 pt-5 shadow-[0_40px_60px_-34px_rgb(209_31_106/0.75),inset_0_3px_0_rgb(255_255_255/0.35)]">
            {DAYS.map(([day, tone], i) => {
              const hours = load[i] ?? 0;
              const spills = hours > ROOM;
              const shut = hours === 0 && over !== i;
              return (
                <div key={day} ref={(el) => { slots.current[i] = el; }} className={join("relative mb-1.5 h-[5.4rem] rounded-[12px] bg-[#7d0f3e] shadow-[inset_0_10px_14px_-6px_rgb(40_0_20/0.7)] transition-shadow last:mb-0", over === i && "outline-3 outline-[#fff]")}>
                  <div className="absolute inset-x-0 top-1 flex">{LINENS.filter(({ id }) => place[id] === i).map(linen)}</div>
                  <button
                    type="button"
                    onClick={() => (held ? put(held, i) : setSaid("Pick up a task first, then choose its drawer."))}
                    aria-label={`${day}, ${spell(hours)} out of ${ROOM}. ${held ? `Put ${held} in here` : ""}`}
                    style={{ background: `linear-gradient(rgb(255 255 255 / 0.28), transparent 45%), ${tone}` }}
                    className={join(RING, "absolute inset-x-0 bottom-0 z-10 flex cursor-pointer items-center justify-between gap-3 rounded-[12px] px-4 text-[1.125rem] text-[#4a0f2b] shadow-[0_-3px_8px_rgb(40_0_20/0.3),inset_0_-4px_0_rgb(74_15_43/0.13)] transition-[height,rotate] duration-300 focus-visible:z-20 motion-reduce:transition-none", shut ? "h-full" : "h-11", spills && "rotate-[-1.6deg]")}
                  >
                    <b className="w-24 text-start font-[700]">{day}</b>
                    <span aria-hidden className="h-2.5 w-14 rounded-full bg-[#fff2c9] shadow-[0_3px_0_rgb(74_15_43/0.35)]" />
                    <span className={join("w-24 text-end text-[1rem] tabular-nums", spills && "w-auto rounded-full bg-[#4a0f2b] px-3 py-0.5 text-[0.9375rem] font-semibold whitespace-nowrap text-[#fff]")}>{spills ? `Over by ${spell(hours - ROOM)}` : hours ? `${spell(hours)}` : "Empty"}</span>
                  </button>
                </div>
              );
            })}
          </div>
          <svg viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 top-full h-8 w-full fill-[#a01351]"><path d="M26 0h44L56 34H42zM330 0h44l-16 34h-14z" /></svg>
        </div>
      </div>
    </div>
  );
}

// --- The word ---------------------------------------------------------------
type Pose = readonly [x: number, y: number, w: number, h: number, turn: number, round: number, hollow: boolean];
interface Sense {
  name: string;
  text: string;
  pose: (i: number) => Pose;
}
/** Seven shapes, always the same ones, arranged differently for each meaning of the word. In percent of the frame. */
const SENSES: readonly Sense[] = [
  { name: "The chest", text: "A tall, narrow chest. Seven drawers, one per day, for the week’s linen.", pose: (i) => [50, 15 + i * 11.7, 52, 10.4, 0, 10, false] },
  { name: "The bracelets", text: "Seven thin bangles worn together. You hear them coming before the person.", pose: (i) => [32 + i * 6, 44 + i * 2.4, 34, 50, -14, 200, true] },
  { name: "The razors", text: "A case of seven blades, one for each morning. Each had six days to rest.", pose: (i) => [50, 56, 74, 5.6, (i - 3) * 13, 12, false] },
  { name: "The desk planner", text: "The big pad lying on the desk, one column per day. And always a cup on top of it.", pose: (i) => [14.5 + i * 11.8, 50, 10.8, 66, 0, 6, false] },
  { name: "The actor", text: "At the Comédie-Française, the company member who watches over the house for a week. Then it is somebody else’s turn.", pose: (i) => (i === 0 ? [50, 50, 34, 45, 0, 200, false] : [50 + Math.cos(i * 1.047) * 34, 50 + Math.sin(i * 1.047) * 38, 10.5, 14, 0, 200, false]) },
];
function Word() {
  const [at, setAt] = useState(0);
  const sense = SENSES[at] ?? SENSES[0];
  return (
    <section id="mot" data-part="extra" className="scroll-mt-8 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-(--wide) items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div aria-hidden className="relative aspect-[4/3] w-full overflow-hidden rounded-(--round) bg-(--paper)">
          {DAYS.map(([day, tone], i) => {
            const [x, y, w, h, turn, round, hollow] = sense?.pose(i) ?? [50, 50, 10, 10, 0, 0, false];
            return <span key={day} style={{ left: `${x - w / 2}%`, top: `${y - h / 2}%`, width: `${w}%`, height: `${h}%`, rotate: `${turn}deg`, borderRadius: round, borderColor: tone, background: hollow ? "transparent" : tone, transitionDelay: `${i * 35}ms` }} className="absolute border-[clamp(6px,1.1vw,13px)] transition-all duration-700 ease-[cubic-bezier(0.3,1.2,0.35,1)] motion-reduce:transition-none" />;
          })}
        </div>
        <div>
          <Title>One word, always seven times</Title>
          <Lead className="mt-5">In French, a semainier is anything that counts by the week. We did not have to look long for the name.</Lead>
          <ul className="mt-8 border-t border-(--line)">
            {SENSES.map(({ name, text }, i) => (
              <li key={name} className="border-b border-(--line)">
                <button type="button" aria-expanded={i === at} onClick={() => setAt(i)} className={join(RING, "flex min-h-13 w-full cursor-pointer items-center rounded-[8px] text-start text-[1.25rem] font-semibold", i !== at && "text-(--soft) hover:text-(--ink)")}>{name}</button>
                {i === at && <p className="max-w-[34em] pb-4 text-[1.0625rem] leading-relaxed text-(--soft)">{text}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** A row of laundry for the drawer boxes: widths in hours, limit at six. */
const Shelf = ({ row, late }: { row: readonly (readonly [string, number])[]; late?: boolean }) => (
  <div aria-hidden className="relative h-20 rounded-[14px] bg-[#7d0f3e]">
    <div className="absolute top-2 left-0 flex w-full">
      {row.map(([name, hours], i) => <span key={name} style={{ width: `${(hours / 7.2) * 100}%`, background: CLOTHS[i] }} className={join("flex h-14 shrink-0 items-center overflow-hidden rounded-[11px] border-2 px-2 text-[0.9375rem] max-sm:px-1 font-semibold text-[#4a0f2b]", late && i === row.length - 1 ? "border-dashed border-(--ink)" : "border-[#4a0f2b]/20")}><span className="rounded-[4px] bg-[#fff]/85 px-1 whitespace-nowrap">{name}</span></span>)}
    </div>
    <span className="absolute inset-x-0 bottom-0 h-7 rounded-[12px] bg-[#ffa3c2] shadow-[inset_0_-4px_0_rgb(74_15_43/0.13)]" />
  </div>
);

export function SemainierPage() {
  const sign = (
    <svg viewBox="0 0 28 28" aria-hidden className="size-7">
      {DAYS.map(([day, tone], i) => <rect key={day} x="4" y={2 + i * 3.45} width="20" height="2.7" rx="1" fill={i % 2 ? tone : "var(--tint)"} />)}
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavPill name="Semainier" mark={sign} links={LINKS} act={["Open", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-10 pb-24 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)"><Commode /></div>
        </section>
        <Bento
          title="What is in the drawers"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Overload shows ahead of time", text: "An hour always takes up the same room. If the laundry sticks out, it is not a matter of organization. There is too much of it.", figure: <Shelf late row={[["Quote", 2], ["Call", 1.5], ["Accounts", 2.5], ["Mail", 1.2]]} /> },
            { title: "Sunday has a lock", text: "You choose the drawer nothing gets into. Not even when a coworker pushes.", figure: <svg viewBox="0 0 200 80" aria-hidden className="w-full"><rect width="200" height="80" rx="14" fill="#cdb6ff" /><rect x="74" y="14" width="52" height="52" rx="26" fill="#fff2c9" /><path d="M100 30a7 7 0 014 12.8l3 13H93l3-13A7 7 0 01100 30z" fill="#4a0f2b" /></svg> },
            { title: "What comes back folds itself", text: "Tuesday’s swim is put away every Tuesday. All you have to do is swim.", figure: <div aria-hidden className="flex gap-1.5">{[0, 1, 2, 3].map((n) => <span key={n} style={{ background: CLOTHS[4] }} className="h-16 flex-1 rounded-[11px] border-2 border-[#4a0f2b]/20" />)}</div> },
            { title: "Your appointments are already folded", text: "Semainier reads your calendar and first puts away what cannot move. All you see is the room that is left.", figure: <Shelf row={[["PT", 1.4], ["Notary", 2.4]]} /> },
          ]}
        />
        <Word />
        {/* On the pink, the kit's secondary text lacks contrast: it takes the color of the text. */}
        <div className="contents [&_p]:text-(--ink)"><ProofNames tone="tint" say="Their weeks shut properly" names={["Lutins Daycare", "Zéphirin Circus", "Studio Pampille", "Ferran Garage", "The Quintards, all five"]} note="Sample customers: they do not exist, and neither do their Tuesdays." /></div>
        <FaqStack
          title="At the bottom of the drawer"
          items={[
            ["Why six hours a day?", "Because an eight-hour day does not have eight in it. You can change the number. Give it a month first."],
            ["What if everything overflows?", "Semainier does not push back the walls. It shows you what sticks out and asks you what to take away. That is the only hard question."],
            ["Can I add a task without a day?", "Yes, it stays on the pile. After three weeks, Semainier asks whether you really care about it."],
            ["Does it work with the keyboard?", "Entirely. Choose a task, then press a number from 1 to 7. Monday is 1."],
          ]}
        />
        <PlanVersus
          tone="card"
          title="One week, or all of them"
          sides={["The drawer, €0", "The dresser, €5 per month"]}
          rows={[
            ["What you see", "The current week", "All of them, past and to come"],
            ["Tasks", "Unlimited", "Unlimited, including the ones that come back"],
            ["Your calendar", "Just one", "The one from work and the one from home"],
            ["Together", "Just for you", "Up to six people, one dresser each"],
          ]}
          foot={<p className="mt-8 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut">Take the dresser</Go><Go kind="bare" href="#debut">Start with one drawer</Go></p>}
        />
        <EndPoster tone="tint" title="Monday is still empty" act={["Slide something into it", "#demo"]} art={<Bouquet open={DAYS.map(() => true)} className="absolute right-0 bottom-0 w-48 max-md:hidden lg:w-64" />} />
      </main>
      <FootGiant name="Semainier" letter={0.465} links={LINKS} note="Demo page. Semainier, its customers and its prices are imaginary. The dresser at the top really counts the hours and really spreads out the pile. All five meanings of the word are in French dictionaries." />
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

/** A floating pill in the middle: the page passes underneath. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Main" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** Boxes of unequal sizes. `spans`: how many of the six columns each one takes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** What you do today, and what you would do tomorrow: two columns, the same question on each row. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* An empty corner is not a heading. */}
          <span role="cell" className="bg-(--paper) p-5" />
          <span role="columnheader" className="bg-(--paper) p-5 font-semibold">{sides[0]}</span>
          <span role="columnheader" className="bg-(--tint) p-5 font-semibold text-(--on-tint)">{sides[1]}</span>
        </div>
        {rows.map(([label, before, after]) => (
          <div role="row" key={label} className="grid gap-px md:grid-cols-[1fr_1.3fr_1.3fr]">
            <span role="rowheader" className="bg-(--paper) p-5 font-semibold">{label}</span>
            <span role="cell" className="bg-(--paper) p-5 leading-snug text-(--soft)"><b className="mb-1 block font-semibold md:hidden">{sides[0]}</b>{before}</span>
            <span role="cell" className="bg-(--card) p-5 leading-snug"><b className="mb-1 block font-semibold md:hidden">{sides[1]}</b>{after}</span>
          </div>
        ))}
      </div>
      {foot}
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** One sentence, then the names on a line. Each has its sign. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
