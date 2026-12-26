"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource/dela-gothic-one/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#dcb888",
  card: "#ebd2ac",
  ink: "#17130d",
  soft: "#4c3a20",
  line: "#b58b53",
  tint: "#17130d",
  onTint: "#f4ff5c",
  display: "'Archivo Variable', 'Arial Black', sans-serif",
  text: "'Archivo Variable', Arial, sans-serif",
  round: 6,
  press: 6,
  weight: 900,
  track: -0.03,
  lead: 0.98,
  size: 4,
  wide: 84,
};

const euro = (value: number) => `€${value.toFixed(2)}`;
/** Eight percent, twenty cents at least and nothing on a gift. */
const fee = (price: number) => (price ? Math.max(0.2, price * 0.08) : 0);

// --- The marker ---------------------------------------------------------------
/** Each character is one stroke, in a box of 60 by 100. */
const HAND: Record<string, string> = {
  "0": "M34 12C12 8 8 34 8 54s8 36 22 36 24-20 23-42S46 12 30 14",
  "1": "M12 34C20 28 28 20 33 10c2 26 1 54-1 80",
  "2": "M9 28C12 12 26 8 38 13s12 22 4 36S20 78 8 89c14-4 30-4 46-1",
  "3": "M11 15c14-7 34-6 36 8S36 44 23 47c17-2 29 6 28 20S32 94 8 85",
  "4": "M40 90c1-26 2-54 0-80C32 32 20 48 6 63c18-2 34-3 50-2",
  "5": "M50 12c-12-1-22-1-33 1-2 11-3 20-4 31 12-8 38-6 39 15S32 94 9 84",
  "6": "M45 10C26 18 9 40 9 64c0 18 10 27 22 27s21-9 20-23-13-20-24-17-16 9-17 16",
  "7": "M8 15c14-2 30-3 46-3-13 22-23 48-28 78M18 52c10-1 20-2 30-3",
  "8": "M46 20C38 8 13 8 13 24s36 22 37 44S32 94 24 91 7 82 9 67s36-25 37-44-10-17-19-14",
  "9": "M49 30C46 14 36 9 26 10S8 22 10 36s14 18 25 14 14-14 14-22c2 22-2 44-12 62",
  "€": "M52 22C38 4 16 16 13 48s20 52 42 32M3 42c12-1 24-2 36-1M3 58c12-1 20-1 32-1",
  n: "M8 42c3 14 3 30 3 48M11 60c8-20 32-22 34-2 1 10 0 22 2 32",
  o: "M32 42C6 40 4 90 28 90s28-46 2-48",
};
const wide = (letter: string) => (letter.trim() ? 62 : 20);
/** A handwritten price: only the characters that change are drawn again. */
function Felt({ text, className }: { text: string; className?: string }) {
  const letters = [...text];
  const at = (end: number) => letters.slice(0, end).reduce((sum, letter) => sum + wide(letter), 6);
  return (
    <svg viewBox={`0 0 ${at(letters.length)} 102`} aria-hidden className={join("fill-none stroke-current stroke-12 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      {letters.map((letter, i) => (
        <path key={`${i}${letter}`} d={HAND[letter]} pathLength={1} transform={`translate(${at(i)} 1)`} style={{ animationDelay: `${i * 80}ms` }} className="animate-[vide-grenier-trait_260ms_ease-out_both] [stroke-dasharray:1.01] motion-reduce:animate-none" />
      ))}
    </svg>
  );
}
/** Tally marks crossed off in fives: the sales count, as at the market. */
function Tally({ count }: { count: number }) {
  const strokes = Array.from({ length: count }, (_, i) => {
    const x = Math.floor(i / 5) * 62 + (i % 5) * 11;
    return i % 5 === 4 ? `M${x - 50} 36L${x + 4} 12` : `M${x + 8} 7l${(i * 3) % 4} 34`;
  });
  return <svg viewBox={`0 0 ${Math.max(3, Math.ceil(count / 5)) * 62} 48`} aria-hidden className="h-7 max-w-full fill-none stroke-current stroke-5 [stroke-linecap:round]"><path d={strokes.join("")} /></svg>;
}
/** Six marker sketches, for what the company does. */
const DOODLES = {
  stand: "M8 32C34 28 66 30 92 33M26 34L13 86M31 34l13 52M70 34L58 86M75 34l14 52M20 62h18M64 62h19",
  pen: "M18 84l7-23L69 15l16 14-45 47-22 8zM58 27l16 14M22 66l13 12",
  copy: "M14 14c14-2 30-2 42-1l1 56-43 1zM36 32c16-2 32-2 46 0l1 54c-16 2-32 2-47 0z",
  friday: "M14 24c24-3 48-3 72 0v60c-24 2-48 2-72 0zM14 44c24-2 48-2 72 0M32 12v20M68 12v20M34 64l12 11 22-22",
  mail: "M10 26c26-3 54-3 80 0v52c-26 2-54 2-80 0zM12 28l38 28 38-28",
  mend: "M22 56L58 20c14-10 32 8 22 22L44 78C30 88 12 70 22 56zM42 38l22 22M44 56l2 2M52 48l2 2M60 40",
};
const Doodle = ({ name }: { name: keyof typeof DOODLES }) => (
  <svg viewBox="0 0 100 100" aria-hidden className="size-16 fill-none stroke-(--ink) stroke-7 [stroke-linecap:round] [stroke-linejoin:round]"><path d={DOODLES[name]} /></svg>
);

/** A starburst price tag, cut out of fluorescent paper. */
const BURST = `M${Array.from({ length: 36 }, (_, i) => {
  const reach = i % 2 ? 41 : 48 + ((i * 7) % 5) / 2;
  return `${(50 + Math.cos((i / 18) * Math.PI) * reach).toFixed(1)} ${(50 + Math.sin((i / 18) * Math.PI) * reach).toFixed(1)}`;
}).join("L")}z`;
function Burst({ color, className, children }: { color: string; className?: string; children: ReactNode }) {
  return (
    <span className={join("absolute flex aspect-square flex-col items-center justify-center text-center text-[#17130d]", className)}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 size-full drop-shadow-[4px_6px_0_rgb(74_44_10/0.3)]"><path d={BURST} fill={color} /></svg>
      <span className="relative flex w-3/4 flex-col items-center">{children}</span>
    </span>
  );
}

// --- The objects --------------------------------------------------------------
const PRINT = { fontWeight: 900, lengthAdjust: "spacingAndGlyphs", fill: "#17130d" } as const;
const reel = (x: number) => (
  <g transform={`translate(${x} 92)`}>
    <circle r="17" fill="#fffdf6" />
    {[0, 60, 120, 180, 240, 300].map((turn) => <path key={turn} d="M-2.6-17h5.2v8h-5.2z" fill="#1f2a4a" transform={`rotate(${turn})`} />)}
  </g>
);
const NOTEBOOK = (
  <svg viewBox="0 0 240 300" className="block w-full">
    <rect x="20" y="8" width="212" height="284" rx="7" fill="#e0482c" />
    <path d="M20 15a7 7 0 017-7h20v284H27a7 7 0 01-7-7z" fill="#b93219" />
    <path d="M78 196c2 40 24 60 58 60s56-20 58-60zM118 258h36v8h-36z" fill="#fff3d6" />
    <ellipse cx="136" cy="196" rx="58" ry="15" fill="#ffb52e" />
    <path d="M112 194c8-8 18-6 20 0-8 5-16 5-20 0zM146 200c4-8 14-9 19-4-5 6-13 8-19 4z" fill="#3f7d2c" />
    <path d="M116 170c-9-10 9-16 0-28M138 166c-9-10 9-18 0-32M160 170c-9-10 9-16 0-28" fill="none" stroke="#fff3d6" strokeWidth="5" strokeLinecap="round" />
    <path d="M62 34l150-6 3 66-150 5z" fill="#fffdf6" />
    <path d="M78 76l122-5M78 86l70-3" stroke="#e0482c" strokeWidth="2" />
    <text x="74" y="66" transform="rotate(-2.3 74 66)" fontSize="21" textLength="130" {...PRINT}>Winter Soups</text>
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M34 ${24 + i * 21}c-14 2-26-1-26-6s12-8 26-3`} fill="none" stroke="#3b3a3c" strokeWidth="3" />)}
  </svg>
);
const CASSETTE = (
  <svg viewBox="0 0 300 200" className="block w-full">
    <rect x="4" y="6" width="292" height="186" rx="12" fill="#1f2a4a" />
    <rect x="18" y="18" width="264" height="126" rx="7" fill="#fff6dc" />
    <path d="M18 104h264v12H18z" fill="#ff7a2f" />
    <path d="M18 116h264v12H18z" fill="#f0457f" />
    <path d="M18 128h264v9a7 7 0 01-7 7H25a7 7 0 01-7-7z" fill="#3a57c4" />
    <rect x="70" y="66" width="160" height="52" rx="26" fill="#1f2a4a" />
    <rect x="128" y="76" width="44" height="32" rx="3" fill="#6b3f1d" />
    {reel(98)}
    {reel(202)}
    <path d="M66 192l11-36h146l11 36z" fill="#151d36" />
    <path d="M94 176h12M194 176h12M132 176h10M158 176h10" stroke="#0a0f20" strokeWidth="11" />
    <text x="32" y="48" fontSize="19" textLength="236" {...PRINT}>Three songs, ukulele</text>
  </svg>
);
const DISK = (
  <svg viewBox="0 0 220 230" className="block w-full">
    <path d="M6 12a6 6 0 016-6h186l16 16v194a6 6 0 01-6 6H12a6 6 0 01-6-6z" fill="#12756c" />
    <path d="M58 6h106v68H58z" fill="#c9d1d3" />
    <path d="M58 6h106v10H58z" fill="#eef2f3" />
    <path d="M122 16h24v48h-24z" fill="#12756c" />
    <rect x="26" y="98" width="168" height="124" rx="4" fill="#fffdf4" />
    <path d="M26 102a4 4 0 014-4h160a4 4 0 014 4v14H26z" fill="#f0457f" />
    <path d="M38 170h144M38 188h144M38 206h144" stroke="#9fc4e8" strokeWidth="2" />
    <text x="38" y="148" fontSize="23" textLength="142" {...PRINT}>240 papers</text>
  </svg>
);
const SHEET = (
  <svg viewBox="0 0 232 300" className="block w-full" style={{ fontFamily: "'Dela Gothic One', 'Arial Black', sans-serif" }}>
    <path d="M6 8l218-4 4 288-220 2z" fill="#fffef9" />
    <path d="M6 8l218-4 2 144-219 3z" fill="#f3efe3" />
    <path d="M116 6l2 288M7 151l219-3" stroke="#d9d2bf" strokeWidth="2" />
    <text x="22" y="122" fontSize="100" textLength="186" {...PRINT}>Ra!</text>
    <text x="22" y="196" fontSize="36" textLength="186" {...PRINT} fill="#e0306e">Racket</text>
    {["ABCDEFGHIJKLM", "NOPQRSTUVWXYZ", "0123456789?!&"].map((row, i) => <text key={row} x="22" y={226 + i * 22} fontSize="15" textLength="186" {...PRINT}>{row}</text>)}
  </svg>
);
interface Ware {
  name: string;
  what: string;
  who: string;
  /** The minimum price, the one the author hopes for, and what they answer below it. */
  low: number;
  hope: number;
  no: string;
  art: ReactNode;
  color: string;
  spot: string;
}
const SOUPS: Ware = { name: "Winter Soups", what: "40 recipes, as a PDF", who: "Maud", low: 3, hope: 7, no: "Maud is keeping her soup", art: NOTEBOOK, color: "#ff7fb6", spot: "start-0 top-0 w-[41%] -rotate-5 lg:w-[32%]" };
const WARES: readonly Ware[] = [
  SOUPS,
  { name: "Racket", what: "a font that speaks up", who: "Bérénice", low: 12, hope: 24, no: "Bérénice is keeping her racket", art: SHEET, color: "#8df08a", spot: "end-0 top-[2%] w-[40%] rotate-5 lg:end-auto lg:start-[38%] lg:top-[3%] lg:w-[31%]" },
  { name: "Three songs", what: "for ukulele, chords included", who: "Ilario", low: 0, hope: 4, no: "", art: CASSETTE, color: "#ffa23e", spot: "start-[2%] bottom-0 w-[53%] rotate-3 lg:start-[17%] lg:bottom-[5%] lg:w-[38%]" },
  { name: "240 papers", what: "textures, in high resolution", who: "Sanae", low: 5, hope: 12, no: "Sanae is keeping her paper", art: DISK, color: "#ff7fb6", spot: "end-[1%] bottom-[1%] w-[39%] -rotate-7 lg:bottom-auto lg:top-[27%] lg:end-0 lg:w-[29%]" },
];

/** The shade of a plane tree on a Sunday morning: leaves at two heights, the higher ones the blurrier. */
const SHADE = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uPointer;
out vec4 color;
float rnd(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + 1.), f.x), f.y); }
float leaves(vec2 p, float blur){
  vec2 i = floor(p), f = fract(p); float near = 1.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y); float h = rnd(i + o);
    float a = h * 6.28 + sin(uTime * (.6 + h) + h * 40.) * .22;
    vec2 d = f - o - .5 - (vec2(rnd(i + o + 3.1), rnd(i + o + 7.7)) - .5) * .8;
    d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
    near = min(near, length(vec2(abs(d.x) + .3, d.y)) - .56);
  }
  return smoothstep(-blur, blur, near);
}
void main(){
  vec2 p = gl_FragCoord.xy / uRes.y; float side = gl_FragCoord.x / uRes.x;
  vec2 sway = vec2(sin(uTime * .37), cos(uTime * .29)) * .02 + (uPointer - .5) * .01;
  float full = smoothstep(.34, .62, cloud(p * 1.7 + 4. + sway * 2.) * .8 + side * .28);
  float light = mix(1., leaves(p * 5.2 + sway * 5., .13), full) * mix(1., leaves(p * 7.6 - sway * 9. + 11., .06), full * .8);
  color = vec4(mix(vec3(.8, .72, .74), vec3(1), light), 1.);
}`;

const TICKET = `polygon(${Array.from({ length: 25 }, (_, i) => `${((i / 24) * 100).toFixed(2)}% ${i % 2 ? 0 : 7}px`).join(",")},100% 100%,0 100%)`;

/** The table: pick an object, name a price, shake on it. The file leaves as a copy, the original stays put. */
function Table() {
  const host = useRef<HTMLDivElement>(null);
  const [pick, setPick] = useState(0);
  const [price, setPrice] = useState(7);
  const [sold, setSold] = useState<readonly number[]>([1, 0, 0, 0]);
  const [slip, setSlip] = useState({ ware: 0, price: 7, count: 1 });
  const [till, setTill] = useState(7 - fee(7));
  const ware = WARES[pick] ?? SOUPS;
  const paid = WARES[slip.ware] ?? ware;
  const refused = price < ware.low;
  const take = (i: number) => {
    setPick(i);
    setPrice(WARES[i]?.hope ?? 5);
  };
  const sell = () => {
    if (refused) return;
    setSold((all) => all.map((n, i) => (i === pick ? n + 1 : n)));
    setSlip((old) => ({ ware: pick, price, count: old.count + 1 }));
    setTill((sum) => sum + price - fee(price));
  };
  useTour(host, [[1300, () => setPrice(9)], [500, () => setPrice(12)], [900, sell], [2600, () => take(1)], [1100, () => setPrice(8)], [1700, () => setPrice(18)], [900, sell], [2400, () => take(2)], [900, () => setPrice(5)], [800, sell]]);
  return (
    <div ref={host} id="demo" data-part="demo" className="scroll-mt-6">
      <div className="grid gap-y-6 lg:grid-cols-[1.35fr_1fr] lg:gap-x-10">
        <div role="group" aria-label="The objects on the table" className="relative aspect-[1/1.06] lg:aspect-[1.72]">
          {WARES.map((item, i) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={i === pick}
              aria-label={`${item.name}, ${item.what}, from €${item.low}, ${sold[i]} sold`}
              onClick={() => take(i)}
              className={join(RING, item.spot, "absolute cursor-pointer rounded-[8px] transition-[scale,filter] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === pick ? "z-10 scale-106 drop-shadow-[20px_26px_1px_rgb(74_44_10/0.26)]" : "drop-shadow-[8px_10px_0_rgb(74_44_10/0.36)] hover:scale-102")}
            >
              {item.art}
              {(sold[i] ?? 0) > (i ? 0 : 1) && <span key={sold[i]} aria-hidden className="absolute inset-0 animate-[vide-grenier-part_1.1s_cubic-bezier(0.5,0,0.8,0.5)_both] motion-reduce:hidden">{item.art}</span>}
              <Burst color={item.color} className="-end-3 -bottom-4 w-[4.75rem] sm:-end-5 sm:w-24">
                <span className="text-[0.8125rem] leading-none font-bold sm:text-[0.9375rem]">{item.low ? "from" : "even"}</span>
                <Felt text={`€${item.low}`} className="mt-1 h-5 stroke-14! sm:h-7" />
              </Burst>
              <span className="absolute start-3 -bottom-7"><Tally count={sold[i] ?? 0} /></span>
            </button>
          ))}
        </div>
        <div className="relative mt-4 h-[25rem] lg:mt-0 lg:h-auto">
          <div role="status" className="absolute start-0 bottom-0 w-[70%] max-w-[18rem] overflow-hidden drop-shadow-[10px_4px_0_rgb(74_44_10/0.26)] sm:start-6">
            <div key={slip.count} style={{ clipPath: TICKET }} className="animate-[vide-grenier-ticket_900ms_steps(14)_both] bg-[#fffef9] px-5 pt-7 pb-5 text-[0.9375rem] leading-snug motion-reduce:animate-none">
              <p className="text-[1.125rem] font-bold">Sale no. {slip.count}</p>
              <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 tabular-nums">
                <dt>{paid.name}</dt><dd className="text-end">{euro(slip.price)}</dd>
                <dt>Our fees</dt><dd className="text-end">− {euro(fee(slip.price))}</dd>
                <dt className="border-t-2 border-(--ink) pt-1.5 font-bold">For {paid.who}</dt><dd className="border-t-2 border-(--ink) pt-1.5 text-end font-bold">{euro(slip.price - fee(slip.price))}</dd>
              </dl>
              <p className="mt-3 text-(--soft)">Copy handed over. The original never left the table.</p>
            </div>
          </div>
          <Burst color="#f4ff5c" className="end-0 top-0 w-[64%] max-w-[20rem] rotate-6 lg:end-[-2%] lg:top-[-6%]">
            <span className="text-[1rem] font-bold sm:text-[1.125rem]">You give</span>
            <Felt text={refused ? "no" : `€${price}`} className="my-1.5 h-16 max-w-full sm:h-24" />
            <span className="text-[0.9375rem] leading-tight font-semibold sm:text-[1rem]">{refused ? ware.no : ware.low ? `no less than €${ware.low}` : "or nothing, help yourself"}</span>
          </Burst>
        </div>
      </div>
      <div className="relative z-10 grid gap-x-10 gap-y-3 rounded-[10px] bg-[#cfe4dc] p-5 shadow-[inset_0_7px_0_#6f978a,0_10px_0_#9dbfb3,16px_26px_0_rgb(74_44_10/0.28)] sm:p-6 md:grid-cols-[1fr_1.2fr] lg:grid-cols-[1fr_1.4fr_auto_1fr] lg:items-center">
        <p className="leading-snug max-lg:mt-2"><b className="block text-[1.25rem]">{ware.name}</b>{ware.what}, by {ware.who}</p>
        <Dial label="Your price" shown={`€${price}`} value={price} min={0} max={40} onChange={setPrice} />
        <Act onClick={sell} aria-disabled={refused} className={join("min-h-14! px-8! text-[1.125rem]!", refused && "opacity-45")}>Shake on it</Act>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 text-[1rem] tabular-nums lg:justify-self-end">
          <dt>{ware.who} will keep</dt><dd className="text-end font-bold">{refused ? "nothing" : euro(price - fee(price))}</dd>
          <dt>Already in the till</dt><dd className="text-end font-bold">{euro(till)}</dd>
        </dl>
      </div>
    </div>
  );
}

// --- Fixed price or pay what you want ----------------------------------------
/** What each of the twenty-four passersby would gladly give, then the order in which they turn stingy. */
const PURSES = [6, 2, 12, 4, 20, 8, 3, 10, 5, 15, 1, 7, 9, 4, 25, 6, 2, 12, 8, 3, 10, 5, 18, 7];
const MEAN = [3, 14, 7, 20, 1, 11, 18, 5, 23, 9, 2, 16, 12, 6, 21, 0, 19, 8, 15, 4, 22, 10, 17, 13];
const total = (paid: readonly number[]) => paid.reduce((sum, one) => sum + one, 0);
const fixed = (price: number) => PURSES.map((purse) => (purse >= price ? price : 0));
const free = (mean: number) => PURSES.map((purse, i) => (purse < 2 ? 0 : MEAN.indexOf(i) < mean ? 2 : purse));
function Stall({ title, text, paid, color, children }: { title: string; text: string; paid: readonly number[]; color: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[1.5rem] font-black tracking-[-0.02em]">{title}</h3>
      <p className="mt-2 min-h-13 text-(--soft)">{text}</p>
      <div className="mt-4">{children}</div>
      <ul aria-hidden className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8">
        {paid.map((sum, i) => (
          <li key={i} style={{ rotate: `${((i * 37) % 9) - 4}deg`, "--fluo": color } as CSSProperties} className={join("flex h-13 items-center justify-center rounded-[4px]", sum ? "bg-(--fluo) shadow-[3px_4px_0_rgb(60_64_0/0.22)]" : "border-2 border-dashed border-(--line)")}>
            {sum > 0 && <Felt text={`${sum}`} className="h-7" />}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-6 flex items-center gap-4"><Felt text={`€${total(paid)}`} className="h-16" /><span className="sr-only">€{total(paid)},</span>{paid.filter(Boolean).length} of 24 passersby bought</p>
    </div>
  );
}
function Passers() {
  const [price, setPrice] = useState(7);
  const [mean, setMean] = useState(8);
  const gap = total(free(mean)) - total(fixed(price));
  return (
    <Part name="extra" id="etals" className="bg-[#f4ff5c] [--card:#fbffb8] [--line:#a8b12c] [--soft:#3d420a]">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
        <Title>Fixed price, or pay what you want? Send 24 people past</Title>
        <Lead>The same passersby, the same object. Each has in mind what they would gladly give, from €1 to €25. Set up the two stalls, and count.</Lead>
      </div>
      <div className="mt-12 grid gap-14 lg:grid-cols-2 lg:gap-20">
        <Stall title="Fixed price" text="Those who had less in mind walk on by. Those who had more say nothing." paid={fixed(price)} color="#fffef9">
          <Dial label="On the tag" shown={`€${price}`} value={price} min={1} max={25} onChange={setPrice} />
        </Stall>
        <Stall title="Pay what you want, from €2" text="Some give what they had in mind. The penny pinchers stick to the minimum." paid={free(mean)} color="#ff9cc8">
          <Dial label="Penny pinchers" shown={`${mean} out of 24`} value={mean} min={0} max={24} onChange={setMean} />
        </Stall>
      </div>
      <p aria-live="polite" className="mt-12 border-t-4 border-(--ink) pt-6 font-(family-name:--display) text-[clamp(1.75rem,4vw,3rem)] leading-[1.05] font-(--title-weight) tracking-(--title-track)">
        {gap === 0 ? "A tie, to the euro." : `With these passersby, ${gap > 0 ? "pay what you want" : "the fixed price"} wins by €${Math.abs(gap)}.`}
      </p>
    </Part>
  );
}

const LINKS = [["Run a stall", "#fonctions"], ["Fixed or flexible", "#etals"], ["Pricing", "#tarifs"], ["Questions", "#questions"]] as const;

export function VideGrenierPage() {
  const shade = useRef<HTMLDivElement>(null);
  useShader(shade, SHADE, undefined, 1);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="vide-grenier" precedence="low">{"@keyframes vide-grenier-trait{from{stroke-dashoffset:1.01}to{stroke-dashoffset:0}}@keyframes vide-grenier-ticket{from{translate:0 100%}}@keyframes vide-grenier-part{25%{opacity:1;translate:6% -18%;rotate:-6deg}to{opacity:0;translate:190% -260%;rotate:24deg;scale:0.7}}"}</style>
      <svg aria-hidden className="absolute size-0"><filter id="vide-grenier-feutre"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="8" /></filter></svg>
      <NavIndex name="Vide-grenier" mark={<Doodle name="stand" />} links={LINKS} notes={["a file, a price, a Friday", "two stalls to compare", "8%, and that’s all", "the ones we get asked"]} act={["Open my stall", "#debut"]} />
      <main>
        <section data-part="hero" className="relative overflow-hidden bg-[repeating-linear-gradient(90deg,rgb(120_78_28/0.11)_0_1px,transparent_1px_9px),linear-gradient(90deg,transparent_61.9%,rgb(120_78_28/0.3)_62%,rgb(255_240_210/0.4)_62.15%,transparent_62.4%)] px-5 pt-8 pb-20 sm:px-8 lg:px-12">
          <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 z-20 mix-blend-multiply" />
          <div className="relative mx-auto max-w-(--wide)">
            <h1 className="font-(family-name:--display) text-[clamp(2.5rem,13.6vw,4.5rem)] leading-[0.9] font-black tracking-[-0.045em] uppercase [filter:url(#vide-grenier-feutre)] lg:text-[clamp(4.5rem,8.1vw,7.6rem)]">
              <span className="lg:block">Empty the attic, </span><span className="lg:block">keep the cash</span>
            </h1>
            <div className="mt-6 mb-10 flex flex-wrap items-center gap-x-10 gap-y-5 lg:mb-12">
              <p className="max-w-[36em] text-[1.125rem] leading-snug font-medium sm:text-[1.25rem]">Recipes, three songs, a typeface: put your files on the table. People name their price, above your minimum.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Open my stall</Go><Go kind="bare" href="#tarifs">See pricing</Go></p>
            </div>
            <Table />
          </div>
        </section>
        <Columns
          tone="card"
          title="A trestle table, a cash box, and you’re open"
          items={[
            { title: "You put down a file", text: "A text, a sound, a font, an archive: up to 2\u00a0GB per item. Once it has arrived, its sales link is ready.", figure: <Doodle name="stand" /> },
            { title: "People name their price", text: "You write a minimum and the price you hope for. Below the minimum, the tag says no for you.", figure: <Doodle name="pen" /> },
            { title: "The copy leaves, the original stays", text: "Nothing to pack, nothing to recount. You can sell the same notebook a thousand times, it’s still on the table.", figure: <Doodle name="copy" /> },
            { title: "You get paid on Friday", text: "One transfer per week, with the list of the week’s sales in the same message.", figure: <Doodle name="friday" /> },
            { title: "The addresses are yours", text: "Buyers can leave you their email. It goes in your address book, not in ours.", figure: <Doodle name="mail" /> },
            { title: "A typo can be fixed", text: "You replace the file, and everyone who bought it gets the right version, at no extra cost.", figure: <Doodle name="mend" /> },
          ]}
        />
        <Passers />
        <ProofWall
          title="What was gathering dust in their attics"
          voices={[
            { text: "Forty recipes I used to copy out by hand for my neighbors. The first week, twelve strangers took them, and one of them gave €30.", who: "Maud Orsini", role: "cafeteria cook" },
            { text: "I price everything at zero. One in four leaves something, and that’s just fine.", who: "Ilario Benedetti", role: "ukulele teacher" },
            { text: "For ten years I photographed old wallpaper, without knowing who it was for.", who: "Sanae Morel", role: "photographe" },
            { text: "My price tag says no for me. I never could in real life.", who: "Bérénice Lagarde", role: "type designer" },
            { text: "I sold my treehouse plans, then the same plans with the right measurement for the ladder. Nobody had to buy anything twice.", who: "Gaspard N’Diaye", role: "charpentier" },
            { text: "On Fridays, I buy oranges with my music theory worksheets.", who: "Odile Karst", role: "retired" },
          ]}
          note="These sellers and their things are made up for the example."
        />
        <PlanSingle
          tone="card"
          title="The only price"
          price="8%"
          per="of every sale, and nothing at all on days without one"
          lead={`No subscription, no plans. When someone gives you €10, you keep ${euro(10 - fee(10))}.`}
          points={["Card fees included", "20 cents at least, except on a gift: at €0, we take nothing", "A transfer every Friday", "As many items as the table can hold"]}
          act="Open my stall"
          note="Imaginary pricing, like the company. It’s what the receipt at the top of the page applies."
        />
        <FaqOpen
          title="People often ask"
          items={[
            ["What if everyone gives zero?", "Write a minimum price. It’s not up for debate, and you can change it when the crowd shows up."],
            ["Why at least twenty cents?", `A card payment costs a fixed amount, even for one euro. At €1, you keep ${euro(1 - fee(1))}: better to sell three songs together for €3 than one at a time for €1.`],
            ["Do people need an account to buy?", "No. One address, one card, one file. The link on the receipt takes them back to what they bought."],
            ["Can I sell real objects?", "No, the table only holds files. For your aunt’s plates, there’s still Sunday morning on the town square."],
            ["What if I close my stall?", "Files already sold can still be downloaded for a year, and your address book leaves with you."],
            ["Do I have to declare these sales?", "Yes, like any income. A statement is waiting for you every month; which rule applies depends on your country and your situation."],
          ]}
        />
        <EndCard
          title="There’s still room on the table"
          lead="A file, a minimum price, a stroke of marker."
          act={["Put down my first item", "#haut"]}
          art={
            <div aria-hidden className="max-md:hidden">
              <span className="absolute start-[-3%] bottom-[-26%] w-56 -rotate-12 drop-shadow-[8px_10px_0_rgb(74_44_10/0.3)]">{NOTEBOOK}</span>
              <span className="absolute end-[-2%] top-[40%] w-60 rotate-12 drop-shadow-[8px_10px_0_rgb(74_44_10/0.3)]">{DISK}</span>
            </div>
          }
        />
      </main>
      <FootGiant name="Vide-grenier" letter={0.55} links={LINKS} note="Vide-grenier is imaginary, and so are its sellers, their things and its pricing. Nothing is sold here. The math at the table and at the two stalls, though, is redone with every move." />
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** A centered frame that brings back a drawing from the top of the page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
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

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Context lost on the way: `webglcontextrestored` will start everything over.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Without this, the browser never gives the context back.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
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
