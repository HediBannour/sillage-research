"use client";

import "@fontsource-variable/big-shoulders/index.css";
import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffb39f",
  card: "#ffd6c9",
  ink: "#16184a",
  soft: "#453f66",
  line: "#ee8a72",
  tint: "#16184a",
  onTint: "#fff1e9",
  display: "'Big Shoulders Variable', 'Big Shoulders', Impact, sans-serif",
  text: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  round: 6,
  press: 4,
  weight: 850,
  track: -0.01,
  lead: 1.02,
  size: 4.5,
};

interface Town {
  name: string;
  /** The currency on the coin, then next to an amount. */
  face: string;
  sign: string;
  rate: number;
  digits: number;
  said: string;
  /** What can be made out in the distance, then its roofs. The ground is at y = 300. */
  back: string;
  roofs: string;
}
const TOWNS: Record<"london" | "york" | "tokyo" | "dakar", Town> = {
  london: { name: "London", face: "£", sign: "£", rate: 0.86, digits: 2, said: "example rate", back: "M150 300v-84h26v-18h9v18h27v-26l24-18 24 18v26h26v-30h9v30h75v84zM390 300V196h30v-22h9v22h70v-44h9v22h40v-14l30-20 30 20v140z", roofs: "M150 300V252h40v-14h32V112h-5V94h5l22-50 22 50h5v18h-5v126h36v-20h30v82h80V176h6v-14c0-30 18-46 38-49v-13h4V72h6v28h4v13c20 3 38 19 38 49v14h6v124h60V128h6l8-34 8 34h12l8-34 8 34h12v172z" },
  york: { name: "New York", face: "$", sign: "$", rate: 1.12, digits: 2, said: "example rate", back: "M150 300V118h34V96h22v204zM290 300V92h22V64h8v28h24v208zM404 300V108h26v192zM520 300V78h22V46h7v32h33v222zM640 300V70h60v230z", roofs: "M150 300V170h44v26h10v-6h10v-62h12V84h10V58h6V20h4v38h6v26h10v44h12v62h10v-24l48-36v148h62V172h50v-22h8v-38c0-30 20-44 24-84h4c4 40 24 54 24 84v38h8v-20h46v170h68V104h70v196z" },
  tokyo: { name: "Tokyo", face: "¥", sign: "¥", rate: 165, digits: 0, said: "example rate", back: "M59 300 225 96q18-12 38 0L429 300z", roofs: "M150 300v-44h50v44h6L239 122h-8v-12h9l3-74h2l3 74h9v12h-8l33 178h14v-60h36v60h112V166h-26q22-4 28-22h16v-12h-22q20-4 26-20h12v-12h-18q18-4 24-18h10V42h4v40h10q6 14 24 18h-18v12h12q6 16 26 20h-22v12h16q6 18 28 22h-26v134h70V214h60v86z" },
  dakar: { name: "Dakar", face: "CFA", sign: "CFA", rate: 655.957, digits: 0, said: "fixed rate", back: "M150 300v-62q18-9 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0v62z", roofs: "M150 300c40-60 60-86 76-88l6-116h-6V84h6V70q12-14 24 0v14h6v12h-6l6 116c22 6 48 40 66 70v18h93V92h-4v-8h4l6-34 6 34h4v8h-4v94c4-22 18-30 24-40 6 10 20 18 24 40V92h-4v-8h4l6-34 6 34h4v8h-4v208h58c2-40 0-70-6-90-20-4-40-2-52-16 18 6 34 4 48 2-6-14-22-16-28-34 14 12 26 14 34 26 2-16-2-28 4-40 6 14 4 28 6 42 10-14 24-14 36-28-4 20-20 24-28 38 14 0 28 2 44-6-12 16-30 14-46 20-4 24-4 50-2 86z" },
};
type Place = keyof typeof TOWNS;
const PLACES = Object.keys(TOWNS) as Place[];
const euros = (cents: number) => `€${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
/** Thirty-five cents, plus 0.42%: an amount in euros, fees in cents. */
const toll = (amount: number) => Math.round(35 + amount * 0.42);
const landed = (cents: number, { rate, digits, sign }: Town) => `${sign}${sign[1] ? "\u00a0" : ""}${((cents / 100) * rate).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

// --- The coin ---------------------------------------------------------------
/** Two bays make exactly one turn: the coin rolls without slipping and comes to rest upright. */
const BAY = 244;
const R = (2 * BAY) / (2 * Math.PI);
/** The notch opens at the top right. */
const TILT = 0.75;
const rim = (angle: number, r: number) => `${(r * Math.sin(angle)).toFixed(2)} ${(-r * Math.cos(angle)).toFixed(2)}`;
/** A coin missing `part`, from 0 to 1: the angle removed is the exact share of the fees. */
function Coin({ face, part, r = R, size = 0.95 }: { face: string; part: number; r?: number; size?: number }) {
  // An arc whose two ends meet is not drawn: the whole coin keeps a hair's breadth of gap.
  const a = Math.max(part, 0.0005) * Math.PI;
  const ring = (radius: number) => `L${rim(TILT + a, radius)}A${radius} ${radius} 0 1 1 ${rim(TILT - a, radius)}`;
  return (
    <>
      <path d={`M0 0${ring(r)}z`} fill="#fff1e9" />
      <path d={ring(r - 2.5).replace("L", "M")} fill="none" stroke="#16184a" strokeWidth="5" />
      <path d={ring(r * 0.84).replace("L", "M")} fill="none" stroke="#ee8a72" strokeWidth={r * 0.07} strokeDasharray={`${r * 0.03} ${r * 0.05}`} />
      <text y={r * size * 0.36} textAnchor="middle" fill="#16184a" className="font-(family-name:--display)" style={{ fontSize: r * size, fontWeight: 900 }}>{face}</text>
    </>
  );
}
const slice = (part: number, r = R) => `M0 0L${rim(TILT - part * Math.PI, r)}A${r} ${r} 0 0 1 ${rim(TILT + part * Math.PI, r)}z`;

/** A rusticated column: a round drum, a square block, and again. */
const Column = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-48 0h96v13h-96zM-40 13h80l-9 16h-62zM-42 284h84v16h-84z" fill="#fff1e9" />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const half = i % 2 ? 38 : 29;
      return <g key={i} transform={`translate(0 ${29 + i * 42.5})`}><rect x={-half} width={half * 2} height="42.5" fill="#ffd6c9" /><rect x={half * 0.3} width={half * 0.7} height="42.5" fill="#f5977f" /><rect x={-half} width={half * 0.24} height="42.5" fill="#fff1e9" /><rect x={-half} y="40.5" width={half * 2} height="2" fill="#16184a" opacity=".55" /></g>;
    })}
  </g>
);

/** The city gate. On the left the countryside, on the right the roofs of the chosen city, in the middle the clerk. */
function Portico({ place, part, run }: { place: Place; part: number; run: number }) {
  const [moving, turning, keeping] = ["roule", "tourne", "garde"].map((name) => (run ? `octroi-${name} 2.6s cubic-bezier(.5,0,.35,1)` : undefined));
  return (
    <svg viewBox="-700 0 1400 300" preserveAspectRatio="xMidYMax slice" aria-hidden className="block h-full w-full [--reach:244px] [--spin:-360deg] md:[--reach:488px] md:[--spin:-720deg]">
      <style href="octroi" precedence="low">{"@keyframes octroi-roule{from{translate:calc(var(--reach)*-1)}}@keyframes octroi-tourne{from{rotate:var(--spin)}}@keyframes octroi-regard{from{translate:-3px}}@keyframes octroi-garde{0%,55%{opacity:0}56%{opacity:1}}"}</style>
      <clipPath id="octroi-before"><path d="M-700 0H0v300h-700z" /></clipPath>
      <clipPath id="octroi-after"><path d="M0 0h700v300H0z" /></clipPath>
      <path d="M-700 0h1400v300h-1400z" fill="#ffa48d" />
      <path d="M-700 0h1400v110h-1400z" fill="#ffb39f" />
      <circle cx="-420" cy="118" r="66" fill="#fff1e9" />
      <path d="M-700 210c90-50 190-46 290-10s180 20 260-14v114h-550z" fill="#ee8a72" />
      <path d="M-700 256c120-34 250-20 340 0s140 10 210-12v56h-550z" fill="#d96f5a" />
      <path d="M-322 300c-18-70-12-150 4-206 16 56 22 136 4 206zM-286 300c-14-54-10-120 4-168 14 48 18 114 4 168zM-196 300c-18-74-12-164 4-226 16 62 22 152 4 226zM-560 300v-74l22-54 22 54v14h44v60zM-664 300c-16-60-10-130 4-180 14 50 20 120 4 180z" fill="#16184a" />
      <g key={place} className="transition-[translate] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none starting:translate-y-[300px]">
        <path d={TOWNS[place].back} fill="#ee8a72" />
        {place === "tokyo" && <path d="M179 152 225 96q18-12 38 0l46 56-28-10-22 14-26-14-22 12z" fill="#fff1e9" />}
        <path d={TOWNS[place].roofs} fill="#16184a" />
      </g>
      {/* The booth and its clerk, who follows the coin with his eyes. */}
      <path d="M-122 0h244v300h-244z" fill="#16184a" />
      <path d="M-80 212V92a80 62 0 01160 0v120z" fill="#ffb39f" />
      <g fill="#16184a">
        <path d="M-48 212v-14c0-24 20-34 48-34s48 10 48 34v14z" />
        <ellipse cy="132" rx="21" ry="27" fill="#ffe3d9" />
        <path d="M-24 118V92q24-9 48 0v26zM-27 118h54l7 8q-34-9-68 0zM0 142c-9-7-24-2-29 9 11 2 23 0 29-5 6 5 18 7 29 5-5-11-20-16-29-9z" />
        <path d="M-24 108h48v7h-48z" fill="#ee8a72" />
        <g key={run} style={{ translate: run ? "3px" : "-3px", animation: moving?.replace("roule", "regard") }} className="motion-reduce:animate-none!"><circle cx="-8" cy="131" r="2.6" /><circle cx="8" cy="131" r="2.6" /></g>
      </g>
      <path d="M-92 212H92v13H-92z" fill="#fff1e9" />
      {run > 0 && <g key={`part-${run}`} transform="translate(58 212)" className="motion-reduce:animate-none!" style={{ animation: keeping }}><path d={slice(part)} transform={`rotate(${(-TILT * 180) / Math.PI})`} fill="#fff1e9" stroke="#16184a" strokeWidth="1.5" /></g>}
      {/* The same coin twice: whole before the gate, cut and exchanged after. */}
      {(["before", "after"] as const).map((side) => (
        <g key={side} clipPath={`url(#octroi-${side})`}>
          <g key={run} className="motion-reduce:animate-none!" style={{ translate: run ? "var(--reach)" : "calc(var(--reach) * -1)", animation: moving }}>
            <ellipse cy="297" rx={R * 0.8} ry="6" fill="#16184a" opacity=".45" />
            <g transform={`translate(0 ${297 - R})`}>
              <g className="motion-reduce:animate-none!" style={{ animation: turning }}>{side === "before" ? <Coin face="€" part={0} /> : <Coin face={TOWNS[place].face} part={part} size={TOWNS[place].face.length > 1 ? 0.62 : 0.95} />}</g>
              <path d={`M${rim(3.4, R)}A${R} ${R} 0 0 0 ${rim(1.45, R)}A${R * 1.2} ${R * 1.2} 0 0 1 ${rim(3.4, R)}`} fill="#ee8a72" opacity=".7" />
            </g>
          </g>
        </g>
      ))}
      {[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((at) => <Column key={at} x={at * BAY} />)}
    </svg>
  );
}

function Gate() {
  const host = useRef<HTMLElement>(null);
  const [amount, setAmount] = useState(1_000);
  const [place, setPlace] = useState<Place>("london");
  const [run, setRun] = useState(0);
  const town = TOWNS[place];
  const fee = toll(amount);
  const left = amount * 100 - fee;
  const shown = useGlide(fee, 450);
  const go = (to: Place) => {
    setPlace(to);
    setRun((old) => old + 1);
  };
  useTour(host, [[1400, () => go("london")], [4300, () => go("tokyo")], [4300, () => setAmount(200)], [1500, () => go("dakar")]], 0.3);
  return (
    <section ref={host} data-part="hero" className="overflow-hidden bg-[repeating-conic-gradient(from_0deg_at_50%_34rem,#ffb39f_0_5deg,#ffa892_5deg_10deg)] pt-5">
      <div id="demo" data-part="demo" className="scroll-mt-16">
        <div className="mx-auto max-w-[90rem] sm:px-5">
          <div className="relative">
            <svg viewBox="0 0 1400 170" preserveAspectRatio="none" aria-hidden className="block h-[clamp(7.5rem,12.4vw,11rem)] w-full"><path d="M0 170 700 0l700 170z" fill="#fff1e9" /><path d="M88 158 700 15l612 143z" fill="#ee8a72" /><path d="M112 158 700 26l588 132z" fill="#ffd6c9" /></svg>
            <p className="absolute inset-x-0 bottom-[11%] text-center font-(family-name:--display) leading-[0.8] font-black tabular-nums"><span aria-hidden className="text-[clamp(2.75rem,7.6vw,6.75rem)]">{euros(Math.round(shown))}</span><span aria-live="polite" className="sr-only">{euros(fee)}</span><span className="ms-2 align-[0.1em] text-[clamp(1.125rem,2vw,1.75rem)] font-bold max-sm:ms-0 max-sm:block max-sm:pt-1.5">in fees, that’s all</span></p>
          </div>
          <div className="border-y-[10px] border-[#fff1e9] bg-(--card) px-3 pt-[clamp(1rem,1.7vw,1.75rem)] pb-3 shadow-[inset_0_3px_0_#ee8a72,inset_0_-3px_0_#ee8a72]">
            <h1 className="text-center font-(family-name:--display) text-[clamp(3rem,14.8vw,5.5rem)] leading-[1.02] font-black uppercase lg:leading-[0.84] lg:text-[clamp(3.5rem,6.55vw,5.95rem)] lg:whitespace-nowrap">The fees are written on the gate</h1>
          </div>
          <div aria-hidden className="h-3.5 bg-[repeating-linear-gradient(90deg,#fff1e9_0_16px,#ee8a72_16px_28px)]" />
          <div className="h-[clamp(12rem,21vw,19rem)]"><Portico place={place} part={fee / (amount * 100)} run={run} /></div>
          <div aria-hidden className="relative z-10 h-4 bg-[#fff1e9] shadow-[inset_0_-3px_0_#ee8a72] sm:-mx-3" />
        </div>
        <div aria-hidden className="h-4 bg-[#ffd6c9] shadow-[inset_0_-3px_0_#ee8a72]" />
        <div style={TONES.tint} className="px-5 pt-8 pb-12 sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) gap-x-20 gap-y-8 lg:grid-cols-[1fr_1.05fr]">
            <div className="grid content-start gap-5 text-[1.0625rem]">
              <Dial label="You send" shown={euros(amount * 100)} value={amount} min={20} max={3_000} step={10} onChange={setAmount} />
              <Choice label="Destination" options={PLACES.map((one) => [one, TOWNS[one].name] as const)} value={place} onChange={setPlace} />
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Act className="min-h-13! px-7! text-[1.125rem]!" onClick={() => go(place)}>Go through the gate</Act><Go kind="bare" href="#debut">Ask for another city</Go></p>
            </div>
            <dl aria-live="polite" className="text-[1.125rem] tabular-nums">
              {[["Toll", "− €0.35"], ["Gatekeeper’s share, 0.42%", `− ${euros(fee - 35)}`], ["Left to exchange", euros(left)], [`One euro, ${town.said}`, `${town.sign}${town.sign[1] ? " " : ""}${town.rate.toLocaleString("en-US")}`]].map(([what, much]) => <div key={what} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-1.5"><dt className="text-(--soft)">{what}</dt><dd>{much}</dd></div>)}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-3"><dt>Arriving in {town.name}</dt><dd className="font-(family-name:--display) text-[clamp(2.75rem,4.6vw,4rem)] leading-none font-black">{landed(left, town)}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A thousand euros in front of two gates: one writes its fees, the other puts them in the rate. */
function OtherDoor() {
  const [margin, setMargin] = useState(3);
  const ours = toll(1_000);
  const theirs = Math.round(margin * 1_000);
  const doors = [
    { name: "Octroi", says: euros(ours), takes: ours, tone: { "--door": "#ffd6c9", color: "#16184a" } as CSSProperties },
    { name: "A “no fees” office", says: "€0", takes: theirs, tone: { "--door": "#16184a", color: "#fff1e9" } as CSSProperties },
  ];
  return (
    <Part name="extra" id="ailleurs" inner="grid items-center gap-x-20 gap-y-12 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <Title>“No fees,” says the other gate</Title>
        <Lead className="mt-5">Nobody moves money for nothing. When the gate shows zero, the share is taken further on, in a slightly worse rate. Set the markup, watch the coin.</Lead>
        <Dial className="mt-8 max-w-md text-[1.0625rem]" label="Markup slipped into the rate" shown={`${margin.toLocaleString("en-US")}%`} value={margin} min={0} max={6} step={0.1} onChange={setMargin} />
        <p aria-live="polite" className="mt-5 max-w-md text-[1.375rem] leading-snug font-semibold">{theirs > ours ? `This office shows zero and keeps ${euros(theirs)}, which is ${euros(theirs - ours)} more than we do.` : `At that markup, it really is cheaper: go for it. Our share is ${(ours / 1_000).toLocaleString("en-US")}% of a thousand euros.`}</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-6">
        {doors.map(({ name, says, takes, tone }) => (
          <li key={name} style={tone} className="flex flex-col items-center rounded-t-[50vw] bg-(--door) px-3 pt-[24%] pb-6 text-center">
            <p className="font-(family-name:--display) text-[clamp(2.5rem,6vw,5rem)] leading-none font-black tabular-nums">{says}</p>
            <p className="mt-1 text-[1.0625rem]">written on the gate</p>
            <svg viewBox="-125 -125 250 250" role="img" aria-label={`${euros(takes)} taken from a thousand euros`} className="my-3 w-full max-w-72">
              <Coin face={euros(100_000 - takes)} part={takes / 100_000} r={98} size={0.4} />
              <path d={slice(Math.max(takes, 1) / 100_000, 98)} transform={`translate(${rim(TILT, 20)})`} fill="#ee8a72" stroke="#ee8a72" />
            </svg>
            <p className="mt-auto text-[1.125rem] font-semibold">{name}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}

export function OctroiPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--ink)"><path d="M12 1l11 6H1zM2 9h20v2.5H2zM3 13h4v8H3zM10 13h4v8h-4zM17 13h4v8h-4zM1 21.5h22V24H1z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Octroi" mark={mark} links={[["Go through the gate", "#demo"], ["The other gate", "#ailleurs"], ["The trip", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Ask for a city", "#debut"]} />
      <main>
        <Gate />
        <OtherDoor />
        <Steps
          tone="card"
          title="One trip, four moves"
          items={[
            { title: "You name the amount", text: "The gate shows its fees right away, and what will arrive, to the cent." },
            { title: "The rate freezes", text: "Thirty minutes to think it over, without the market making up your mind for you." },
            { title: "The money goes through", text: "A single gate. The banks along the way are paid by us." },
            { title: "It arrives, counted", text: "The amount promised is the amount received. One cent off, and the fees come back to you." },
          ]}
        />
        <ProofLedger
          title="Who comes through here"
          heads={["The company", "What it sends", "To"]}
          rows={[
            ["Renaudot Spinning Mill", "The wages of two embroiderers, on the 28th of every month", "Dakar"],
            ["North Quay Books", "An author’s royalties, twice a year", "New York"],
            ["Marchand-Ito Teas", "The first deposit on the spring harvest", "Tokyo"],
            ["Passe-Partout Workshop", "A crane rental, often on short notice", "London"],
            ["Sea Spray Middle School", "A school trip for twenty-six students", "London"],
          ]}
          note="Sample companies: none of them exist."
        />
        <Part name="extra" id="mur" tone="tint">
          <blockquote className="font-(family-name:--display) text-[clamp(3.25rem,12.4vw,12rem)] leading-[0.84] font-black uppercase">The wall walling Paris keeps Paris wailing</blockquote>
          <Lead className="mt-8 max-w-[44em]">That is what people said around 1785, in a French line that rhymes just as hard, when a new wall made wine, wood and hay pay to get into the city. In July 1789, its gates burned before the Bastille fell. The octroi, the tax taken at city gates, lasted until 1943, and the French overseas territories still have one for goods that come by sea. We kept the word, and put the fees on the outside.</Lead>
        </Part>
        <PlanVersus
          title="One price, and no second one"
          lead="Thirty-five cents per crossing, plus 0.42% of the amount. No subscription, no tiers."
          sides={["A “no fees” transfer", "A trip through Octroi"]}
          rows={[
            ["What is shown", "Zero, in big type", "€0.35 and 0.42%, on the gate"],
            ["The exchange rate", "Theirs, slightly below the market", "The market’s, at the minute you send"],
            ["The banks along the way", "They help themselves, you find out later", "Paid by us, already included"],
            ["Arrival time", "“Within a few days”", "Announced before departure"],
            ["If something gets stuck", "A form", "The money comes back, fees included"],
          ]}
        />
        <FaqOpen
          tone="card"
          title="What people ask the clerk"
          items={[
            ["Why pay, if others are free?", "Because they are not. When nothing is written on the gate, compare the rate with the market’s: the difference is their pay."],
            ["Does the rate move while I think it over?", "Not yours. It is frozen for thirty minutes. If it improves in the meantime, you take the new one."],
            ["What about the CFA franc?", "One euro is always worth 655.957 francs there. That leaves only the fees to compare, which is restful."],
            ["Is any amount too small?", "No, but on twenty euros our thirty-five cents weigh a lot. Better to combine two transfers."],
            ["Who holds the money along the way?", "A licensed institution, in an account separate from ours. We don’t touch it, and we don’t lend it to anyone."],
            ["Will you ask for my papers?", "An ID, the first time. It is the law, the same at every serious gate."],
          ]}
        />
        <EndField
          title="Where should we open a gate?"
          lead="Name a city or a country. We answer with fees, not with a brochure."
          label="Your destination"
          hint="Montreal, for example"
          act="Ask for the price"
          done={(value) => `“${value}” is noted here and nowhere else: this page sends nothing.`}
        />
      </main>
      <FootLine name="Octroi" mark={mark} links={[["Go through the gate", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Octroi, its customers and its fees are imaginary, and no transfer takes place. The rates are frozen examples, except for the CFA franc, which really is fixed. The math is right, and the notch in each coin has the exact angle of what is taken. The line about the wall, translated here, and its dates are true." />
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
