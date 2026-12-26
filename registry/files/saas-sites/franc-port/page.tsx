"use client";

import "@fontsource-variable/gabarito/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#d9f5e6",
  card: "#f3fcf7",
  ink: "#231043",
  soft: "#54477a",
  line: "#a6d8bf",
  tint: "#5a2fc2",
  onTint: "#ffffff",
  display: "'Gabarito Variable', Gabarito, sans-serif",
  text: "'Gabarito Variable', Gabarito, sans-serif",
  round: 20,
  press: 12,
  weight: 800,
  track: -0.035,
  lead: 1,
  size: 3.75,
};
const euros = (cents: number) => (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

interface Country {
  name: string;
  the: string;
  /** Le taux normal de TVA, en pour cent. */
  rate: number;
  who: string;
  sky: string;
  /** Le dessin du timbre : une couleur et un contour, l'un sur l'autre. */
  shapes: readonly (readonly [string, string])[];
}
const COUNTRIES: readonly Country[] = [
  { name: "Luxembourg", the: "le Luxembourg", rate: 17, who: "Léa Weber, Esch", sky: "#bfe6ff", shapes: [["#ffd45e", "M46 13a7 7 0 1014 0 7 7 0 10-14 0z"], ["#0f7a53", "M0 44c14-14 26-6 34-10s18-14 32-6v54H0z"], ["#fff", "M0 42h66v34H0zM5 76h14V58a7 7 0 00-14 0zM26 76h14V58a7 7 0 00-14 0zM47 76h14V58a7 7 0 00-14 0z"], ["#231043", "M0 40h66v3H0z"], ["#5a2fc2", "M0 74c20-6 40 4 66-2v10H0z"]] },
  { name: "Allemagne", the: "l’Allemagne", rate: 19, who: "Lukas Brandt, Leipzig", sky: "#a8e8cb", shapes: [["#fff", "M44 18a8 8 0 1016 0 8 8 0 10-16 0z"], ["#5fc79b", "M0 56c20-12 44-10 66 0v26H0z"], ["#0f7a53", "M4 66l9-16H8l9-16h-4l8-15 8 15h-4l9 16h-5l9 16zM34 70l8-14h-4l7-13h-3l7-12 7 12h-3l7 13h-4l8 14z"], ["#231043", "M19 66h4v8h-4zM47 70h4v6h-4z"], ["#0b5c3f", "M0 74h66v8H0z"]] },
  { name: "France", the: "la France", rate: 20, who: "Jeanne Abadie, Pau", sky: "#ffd45e", shapes: [["#fff3c4", "M46 29L66 20v18zM38 29L0 16v24z"], ["#5a2fc2", "M0 60h66v22H0z"], ["#8a63e6", "M0 64c8-4 14 4 22 0s14 4 22 0 14 4 22 0v4c-8 4-14-4-22 0s-14-4-22 0-14-4-22 0z"], ["#fff", "M37 33h10l4 36H33z"], ["#ff6a4d", "M36.3 40h11.5l.9 8H35.4zM34.6 55h14.9l.9 8H33.7zM36 24l6-7 6 7z"], ["#231043", "M37 24h10v10H37zM20 76c4-11 36-13 44 0v6H20z"], ["#ffd45e", "M40 27h4v5h-4z"]] },
  { name: "Espagne", the: "l’Espagne", rate: 21, who: "Nuria Vidal, Gijón", sky: "#ff9f7c", shapes: [["#fff0c9", "M46 16a9 9 0 1018 0 9 9 0 10-18 0z"], ["#ffd45e", "M0 60c18-8 40-10 66-2v24H0z"], ["#fff", "M20 42h18l4 30H16z"], ["#231043", "M20 42c0-13 18-13 18 0zM26 60h6v12h-6zM28 37L8 20l-4 5 22 15zM30 37l17-20 5 4-19 18zM30 40l20 17-4 5-18-20zM28 40L11 60l-5-4 20-18z"], ["#fff", "M27 36l4-1 1 4-4 1z"]] },
  { name: "Belgique", the: "la Belgique", rate: 21, who: "Wout Claes, Gand", sky: "#ffc2dd", shapes: [["#5a2fc2", "M2 72V36h5v-6h4v-6h4v-6h4v6h4v6h4v6h3v36z"], ["#ff6a4d", "M24 72V46h4v-5h4v-5h4v-5h3v5h4v5h4v5h3v26z"], ["#231043", "M46 72V40h4v-6h3v-6h3v-5h3v5h3v6h4v38z"], ["#ffd45e", "M9 40h5v7H9zM18 40h5v7h-5zM9 54h5v7H9zM18 54h5v7h-5zM30 50h4v6h-4zM39 50h4v6h-4zM34 62h5v10h-5zM52 44h4v7h-4zM52 57h4v7h-4z"], ["#8fe0bd", "M0 72h66v10H0z"]] },
  { name: "Italie", the: "l’Italie", rate: 22, who: "Chiara Sala, Bergame", sky: "#ffd9c2", shapes: [["#ff6a4d", "M44 14a9 9 0 1018 0 9 9 0 10-18 0z"], ["#f0b45a", "M0 54c18-14 44-16 66-6v34H0z"], ["#d98a2f", "M0 66c22-12 44-4 66-8v24H0z"], ["#0b5c3f", "M10 60c-5-14-4-32 2-42 6 10 7 28 2 42zM21 64c-4-12-3-28 2-36 5 8 6 24 2 36z"], ["#fff", "M36 46h20v14H36z"], ["#b8432a", "M33 46l13-9 13 9z"], ["#231043", "M43 51h5v9h-5z"]] },
  { name: "Suède", the: "la Suède", rate: 25, who: "Elsa Lindqvist, Malmö", sky: "#8fd8f0", shapes: [["#fff", "M46 10a5 5 0 1010 0 5 5 0 10-10 0z"], ["#0b5c3f", "M44 58l6-14h-3l6-12h-3l6-13 6 13h-3l6 12h-3l3 14z"], ["#0f7a53", "M0 50c10-5 26-6 66-1v12H0z"], ["#d9412f", "M10 38h30v20H10z"], ["#231043", "M6 38l19-15 19 15z"], ["#fff", "M14 43h7v7h-7zM29 43h7v15h-7zM10 57h30v2H10z"], ["#5a2fc2", "M0 60h66v22H0z"], ["#8a63e6", "M10 64h30v3H10zM16 70h18v2H16z"], ["#d9412f", "M12 67h26v2H12z"]] },
  { name: "Hongrie", the: "la Hongrie", rate: 27, who: "Zsófia Kántor, Pécs", sky: "#5a2fc2", shapes: [["#ffd45e", "M0 48V30h6v-6a6 6 0 0112 0v6h6v-6a6 6 0 0112 0v6h6v-6a6 6 0 0112 0v6h12v18z"], ["#5a2fc2", "M9 48V32a3 3 0 016 0v16zM27 48V32a3 3 0 016 0v16zM45 48V32a3 3 0 016 0v16z"], ["#7fe0c8", "M0 48h66v34H0z"], ["#fff", "M22 60h22v4H22z"], ["#231043", "M25 56h3v4h-3zM32 55h3v5h-3zM38 56h3v4h-3z"], ["#f0a37e", "M8 56a6 6 0 1112 0v8H8zM46 56a6 6 0 1112 0v8H46z"], ["#fff", "M0 66c8-3 14 3 22 0s14 3 22 0 14 3 22 0v3c-8 3-14-3-22 0s-14-3-22 0-14-3-22 0z"]] },
];
/** Le bord dentelé : des demi-cercles mordus à intervalles réguliers, sur les quatre côtés. */
const teeth = (many: number, long: number, dx: number, dy: number) => {
  const gap = long / many / 2 - 2.3;
  return `l${dx * gap} ${dy * gap}a2.3 2.3 0 0 0 ${dx * 4.6} ${dy * 4.6}l${dx * gap} ${dy * gap}`.repeat(many);
};
const TOOTHED = `M0 0${teeth(10, 80, 1, 0)}${teeth(12, 96, 0, 1)}${teeth(10, 80, -1, 0)}${teeth(12, 96, 0, -1)}z`;
/** Un timbre de 80 sur 96. Sa valeur faciale est le taux du pays. */
const Stamp = ({ of: { rate, sky, shapes } }: { of: Country }) => (
  <>
    <path d={TOOTHED} fill="#fff" />
    <svg x="7" y="7" width="66" height="82" viewBox="0 0 66 82"><rect width="66" height="82" fill={sky} />{shapes.map(([fill, d]) => <path key={d} fill={fill} d={d} />)}</svg>
    <text x="11" y="22" className="font-(family-name:--display) text-[14px] font-extrabold" fill={sky === "#5a2fc2" ? "#fff" : "#231043"}>{rate}&nbsp;%</text>
  </>
);

/** Le colis. Chaque pays choisi y colle son timbre, et le cachet tombe dessus. */
function Parcel({ chosen }: { chosen: readonly Country[] }) {
  const last = chosen.at(-1);
  return (
    <svg viewBox="0 0 620 432" role="img" aria-label={`Un colis, ${some(chosen.length, "timbre", "timbres")}.`} className="h-auto w-full">
      <path d="M8 72L58 14h554l-50 58z" fill="#f0c890" />
      <path d="M562 72l50-58v340l-50 70z" fill="#b57a3c" />
      <path d="M8 72h554v352H8z" fill="#dda765" />
      <path d="M262 72l42-58h50l-42 58v96l-8-6-9 7-8-7-9 7-8-7-8 7z" fill="#fbe6bd" opacity="0.85" />
      {["M8 372h554l50-62", "M232 424V72l46-58"].map((d) => <g key={d} fill="none" strokeWidth="6"><path d={d} stroke="#fff" /><path d={d} stroke="#5a2fc2" strokeDasharray="7 7" /></g>)}
      <path d="M232 372c-34-34-58-12-40 2 10 8 28 4 40-2 34-34 58-12 40 2-10 8-28 4-40-2l-22 34m22-34l22 34" fill="none" stroke="#5a2fc2" strokeWidth="6" strokeLinecap="round" />
      <path d="M30 106h180v214H30z" fill="#fff" />
      <path d="M30 106h180v30H30z" fill="#5a2fc2" />
      <g className="font-(family-name:--display)" fill="#231043">
        <text x="44" y="127" fill="#fff" className="text-[16px] font-bold">Taxe comprise</text>
        {last ? last.who.split(", ").map((part, i) => <text key={part} x="44" y={174 + i * 28} className="text-[21px] font-bold">{part}</text>) : <text x="44" y="174" className="text-[21px] font-bold">Pour qui&nbsp;?</text>}
        <text x="44" y="232" className="text-[21px]">{last?.name}</text>
      </g>
      <path d={Array.from({ length: 34 }, (_, i) => `M${44 + i * 4.5} 256v44h${1 + ((i * 7) % 5) * 0.55}v-44z`).join("")} fill="#231043" />
      {chosen.map((country, i) => {
        const [x, y, turn] = [250 + (i % 4) * 77, 88 + Math.floor(i / 4) * 104, ((i * 37) % 9) - 4];
        return (
          <g key={country.name} transform={`translate(${x} ${y}) rotate(${turn} 40 48)`}>
            <g className="animate-[franc-port-colle_0.5s_cubic-bezier(0.2,0.9,0.3,1)] drop-shadow-[0_2px_2px_rgb(60_30_0/0.45)] [transform-box:fill-box] origin-center motion-reduce:animate-none"><Stamp of={country} /></g>
            <g transform={`rotate(${-18 + (i % 4) * 9} 50 60)`}>
              <g className="animate-[franc-port-cachet_0.3s_0.45s_ease-in_both] [transform-box:fill-box] origin-center motion-reduce:animate-none" fill="none" stroke="#231043" strokeWidth="2.2" opacity="0.8">
                <circle cx="56" cy="66" r="21" /><circle cx="56" cy="66" r="13" />
                {[58, 64, 70, 76].map((at) => <path key={at} d={`M34 ${at}c-6-5-9 5-15 0s-9 5-15 0`} />)}
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const Box = ({ children }: { children: string }) => <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3.5 shrink-0 rounded-[2px] border-2 border-(--ink)" />{children}</span>;
function Counter() {
  const host = useRef<HTMLDivElement>(null);
  const [price, setPrice] = useState(40);
  const [chosen, setChosen] = useState<readonly number[]>([2]);
  const cents = price * 100;
  const kept = Math.round(cents * 0.06);
  const picked = chosen.flatMap((i) => COUNTRIES[i] ?? []);
  const tax = (country: Country) => Math.round((cents * country.rate) / 100);
  const taxes = picked.reduce((sum, country) => sum + tax(country), 0);
  const paid = useGlide(picked.length * (cents - kept), 700);
  const toggle = (i: number) => setChosen((all) => (all.includes(i) ? all.filter((one) => one !== i) : [...all, i]));
  const add = (i: number) => () => setChosen((all) => (all.includes(i) ? all : [...all, i]));
  useTour(host, [[1500, add(7)], [1300, add(1)], [1100, add(6)], [900, add(5)], [800, add(3)]], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo" className="mt-9 scroll-mt-6">
      <style href="franc-port" precedence="low">{"@keyframes franc-port-colle{from{translate:0 -190px;scale:1.35;opacity:0}}@keyframes franc-port-cachet{from{scale:2.2;opacity:0}}"}</style>
      <ul className="grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-8 lg:gap-x-6">
        {COUNTRIES.map((country, i) => {
          const gone = chosen.includes(i);
          return (
            <li key={country.name}>
              <button type="button" aria-pressed={gone} aria-label={`${country.name}, ${country.rate}\u00a0%`} onClick={() => toggle(i)} className={join(RING, "group block w-full cursor-pointer rounded-(--press) text-center")}>
                <svg viewBox="-3 -3 86 102" aria-hidden className="w-full overflow-visible">
                  <path d={TOOTHED} fill="none" stroke="var(--ink)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.45" />
                  <path d="M28 49l8 8 16-17" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity={gone ? 1 : 0} />
                  <g className={join("drop-shadow-[0_3px_3px_rgb(35_16_67/0.28)] transition-[translate,rotate,opacity] duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-2deg] motion-reduce:transition-none", gone && "translate-y-10 opacity-0")}><Stamp of={country} /></g>
                </svg>
                <span className="mt-1 block text-[0.9375rem] font-semibold max-sm:text-[0.8125rem] max-[370px]:text-[0.6875rem] max-[340px]:tracking-[-0.045em]">{country.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-7 grid overflow-hidden rounded-(--round) border-2 border-(--ink) lg:grid-cols-2">
        <div className="flex flex-col bg-(--card) p-5 sm:p-7">
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 text-[1.375rem] font-bold">À la main <span className="text-[1rem] font-normal text-(--soft)">{picked.length ? `${picked.length * 3 + 2} cases à cocher` : "Aucune case à cocher"}</span></h2>
          <ul aria-live="polite" className="mt-5 min-h-64 flex-1">
            {picked.length === 0 && <li className="text-[1.125rem] text-(--soft)">Rien à déclarer. Rien de vendu non plus.</li>}
            {picked.map((country, i) => (
              <li key={country.name} style={{ rotate: `${((i * 5) % 4) * 0.45 - 0.7}deg`, marginTop: i ? -Math.min(40, picked.length * 7) : 0 }} className="relative border border-(--ink) bg-[#fff] px-4 py-3 shadow-[0_4px_10px_-4px_rgb(35_16_67/0.35)] transition-[margin,translate,opacity] duration-400 motion-reduce:transition-none starting:-translate-y-6 starting:opacity-0">
                <p className="flex flex-wrap justify-between gap-x-4 font-bold"><span>Formulaire pour {country.the}</span><span className="tabular-nums">{euros(tax(country))}</span></p>
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]"><Box>{`Taux de ${country.rate}\u00a0% vérifié`}</Box><Box>Deux preuves du pays</Box><Box>Somme reversée</Box></p>
              </li>
            ))}
          </ul>
          <p className={join("mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t-2 border-dashed border-(--line) pt-4 text-[0.9375rem]", picked.length === 0 && "invisible")}><Box>Une déclaration par trimestre</Box><Box>Dix ans d’archives</Box></p>
        </div>
        <div className="flex flex-col bg-(--tint) p-5 text-(--on-tint) max-lg:border-t-2 max-lg:border-(--ink) sm:p-7 lg:border-s-2 lg:border-(--ink)">
          <h2 className="text-[1.375rem] font-bold">Avec Franc-port</h2>
          <div className="mx-auto my-4 w-full max-w-[31rem]"><Parcel chosen={picked} /></div>
          <div className="mt-auto grid items-end gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
            <p><span className="block text-[1rem] text-[#d9ccff]">Un seul virement</span><span role="status" className="sr-only">{euros(picked.length * (cents - kept))}</span><span aria-hidden className="font-(family-name:--display) text-[clamp(2.5rem,4.6vw,3.75rem)] leading-none font-(--title-weight) tracking-(--title-track) whitespace-nowrap tabular-nums">{euros(Math.round(paid))}</span></p>
            <p className="leading-snug text-[#d9ccff]">{picked.length ? `${some(picked.length, "vente", "ventes")} à ${price}\u00a0€ hors taxe, moins nos 6\u00a0%. ${euros(taxes)} de taxe déjà ${picked.length === 1 ? "versés" : `partagés entre ${picked.length} pays`}.` : "Un colis sans timbre ne part pas\u00a0: choisissez un pays."}</p>
          </div>
        </div>
      </div>
      <Dial className="mt-4 max-w-md" label="Prix du fichier, hors taxe" shown={`${price}\u00a0€`} value={price} min={5} max={120} step={5} onChange={setPrice} />
    </div>
  );
}

/** Le même prix affiché, ou la même somme pour vous : on ne peut tenir qu'un des deux. */
function Shares() {
  const [mode, setMode] = useState<"paid" | "net">("paid");
  const row = ({ rate }: Country) => (mode === "paid" ? { paid: 5000, net: Math.round(5000 / (1 + rate / 100)) } : { paid: Math.round(5000 * (1 + rate / 100)), net: 5000 });
  return (
    <div>
      <Choice label="Ce qui ne bouge pas" options={[["paid", "Tout le monde paie 50\u00a0€"], ["net", "Vous touchez 50\u00a0€"]]} value={mode} onChange={setMode} />
      <ul className="mt-7 grid gap-3">
        {COUNTRIES.map((country) => {
          const { paid, net } = row(country);
          return (
            <li key={country.name} className="grid grid-cols-[2.75rem_1fr] items-center gap-x-4 sm:grid-cols-[2.75rem_6.5rem_1fr]">
              <svg viewBox="-2 -2 84 100" aria-hidden className="row-span-2 w-full sm:row-span-1"><Stamp of={country} /></svg>
              <span className="font-semibold">{country.name}</span>
              <span className="flex h-9 items-center gap-3 max-sm:col-start-2">
                <span className="flex h-full overflow-hidden rounded-[8px] transition-[width] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none" style={{ width: `${(paid / 6350) * 78}%` }}>
                  <span className="flex items-center bg-[#ffd45e] px-3 text-[0.9375rem] font-bold whitespace-nowrap text-[#231043] tabular-nums" style={{ flexGrow: net }}>{euros(net)}</span>
                  <span className="bg-[#ff6a4d]" style={{ width: `${((paid - net) / paid) * 100}%` }} />
                </span>
                <span className="text-[0.9375rem] whitespace-nowrap text-(--soft) tabular-nums">{mode === "paid" ? `dont ${euros(paid - net)}` : euros(paid)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const bare = (text: string) => text.toLowerCase().replace(/’/g, "'").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const where = (typed: string) => {
  const found = COUNTRIES.find(({ name, the }) => [name, the].some((one) => bare(one) === bare(typed)));
  return found ? `Pour ${found.the}, le timbre est à ${found.rate}\u00a0%. Il ne vous reste rien à remplir.` : `«\u00a0${typed}\u00a0» n’est pas sur cette planche d’essai, qui ne compte que huit pays.`;
};
/** Six pour cent jusqu'à 5 000 euros, quatre au-delà : chaque euro paie le taux de sa tranche. */
const fee = (sales: number) => Math.min(sales, 5000) * 0.06 + Math.max(0, sales - 5000) * 0.04;
const whole = (value: number) => `${Math.round(value).toLocaleString("fr-FR")}\u00a0€`;

export function FrancPortPage() {
  const mark = <svg viewBox="-4 -4 88 104" aria-hidden className="h-8"><path d={TOOTHED} fill="var(--tint)" /><path d="M20 26h40M20 26v46M20 48h28" fill="none" stroke="#fff" strokeWidth="11" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavTabs name="Franc-port" mark={mark} links={[["Le comptoir", "#demo"], ["Le trajet", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Affranchir", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-8 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className="font-(family-name:--display) text-[clamp(3rem,8.1vw,7.25rem)] leading-[0.92] font-(--title-weight) tracking-[-0.05em]">La taxe est dans le timbre</h1>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
              <Lead className="max-w-[36em]!">Vous vendez un fichier à Malmö ou à Pécs. Franc-port le vend pour vous, ajoute la taxe du pays, la déclare et la verse. Choisissez où vivent vos clients&nbsp;: d’un côté ce qu’il faudrait faire, de l’autre ce qu’il vous reste à faire.</Lead>
              <Go href="#debut">Affranchir</Go>
            </div>
            <Counter />
          </div>
        </section>
        <Part name="extra" tone="ink" inner="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <Title>Cinquante euros partout, sept parts différentes</Title>
            <Lead className="mt-6">Un prix rond se défend, à condition de savoir ce qu’il vous laisse. Entre le Luxembourg et la Hongrie, la même vente à 50&nbsp;€ vous rapporte {euros(Math.round(5000 / 1.17) - Math.round(5000 / 1.27))} de moins.</Lead>
          </div>
          <Shares />
        </Part>
        <Steps
          title="Entre le clic et votre compte"
          items={[
            { title: "Le pays se prouve", text: "La carte et la connexion disent la même chose\u00a0: voilà vos deux preuves, gardées dix ans." },
            { title: "La taxe s’ajoute", text: "Au taux du pays, et au bon le matin où il change." },
            { title: "Le fichier part", text: "Avec sa facture, dans la langue de la personne qui l’ouvre." },
            { title: "Le virement arrive", text: "Le premier du mois, en une ligne. La taxe n’y passe pas\u00a0: elle est déjà versée." },
          ]}
        />
        <ProofBand tone="tint" names={["Partitions Vasseur", "Studio Kvarn", "Polices Ondine", "Atelier Pixel Sud", "Manuels Corvin", "Sons de Brocéliande"]} note="Expéditeurs d’exemple&nbsp;: aucun n’existe." />
        <PlanMeter
          title="Le tarif, affranchissement compris"
          lead="Six pour cent de vos ventes hors taxe, puis quatre au-delà de 5&nbsp;000&nbsp;€ dans le mois. Rien si vous ne vendez rien."
          dial={{ label: "Ventes du mois, hors taxe", min: 0, max: 20000, step: 250, from: 3000, show: whole }}
          price={(value) => whole(fee(value))}
          lines={(value) => [["Jusqu’à 5\u00a0000\u00a0€, à 6\u00a0%", whole(Math.min(value, 5000) * 0.06)], ["Au-delà, à 4\u00a0%", whole(Math.max(0, value - 5000) * 0.04)], ["Il vous reste", whole(value - fee(value))]]}
          act="Affranchir"
        />
        <FaqTalk
          tone="card"
          title="Au guichet des questions"
          items={[
            ["Qui est le vendeur, vous ou moi\u00a0?", "Nous, aux yeux du fisc. Vous nous cédez la vente, nous facturons l’acheteur, et la taxe devient notre affaire. Le produit reste le vôtre."],
            ["Et si je vends très peu\u00a0?", "Sous 10\u00a0000\u00a0€ de ventes par an à des particuliers d’autres pays de l’Union, vous pouvez garder la TVA de votre pays. Vous n’avez pas encore besoin de nous."],
            ["Une entreprise paie-t-elle la taxe\u00a0?", "Si elle donne un numéro de TVA valable, dans un autre pays que le nôtre, la facture part sans taxe et c’est elle qui la déclare."],
            ["Un acheteur veut être remboursé\u00a0?", "La taxe lui revient avec le reste, et la déclaration suivante le dit. Vous n’avez rien à corriger."],
          ]}
        />
        <EndField title="Où habite votre prochain client&nbsp;?" label="Son pays" hint="Hongrie" act="Affranchir" done={where} />
      </main>
      <FootColumns name="Franc-port" mark={mark} line="Un envoi franc de port ne coûte rien à celui qui le reçoit. Ici, il ne coûte aucune paperasse à celui qui l’envoie." links={[["Le comptoir", "#demo"], ["Le trajet", "#fonctions"], ["Tarif", "#tarifs"]]} note="Page de démonstration. Franc-port, ses clients, ses destinataires et son tarif sont imaginaires. Les huit taux sont les taux normaux de TVA de ces pays, et toutes les sommes en sont calculées. Ceci n’est pas un conseil fiscal." />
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

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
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

/** Des onglets de chemise cartonnée : celui de l'action dépasse. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Principale" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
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

/** On commence ici même : un champ, une réponse. Rien n'est envoyé, la page le dit. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Des espaces ne sont pas une réponse : le champ se vide, et le navigateur redit qu'il en attend une.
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

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, les liens, la note : trois colonnes. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

/** Une bande qui défile. Elle s'arrête sous le pointeur, ou d'un bouton pour le doigt et le clavier. En mouvement réduit, une liste posée. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // Une rangée couvre au moins l'écran : plus courte, elle laisserait un trou à droite à la fin de chaque tour.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
