"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndCard, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Columns } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavIndex } from "../kit/nav";
import { Act, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useShader, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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

const euro = (value: number) => `${value.toFixed(2).replace(".", ",")}\u00a0€`;
/** Huit pour cent, vingt centimes au moins, et rien sur un cadeau. */
const fee = (price: number) => (price ? Math.max(0.2, price * 0.08) : 0);

// --- Le feutre ---------------------------------------------------------------
/** Chaque signe est un geste, dans une case de 60 sur 100. */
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
/** Un prix écrit à la main : seuls les signes qui changent sont retracés. */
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
/** Des bâtons barrés par cinq : le compte des ventes, comme au marché. */
function Tally({ count }: { count: number }) {
  const strokes = Array.from({ length: count }, (_, i) => {
    const x = Math.floor(i / 5) * 62 + (i % 5) * 11;
    return i % 5 === 4 ? `M${x - 50} 36L${x + 4} 12` : `M${x + 8} 7l${(i * 3) % 4} 34`;
  });
  return <svg viewBox={`0 0 ${Math.max(3, Math.ceil(count / 5)) * 62} 48`} aria-hidden className="h-7 max-w-full fill-none stroke-current stroke-5 [stroke-linecap:round]"><path d={strokes.join("")} /></svg>;
}
/** Six gestes de feutre, pour ce que fait la maison. */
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

/** Une étiquette en éclats, découpée dans du papier fluo. */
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

// --- Les objets --------------------------------------------------------------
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
    <text x="74" y="66" transform="rotate(-2.3 74 66)" fontSize="21" textLength="130" {...PRINT}>Soupes d’hiver</text>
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
    <text x="32" y="48" fontSize="19" textLength="236" {...PRINT}>Trois chansons, ukulélé</text>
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
    <text x="38" y="148" fontSize="23" textLength="142" {...PRINT}>240 papiers</text>
  </svg>
);
const SHEET = (
  <svg viewBox="0 0 232 300" className="block w-full" style={{ fontFamily: "'Dela Gothic One', 'Arial Black', sans-serif" }}>
    <path d="M6 8l218-4 4 288-220 2z" fill="#fffef9" />
    <path d="M6 8l218-4 2 144-219 3z" fill="#f3efe3" />
    <path d="M116 6l2 288M7 151l219-3" stroke="#d9d2bf" strokeWidth="2" />
    <text x="22" y="122" fontSize="100" textLength="186" {...PRINT}>Ra!</text>
    <text x="22" y="196" fontSize="36" textLength="186" {...PRINT} fill="#e0306e">Raffut</text>
    {["ABCDEFGHIJKLM", "NOPQRSTUVWXYZ", "0123456789?!&"].map((row, i) => <text key={row} x="22" y={226 + i * 22} fontSize="15" textLength="186" {...PRINT}>{row}</text>)}
  </svg>
);
interface Ware {
  name: string;
  what: string;
  who: string;
  /** Le prix plancher, celui que l'auteur espère, et ce qu'il répond en dessous. */
  low: number;
  hope: number;
  no: string;
  art: ReactNode;
  color: string;
  spot: string;
}
const SOUPS: Ware = { name: "Soupes d’hiver", what: "40 recettes, en PDF", who: "Maud", low: 3, hope: 7, no: "Maud garde sa soupe", art: NOTEBOOK, color: "#ff7fb6", spot: "start-0 top-0 w-[41%] -rotate-5 lg:w-[32%]" };
const WARES: readonly Ware[] = [
  SOUPS,
  { name: "Raffut", what: "une police qui parle fort", who: "Bérénice", low: 12, hope: 24, no: "Bérénice garde son raffut", art: SHEET, color: "#8df08a", spot: "end-0 top-[2%] w-[40%] rotate-5 lg:end-auto lg:start-[38%] lg:top-[3%] lg:w-[31%]" },
  { name: "Trois chansons", what: "pour ukulélé, avec les accords", who: "Ilario", low: 0, hope: 4, no: "", art: CASSETTE, color: "#ffa23e", spot: "start-[2%] bottom-0 w-[53%] rotate-3 lg:start-[17%] lg:bottom-[5%] lg:w-[38%]" },
  { name: "240 papiers", what: "des textures, en haute définition", who: "Sanae", low: 5, hope: 12, no: "Sanae garde son papier", art: DISK, color: "#ff7fb6", spot: "end-[1%] bottom-[1%] w-[39%] -rotate-7 lg:bottom-auto lg:top-[27%] lg:end-0 lg:w-[29%]" },
];

/** L'ombre d'un platane un dimanche matin : des feuilles à deux hauteurs, la plus haute est la plus floue. */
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

/** La table : on prend un objet, on dit un prix, on tope. Le fichier part en copie, l'original ne bouge pas. */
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
        <div role="group" aria-label="Les objets sur la table" className="relative aspect-[1/1.06] lg:aspect-[1.72]">
          {WARES.map((item, i) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={i === pick}
              aria-label={`${item.name}, ${item.what}, à partir de ${item.low}\u00a0€, vendu ${sold[i]} fois`}
              onClick={() => take(i)}
              className={join(RING, item.spot, "absolute cursor-pointer rounded-[8px] transition-[scale,filter] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === pick ? "z-10 scale-106 drop-shadow-[20px_26px_1px_rgb(74_44_10/0.26)]" : "drop-shadow-[8px_10px_0_rgb(74_44_10/0.36)] hover:scale-102")}
            >
              {item.art}
              {(sold[i] ?? 0) > (i ? 0 : 1) && <span key={sold[i]} aria-hidden className="absolute inset-0 animate-[vide-grenier-part_1.1s_cubic-bezier(0.5,0,0.8,0.5)_both] motion-reduce:hidden">{item.art}</span>}
              <Burst color={item.color} className="-end-3 -bottom-4 w-[4.75rem] sm:-end-5 sm:w-24">
                <span className="text-[0.8125rem] leading-none font-bold sm:text-[0.9375rem]">{item.low ? "dès" : "même"}</span>
                <Felt text={`${item.low}\u00a0€`} className="mt-1 h-5 stroke-14! sm:h-7" />
              </Burst>
              <span className="absolute start-3 -bottom-7"><Tally count={sold[i] ?? 0} /></span>
            </button>
          ))}
        </div>
        <div className="relative mt-4 h-[25rem] lg:mt-0 lg:h-auto">
          <div role="status" className="absolute start-0 bottom-0 w-[70%] max-w-[18rem] overflow-hidden drop-shadow-[10px_4px_0_rgb(74_44_10/0.26)] sm:start-6">
            <div key={slip.count} style={{ clipPath: TICKET }} className="animate-[vide-grenier-ticket_900ms_steps(14)_both] bg-[#fffef9] px-5 pt-7 pb-5 text-[0.9375rem] leading-snug motion-reduce:animate-none">
              <p className="text-[1.125rem] font-bold">Vente nº {slip.count}</p>
              <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 tabular-nums">
                <dt>{paid.name}</dt><dd className="text-end">{euro(slip.price)}</dd>
                <dt>Nos frais</dt><dd className="text-end">− {euro(fee(slip.price))}</dd>
                <dt className="border-t-2 border-(--ink) pt-1.5 font-bold">Pour {paid.who}</dt><dd className="border-t-2 border-(--ink) pt-1.5 text-end font-bold">{euro(slip.price - fee(slip.price))}</dd>
              </dl>
              <p className="mt-3 text-(--soft)">Copie remise. L’original n’a pas quitté la table.</p>
            </div>
          </div>
          <Burst color="#f4ff5c" className="end-0 top-0 w-[64%] max-w-[20rem] rotate-6 lg:end-[-2%] lg:top-[-6%]">
            <span className="text-[1rem] font-bold sm:text-[1.125rem]">Vous donnez</span>
            <Felt text={refused ? "non" : `${price}\u00a0€`} className="my-1.5 h-16 max-w-full sm:h-24" />
            <span className="text-[0.9375rem] leading-tight font-semibold sm:text-[1rem]">{refused ? ware.no : ware.low ? `pas moins de ${ware.low}\u00a0€` : "même rien, servez-vous"}</span>
          </Burst>
        </div>
      </div>
      <div className="relative z-10 grid gap-x-10 gap-y-3 rounded-[10px] bg-[#cfe4dc] p-5 shadow-[inset_0_7px_0_#6f978a,0_10px_0_#9dbfb3,16px_26px_0_rgb(74_44_10/0.28)] sm:p-6 md:grid-cols-[1fr_1.2fr] lg:grid-cols-[1fr_1.4fr_auto_1fr] lg:items-center">
        <p className="leading-snug max-lg:mt-2"><b className="block text-[1.25rem]">{ware.name}</b>{ware.what}, par {ware.who}</p>
        <Dial label="Votre prix" shown={`${price}\u00a0€`} value={price} min={0} max={40} onChange={setPrice} />
        <Act onClick={sell} aria-disabled={refused} className={join("min-h-14! px-8! text-[1.125rem]!", refused && "opacity-45")}>Topez là</Act>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 text-[1rem] tabular-nums lg:justify-self-end">
          <dt>Il restera à {ware.who}</dt><dd className="text-end font-bold">{refused ? "rien" : euro(price - fee(price))}</dd>
          <dt>Déjà dans la caisse</dt><dd className="text-end font-bold">{euro(till)}</dd>
        </dl>
      </div>
    </div>
  );
}

// --- Prix fixe ou prix libre -------------------------------------------------
/** Ce que chacun des vingt-quatre passants donnerait volontiers, puis dans quel ordre ils deviennent radins. */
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
      <p aria-live="polite" className="mt-6 flex items-center gap-4"><Felt text={`${total(paid)}\u00a0€`} className="h-16" /><span className="sr-only">{total(paid)}&nbsp;€,</span>{paid.filter(Boolean).length} {paid.filter(Boolean).length > 1 ? "ventes" : "vente"} pour 24 passants</p>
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
        <Title>Prix fixe ou prix libre&nbsp;? Faites passer 24 personnes</Title>
        <Lead>Les mêmes passants, le même objet. Chacun a en tête ce qu’il donnerait volontiers, de 1&nbsp;€ à 25&nbsp;€. Réglez les deux étals, et comptez.</Lead>
      </div>
      <div className="mt-12 grid gap-14 lg:grid-cols-2 lg:gap-20">
        <Stall title="Prix fixe" text="Ceux qui avaient moins en tête passent leur chemin. Ceux qui avaient plus n’en disent rien." paid={fixed(price)} color="#fffef9">
          <Dial label="Sur l’étiquette" shown={`${price}\u00a0€`} value={price} min={1} max={25} onChange={setPrice} />
        </Stall>
        <Stall title="Prix libre, dès 2&nbsp;€" text="Certains donnent ce qu’ils avaient en tête. Les radins s’en tiennent au plancher." paid={free(mean)} color="#ff9cc8">
          <Dial label="Radins" shown={`${mean} sur 24`} value={mean} min={0} max={24} onChange={setMean} />
        </Stall>
      </div>
      <p aria-live="polite" className="mt-12 border-t-4 border-(--ink) pt-6 font-(family-name:--display) text-[clamp(1.75rem,4vw,3rem)] leading-[1.05] font-(--title-weight) tracking-(--title-track)">
        {gap === 0 ? "Égalité, à l’euro près." : `Avec ces passants, le prix ${gap > 0 ? "libre" : "fixe"} gagne de ${Math.abs(gap)}\u00a0€.`}
      </p>
    </Part>
  );
}

const LINKS = [["Tenir un stand", "#fonctions"], ["Prix fixe ou libre", "#etals"], ["Tarif", "#tarifs"], ["Questions", "#questions"]] as const;

export function VideGrenierPage() {
  const shade = useRef<HTMLDivElement>(null);
  useShader(shade, SHADE, undefined, 1);
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="vide-grenier" precedence="low">{"@keyframes vide-grenier-trait{from{stroke-dashoffset:1.01}to{stroke-dashoffset:0}}@keyframes vide-grenier-ticket{from{translate:0 100%}}@keyframes vide-grenier-part{25%{opacity:1;translate:6% -18%;rotate:-6deg}to{opacity:0;translate:190% -260%;rotate:24deg;scale:0.7}}"}</style>
      <svg aria-hidden className="absolute size-0"><filter id="vide-grenier-feutre"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="8" /></filter></svg>
      <NavIndex name="Vide-grenier" mark={<Doodle name="stand" />} links={LINKS} notes={["un fichier, un prix, un vendredi", "deux étals à comparer", "8\u00a0%, et c’est tout", "celles qu’on nous pose"]} act={["Ouvrir mon stand", "#debut"]} />
      <main>
        <section data-part="hero" className="relative overflow-hidden bg-[repeating-linear-gradient(90deg,rgb(120_78_28/0.11)_0_1px,transparent_1px_9px),linear-gradient(90deg,transparent_61.9%,rgb(120_78_28/0.3)_62%,rgb(255_240_210/0.4)_62.15%,transparent_62.4%)] px-5 pt-8 pb-20 sm:px-8 lg:px-12">
          <div ref={shade} aria-hidden className="pointer-events-none absolute inset-0 z-20 mix-blend-multiply" />
          <div className="relative mx-auto max-w-(--wide)">
            <h1 className="font-(family-name:--display) text-[clamp(2.5rem,13.6vw,4.5rem)] leading-[0.9] font-black tracking-[-0.045em] uppercase [filter:url(#vide-grenier-feutre)] lg:text-[clamp(4.5rem,8.1vw,7.6rem)]">
              <span className="lg:block">Videz vos tiroirs, </span><span className="lg:block">gardez la caisse</span>
            </h1>
            <div className="mt-6 mb-10 flex flex-wrap items-center gap-x-10 gap-y-5 lg:mb-12">
              <p className="max-w-[36em] text-[1.125rem] leading-snug font-medium sm:text-[1.25rem]">Des recettes, trois chansons, une police de caractères&nbsp;: posez vos fichiers sur la table. Chacun dit son prix, au-dessus de votre plancher.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Ouvrir mon stand</Go><Go kind="bare" href="#tarifs">Voir le tarif</Go></p>
            </div>
            <Table />
          </div>
        </section>
        <Columns
          tone="card"
          title="Un tréteau, une caisse, et c’est ouvert"
          items={[
            { title: "Vous posez un fichier", text: "Un texte, un son, une police, une archive\u00a0: jusqu’à 2\u00a0Go par objet. Quand il est arrivé, son lien de vente est prêt.", figure: <Doodle name="stand" /> },
            { title: "Chacun dit son prix", text: "Vous écrivez un plancher et un prix espéré. En dessous du plancher, l’étiquette répond non à votre place.", figure: <Doodle name="pen" /> },
            { title: "La copie part, l’original reste", text: "Rien à emballer, rien à recompter. Vous pouvez vendre le même cahier mille fois, il est toujours sur la table.", figure: <Doodle name="copy" /> },
            { title: "Vous êtes payé le vendredi", text: "Un seul virement par semaine, avec la liste des ventes de la semaine dans le même message.", figure: <Doodle name="friday" /> },
            { title: "Les adresses sont à vous", text: "Celui qui achète peut vous laisser son courriel. Il va dans votre carnet, pas dans le nôtre.", figure: <Doodle name="mail" /> },
            { title: "Une coquille se répare", text: "Vous remplacez le fichier, et tous ceux qui l’ont acheté reçoivent la bonne version, sans rien repayer.", figure: <Doodle name="mend" /> },
          ]}
        />
        <Passers />
        <ProofWall
          title="Ce qui dormait dans leurs tiroirs"
          voices={[
            { text: "Quarante recettes que je recopiais à la main pour mes voisines. La première semaine, douze inconnus les ont prises, et l’un d’eux a donné 30\u00a0€.", who: "Maud Orsini", role: "cuisinière de cantine" },
            { text: "Je mets tout à zéro. Un sur quatre laisse quelque chose, et c’est très bien.", who: "Ilario Benedetti", role: "professeur d’ukulélé" },
            { text: "J’avais photographié des vieux papiers peints pendant dix ans, sans savoir pour qui.", who: "Sanae Morel", role: "photographe" },
            { text: "Mon étiquette dit non à ma place. Je n’ai jamais su le faire en vrai.", who: "Bérénice Lagarde", role: "dessinatrice de caractères" },
            { text: "J’ai vendu mes plans de cabane, puis les mêmes plans avec la bonne cote pour l’échelle. Personne n’a eu à racheter quoi que ce soit.", who: "Gaspard N’Diaye", role: "charpentier" },
            { text: "Le vendredi, j’achète des oranges avec mes fiches de solfège.", who: "Odile Karst", role: "retraitée" },
          ]}
          note="Ces vendeurs et leurs objets sont inventés pour l’exemple."
        />
        <PlanSingle
          tone="card"
          title="Le seul tarif"
          price="8&nbsp;%"
          per="de chaque vente, et rien du tout les jours sans"
          lead={`Pas d’abonnement, pas de formule. Quand on vous donne 10\u00a0€, il vous reste ${euro(10 - fee(10))}.`}
          points={["Frais de carte compris", "20 centimes au moins, sauf sur un cadeau\u00a0: à 0\u00a0€, nous ne prenons rien", "Un virement tous les vendredis", "Autant d’objets que la table peut en porter"]}
          act="Ouvrir mon stand"
          note="Tarif imaginaire, comme la maison. C’est celui qu’applique le ticket en haut de la page."
        />
        <FaqOpen
          title="On nous demande souvent"
          items={[
            ["Et si tout le monde donne zéro\u00a0?", "Écrivez un prix plancher. Il ne se discute pas, et vous pouvez le changer quand la foule arrive."],
            ["Pourquoi vingt centimes au moins\u00a0?", `Un paiement par carte coûte un montant fixe, même pour un euro. À 1\u00a0€, il vous reste donc ${euro(1 - fee(1))}\u00a0: mieux vaut vendre trois chansons ensemble à 3\u00a0€ que chacune à 1\u00a0€.`],
            ["Faut-il un compte pour acheter\u00a0?", "Non. Une adresse, une carte, un fichier. On retrouve ses achats grâce au lien du ticket."],
            ["Puis-je vendre de vrais objets\u00a0?", "Non, la table ne porte que des fichiers. Pour les assiettes de votre tante, il reste le dimanche matin, place de la mairie."],
            ["Et si je ferme mon stand\u00a0?", "Les fichiers déjà vendus restent téléchargeables un an, et votre carnet d’adresses repart avec vous."],
            ["Faut-il déclarer ces ventes\u00a0?", "Oui, comme tout revenu. Un relevé vous attend chaque mois\u00a0; la règle qui s’applique dépend de votre pays et de votre situation."],
          ]}
        />
        <EndCard
          title="Il reste de la place sur la table"
          lead="Un fichier, un prix plancher, un trait de feutre."
          act={["Poser mon premier objet", "#haut"]}
          art={
            <div aria-hidden className="max-md:hidden">
              <span className="absolute start-[-3%] bottom-[-26%] w-56 -rotate-12 drop-shadow-[8px_10px_0_rgb(74_44_10/0.3)]">{NOTEBOOK}</span>
              <span className="absolute end-[-2%] top-[40%] w-60 rotate-12 drop-shadow-[8px_10px_0_rgb(74_44_10/0.3)]">{DISK}</span>
            </div>
          }
        />
      </main>
      <FootGiant name="Vide-grenier" letter={0.55} links={LINKS} note="Vide-grenier est imaginaire, comme ses vendeurs, leurs objets et son tarif. Rien n’est vendu ici. Les comptes de la table et des deux étals, eux, sont refaits à chaque geste." />
    </div>
  );
}
