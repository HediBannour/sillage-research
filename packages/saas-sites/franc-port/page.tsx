"use client";

import { useRef, useState } from "react";
import { EndField, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavTabs } from "../kit/nav";
import { Choice, Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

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
