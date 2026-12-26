"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f6f5f4",
  ink: "#111111",
  soft: "#575553",
  line: "#dcd9d6",
  tint: "#d4145a",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', system-ui, sans-serif",
  text: "'Bricolage Grotesque Variable', system-ui, sans-serif",
  round: 12,
  press: 8,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 4,
};

// --- The marker --------------------------------------------------------------
type Line = readonly [number, number, number, number];
/** Seeded randomness: the same stroke keeps the same wobble from one render to the next. */
const rough = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** A marker stroke: the thickness varies, the edges wobble, the middle bends a little. */
function brush([x1, y1, x2, y2]: Line, wide: number, seed: number): string {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (y1 - y2) / long;
  const uy = (x2 - x1) / long;
  const edge = (dir: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const away = Math.sin(t * Math.PI) * (rough(seed) - 0.5) * long * 0.07 + dir * (wide / 2) * (0.78 + 0.34 * rough(seed * 3.1 + i * 1.7 + dir * 9) + 0.22 * (1 - t) ** 6);
      const past = (i === 0 ? -1 : i === 8 ? 1 : 0) * wide * (0.1 + 0.3 * rough(seed * 1.3 + i + dir));
      return [x1 + ((x2 - x1) * (t * long + past)) / long + ux * away, y1 + ((y2 - y1) * (t * long + past)) / long + uy * away] as const;
    });
  const ring = [...edge(1), ...edge(-1).reverse()];
  const mid = (i: number) => {
    const [ax = 0, ay = 0] = ring[i % ring.length] ?? [];
    const [bx = 0, by = 0] = ring[(i + 1) % ring.length] ?? [];
    return `${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(1)}`;
  };
  return `M${mid(ring.length - 1)}${ring.map(([x, y], i) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${mid(i)}`).join("")}z`;
}

/** Four ways of counting, stroke by stroke, in the order the hand lays them down. */
interface Count {
  name: string;
  text: string;
  /** How many per bundle, and the room a bundle takes. */
  by: number;
  wide: number;
  lines: readonly Line[];
}
const GATE: Count = { name: "The five-bar gate", text: "Four upright, the fifth across. The one on prison walls in the movies.", by: 5, wide: 122, lines: [[12, 4, 9, 96], [34, 7, 33, 98], [56, 3, 58, 95], [79, 7, 76, 96], [-6, 76, 100, 20]] };
const COUNTS: readonly Count[] = [
  GATE,
  { name: "The square", text: "Four sides, one diagonal. In France, Spain and Latin America, it keeps score at cards.", by: 5, wide: 122, lines: [[10, 6, 9, 94], [7, 8, 90, 6], [90, 7, 91, 94], [92, 93, 8, 95], [13, 90, 88, 12]] },
  { name: "The character", text: "Zhèng, “correct,” takes five strokes. In China, Japan and Korea, one finished character is worth five.", by: 5, wide: 122, lines: [[10, 12, 92, 9], [51, 12, 50, 92], [53, 50, 86, 48], [24, 46, 25, 92], [2, 95, 100, 93]] },
  { name: "The dot and the line", text: "Four dots, four sides, two diagonals: ten. It’s how foresters count trees.", by: 10, wide: 128, lines: [[4, 8, 15, 12], [85, 8, 96, 11], [4, 89, 15, 92], [85, 90, 96, 92], [12, 10, 90, 9], [91, 11, 90, 91], [90, 92, 11, 91], [10, 91, 11, 12], [13, 12, 88, 90], [88, 12, 13, 89]] },
];
/** A number, drawn. Each stroke is laid down as it arrives; on first display, they come one after another. */
function Strokes({ count, way = GATE, room = 0, className }: { count: number; way?: Count; room?: number; className?: string }) {
  const [first, setFirst] = useState(count);
  // A line erased then drawn again no longer waits its turn.
  if (count < first) setFirst(count);
  return (
    <svg viewBox={`-10 -6 ${Math.max(room, Math.ceil(count / way.by) * way.wide)} 112`} preserveAspectRatio="xMinYMid meet" aria-hidden className={join("fill-(--tint)", className)}>
      {Array.from({ length: count }, (_, i) => {
        const [x1, y1, x2, y2] = way.lines[i % way.by] ?? [0, 0, 0, 0];
        const at = Math.floor(i / way.by) * way.wide;
        const flat = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        return (
          <path
            key={i}
            d={brush([x1 + at, y1, x2 + at, y2], 12.5, i * 7 + way.by)}
            style={{ transformOrigin: `${x2 < x1 ? "100%" : "0%"} ${y2 < y1 ? "100%" : "0%"}`, animationDelay: i < first ? `${200 + i * 38}ms` : "0ms" }}
            className={join("mix-blend-multiply [transform-box:fill-box] motion-reduce:animate-none", flat ? "animate-[pointage-across_260ms_cubic-bezier(0.3,0.8,0.3,1)_both]" : "animate-[pointage-down_200ms_cubic-bezier(0.3,0.8,0.3,1)_both]")}
          />
        );
      })}
    </svg>
  );
}

// --- The page that becomes a form --------------------------------------------
type Kind = "choice" | "number" | "stars" | "text" | "day";
interface Block {
  id: number;
  kind: Kind;
  ask: string;
  /** The answers to the first question that make this one appear. */
  when?: readonly number[];
}
const COMING = ["Yes", "Yes, with boots on", "Sadly, no"];
const START: readonly Block[] = [
  { id: 1, kind: "choice", ask: "On Sunday, we’re cleaning up the canal. Are you coming?" },
  { id: 2, kind: "number", ask: "With how many pairs of hands?", when: [0, 1] },
  { id: 3, kind: "text", ask: "What should we save you a slice of?", when: [2] },
];
const MENU: readonly { kind: Kind; name: string; hint: string; ask: string }[] = [
  { kind: "text", name: "Short answer", hint: "One line", ask: "A word for the latecomers?" },
  { kind: "stars", name: "Rating", hint: "From one to five", ask: "And last year’s coffee, out of five?" },
  { kind: "number", name: "Number", hint: "Plus or minus", ask: "How many bags are you bringing?" },
  { kind: "day", name: "Day", hint: "Monday to Sunday", ask: "If it rains, which other day?" },
];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
const FIELD = join(RING, "h-12 w-full rounded-(--press) border-2 border-(--line) bg-(--paper) px-3.5 font-[inherit] text-[1.0625rem] placeholder:text-(--soft) hover:border-(--soft) focus-visible:border-(--ink)");
const CHIP = join(RING, "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border-2 px-3.5 text-[1.0625rem] transition-colors duration-150");

/** The handles to the left of a block: the sign of a page built line by line. */
const Grip = () => <svg viewBox="0 0 16 24" aria-hidden className="absolute -start-7 top-3 h-5 w-3.5 fill-(--line) transition-colors duration-150 group-hover:fill-(--soft) max-lg:hidden">{[4, 12, 20].map((y) => <path key={y} d={`M3 ${y - 2}h3v3H3zM10 ${y - 2}h3v3h-3z`} />)}</svg>;

const bare = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function Editor() {
  const host = useRef<HTMLDivElement>(null);
  const base = useId();
  const [blocks, setBlocks] = useState(START);
  const [counts, setCounts] = useState<readonly number[]>([13, 9, 4]);
  const [coming, setComing] = useState(0);
  const [more, setMore] = useState<Readonly<Record<number, number>>>({ 2: 2 });
  const [typed, setTyped] = useState("");
  const [pick, setPick] = useState(0);
  const [sent, setSent] = useState(-1);
  const found = typed.startsWith("/") ? MENU.filter(({ name }) => bare(name).includes(bare(typed.slice(1)))) : [];
  const add = (block: Omit<Block, "id">) => {
    setBlocks((all) => [...all, { ...block, id: Math.max(...all.map(({ id }) => id)) + 1 }]);
    setTyped("");
    setPick(0);
  };
  const send = (of: number) => {
    setCounts((all) => all.map((n, i) => (i === of ? Math.min(60, n + 1) : n)));
    setSent(of);
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length) {
      event.preventDefault();
      setPick((pick + step + found.length) % found.length);
    } else if (event.key === "Escape") setTyped("");
    else if (event.key === "Enter") {
      // Enter adds a question, it does not send the answer along with it.
      event.preventDefault();
      const chosen = found[pick];
      if (chosen) add({ kind: chosen.kind, ask: chosen.ask });
      else if (typed.trim() && !typed.startsWith("/")) add({ kind: "text", ask: typed.trim() });
    }
  };
  useTour(host, [
    [2600, () => setComing(1)],
    [1300, () => send(1)],
    [2000, () => setComing(2)],
    [1700, () => setTyped("/")],
    [800, () => setPick(1)],
    [800, () => add({ kind: "stars", ask: MENU[1]?.ask ?? "" })],
    [700, () => setMore((all) => ({ ...all, 4: 4 }))],
    [1100, () => send(2)],
  ], 0.25);

  const answer = ({ id, kind, ask }: Block): ReactNode => {
    const value = more[id] ?? 0;
    const put = (next: number) => setMore({ ...more, [id]: next });
    if (kind === "choice")
      return (
        <div role="radiogroup" aria-label={ask} className="flex flex-wrap gap-2">
          {COMING.map((name, i) => (
            <button key={name} type="button" role="radio" aria-checked={i === coming} tabIndex={i === coming ? 0 : -1} onClick={() => setComing(i)} onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
              if (!step) return;
              e.preventDefault();
              const next = (coming + step + 3) % 3;
              setComing(next);
              e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }} className={join(CHIP, i === coming ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>
              <svg viewBox="0 0 20 20" aria-hidden className="size-5"><circle cx="10" cy="10" r="8" className="fill-none stroke-current stroke-2" />{i === coming && <path d={brush([5, 9, 9, 15], 3.4, 3) + brush([9, 15, 18, 1], 3.4, 5)} className="fill-(--tint) stroke-(--paper) stroke-[0.6]" />}</svg>
              {name}
            </button>
          ))}
        </div>
      );
    if (kind === "number")
      return (
        <div className="flex w-fit items-center rounded-(--press) border-2 border-(--line)">
          <button type="button" aria-label="One fewer" onClick={() => put(Math.max(0, value - 1))} className={join(RING, "size-11 cursor-pointer text-[1.375rem]")}>−</button>
          <output aria-live="polite" className="w-10 text-center text-[1.25rem] font-bold tabular-nums">{value}</output>
          <button type="button" aria-label="One more" onClick={() => put(Math.min(20, value + 1))} className={join(RING, "size-11 cursor-pointer text-[1.375rem]")}>+</button>
        </div>
      );
    if (kind === "stars")
      return (
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} out of 5`} aria-pressed={n === value} onClick={() => put(n)} className={join(RING, "grid size-11 cursor-pointer place-items-center rounded-(--press)")}>
              <svg viewBox="0 0 40 40" className={join("size-8 transition-colors duration-150", n <= value ? "fill-(--tint)" : "fill-(--line)")}>{[[20, 3, 20, 37], [5, 12, 35, 29], [35, 11, 5, 29]].map(([a = 0, b = 0, c = 0, d = 0], i) => <path key={i} d={brush([a, b, c, d], 6.5, n * 3 + i)} />)}</svg>
            </button>
          ))}
        </div>
      );
    if (kind === "day") return <div className="flex flex-wrap gap-1.5">{DAYS.map((day, i) => <button key={day} type="button" aria-pressed={i + 1 === value} onClick={() => put(i + 1)} className={join(CHIP, "px-3!", i + 1 === value ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--line) hover:border-(--ink)")}>{day}</button>)}</div>;
    return <input aria-label={ask} placeholder="The answer goes here" className={FIELD} />;
  };

  return (
    <div ref={host} id="demo" data-part="demo" className="grid scroll-mt-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.12fr_1fr]">
      <div className="px-5 pt-10 pb-12 sm:px-12 lg:ps-[max(3.5rem,calc((100vw-76rem)/2+1.5rem))] lg:pt-14">
        <div className="mx-auto max-w-2xl lg:mx-0">
          <div className="group relative"><Grip /><h1 className="font-(family-name:--display) text-[clamp(2.875rem,5.6vw,5rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em] [font-stretch:84%]">Write a form like you’d write a page</h1></div>
          <p className="group relative mt-5 text-[1.125rem] leading-relaxed text-(--soft)"><Grip />You write, and the questions ask themselves. This one is real: answer it, then watch the tally.</p>
          <form onSubmit={(e) => { e.preventDefault(); send(coming); }} className="mt-7">
            {blocks.map((block) => {
              const shown = !block.when || block.when.includes(coming);
              return (
                <div key={block.id} inert={!shown} className={join("grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none starting:grid-rows-[0fr] starting:opacity-0", shown ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
                  <div className="-mx-4 min-h-0 overflow-hidden px-4 lg:-mx-8 lg:px-8">
                    <div className={join("group relative pb-5", block.when && "border-s-[3px] border-(--tint) ps-4")}>
                      <Grip />
                      {block.when && <p className="text-[0.9375rem] text-(--tint)">Only if the answer is {block.when.includes(2) ? "no" : "yes"}</p>}
                      <div className="flex items-center gap-2">
                        <textarea aria-label="Question text" rows={1} value={block.ask} onChange={(e) => { const ask = e.currentTarget.value.replace(/\n/g, " "); setBlocks(blocks.map((one) => (one.id === block.id ? { ...one, ask } : one))); }} className={join(RING, "min-h-11 w-full min-w-0 resize-none rounded-[4px] bg-transparent py-2 font-[inherit] text-[1.1875rem] leading-[1.45] font-bold [field-sizing:content]")} />
                        {block.id > 3 && <button type="button" aria-label={`Remove “${block.ask}”`} onClick={() => { setBlocks(blocks.filter(({ id }) => id !== block.id)); setMore({ ...more, [block.id]: 0 }); }} className={join(RING, "size-11 shrink-0 cursor-pointer rounded-(--press) text-[1.375rem] text-(--soft) hover:bg-(--card)")}>×</button>}
                      </div>
                      <div className="mt-1.5">{answer(block)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="group relative">
              <Grip />
              <input value={typed} onChange={(e) => { setTyped(e.currentTarget.value); setPick(0); }} onKeyDown={press} role="combobox" aria-label="Add a question" aria-expanded={found.length > 0} aria-controls={`${base}-menu`} aria-activedescendant={found.length ? `${base}-${pick}` : undefined} autoComplete="off" placeholder="Type / to add a question" className={join(RING, "h-12 w-full rounded-[4px] bg-transparent font-[inherit] text-[1.1875rem] caret-(--tint) placeholder:text-(--soft)")} />
              <ul id={`${base}-menu`} role="listbox" aria-label="Question types" className={join("absolute start-0 bottom-[calc(100%+0.25rem)] z-20 w-full max-w-sm rounded-(--round) border-2 border-(--ink) bg-(--paper) p-1.5", !found.length && "hidden")}>
                {found.map(({ kind, name, hint, ask }, i) => (
                  <li key={kind} id={`${base}-${i}`} role="option" aria-selected={i === pick} onPointerEnter={() => setPick(i)} onPointerDown={(e) => { e.preventDefault(); add({ kind, ask }); }} className={join("flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-(--press) px-3", i === pick && "bg-(--ink) text-(--paper)")}><b className="font-semibold">{name}</b><span className="text-[0.9375rem]">{hint}</span></li>
                ))}
              </ul>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3"><Act type="submit" className="min-h-12! px-6! text-[1.0625rem]!">Send my answer</Act><Go kind="bare" href="#debut">Write mine</Go></div>
          </form>
        </div>
      </div>

      {/* The wall: three answers, tallied in marker. The last stroke has just landed. */}
      <div className="flex flex-col justify-center gap-y-8 border-(--line) bg-(--card) px-5 py-12 max-lg:border-t sm:px-12 lg:border-s lg:pe-[max(3rem,calc((100vw-76rem)/2))]">
        {COMING.map((name, i) => (
          <div key={name}>
            <p className="flex items-baseline justify-between gap-4 text-[1.1875rem] font-semibold"><span>{name}{sent === i && <span className="ms-3 rounded-full bg-(--ink) px-2.5 py-0.5 text-[0.9375rem] text-(--paper)">you</span>}</span><span className="text-[1.75rem] font-extrabold tabular-nums">{counts[i]}</span></p>
            <Strokes count={counts[i] ?? 0} room={366} className="mt-1 h-[clamp(6rem,17vh,10.5rem)] w-full" />
          </div>
        ))}
        <p role="status" className="border-t-2 border-(--ink) pt-4 text-[1.0625rem]"><b>{counts.reduce((a, b) => a + b, 0)} answers</b>, {(counts[0] ?? 0) + (counts[1] ?? 0)} of them coming. {sent >= 0 ? `Yours is up: “${COMING[sent] ?? ""}.”` : "Only yours is missing."}</p>
      </div>
    </div>
  );
}

/** The same number, counted in four parts of the world. */
function Hands() {
  const [n, setN] = useState(23);
  return (
    <Part name="extra" id="compter" tone="card">
      <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <div><Title>Not everyone counts the same way</Title><Lead className="mt-5">Pick your hand in the settings: results are drawn the way you count at home.</Lead></div>
        <Dial label="Answers received" shown={String(n)} value={n} min={1} max={30} onChange={setN} />
      </div>
      <ul className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line) md:grid-cols-2">
        {COUNTS.map((way) => (
          <li key={way.name} className="flex flex-col bg-(--paper) p-6 sm:p-8">
            <Strokes count={n} way={way} room={way.by === 10 ? 388 : 732} className="h-24 w-full sm:h-28" />
            <h3 className="mt-6 text-[1.375rem] font-bold">{way.name}</h3>
            <p className="mt-1 max-w-[30em] text-[1.0625rem] leading-relaxed text-(--soft)">{way.text}</p>
            <p className="mt-3 font-semibold tabular-nums">{Math.floor(n / way.by)} × {way.by}{n % way.by > 0 && ` + ${n % way.by}`} = {n}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const MARK = (
  <svg viewBox="-10 -6 122 112" aria-hidden className="h-6 w-6.5 fill-(--tint)">{GATE.lines.map((one, i) => <path key={i} d={brush(one, 15, i * 7 + 5)} />)}</svg>
);
/** Three marker sketches, one per step. */
const sketch = (lines: readonly Line[], pink: readonly Line[]) => (
  <svg viewBox="0 0 160 100" aria-hidden className="h-28 w-auto">
    <g className="fill-(--ink)">{lines.map((one, i) => <path key={i} d={brush(one, 5, i + 3)} />)}</g>
    <g className="fill-(--tint)">{pink.map((one, i) => <path key={i} d={brush(one, 8, i + 9)} />)}</g>
  </svg>
);
const LINKS: readonly Way[] = [["The page", "#demo"], ["How it works", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]];

export function PointagePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="pointage" precedence="low">{"@keyframes pointage-down{from{scale:1 0}}@keyframes pointage-across{from{scale:0 0.4}}"}</style>
      <NavBar name="Pointage" mark={MARK} links={LINKS} act={["Write mine", "#debut"]} />
      <main>
        <section data-part="hero"><Editor /></section>

        <Steps
          title="From rough draft to round number"
          items={[
            { title: "Write", text: "One sentence per line. The slash suggests the rest: a rating, a number, a day, a short answer.", figure: sketch([[14, 20, 96, 18], [14, 40, 120, 42], [14, 62, 70, 60]], [[96, 86, 118, 52]]) },
            { title: "Send", text: "A link, a code to scan, or the page embedded in your own. Nobody has to create an account to answer.", figure: sketch([[12, 24, 90, 22], [90, 22, 91, 78], [91, 78, 12, 80], [12, 80, 12, 24], [13, 25, 52, 54], [52, 54, 90, 23]], [[104, 50, 146, 49], [132, 36, 147, 49], [147, 50, 131, 64]]) },
            { title: "Count", text: "Every answer lays down a stroke. The full table downloads as CSV, and the wall is there for everyone to see.", figure: sketch([[12, 92, 150, 90]], [[30, 12, 28, 80], [52, 14, 52, 82], [74, 10, 76, 80], [98, 14, 96, 80], [14, 66, 122, 28]]) },
          ]}
        />

        <Hands />

        <ProofNames say="They’re counting on your answers" names={["Canal Works", "Mistoufle Choir", "Towpath Middle School", "Vallon Farm Share", "Salon Bertille", "Trois-Ponts Rugby"]} note="Names invented for this page." />

        <PlanSingle
          tone="ink"
          title="Pricing, with no one crossed out"
          price="€0"
          per="unlimited questions and answers"
          lead="As long as the form wears our little mark. Taking it off, writing under your own name and receiving heavy attachments costs €18 per month."
          points={["Conditions, calculations and closing pages", "Results as tally marks, as a list or as CSV", "Answers kept in the European Union", "Automatic deletion, on the date you set"]}
          act="Write mine"
          note="Before tax. One paid plan, one invoice, whether one of you writes or twelve."
        />

        <FaqLines
          title="Before the first stroke"
          items={[
            ["How many questions can I ask?", "As many as you like. Past ten, we’ll gently tell you that people close the page."],
            ["How does a condition work?", "You write “only if the answer is yes” above a question. Everyone else never sees it, and their page is shorter."],
            ["Can people answer twice?", "Your call: once per link, once per device, or as often as they like for a hallway poll."],
            ["And without a mouse?", "Everything works from the keyboard: the slash, the arrows, Enter. The forms can also be read with a screen reader."],
          ]}
        />

        <EndPoster
          tone="card"
          // A non-breaking space: always three lines, so there is always room for the strokes on the right.
          title={"How many should\u00a0we expect?"}
          act={["Write mine", "#demo"]}
          art={<Strokes count={5} className="pointer-events-none absolute end-0 -bottom-16 size-[min(22rem,25vw)] -rotate-3 max-sm:hidden" />}
        />
      </main>
      <FootLine name="Pointage" mark={MARK} links={LINKS} note="Demo page. Pointage, its users and its price are imaginary, and the canal is still waiting. The form at the top works, but nothing leaves your screen. The four ways of counting are real." />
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

/** One question per row, the answer beside it: the honesty table. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
          </div>
        ))}
      </dl>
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A single price, said big. Nothing to compare. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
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
