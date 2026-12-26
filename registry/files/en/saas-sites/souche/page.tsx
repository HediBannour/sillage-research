"use client";

import "@fontsource-variable/libre-caslon-condensed/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eaf1ea",
  card: "#f8fbf7",
  ink: "#14283a",
  soft: "#495c66",
  line: "#c0d1c6",
  tint: "#125a66",
  onTint: "#ffffff",
  display: "'Libre Caslon Condensed Variable', 'Libre Caslon Condensed', 'Times New Roman', serif",
  text: "'Atkinson Hyperlegible Next Variable', 'Atkinson Hyperlegible Next', sans-serif",
  round: 4,
  press: 3,
  weight: 500,
  track: -0.03,
  lead: 1.1,
  size: 4.25,
};

// --- The register ------------------------------------------------------------
/** One million shares before the round. The new ones go to the investor, and to the team pool. */
const HOLDERS = [
  { name: "Nadia Ferrand", short: "Nadia", had: 450_000, ink: "#125a66", lobes: 7 },
  { name: "Tomas Reyer", short: "Tomas", had: 350_000, ink: "#14283a", lobes: 5 },
  { name: "Team pool", short: "Team", had: 100_000, ink: "#3f7d4f", lobes: 3 },
  { name: "Friends and family", short: "Friends", had: 100_000, ink: "#93621a", lobes: 3 },
  { name: "New investor", short: "Investor", had: 0, ink: "#b8375f", lobes: 4 },
] as const;
const OLD = 1_000_000;
const RESERVE = 100_000;
interface Round {
  /** The amount raised, the value of the company before it, and the team's share after, from 0 to 1. */
  raise: number;
  worth: number;
  pool: number;
}
/** Everyone's shares after the round. `late`: the pool grows after the investor, and everyone pays for it. */
function issue({ raise, worth, pool }: Round, late = false): readonly number[] {
  const others = OLD - RESERVE;
  const stake = raise / (worth + raise);
  const fresh = late ? (OLD * raise) / worth : 0;
  const total = late ? Math.max((others + fresh) / (1 - pool), OLD + fresh) : Math.max(others / (1 - pool - stake), OLD / (1 - stake));
  const theirs = late ? fresh : total * stake;
  return [450_000, 350_000, total - others - theirs, 100_000, theirs];
}
const sum = (parts: readonly number[]) => parts.reduce((all, one) => all + one, 0);
const whole = (value: number) => Math.round(value).toLocaleString("en-US");
const euros = (value: number, digits = 0) => `€${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const points = (part: number) => (part * 100).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = (part: number) => `${points(part)}%`;

// --- The engraving -----------------------------------------------------------
/** The security background: eight swells offset by an eighth of a turn, which join up on every side. */
const WAVES = Array.from({ length: 10 }, (_, i) => Array.from({ length: 25 }, (_, x) => `${x ? "L" : "M"}${x * 8} ${((i - 1) * 9 + 7 * Math.sin(((x / 24) * 2 + (i - 1) / 4) * Math.PI)).toFixed(1)}`).join("")).join("");
const Paper = () => (
  <svg aria-hidden className="absolute inset-0 -z-10 size-full"><pattern id="souche-fond" width="192" height="72" patternUnits="userSpaceOnUse"><path d={WAVES} fill="none" className="stroke-(--line)" strokeWidth=".8" /></pattern><rect width="100%" height="100%" fill="url(#souche-fond)" /></svg>
);
/** A braid: offset sine waves, pinched at both ends. One per holder. */
const pinch = (u: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.42;
const braid = (from: number, to: number, lobes: number) =>
  Array.from({ length: 12 }, (_, k) => Array.from({ length: 57 }, (_, i) => `${i ? "L" : "M"}${(from + ((to - from) * i) / 56).toFixed(1)} ${(50 + 44 * pinch(i / 56) * Math.sin(2 * Math.PI * ((lobes * i) / 56 + k / 12))).toFixed(1)}`).join("")).join("");

function Rosette({ parts, lit }: { parts: readonly number[]; lit: number | null }) {
  const host = useRef<HTMLDivElement>(null);
  useDrawing(host, (c, { width, height, dpr, time, still }) => {
    const [R, total] = [Math.min(width, height) / 2 - 2 * dpr, sum(parts)];
    const slow = still ? 0 : time * 0.05;
    c.translate(width / 2, height / 2);
    // When small, the engraving takes fewer threads, and finer ones: otherwise it clogs up.
    const fine = Math.min(1, Math.max(0.55, R / (300 * dpr)));
    c.lineWidth = 0.95 * dpr * fine;
    c.lineJoin = "round";
    const curve = (from: number, to: number, points: number, radius: (u: number) => number) => {
      c.beginPath();
      for (let i = 0; i <= points; i++) {
        const [u, a] = [i / points, from + ((to - from) * i) / points - Math.PI / 2];
        c.lineTo(Math.cos(a) * radius(u), Math.sin(a) * radius(u));
      }
      c.stroke();
    };
    // One lace outside, one inside: two chains of small loops.
    c.strokeStyle = "#125a66";
    for (const [at, high, loops] of [[0.972, 0.026, 96], [0.5, 0.016, 60]] as const) for (const turn of [0, 0.5, 0.25, 0.75]) curve(0, Math.PI * 2, loops * 9, (u) => R * (at + high * Math.sin(2 * Math.PI * (loops * u + turn))));
    // Each name sits in the middle of its share. Two neighbors that are too close move apart along the ring.
    let end = 0;
    const names = HOLDERS.map((_, h) => {
      const part = (parts[h] ?? 0) / total;
      end += part;
      return { part, angle: (end - part / 2) * Math.PI * 2 };
    });
    const seated = names.filter(({ part }) => part > 0.035);
    for (let pass = 0; pass < 12; pass++) {
      seated.forEach((name, i) => {
        const next = seated[(i + 1) % seated.length] ?? name;
        const tight = 0.73 - ((next.angle - name.angle + Math.PI * 2) % (Math.PI * 2));
        if (next === name || tight <= 0) return;
        name.angle -= tight / 2;
        next.angle += tight / 2;
      });
    }
    let from = 0;
    HOLDERS.forEach(({ ink, lobes, short }, h) => {
      const { part, angle } = names[h] ?? { part: 0, angle: 0 };
      const to = from + part * Math.PI * 2;
      c.globalAlpha = lit === null || lit === h ? 1 : 0.16;
      c.strokeStyle = ink;
      const points = Math.max(24, Math.round(part * 620));
      // Two crossed braids, with different pitches: their moiré makes the engraving.
      const [first, second] = [Math.round(20 * fine), Math.round(14 * fine)];
      for (let k = 0; k < first; k++) curve(from, to, points, (u) => R * (0.73 + 0.195 * pinch(u) * Math.sin(2 * Math.PI * (lobes * u + k / first + slow))));
      for (let k = 0; k < second; k++) curve(from, to, points, (u) => R * (0.73 + 0.165 * pinch(u) * Math.sin(2 * Math.PI * (lobes * 1.62 * u - k / second - slow * 1.4)) * Math.cos(Math.PI * (lobes * u * 0.5))));
      if (part > 0.035) {
        c.fillStyle = ink;
        c.textAlign = "center";
        // When small, the rosette pulls its names in: they don't touch the lace.
        const far = R * (R < 230 * dpr ? 0.32 : 0.37);
        const [x, y] = [Math.sin(angle) * far, -Math.cos(angle) * far];
        const size = Math.max(R * 0.048, 11.5 * dpr);
        const step = Math.max(R * 0.06, size) / 2;
        c.font = `700 ${R * 0.088}px 'Libre Caslon Condensed Variable', serif`;
        c.fillText(percent(part), x, y + R * 0.045 - step);
        c.font = `500 ${size}px 'Atkinson Hyperlegible Next Variable', sans-serif`;
        c.fillText(short, x, y + R * 0.045 + step);
      }
      from = to;
    });
    c.globalAlpha = 1;
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

function Register() {
  const host = useRef<HTMLElement>(null);
  const [raise, setRaise] = useState(1_500_000);
  const [worth, setWorth] = useState(6_000_000);
  const [pool, setPool] = useState(12);
  const [lit, setLit] = useState<number | null>(null);
  const after = issue({ raise, worth, pool: pool / 100 }).map(Math.round);
  const total = sum(after);
  const shown = issue({ raise: useGlide(raise, 900), worth: useGlide(worth, 900), pool: useGlide(pool, 900) / 100 });
  const [nadia = 0, , team = 0, , theirs = 0] = after;
  const value = (next: number) => {
    setWorth(next);
    setRaise(Math.min(raise, next));
  };
  useTour(host, [[2200, () => setRaise(3_000_000)], [2400, () => value(12_000_000)], [2400, () => setPool(18)], [2600, () => { setRaise(1_500_000); setWorth(6_000_000); setPool(12); }]], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden px-5 sm:px-8 lg:px-12">
      <Paper />
      <div id="demo" data-part="demo" className="relative mx-auto grid max-w-(--wide) grid-cols-[minmax(0,1fr)] gap-x-12 pt-8 pb-16 lg:grid-cols-[1fr_1fr] lg:grid-rows-[auto_1fr_auto] lg:pt-13">
        <h1 className="relative z-10 font-(family-name:--display) text-[clamp(3.25rem,20vw,7rem)] leading-[0.88] font-medium tracking-[-0.055em] whitespace-nowrap lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:text-[clamp(7rem,11.6vw,11rem)] lg:leading-[0.94]">Who owns<br />the company?</h1>
        {/* The rosette runs off to the right, the headline stops at its edge. */}
        <div className="relative mt-8 aspect-square w-full justify-self-center max-lg:max-w-[34rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-me-[min(9.8rem,8vw)] lg:-mt-6 lg:w-[min(38rem,42vw)] lg:justify-self-end">
          <Rosette parts={shown} lit={lit} />
          <p className="absolute inset-0 m-auto h-fit w-[30%] text-center leading-tight text-(--soft) max-sm:hidden lg:max-[1239px]:hidden">It is worth<br /><b className="font-(family-name:--display) text-[1.750rem] font-semibold text-(--ink) tabular-nums">{euros(worth + raise)}</b><br />after the round</p>
        </div>
        <div className="mt-8 lg:col-start-1 lg:row-start-2 lg:mt-14">
          <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.5rem,2.1vw,1.875rem)] leading-[1.24]">An investor brings <b className="font-bold">{euros(raise)}</b> to a company valued at <b className="font-bold">{euros(worth)}</b>, and comes in at {percent(theirs / total)}. Nadia keeps her {whole(450_000)}&nbsp;shares and goes from 45% to <b className="font-bold">{percent(nadia / total)}</b>.</p>
          <div className="mt-6 grid gap-x-10 gap-y-2 sm:grid-cols-2">
            <Dial label="Amount raised" shown={euros(raise)} value={raise} min={100_000} max={Math.min(5_000_000, worth)} step={100_000} onChange={setRaise} />
            <Dial label="Value before the round" shown={euros(worth)} value={worth} min={1_000_000} max={20_000_000} step={500_000} onChange={value} />
            <Dial label="Team pool, after" shown={`${pool}%`} value={pool} min={10} max={20} onChange={setPool} />
            <p className="self-center"><Go href="#debut">Open a register</Go></p>
          </div>
        </div>
        <table className="mt-10 w-full border-collapse bg-(--card)/70 tabular-nums lg:col-span-2 lg:col-start-1">
          <caption className="sr-only">The share register, before and after the round</caption>
          <thead><tr className="border-b-2 border-(--ink) text-[0.9375rem]">{["Holder", "Shares", "Before", "After"].map((head, i) => <th key={head} scope="col" className={join("px-1.5 py-3 font-semibold sm:px-4", i ? "text-end" : "text-start", i === 2 && "max-[22rem]:hidden")}>{head}</th>)}<th scope="col" className="px-4 text-end font-semibold max-md:hidden">Numbers of the shares received</th></tr></thead>
          <tbody>
            {HOLDERS.map(({ name, had, ink, lobes }, h) => {
              const now = after[h] ?? 0;
              // Shares are numbered in sequence: the pool first, then the investor.
              const first = OLD + 1 + (h === 4 ? team - RESERVE : 0);
              return (
                <tr key={name} onPointerEnter={() => setLit(h)} onPointerLeave={() => setLit(null)} className="border-b border-(--line) text-[1.0625rem] sm:text-[1.125rem]">
                  <th scope="row" className="px-1.5 py-3 text-start font-semibold sm:px-4"><span className="flex items-center gap-4"><svg viewBox="0 0 160 100" aria-hidden className="h-7 w-11 shrink-0 max-sm:hidden"><path d={braid(0, 160, lobes / 2.5)} fill="none" stroke={ink} strokeWidth="2.2" /></svg>{name}</span></th>
                  <td className="px-1.5 py-3 text-end whitespace-nowrap sm:px-4">{whole(now)}</td>
                  <td className="px-1.5 py-3 text-end whitespace-nowrap text-(--soft) max-[22rem]:hidden sm:px-4">{had ? percent(had / OLD) : "0%"}</td>
                  <td className="px-1.5 py-3 text-end font-bold whitespace-nowrap sm:px-4">{percent(now / total)}</td>
                  <td className="px-4 py-3 text-end text-[#b8375f] max-md:hidden">{now > had ? `${whole(first)} to ${whole(first + now - had - 1)}` : <span className="text-(--soft)">None</span>}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr className="text-[1.0625rem] sm:text-[1.125rem]"><th scope="row" className="px-1.5 py-3 text-start font-semibold sm:px-4">Total</th><td className="px-1.5 text-end font-bold whitespace-nowrap sm:px-4">{whole(total)}</td><td colSpan={3} className="px-1.5 text-end whitespace-nowrap text-(--soft) max-[22rem]:whitespace-normal max-sm:text-[0.9375rem] max-[22rem]:text-[0.8125rem] sm:px-4">at&nbsp;{euros(theirs ? raise / theirs : 0, 2)} per&nbsp;share</td></tr></tfoot>
        </table>
      </div>
    </section>
  );
}

/** The same sentence, one line higher or lower in the contract: both splits are calculated. */
function Clause() {
  const [pool, setPool] = useState(18);
  const [who, setWho] = useState<"0" | "1" | "4">("0");
  const round: Round = { raise: 1_500_000, worth: 6_000_000, pool: pool / 100 };
  const ways = [issue(round), issue(round, true)].map((parts) => parts.map((one) => one / sum(parts)));
  const [first = 0, second = 0] = ways.map((way) => way[Number(who)] ?? 0);
  const gap = second - first;
  return (
    <Part name="extra" id="clause" tone="card">
      <div className="grid gap-x-20 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>Who pays for the pool? That sentence is worth gold</Title>
          <Lead className="mt-5">Everyone agrees on keeping shares for future employees. But if the contract creates them before the investor, only the original owners squeeze together. After the investor, everyone makes a little room.</Lead>
        </div>
        <div className="grid content-end gap-4">
          <Dial label="Team pool" shown={`${pool}%`} value={pool} min={10} max={20} onChange={setPool} />
          <Choice label="Whose share to watch" options={[["0", "Nadia"], ["1", "Tomas"], ["4", "The investor"]]} value={who} onChange={setWho} />
        </div>
      </div>
      {["Pool created before the investor", "Pool created after the investor"].map((title, way) => {
        let from = 0;
        return (
          <figure key={title} className="mt-10">
            <figcaption className="flex items-end justify-between gap-x-6 text-[1.125rem] leading-snug"><span>{title}</span><b className="font-(family-name:--display) text-[1.75rem] leading-none font-semibold tabular-nums">{percent(ways[way]?.[Number(who)] ?? 0)}</b></figcaption>
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden className="mt-3 h-20 w-full fill-none sm:h-24">
              {HOLDERS.map(({ name, ink, lobes }, h) => {
                const start = from;
                from += (ways[way]?.[h] ?? 0) * 1000;
                return <path key={name} d={braid(start, from, lobes / 2)} stroke={ink} vectorEffect="non-scaling-stroke" className="[stroke-width:0.7] transition-opacity duration-200 sm:[stroke-width:1.1]" opacity={String(h) === who ? 1 : 0.28} />;
              })}
            </svg>
          </figure>
        );
      })}
      <p aria-live="polite" className="mt-8 max-w-[34em] font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.2]">{Math.abs(gap) < 0.0005 ? "The pool doesn’t move: where the sentence sits changes nothing." : `One line lower, ${who === "0" ? "Nadia gains" : who === "1" ? "Tomas gains" : "the investor gives up"} ${points(Math.abs(gap))}\u00a0point${Math.abs(Math.abs(gap) - 0.01) < 0.0005 ? "" : "s"}, or ${euros(Math.round((Math.abs(gap) * 7_500_000) / 100) * 100)} of a company worth €${whole(7_500_000)}.`}</p>
    </Part>
  );
}

export function SouchePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M1 3h6v18H1zM10 3h13v18H10z" className="fill-(--tint)" /><path d="M8.5 2v20" className="stroke-(--ink)" strokeDasharray="1.5 1.5" /><path d="M13 12c2-5 5 5 7 0-2-5-5 5-7 0z" fill="none" stroke="#fff" strokeWidth="1.3" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Souche" mark={mark} links={[["The register", "#demo"], ["What it keeps", "#fonctions"], ["The clause", "#clause"], ["Pricing", "#tarifs"]]} notes={["A round, down to the share", "Numbers, options, votes", "Who pays for the pool", "Free for two"]} act={["Open a register", "#debut"]} />
      <main>
        <Register />
        <Spec
          title="Everything memory rounds off"
          lead="A spreadsheet says what you believe. A register says what you signed."
          items={[
            { title: "One number per share", text: "Sold, given or inherited, it keeps its own. You can trace its history back to day one." },
            { title: "Promises, counted", text: "Options, warrants, shares to come: what everyone owns, and what they would own if everybody exercised their rights." },
            { title: "Shareholder meetings without the binder", text: "Notices, proxies, votes by number of shares. The minutes write themselves, someone reads them over." },
            { title: "To each their line", text: "An employee sees her options and their vesting schedule. She sees nothing of her neighbor’s, and vice versa." },
            { title: "Today’s copy", text: "The lawyer gets this morning’s register, dated, and not the one from the last email." },
          ]}
        />
        <Clause />
        <ProofLedger
          title="Registers opened with us"
          heads={["The company", "What its register has seen", "On the register"]}
          rows={[
            ["Larose Foundry", "One inheritance, three cousins, no argument over the figures", "7\u00a0names"],
            ["Ondine Biology", "Two funding rounds and a bigger pool", "31\u00a0names"],
            ["Washhouse Cooperative", "One share per person, and one hundred and twelve people", "112\u00a0names"],
            ["Thousand Steps Studio", "A partner leaves, bought out in a week", "4\u00a0names"],
          ]}
          note="Sample companies: none of them exist."
        />
        <PlanTable
          tone="card"
          title="The price follows the number of names"
          heads={[{ name: "Notebook", price: "€0" }, { name: "Register", price: "€39" }, { name: "Practice", price: "€120" }]}
          rows={[
            { label: "Holders", cells: ["5", "50", "Unlimited"] },
            { label: "Rounds simulated", cells: ["Unlimited", "Unlimited", "Unlimited"] },
            { label: "Numbered shares", cells: [true, true, true] },
            { label: "Options and vesting", cells: [false, true, true] },
            { label: "Meetings and votes", cells: [false, true, true] },
            { label: "Several companies", cells: [false, false, true] },
          ]}
          act="Open a register"
          note="Per month, before tax. You change columns when one name too many arrives, not before."
        />
        <FaqOpen
          title="Before you sign"
          items={[
            ["Is losing points losing?", "It is having a smaller share of a bigger company. Souche gives you both numbers and recommends neither."],
            ["Do I still need a lawyer?", "Yes. Souche counts, the lawyer reads. The bylaws and the shareholders’ agreement are still the lawyer’s business."],
            ["Why this name?", "Certificates used to be torn out of a book. The stub stayed at the head office: that was the “souche,” and its cut edge proved that the certificate was genuine."],
            ["And those engraved braids?", "They discouraged forgers: a machine drew them, and no hand could redo them. Here, their pattern follows your shares."],
            ["There are only two of us.", "A two-line register is a quick read. There is no better time to open one."],
            ["Can we bring in an old spreadsheet?", "Yes, one transaction at a time. When a sum doesn’t add up, we show you the line."],
          ]}
        />
        <EndQuiet tone="tint" title="Count yourselves while you are few" act={["Open a register", "#haut"]} />
      </main>
      <div className="pt-12"><FootColophon name="Souche" mark={mark} links={[["The register", "#demo"], ["The clause", "#clause"], ["Pricing", "#tarifs"]]} note="Demo page. Souche, its customers and the people on the register are imaginary. The dilution, the numbers and both clauses are calculated to the share, and the engraving is drawn from what each person holds. Nothing here is investment advice." /></div>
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

/** A table of contents at the top of the page: each entry says what it holds. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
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

/** One sentence, one link, a lot of white space. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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

/** The colophon of a book: everything in one paragraph. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Everything is open: nothing to unfold, you skim. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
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

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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

/**
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Mounts a 2D scene in `host`, which must be positioned. */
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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
