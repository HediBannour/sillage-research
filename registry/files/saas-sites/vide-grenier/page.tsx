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

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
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

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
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
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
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

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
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
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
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
/** Un lien qui a l'air d'un bouton. */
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
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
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

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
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

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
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
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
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

/** Une table des matières en haut de page : chaque entrée dit ce qu'elle contient. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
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

/** Un cadre centré, qui reprend un dessin du haut de la page. */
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

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Du texte en colonnes, sans cadre ni image : pour dire peu de choses, bien. */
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

/** Un seul prix, dit en grand. Rien à comparer. */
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
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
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
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Crée les ressources propres à la scène. Rappelée si le contexte revient après une perte. La fonction renvoyée les libère. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Pose les uniformes. Renvoie true pour demander l'image suivante. */
  draw: (frame: GlFrame) => boolean;
  /** `true` à la première image dessinée : le repli peut partir, le canvas a pris sa place. `false` si le navigateur reprend le contexte, ou refuse le shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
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
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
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
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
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
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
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

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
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
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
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

/** Lance la compilation, sans demander si elle a réussi : la réponse ferait attendre. */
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
    gl.deleteShader(shader); // libéré avec le programme
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Monte un fragment shader plein cadre dans `host`, qui doit être positionné.
 * Renvoie null si WebGL2 est indisponible : l'appelant garde son repli statique.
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
    // Contexte perdu en route : `webglcontextrestored` reprendra tout.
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
    // Une extension meurt avec son contexte : elle se redemande à chaque construction.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: Event) => {
    // Sans cela, le navigateur ne rend jamais le contexte.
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

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** L'instant montré en mouvement réduit : la scène y est déjà formée. */
const FROZEN = 6.4;
/** Un shader plein cadre dans `host`. Il reçoit `uRes`, `uTime` et `uPointer`, de 0 à 1 depuis le coin bas gauche ; `pose` ajoute les siens. */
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Des billets de longueurs inégales, posés en colonnes. */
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
