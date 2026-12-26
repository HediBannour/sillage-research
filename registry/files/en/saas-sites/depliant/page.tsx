"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffd9bd",
  card: "#fff3ea",
  ink: "#3b1a0c",
  soft: "#75472f",
  line: "#efb78f",
  tint: "#9c3d12",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 14,
  press: 10,
  weight: 750,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
};

const NOTES = `school fair, June 14
we meet in the schoolyard

the morning
9 am: cakes, coffee
10 am: sack race
noon: raffle

slices sold last year
lemon 42
chocolate 67
yogurt 18

“above all, there must be fries”

still missing
trestle tables
two parents for the cash box
a sun umbrella`;
/** What the demo adds by itself, letter after letter. */
const [MORE, LAST] = ["\nstrawberry 31", "\n\nthanks to\nClaire, for the keys\nYacine, for the sound system\nthe dog, for his patience"];

interface Panel {
  kind: "cover" | "list" | "hours" | "bars" | "quote";
  head: string;
  rows: readonly (readonly [string, string])[];
}
const up = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** Reads the notes: an empty line separates the panels, and the shape of the lines says what they want to become. */
const sorted = (text: string): Panel[] =>
  text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.replace(/^[-*•]\s*/, "").trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .map(([head = "", ...rest], i): Panel => {
      // Only one line may break the rule: the one being written.
      const follow = (rule: RegExp, least: number) => {
        const hits = rest.map((line) => rule.exec(line));
        const kept = hits.filter((hit) => hit !== null).length;
        return kept >= least && rest.length - kept <= Number(kept > 1) ? hits.map((hit, k) => [up(hit?.[1] ?? rest[k] ?? ""), hit?.[2] ?? ""] as const) : null;
      };
      if (i === 0) return { kind: "cover", head: up(head), rows: rest.map((line) => [up(line), ""]) };
      if (/^[«"“]/.test(head)) return { kind: "quote", head: head.replace(/^([«"“]\s?)(.)/, (_, open: string, letter: string) => open + letter.toUpperCase()), rows: rest.map((line) => [line, ""]) };
      const bars = follow(/^(.*?)[\s:]+(\d+)$/, 2);
      if (bars) return { kind: "bars", head: up(head), rows: bars };
      const hours = follow(/^(?=[^:])((?:\d{1,2}:\d\d)?[^:]{0,14}?)\s*:(?!\d)\s*(.+)$/, 1);
      if (hours) return { kind: "hours", head: up(head), rows: hours };
      return { kind: "list", head: up(head), rows: rest.map((line) => [up(line), ""]) };
    });

const INKS = { brick: ["Brick", "#9c3d12", "#ffb27d"], fir: ["Fir", "#1d5a45", "#a9d8b4"], blue: ["Ink", "#2b3a8c", "#ffc2a0"] } as const;
type Tint = keyof typeof INKS;

/** Nine tiles drawn from a title: a background, a shape, a quarter turn, an ink. The same title always gives the same ones. */
const tiles = (seed: string) => {
  let n = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 11);
  const roll = (many: number) => { n = (n * 1664525 + 1013904223) >>> 0; return (n >>> 16) % many; };
  return Array.from({ length: 9 }, () => [roll(3), roll(6), roll(4) * 90, roll(3)] as const);
};
/** The cover, made of those nine tiles. */
const Motif = ({ seed }: { seed: string }) => {
  const shapes = ["M0 0A40 40 0 0140 40H0z", "M0 0H40A40 40 0 010 40z", "M20 0a20 20 0 110 40 20 20 0 010-40z", "M0 0H40L0 40z", "M0 0H40V20H0z", "M0 0a20 20 0 0040 0zM0 40a20 20 0 0140 0z"];
  return (
    <svg viewBox="0 0 120 120" aria-hidden className="block w-full">
      {tiles(seed).map(([back, shape, turn, fore], i) => (
        <g key={i} transform={`translate(${(i % 3) * 40} ${Math.floor(i / 3) * 40})`}><path d="M0 0H40V40H0z" fill={["#fffaf4", "var(--pale)", "var(--deep)"][back]} /><path d={shapes[shape]} transform={`rotate(${turn} 20 20)`} fill={["var(--deep)", "#3b1a0c", "var(--pale)"][fore === 0 && back === 2 ? 2 : fore === 2 && back === 1 ? 1 : fore]} /></g>
      ))}
    </svg>
  );
};
function Face({ panel: { kind, head, rows } }: { panel: Panel }) {
  const most = Math.max(1, ...rows.map(([, value]) => Number(value) || 0));
  const title = <p className="text-[1.375rem] leading-[1.02] font-extrabold tracking-[-0.04em]">{head}</p>;
  if (kind === "cover") return <><Motif seed={head} /><div className="mt-auto p-4">{title}{rows.map(([line], i) => <p key={i} className="mt-2 text-[0.9375rem] leading-snug">{line}</p>)}</div></>;
  if (kind === "quote") return <div className="flex h-full flex-col justify-center gap-3 bg-(--deep) p-4 text-[#fff]"><p className="text-[1.75rem] leading-[1.02] font-bold tracking-[-0.045em]">{head}</p>{rows.map(([line], i) => <p key={i} className="text-[0.9375rem]">{line}</p>)}</div>;
  return (
    <div className="flex h-full flex-col p-4">
      {title}
      {kind === "hours" && <dl className="mt-4">{rows.map(([when, what], i) => <div key={i} className="border-t-2 border-(--deep) py-2.5"><dt className="text-[1.25rem] leading-none font-extrabold tracking-[-0.04em] text-(--deep)">{when}</dt><dd className="mt-1 text-[0.9375rem] leading-snug">{up(what)}</dd></div>)}</dl>}
      {kind === "list" && <ul className="mt-4 grid gap-3">{rows.map(([line], i) => <li key={line + i} className="flex gap-2.5 text-[1rem] leading-snug"><span className="mt-1 size-3 shrink-0 rounded-full border-3 border-(--deep)" />{line}</li>)}</ul>}
      {kind === "bars" && (
        <>
          <p className="mt-3 text-[3rem] leading-none font-extrabold tracking-[-0.06em] text-(--deep)">{rows.reduce((sum, [, value]) => sum + Number(value), 0)}</p>
          <div className="mt-auto grid gap-3">{rows.map(([name, value], i) => <div key={i} className="text-[0.9375rem] leading-tight font-semibold"><span className="flex justify-between gap-2"><span className="truncate">{name}</span>{value}</span><span className={join("mt-1 block h-4 rounded-e-[4px] transition-[width] duration-500 motion-reduce:transition-none starting:w-0!", Number(value) === most ? "bg-(--deep)" : "bg-(--pale)")} style={{ width: `${(Number(value) / most) * 100}%` }} /></div>)}</div>
        </>
      )}
    </div>
  );
}

/** A panel, and all those that follow it, hinged to its edge: the fold is what holds them together. */
function Leaf({ panels, at = 0, turn }: { panels: readonly Panel[]; at?: number; turn: number }) {
  const panel = panels[at];
  if (!panel) return null;
  const shade = Math.sin((turn * Math.PI) / 180);
  return (
    <div className={join("absolute top-0 h-full w-full origin-left [transform-style:preserve-3d]", at ? "left-full [rotate:y_0deg] transition-[rotate] duration-900 ease-[cubic-bezier(0.3,0,0.1,1)] motion-reduce:transition-none starting:[rotate:y_-175deg]" : "left-0")} style={{ transform: `rotateY(${(at % 2 ? -1 : 1) * turn * (at ? 2 : 1)}deg)` }}>
      <div className="absolute inset-0 flex flex-col overflow-hidden bg-[#fffaf4]">
        <Face panel={panel} />
        <span className="absolute inset-0" style={{ background: at % 2 ? `linear-gradient(90deg, rgb(59 26 12 / ${0.16 * shade}), transparent 30%)` : `linear-gradient(90deg, rgb(59 26 12 / ${0.1 * shade}), rgb(59 26 12 / ${0.42 * shade}))` }} />
      </div>
      {/* The shadow on the ground follows the zigzag. */}
      <span className="absolute inset-x-0 top-full h-24 origin-top [transform:rotateX(-90deg)] bg-[linear-gradient(rgb(59_26_12/0.34),transparent)]" />
      <Leaf panels={panels} at={at + 1} turn={turn} />
    </div>
  );
}

const WIDE = 190;
function Before() {
  const host = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<string | null>(null);
  const [goal, setGoal] = useState(0);
  const [open, setOpen] = useState(100);
  const [ink, setInk] = useState<Tint>("brick");
  const [room, setRoom] = useState(780);
  const typed = Math.round(useGlide(goal, 2200));
  // The strawberry slices come in the middle of the text, the thanks at the end.
  const auto = NOTES.replace("yogurt 18", `yogurt 18${MORE.slice(0, typed)}`) + LAST.slice(0, Math.max(0, typed - MORE.length));
  const text = own ?? auto;
  const panels = sorted(text);
  const lines = text.split("\n").filter((line) => line.trim()).length;
  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // The angle of each fold is the one that fits every panel into the width.
  const long = Math.max(1, panels.length) * WIDE;
  const fits = Math.max(17, Math.min(50, (Math.acos(Math.min(1, (room - 24) / long)) * 180) / Math.PI));
  const turn = useGlide(fits + (86 - fits) * (1 - open / 100), 700);
  // On a tablet, rather than closing the folds too far, the sheet shrinks a little. On a phone, it scrolls.
  const size = room < 480 ? 1 : Math.max(0.8, Math.min(1, (room - 24) / (long * Math.cos((fits * Math.PI) / 180))));
  const total = size * long * Math.cos((turn * Math.PI) / 180);
  useTour(host, [[1700, () => setGoal(MORE.length)], [3000, () => setGoal(MORE.length + LAST.length)], [3600, () => setInk("fir")], [1700, () => setOpen(12)], [1300, () => { setInk("brick"); setOpen(100); }]], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto mt-10 max-w-[82rem] lg:mt-12">
      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[21rem_1fr]">
        <div className="relative">
          <p className="mb-3 text-[1.125rem]"><b className="font-extrabold">{lines} {lines === 1 ? "line" : "lines"}</b> in a jumble</p>
          <div className="relative rotate-[-1.6deg]">
            <span aria-hidden className="absolute -top-3 left-1/2 z-10 h-7 w-28 -translate-x-1/2 rotate-2 bg-[rgb(255_178_125/0.75)]" />
            <textarea
              value={text}
              onChange={(event) => setOwn(event.currentTarget.value)}
              spellCheck={false}
              aria-label="Your notes. An empty line opens a new panel."
              className="block h-[27rem] max-[22.4375rem]:h-[28.6875rem] w-full resize-none bg-[#fffdf6] bg-[linear-gradient(90deg,transparent_2.9rem,#f1a08a_2.9rem_calc(2.9rem+1.5px),transparent_calc(2.9rem+1.5px)),repeating-linear-gradient(transparent_0_1.625rem,#cfdbe6_1.625rem_1.6875rem)] bg-local pt-[1.6875rem] pr-5 pb-6 pl-[3.6rem] text-[1.0625rem] leading-[1.6875rem] tracking-[-0.01em] text-[#23407c] shadow-[0_26px_40px_-26px_rgb(59_26_12/0.7)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)"
            />
            <svg viewBox="0 0 120 120" aria-hidden className="pointer-events-none absolute right-3 bottom-4 size-28 fill-none stroke-[#8a4b1e] opacity-25"><circle cx="60" cy="60" r="50" strokeWidth="5" strokeDasharray="190 24 60 40" /><circle cx="61" cy="59" r="45" strokeWidth="1.5" /></svg>
          </div>
        </div>
        <div className="min-w-0">
          <p aria-live="polite" className="text-[1.125rem]">{panels.length ? <b className="font-extrabold">{panels.length} {panels.length > 1 ? "volets" : "panel"}</b> : "Write one line: it will make the cover"}{panels.length > 1 ? ", each in its place" : panels.length === 1 && ": the cover"}</p>
          <div ref={table} role="group" aria-label="The resulting leaflet" tabIndex={0} className="-mx-5 overflow-x-auto overflow-y-hidden px-5 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--ink) sm:mx-0 sm:px-0">
            <div className="relative h-[31rem] [perspective:1700px]" style={{ minWidth: total + 24, "--deep": INKS[ink][1], "--pale": INKS[ink][2] } as CSSProperties}>
              <div className="absolute top-10 h-[24rem] origin-left [transform-style:preserve-3d]" style={{ width: WIDE, left: `calc(50% - ${total / 2}px)`, transform: `rotateX(-9deg) scale3d(${size}, ${size}, ${size})` }}>
                <Leaf panels={panels} turn={turn} />
              </div>
            </div>
          </div>
          <div className="grid items-end gap-x-10 gap-y-3 sm:grid-cols-[1fr_auto]">
            <Dial label="Open the leaflet" shown={`${Math.round(open)}%`} value={open} min={0} max={100} onChange={setOpen} />
            <Choice label="Ink" options={(Object.keys(INKS) as Tint[]).map((key) => [key, INKS[key][0]] as const)} value={ink} onChange={setInk} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A sheet laid flat: its front, its back and what hangs from its edges. */
const Flap = ({ wide, side = "", turn = 0, lines = 3, children }: { wide: number; side?: string; turn?: number; lines?: number; children?: ReactNode }) => (
  <div className={join("h-full [transform-style:preserve-3d]", side === "right" ? "absolute top-0 left-full origin-left" : side === "left" ? "absolute top-0 right-full origin-right" : "relative")} style={{ width: wide, transform: `rotateY(${turn}deg)` }}>
    <span className="absolute inset-0 border-r border-[#efb78f] bg-[#fffaf4] p-2 [backface-visibility:hidden]"><span className="block h-9 bg-[#ffb27d]" />{Array.from({ length: lines }, (_, i) => <span key={i} className="mt-2 block h-1.5 bg-[#e9c6ac]" style={{ width: `${92 - ((i * 37) % 45)}%` }} />)}</span>
    <span className="absolute inset-0 [transform:rotateY(180deg)] bg-[#3b1a0c] [backface-visibility:hidden]"><span className="absolute inset-3 rounded-full bg-[#ffb27d] [clip-path:circle(30%)]" /></span>
    {children}
  </div>
);
/** A share of the gesture, between two moments: the folds don't all close together. */
const phase = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
/** What a panel this wide still takes up, seen from the front; nothing once folded over. */
const flat = (wide: number, turn: number) => wide * Math.max(0, Math.cos((turn * Math.PI) / 180));
function Folds() {
  const [goal, setGoal] = useState(38);
  const t = useGlide(goal, 500) / 100;
  // The second fold of the double parallel. Whatever is already folded stays on the first panel while it happens.
  const again = phase(t, 0.5, 1);
  // `shift` recenters the sheet as it closes.
  const kinds: readonly { name: string; text: string; shift: number; sheet: ReactNode }[] = [
    { name: "The accordion", text: "It opens in one gesture and stands up by itself.", shift: -flat(93, 84 * t), sheet: <Flap wide={62} turn={84 * t}><Flap wide={62} side="right" turn={-168 * t}><Flap wide={62} side="right" turn={168 * t}><Flap wide={62} side="right" turn={-168 * t} /></Flap></Flap></Flap> },
    { name: "The letter fold", text: "The panel that tucks in is cut two millimeters shorter, or it jams.", shift: (flat(80, 174 * phase(t, 0.45, 1)) - flat(77, 179 * phase(t, 0, 0.55))) / 2, sheet: <Flap wide={80}><Flap wide={77} side="right" turn={-179 * phase(t, 0, 0.55)} /><Flap wide={80} side="left" turn={174 * phase(t, 0.45, 1)} /></Flap> },
    { name: "The double parallel", text: "Folded in half, then in half again. It slips into a pocket.", shift: -(flat(62, 174 * again) + flat(124, 177 * phase(t, 0, 0.6))) / 2, sheet: <Flap wide={62}><Flap wide={62} side="right" turn={-174 * again}><Flap wide={62} side="right" turn={-177 * phase(t, 0, 0.6) - 3 * again}><Flap wide={62} side="right" turn={177 * again} /></Flap></Flap></Flap> },
    { name: "The gatefold", text: "Two doors that meet in the middle, for people who like surprises.", shift: 0, sheet: <Flap wide={124} lines={5}><Flap wide={61} side="left" turn={176 * t} /><Flap wide={61} side="right" turn={-176 * t} /></Flap> },
  ];
  return (
    <Part name="extra" tone="tint" className="overflow-hidden">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.4fr_1fr]">
        <Title>One sheet, four ways to close it</Title>
        <Dial label="Fold" shown={goal === 0 ? "Flat" : goal === 100 ? "Closed" : `${goal}%`} value={goal} min={0} max={100} onChange={setGoal} />
      </div>
      <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
        {kinds.map(({ name, text, shift, sheet }) => (
          <li key={name}>
            <div aria-hidden className="flex h-72 items-center justify-center [perspective:900px]"><div className="h-44 [transform-style:preserve-3d]" style={{ transform: `rotateX(24deg) rotateZ(-7deg) translateX(${shift}px)` }}>{sheet}</div></div>
            <h3 className="text-[1.375rem] font-bold tracking-[-0.03em]">{name}</h3>
            <p className="mt-1.5 max-w-72 leading-relaxed text-(--soft)">{text}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

const Plate = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 200 110" aria-hidden className="w-full max-w-56 fill-none stroke-(--ink) stroke-3 [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;

export function DepliantPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 stroke-(--ink) stroke-[1.5] [stroke-linejoin:round]"><path d="M2 5l7 3v13l-7-3z" className="fill-(--tint)" /><path d="M9 8l6-4v13l-6 4z" className="fill-(--card)" /><path d="M15 4l7 3v13l-7-3z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavSplit name="Dépliant" mark={mark} links={[["Try it", "#demo"], ["The route", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Unfold", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-6 pb-(--air) sm:px-8 lg:px-12 lg:pt-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-[clamp(3rem,6.6vw,5.875rem)] leading-[0.9] font-extrabold tracking-[-0.06em]">Your notes unfold by themselves</h1>
            <Lead className="mx-auto mt-5 max-w-[34em]!">Paste in what you have, however badly written. Dépliant finds the lists, the times and the numbers, and gives each idea its own panel.</Lead>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"><Go href="#debut">Unfold my notes</Go><Go kind="bare" href="#fonctions">How it goes about it</Go></p>
          </div>
          <Before />
        </section>
        <Steps
          tone="card"
          title="From jumble to mailbox"
          items={[
            { title: "Dump", text: "An email, a photo of the whiteboard, three lines dictated on the bus. The order doesn’t matter at all.", figure: <Plate><path d="M20 30c30-18 50 16 80-4s40 10 76-2M30 58c40 14 60-16 100 0M16 84c26-12 50 12 84-2s50 6 84-6" /></Plate> },
            { title: "Sort", text: "Lines that look alike move closer together. A time calls for a schedule, a number calls for a chart.", figure: <Plate><path d="M16 26h60M16 46h46M16 66h54M16 86h30" /><path d="M112 88V52h18v36zM138 88V24h18v64zM164 88V66h18v22z" className="fill-(--tint)" /></Plate> },
            { title: "Fold", text: "One idea per panel. If there are too many, the folds tighten; if one is missing, you are asked for it.", figure: <Plate><path d="M16 28l42 14v58L16 86zM100 28l42 14v58l-42-14z" className="fill-(--tint)" /><path d="M58 42l42-14v58l-42 14zM142 42l42-14v58l-42 14z" className="fill-(--paper)" /></Plate> },
            { title: "Slip", text: "Under a door, into a pocket or into a message. The same document, double-sided or on screen.", figure: <Plate><path d="M30 24h140v72H30z" className="fill-(--paper)" /><path d="M30 24l70 44 70-44" /><path d="M8 46h12M2 62h18M10 78h10" /></Plate> },
          ]}
        />
        <Folds />
        <ProofWall
          title="We found them in people’s pockets"
          voices={[
            { text: "“I pasted in the minutes of the meeting, mistakes included. Ten minutes later, parents were asking me who our designer was.”", who: "Maud Ferrandi", role: "Linden School" },
            { text: "“We had eleven pages of rules. Now there are four panels, and for the first time somebody read them.”", who: "Idriss Benali", role: "Marseuil swimming pool" },
            { text: "“It put my phone number in very big type. It was right.”", who: "Paulette Quéré", role: "End of the Road guesthouse" },
            { text: "“On Tuesdays I dictate the menu while peeling carrots. By noon, it’s on the tables.”", who: "Teo Marchetti", role: "Basil cafeteria" },
            { text: "“Three languages, a single fold. The German runs longer, so the panel widened without a word.”", who: "Jana Weiss", role: "Flax Museum" },
          ]}
          note="Sample testimonials: these people and these places do not exist."
        />
        <PlanVersus
          tone="card"
          title="A Sunday evening, with and without"
          sides={["With a word processor", "With Dépliant"]}
          rows={[
            ["The start", "A blank page, then choosing a typeface", "Your notes, just as they are"],
            ["The middle", "A table that runs onto the next page", "One empty line, and a panel opens"],
            ["The correction", "Everything moves down two lines", "The fold shifts, the rest doesn’t flinch"],
            ["Printing", "The back is upside down", "The back is right side up, we checked"],
            ["The price", "Your Sunday", "€9 per month, and nothing for the first leaflet"],
          ]}
          foot={<p className="mt-8"><Go href="#debut">Unfold my notes</Go></p>}
          note="The price covers as many leaflets as you like. The ones you have published stay online if you leave."
        />
        <FaqStack
          title="Fold by fold"
          items={[
            ["What if it gets it wrong?", "You correct it the way you correct any text: add a colon, a number, an empty line. The panel redoes itself as you type."],
            ["Does it rewrite my sentences?", "No. It adds a capital letter, adds up the numbers and tidies. Your words stay yours, “above all, the fries” included."],
            ["Can I print it at home?", "Yes, on A4 or A3, double-sided, with little marks that show where to fold. The accordion takes a bit of care."],
            ["Can you read it on a phone?", "The panels line up and you thumb through them. On screen as on paper, one idea at a time."],
          ]}
        />
        <EndField tone="tint" title="The first line is enough" lead="It will make the cover. The rest will come as you think of it." label="Your first line" hint="yard sale, Sunday, Washhouse Square" act="Make it a cover" done={(line) => `“${up(line)},” in big letters, on the first panel. Nothing was sent: this page is a demo.`} />
      </main>
      <FootColumns name="Dépliant" mark={mark} line="For everything that fits in a head and should fit in a pocket." links={[["Try it", "#demo"], ["The route", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Dépliant, its customers and its price are imaginary. The sorting of the notes is real: it happens in your browser, and nothing you write leaves it." />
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

/** The name in the center, as on a shopfront: the links share the two sides. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Main" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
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

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Notes of unequal lengths, laid out in columns. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
