"use client";

import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#e4e5e6",
  card: "#f5f5f5",
  ink: "#1b1d1f",
  soft: "#4c5156",
  line: "#bfc3c7",
  tint: "#b51b1b",
  onTint: "#ffffff",
  display: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  text: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  round: 10,
  press: 5,
  weight: 600,
  track: -0.022,
  lead: 1,
  size: 3.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

interface Order {
  id: number;
  who: string;
  city: string;
  sum: number;
  state: "to prepare" | "ready" | "shipped";
}
const STATES = ["to prepare", "ready", "shipped"] as const;
const ORDERS: readonly Order[] = (
  [
    [418, "Bridge Garage", "Lyon", 640, 1], [419, "Lacaze Joinery", "Nantes", 128, 0], [420, "Aubert Cycles", "Lille", 86, 1], [421, "Halles Theater", "Lyon", 1240, 0],
    [422, "Sorel Garage", "Lille", 315, 1], [423, "Oumar Brewery", "Nantes", 72, 2], [424, "Bey Ironworks", "Toulouse", 890, 0], [425, "North Storage", "Lille", 205, 1],
    [426, "Lindqvist Studio", "Toulouse", 460, 2], [427, "Trades High School", "Nantes", 1580, 1], [428, "Garrec Nursery", "Nantes", 64, 0], [429, "Costa Printing", "Lyon", 372, 1],
    [430, "Lake Sawmill", "Toulouse", 720, 1], [431, "Haddad Bakery", "Lyon", 95, 2], [432, "Roy Shipyard", "Nantes", 2150, 0], [433, "Gareau Store", "Toulouse", 148, 1],
  ] as const
).map(([id, who, city, sum, state]) => ({ id, who, city, sum, state: STATES[state] }));
const euros = (n: number) => `€${n.toLocaleString("en-US")}`;
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** What each drawer holds, and the line each tool adds to the query. */
const DRAWERS = ["Read", "Act", "Filter"] as const;
const TOOLS = {
  total: { name: "Total", drawer: 0, clause: "" },
  cities: { name: "By city", drawer: 0, clause: "" },
  ship: { name: "Ship", drawer: 1, clause: "" },
  search: { name: "Search", drawer: 2, clause: "and customer ilike :search" },
  amount: { name: "Amount", drawer: 2, clause: "and amount >= :amount" },
  status: { name: "Status", drawer: 2, clause: "and status = :status" },
} as const;
type Tool = keyof typeof TOOLS;
const KEYS = Object.keys(TOOLS) as Tool[];

/** The tool as it sleeps in the foam: a piece of screen in miniature. */
const SHAPES: Record<Tool, ReactNode> = {
  total: <><path d="M12 12h26v5H12z" opacity=".35" /><text x="12" y="40" fontSize="23" fontWeight="600">1,280</text></>,
  cities: <path d="M12 11h52v7H12zM12 22h36v7H12zM12 33h22v7H12z" />,
  ship: <><rect x="10" y="13" width="68" height="26" rx="5" /><path d="M32 26h22m-7-6l7 6-7 6" fill="none" stroke="#f5f5f5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
  search: <><rect x="8.5" y="14.5" width="71" height="23" rx="4" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M23 25.5a5 5 0 11-10 0 5 5 0 0110 0zM21.5 29l5 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /><path d="M34 24h26v4H34z" opacity=".35" /></>,
  amount: <><path d="M10 24h68v5H10z" opacity=".35" /><path d="M10 24h36v5H10z" /><circle cx="48" cy="26.5" r="9" /></>,
  status: <><rect x="8.5" y="14.5" width="71" height="23" rx="11.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M20 24h28v4H20z" opacity=".35" /><path d="M58 23l5 6 5-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
};

/** The bench: you take a tool out of its drawer, set it down, wire it up, and the table responds. */
function Bench({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState(ORDERS);
  const [open, setOpen] = useState(2);
  const [placed, setPlaced] = useState<Tool[]>([]);
  const [wired, setWired] = useState<Tool[]>([]);
  const [text, setText] = useState("");
  const [least, setLeast] = useState(300);
  const [state, setState] = useState<Order["state"]>("ready");
  const [held, setHeld] = useState<{ key: Tool; x: number; y: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const start = useRef(new Map<Tool, DOMRect>());

  const place = (key: Tool, from?: DOMRect) => {
    const box = from ?? host.current?.querySelector(`[data-tool="${key}"]`)?.getBoundingClientRect();
    if (box) start.current.set(key, box);
    setPlaced((all) => (all.includes(key) ? all : [...all, key]));
  };
  const stow = (key: Tool) => {
    setPlaced((all) => all.filter((one) => one !== key));
    setWired((all) => all.filter((one) => one !== key));
  };
  const wire = (key: Tool) => setWired((all) => (all.includes(key) ? all.filter((one) => one !== key) : [...all, key]));
  /** A placed tool arrives from where it was taken out. */
  const land = (key: Tool) => (el: HTMLElement | null) => {
    const from = start.current.get(key);
    if (!el || !from) return;
    start.current.delete(key);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`, transformOrigin: "0 0", zIndex: 5 }, { transform: "none", transformOrigin: "0 0", zIndex: 5 }], { duration: 620, easing: "cubic-bezier(0.3,0.9,0.3,1)" });
  };
  useTour(host, [
    [1500, () => place("search")],
    [1100, () => wire("search")],
    [700, () => setText("g")],
    [220, () => setText("ga")],
    [220, () => setText("gar")],
    [1300, () => setOpen(0)],
    [900, () => place("cities")],
    [1000, () => wire("cities")],
  ], 0.25);

  const has = (key: Tool) => wired.includes(key);
  const shown = orders.filter((one) => (!has("search") || plain(one.who).includes(plain(text.trim()))) && (!has("amount") || one.sum >= least) && (!has("status") || one.state === state));
  const ready = shown.filter((one) => one.state === "ready");
  const read = has("total") || has("cities") ? shown : [];
  const cities = [...new Set(ORDERS.map((one) => one.city))].map((city) => ({ city, sum: read.filter((one) => one.city === city).reduce((all, one) => all + one.sum, 0) }));
  const most = Math.max(1, ...cities.map(({ sum }) => sum));
  const bound = { search: `'%${text.trim().replaceAll("'", "''")}%'`, amount: String(least), status: `'${state}'`, total: "", cities: "", ship: "" };

  const drag = (event: PointerEvent<HTMLButtonElement>, key: Tool) => {
    const from = grip.current;
    if (!from || placed.includes(key) || event.pointerType === "touch") return;
    from.moved ||= Math.hypot(event.clientX - from.x, event.clientY - from.y) > 7;
    if (from.moved) setHeld({ key, x: event.clientX, y: event.clientY });
  };
  const drop = (event: PointerEvent<HTMLButtonElement>, key: Tool) => {
    const box = screen.current?.getBoundingClientRect();
    if (grip.current?.moved && box && event.clientX > box.left && event.clientX < box.right && event.clientY > box.top && event.clientY < box.bottom) place(key, new DOMRect(event.clientX - 60, event.clientY - 30, 120, 60));
    setHeld(null);
  };
  /** The shared frame of the placed tools: their name, their plug, and a way to put them back. */
  const socket = (key: Tool, body: ReactNode, wide?: string) => (
    <div key={key} ref={land(key)} className={join("relative rounded-(--press) border bg-(--card) p-3", wide, has(key) ? "border-(--line)" : "border-dashed border-(--tint)")}>
      <p className="mb-1.5 flex items-center justify-between gap-2 text-[0.9375rem]"><b className="font-semibold">{TOOLS[key].name}</b><button type="button" onClick={() => stow(key)} className={join(RING, "-my-2 min-h-11 cursor-pointer rounded-(--press) px-1 text-(--soft) underline underline-offset-4 hover:text-(--ink)")}>Put back</button></p>
      <fieldset disabled={!has(key)} className="disabled:opacity-60">{body}</fieldset>
      {!has(key) && <Act onClick={() => wire(key)} className="mt-2 w-full">Connect to the query</Act>}
    </div>
  );
  const field = "h-11 w-full rounded-(--press) border border-(--soft) bg-[#fff] px-3 text-[1rem]";
  const pieces: Record<Tool, ReactNode> = {
    search: <input value={text} onChange={(event) => setText(event.currentTarget.value)} aria-label="Find a customer" placeholder="A customer" className={join(RING, field)} />,
    amount: <Dial label="At least" shown={euros(least)} value={least} min={0} max={2000} step={50} onChange={setLeast} />,
    status: <select value={state} onChange={(event) => setState(event.currentTarget.value as Order["state"])} aria-label="Order status" className={join(RING, field, "cursor-pointer")}>{STATES.map((one) => <option key={one}>{one}</option>)}</select>,
    total: <p className="text-[2.25rem] leading-none font-semibold tabular-nums">{has("total") ? euros(shown.reduce((all, one) => all + one.sum, 0)) : "?"}</p>,
    cities: (
      <ul className="grid gap-1.5">
        {cities.map(({ city, sum }) => <li key={city} className="grid grid-cols-[4.75rem_1fr_4rem] items-center gap-2 text-[0.9375rem]"><span>{city}</span><span className="h-3.5"><span className="block h-full rounded-e-[3px] bg-(--ink) transition-[width] duration-400 ease-out motion-reduce:transition-none" style={{ width: `${(sum / most) * 100}%` }} /></span><span className="text-end tabular-nums">{euros(sum)}</span></li>)}
      </ul>
    ),
    ship: <Act disabled={!ready.length} onClick={() => setOrders((all) => all.map((one) => (ready.includes(one) ? { ...one, state: "shipped" } : one)))} className="w-full disabled:cursor-default disabled:bg-(--line) disabled:text-(--soft)">{ready.length ? `Ship ${ready.length > 1 ? `the ${ready.length} that are ready` : "the one that is ready"}` : "Nothing to ship"}</Act>,
  };
  const cell = "min-w-0 rounded-(--round)";
  return (
    <div ref={host} data-part="demo" className="mx-auto grid max-w-(--wide) gap-3 lg:grid-cols-[repeat(12,minmax(0,1fr))]">
      <div className={join(cell, "flex flex-col justify-center py-4 lg:col-span-8 lg:pe-10")}>{children}</div>

      {/* The tool cart: three drawers, a fourth one locked, and casters. */}
      <div className={join(cell, "relative self-start pb-9 lg:col-span-4 lg:row-span-3")}>
        <span aria-hidden className="absolute top-5 -right-2.5 h-24 w-4 rounded-e-[10px] border-4 border-s-0 border-[#33383c]" />
        <div className="relative rounded-[14px] bg-[linear-gradient(180deg,#c92a2a,#a81717_70%,#8f1010)] p-3 pt-0 text-[#fff] shadow-[inset_0_-3px_0_#6d0b0b,0_30px_40px_-26px_rgb(27_29_31/0.7)]">
          <div aria-hidden className="-mx-1 mb-3 h-9 rounded-b-[10px] border-4 border-t-0 border-[#7d0f0f] bg-[#22262a] bg-[repeating-linear-gradient(90deg,#2c3135_0_3px,#22262a_3px_8px)]" />
          {[...DRAWERS, "Cash box"].map((name, i) => {
            const out = open === i;
            const inside = KEYS.filter((key) => TOOLS[key].drawer === i);
            return (
              <div key={name} className="mb-2">
                <button type="button" aria-expanded={i < 3 ? out : undefined} onClick={() => (i < 3 ? (setOpen(out ? -1 : i), setLocked(false)) : setLocked(true))} className={join(RING, "group relative z-10 block w-full cursor-pointer rounded-[7px] bg-[linear-gradient(180deg,#d73535,#b51b1b)] px-4 pt-3 pb-3 text-start outline-offset-[-4px]! outline-[#fff]! shadow-[inset_0_1px_0_#f07a7a,0_2px_0_#7d0f0f]")}>
                  <span className="flex min-h-7 items-center justify-between"><span className="rounded-[3px] bg-[#f5f1e4] px-2.5 py-0.5 text-[1.0625rem] font-semibold text-[#1b1d1f]">{name}</span><span className="text-[0.9375rem]">{i === 3 ? (locked ? "management only" : "locked") : `${inside.filter((key) => !placed.includes(key)).length} of ${inside.length}`}</span></span>
                  <span aria-hidden className="mt-2.5 block h-3.5 rounded-[3px] bg-[linear-gradient(180deg,#f3f4f5,#9aa1a6_55%,#646b70)] shadow-[0_3px_3px_rgb(60_5_5/0.6)] transition-[translate] duration-200 group-hover:translate-y-px" />
                </button>
                <div className={join("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.2,0.9,0.2,1)] motion-reduce:transition-none", out ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className={join("overflow-hidden", !out && "invisible")}>
                    <ul className="-mt-1 grid grid-cols-2 gap-x-3 gap-y-2 rounded-b-[7px] bg-[#26292c] bg-[radial-gradient(#32373b_1px,transparent_1.5px)] bg-size-[7px_7px] p-3.5 pt-5 shadow-[inset_0_16px_16px_-10px_#000]">
                      {inside.map((key) => {
                        const gone = placed.includes(key);
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              data-tool={key}
                              aria-pressed={gone}
                              onPointerDown={(event) => { grip.current = { x: event.clientX, y: event.clientY, moved: false }; if (event.pointerType !== "touch") event.currentTarget.setPointerCapture(event.pointerId); }}
                              onPointerMove={(event) => drag(event, key)}
                              onPointerUp={(event) => drop(event, key)}
                              onPointerCancel={() => setHeld(null)}
                              onClick={() => { if (!grip.current?.moved) (gone ? stow : place)(key); grip.current = null; }}
                              className={join(RING, "group block w-full cursor-grab rounded-[8px] text-center outline-[#fff]! active:cursor-grabbing")}
                            >
                              {/* Two-color foam: the yellow layer tells you what is missing. */}
                              <span className="block rounded-[8px] bg-[#f2c230] p-1 shadow-[inset_0_5px_6px_rgb(60_40_0/0.75),0_1px_0_#444a4f]">
                                <svg viewBox="0 0 88 52" aria-hidden className={join("w-full rounded-[6px] bg-[#f5f5f5] fill-[#1b1d1f] text-[#1b1d1f] shadow-[0_3px_4px_rgb(0_0_0/0.5)] transition-[opacity,translate] duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none", (gone || held?.key === key) && "opacity-0")}>{SHAPES[key]}</svg>
                              </span>
                              <span className="mt-1 block text-[0.9375rem]">{TOOLS[key].name}{gone && <span className="sr-only">, on the screen</span>}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {["left-7", "right-7"].map((side) => <svg key={side} viewBox="0 0 40 40" aria-hidden className={join("absolute bottom-0 w-10", side)}><path d="M10 0h20l-3 16H13z" fill="#646b70" /><circle cx="20" cy="24" r="14" fill="#1b1d1f" /><circle cx="20" cy="24" r="5" fill="#9aa1a6" /></svg>)}
      </div>

      <div id="demo" ref={screen} className={join(cell, "scroll-mt-6 border-2 border-(--ink) bg-[#fff] bg-[radial-gradient(#d5d8da_1px,transparent_1.5px)] bg-size-[14px_14px] lg:col-span-8", !!held && "outline-3 outline-offset-2 outline-(--tint)")}>
        <p className="flex items-center justify-between gap-4 rounded-t-[8px] bg-(--ink) px-4 py-2.5 text-[#fff]"><b className="text-[1.125rem] font-semibold">Today’s orders</b><span aria-live="polite" className="tabular-nums">{shown.length} of {orders.length}</span></p>
        <div className="grid gap-3 p-3 sm:p-4">
          <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {placed.length === 0 && <p className="col-span-full flex min-h-16 items-center justify-center rounded-(--press) border-2 border-dashed border-(--line) bg-[#fffc] px-4 text-center text-[1.0625rem] text-(--soft)">Take a tool out of the drawer: with a click, or by dragging it here.</p>}
            {placed.map((key) => socket(key, pieces[key], key === "cities" ? "xl:col-span-2" : undefined))}
          </div>
          <div tabIndex={0} role="region" aria-label="Orders" className={join(RING, "h-60 overflow-auto rounded-(--press) border border-(--line) bg-[#fff] [scrollbar-width:thin]")}>
            {/* On a phone, three columns are enough: the order, its amount, its status. */}
            <table className="w-full text-start text-[1rem] sm:min-w-[30rem]">
              <thead className="sticky top-0 bg-(--card)"><tr>{["No.", "Customer", "City", "Amount", "Status"].map((head) => <th key={head} scope="col" className={join("px-3 py-2 text-start font-semibold", head === "Amount" && "text-end", (head === "No." || head === "City") && "max-sm:hidden")}>{head}</th>)}</tr></thead>
              <tbody>{shown.map((one) => <tr key={one.id} className="border-t border-(--line)"><td className="px-3 py-2 tabular-nums max-sm:hidden">{one.id}</td><td className="px-3 py-2 font-semibold">{one.who}</td><td className="px-3 py-2 max-sm:hidden">{one.city}</td><td className="px-3 py-2 text-end tabular-nums">{euros(one.sum)}</td><td className="px-3 py-2">{one.state}</td></tr>)}</tbody>
            </table>
            {shown.length === 0 && <p className="p-6 text-center text-(--soft)">No order passes this filter. Lower the amount, or put a tool back.</p>}
          </div>
        </div>
      </div>

      <pre tabIndex={0} role="region" aria-label="The query, as it goes to the database" className={join(RING, CODE, cell, "overflow-x-auto bg-(--ink) p-5 text-[0.9375rem] leading-relaxed text-[#eceeef] [scrollbar-width:thin] max-sm:whitespace-pre-wrap lg:col-span-5")}>
        {"select id, customer, city, amount, status\nfrom orders where true"}
        {wired.filter((key) => TOOLS[key].clause).map((key) => <span key={key} className="block text-[#ffc9c2] transition-[opacity] duration-500 starting:opacity-0">{`  ${TOOLS[key].clause.replace(/:\w+/, () => bound[key])}`}</span>)}
        {has("ship") && <span className="mt-3 block text-[#ffc9c2]">{"update orders set status = 'shipped'\nwhere id = any(:shown)\n  and status = 'ready'"}</span>}
      </pre>
      <div className={join(cell, "flex flex-col justify-between gap-4 bg-(--card) p-5 lg:col-span-3")}>
        <p className="text-[1.0625rem] leading-snug">In a French workshop, a “servante” is the cart of drawers that follows the mechanic around.</p>
        <Act kind="line" onClick={() => { setOrders(ORDERS); setPlaced([]); setWired([]); setText(""); setOpen(2); }}>Put everything back</Act>
      </div>
      {held && <svg viewBox="0 0 88 52" aria-hidden style={{ left: held.x, top: held.y }} className="pointer-events-none fixed z-50 w-32 -translate-x-1/2 -translate-y-1/2 -rotate-3 rounded-[6px] bg-[#f5f5f5] fill-[#1b1d1f] text-[#1b1d1f] shadow-[0_18px_24px_-8px_rgb(0_0_0/0.6)]">{SHAPES[held.key]}</svg>}
    </div>
  );
}

const TEAMS = [["shop", "Workshop"], ["desk", "Front desk"], ["books", "Accounting"], ["lead", "Management"]] as const;
type Team = (typeof TEAMS)[number][0];
/** The outlines painted on the wall: one action per tool, and who can take it down. */
const WALL: readonly { name: string; act: string; who: readonly Team[]; d: string }[] = [
  { name: "The magnifying glass", act: "View an order", who: ["shop", "desk", "books", "lead"], d: "M50 8a34 34 0 100 68 34 34 0 000-68zm0 12a22 22 0 110 44 22 22 0 010-44zM42 78h16v50a8 8 0 01-16 0z" },
  { name: "The wrench", act: "Change an address", who: ["shop", "desk", "lead"], d: "M36 6c-15 6-22 23-13 38 4 7 10 11 16 12v68a11 11 0 0022 0V56c6-1 12-5 16-12 9-15 2-32-13-38v27l-14 8-14-8z" },
  { name: "The hammer", act: "Cancel an order", who: ["desk", "lead"], d: "M10 14h46c12 0 25 5 34 18l-7 6c-6-6-12-8-20-8v4h-4v92a9 9 0 01-18 0V34H10z" },
  { name: "The screwdriver", act: "Correct an amount", who: ["books", "lead"], d: "M38 6h24a5 5 0 015 5v40a11 11 0 01-11 11v7h-3v46l5 18H42l5-18V69h-3v-7a11 11 0 01-11-11V11a5 5 0 015-5z" },
  { name: "The pliers", act: "Refund", who: ["books", "lead"], d: "M50 6c-13 6-18 21-13 34l7 10c-15 17-24 47-22 84h12c1-32 7-55 16-70 9 15 15 38 16 70h12c2-37-7-67-22-84l7-10c5-13 0-28-13-34zm-4 13h8v20h-8z" },
  { name: "The saw", act: "Delete a customer", who: ["lead"], d: "M30 6h38a10 10 0 0110 10v24a10 10 0 01-10 10H30a8 8 0 01-8-8V14a8 8 0 018-8zm10 13v18h22V19zM28 54h44l-3 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 2 9-5 1 1 6H39z" },
];

function Board() {
  const [team, setTeam] = useState<Team>("desk");
  const mine = WALL.filter(({ who }) => who.includes(team)).length;
  return (
    <Part name="extra" tone="card">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <Title className="max-w-[14em]">Every tool has its place painted on the wall</Title>
          <Lead className="mt-5">One glance tells you what is missing and who has it. Permissions work the same way: say who you are, and the wall fills up.</Lead>
        </div>
        <Choice label="Who are you?" options={TEAMS} value={team} onChange={setTeam} />
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-y-8 rounded-(--round) bg-[#cfd2d4] bg-[radial-gradient(circle,#8d9499_2.5px,transparent_3px)] bg-size-[26px_26px] px-3 py-9 sm:grid-cols-3 lg:grid-cols-6">
        {WALL.map(({ name, act, who, d }) => {
          const here = who.includes(team);
          return (
            <li key={name} className="flex flex-col items-center px-2 text-center">
              <svg viewBox="0 0 100 140" aria-hidden className="h-44 w-auto overflow-visible">
                <path d={d} fillRule="evenodd" fill="#b51b1b" stroke="#b51b1b" strokeWidth="9" strokeLinejoin="round" />
                <path d={d} fillRule="evenodd" className={join("fill-[#22262a] transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none", here ? "opacity-100" : "-translate-y-6 opacity-0")} />
                <circle cx="50" cy="2" r="3" fill="#9aa1a6" />
              </svg>
              <p className="mt-4 rounded-[4px] bg-(--card) px-2.5 py-1.5 leading-tight"><b className="font-semibold">{act}</b><br /><span className="text-[0.9375rem] text-(--soft)">{here ? `${name}, within reach` : who.length > 1 ? "with the others" : "with management"}</span></p>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-5 text-[1.0625rem]">{mine} tools out of {WALL.length} for this team. <span className="text-(--soft)">The server checks on every action, not just on display.</span></p>
    </Part>
  );
}

export function ServantePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M3 2h18v5H3zM3 8.5h18v5H3zM3 15h18v4H3z" /><path d="M8 4h8v1.3H8zM8 10.5h8v1.3H8zM8 16.5h8v1.3H8z" className="fill-(--paper)" /><circle cx="7" cy="21.5" r="1.8" className="fill-(--ink)" /><circle cx="17" cy="21.5" r="1.8" className="fill-(--ink)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Servante" mark={mark} links={[["The bench", "#demo"], ["One afternoon", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Open a drawer", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-5 pb-(--air) sm:px-8 lg:px-12">
          <Bench>
            <h1 className="text-[clamp(3rem,5.9vw,5.5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.035em]">The tool you are missing is in the third drawer</h1>
            <Lead className="mt-5">Servante stores pieces of screen the way a workshop stores its wrenches. You take one out, connect it to your database, and the team is using it that same afternoon.</Lead>
            <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Open a drawer</Go><Go kind="bare" href="#fonctions">How the afternoon goes</Go></p>
          </Bench>
        </section>
        <Board />
        <Steps
          title="One afternoon, four moves"
          items={[
            { title: "Connect the database", text: "The one you already have. Servante reads its tables and keeps the password to itself." },
            { title: "Take out the tools", text: "A table, two filters, a button. Anything not connected shows: its frame stays dotted." },
            { title: "Say who uses it", text: "Team by team, action by action. A costly action can ask for a second approval." },
            { title: "Restore a screen", text: "Every version stays in the drawer. If the new one gets in the front desk’s way, the old one comes back in one click." },
          ]}
        />
        <ProofStories
          tone="tint"
          title="Screens nobody was selling"
          stories={[
            { who: "Rhône Parts", before: "The inventory was in a spreadsheet, and the spreadsheet was with Patricia.", after: "The front desk sees the inventory. Patricia takes vacations." },
            { who: "Park Clinic", before: "Changing an appointment took three open programs.", after: "One screen, two buttons, written by the person at reception." },
            { who: "Lagune Cooperative", before: "A developer spent every Friday correcting addresses.", after: "The team corrects them itself. On Fridays, the developer develops." },
          ]}
          note="Sample stories: these companies and these people are imaginary."
        />
        <PlanLines
          title="By the number of hands, not screens"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Toolbox", text: "Five people, as many screens as you like, one connected database.", prices: ["€0", "€0"] },
            { name: "Servante", text: "All your databases, permissions per action, a history of who did what.", prices: ["€9 per person", "€90 per person"] },
            { name: "Workshop", text: "Installed on your own servers, with company single sign-on and two-person approvals.", prices: ["€24 per person", "€240 per person"] },
          ]}
          act="Open a drawer"
          note="Someone who only looks does not pay."
        />
        <FaqStack
          tone="card"
          title="Before you place the first part"
          items={[
            ["Do I need to know how to code?", "To place a table and two filters, no. For a rule of your own, you write a line of SQL or JavaScript right where it is used."],
            ["Does our data go through you?", "The queries do, encrypted, without being kept. With the Workshop plan, nothing leaves your network."],
            ["What if someone deletes everything?", "They need the right to do it first. Every write is recorded with its author, and can be replayed in reverse."],
            ["Can we take our screens elsewhere?", "Yes. A screen exports to readable React code, with its queries beside it."],
          ]}
        />
        <EndBand title="There is room left in the drawer" lead="Connect a test database: the first table is on screen before the coffee is ready." act={["Open a drawer", "#haut"]} second={["See the bench again", "#demo"]} />
      </main>
      <FootColumns name="Servante" mark={mark} line="Screens for the team, put away where they belong." links={[["The bench", "#demo"], ["One afternoon", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Servante, its customers and its prices are imaginary, like the sixteen orders on the bench. The filter, the total and the shipping really act on them, in this page only." />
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

/** One last sentence, one button. The banner carries the accent. */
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

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** The name, the links, the note: three columns. */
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

/** A sequence of steps, in the order they happen. The number means something: they cannot be swapped. */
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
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

/** Three stories, side by side: a name, what was stuck, what changed. */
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
