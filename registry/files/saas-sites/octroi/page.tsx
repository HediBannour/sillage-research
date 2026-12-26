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
  /** La monnaie sur la pièce, puis après une somme. */
  face: string;
  sign: string;
  rate: number;
  digits: number;
  said: string;
  /** Ce qui se devine au loin, puis ses toits. Le sol est à y = 300. */
  back: string;
  roofs: string;
}
const TOWNS: Record<"london" | "york" | "tokyo" | "dakar", Town> = {
  london: { name: "Londres", face: "£", sign: "£", rate: 0.86, digits: 2, said: "taux d’exemple", back: "M150 300v-84h26v-18h9v18h27v-26l24-18 24 18v26h26v-30h9v30h75v84zM390 300V196h30v-22h9v22h70v-44h9v22h40v-14l30-20 30 20v140z", roofs: "M150 300V252h40v-14h32V112h-5V94h5l22-50 22 50h5v18h-5v126h36v-20h30v82h80V176h6v-14c0-30 18-46 38-49v-13h4V72h6v28h4v13c20 3 38 19 38 49v14h6v124h60V128h6l8-34 8 34h12l8-34 8 34h12v172z" },
  york: { name: "New York", face: "$", sign: "$", rate: 1.12, digits: 2, said: "taux d’exemple", back: "M150 300V118h34V96h22v204zM290 300V92h22V64h8v28h24v208zM404 300V108h26v192zM520 300V78h22V46h7v32h33v222zM640 300V70h60v230z", roofs: "M150 300V170h44v26h10v-6h10v-62h12V84h10V58h6V20h4v38h6v26h10v44h12v62h10v-24l48-36v148h62V172h50v-22h8v-38c0-30 20-44 24-84h4c4 40 24 54 24 84v38h8v-20h46v170h68V104h70v196z" },
  tokyo: { name: "Tokyo", face: "¥", sign: "¥", rate: 165, digits: 0, said: "taux d’exemple", back: "M59 300 225 96q18-12 38 0L429 300z", roofs: "M150 300v-44h50v44h6L239 122h-8v-12h9l3-74h2l3 74h9v12h-8l33 178h14v-60h36v60h112V166h-26q22-4 28-22h16v-12h-22q20-4 26-20h12v-12h-18q18-4 24-18h10V42h4v40h10q6 14 24 18h-18v12h12q6 16 26 20h-22v12h16q6 18 28 22h-26v134h70V214h60v86z" },
  dakar: { name: "Dakar", face: "CFA", sign: "F CFA", rate: 655.957, digits: 0, said: "parité fixe", back: "M150 300v-62q18-9 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0v62z", roofs: "M150 300c40-60 60-86 76-88l6-116h-6V84h6V70q12-14 24 0v14h6v12h-6l6 116c22 6 48 40 66 70v18h93V92h-4v-8h4l6-34 6 34h4v8h-4v94c4-22 18-30 24-40 6 10 20 18 24 40V92h-4v-8h4l6-34 6 34h4v8h-4v208h58c2-40 0-70-6-90-20-4-40-2-52-16 18 6 34 4 48 2-6-14-22-16-28-34 14 12 26 14 34 26 2-16-2-28 4-40 6 14 4 28 6 42 10-14 24-14 36-28-4 20-20 24-28 38 14 0 28 2 44-6-12 16-30 14-46 20-4 24-4 50-2 86z" },
};
type Place = keyof typeof TOWNS;
const PLACES = Object.keys(TOWNS) as Place[];
const euros = (cents: number) => `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })}\u00a0€`;
/** Trente-cinq centimes, plus 0,42 % : une somme en euros, des frais en centimes. */
const toll = (amount: number) => Math.round(35 + amount * 0.42);
const landed = (cents: number, { rate, digits, sign }: Town) => `${((cents / 100) * rate).toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}\u00a0${sign}`;

// --- La pièce ---------------------------------------------------------------
/** Deux travées font exactement un tour : la pièce roule sans glisser et se repose droite. */
const BAY = 244;
const R = (2 * BAY) / (2 * Math.PI);
/** L'entaille s'ouvre en haut à droite. */
const TILT = 0.75;
const rim = (angle: number, r: number) => `${(r * Math.sin(angle)).toFixed(2)} ${(-r * Math.cos(angle)).toFixed(2)}`;
/** Une pièce dont il manque `part`, de 0 à 1 : l'angle retiré est la part exacte des frais. */
function Coin({ face, part, r = R, size = 0.95 }: { face: string; part: number; r?: number; size?: number }) {
  // Un arc dont les deux bouts se confondent ne se dessine pas : la pièce entière garde un cheveu d'écart.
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

/** Une colonne à bossages : un fût rond, un bloc carré, et l'on recommence. */
const Column = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-48 0h96v13h-96zM-40 13h80l-9 16h-62zM-42 284h84v16h-84z" fill="#fff1e9" />
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const half = i % 2 ? 38 : 29;
      return <g key={i} transform={`translate(0 ${29 + i * 42.5})`}><rect x={-half} width={half * 2} height="42.5" fill="#ffd6c9" /><rect x={half * 0.3} width={half * 0.7} height="42.5" fill="#f5977f" /><rect x={-half} width={half * 0.24} height="42.5" fill="#fff1e9" /><rect x={-half} y="40.5" width={half * 2} height="2" fill="#16184a" opacity=".55" /></g>;
    })}
  </g>
);

/** La porte de la ville. À gauche la campagne, à droite les toits de la ville choisie, au milieu le commis. */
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
      {/* La guérite et son commis, qui suit la pièce des yeux. */}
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
      {/* La même pièce deux fois : entière avant la porte, entamée et changée après. */}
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
            <p className="absolute inset-x-0 bottom-[11%] text-center font-(family-name:--display) leading-[0.8] font-black tabular-nums"><span aria-hidden className="text-[clamp(2.75rem,7.6vw,6.75rem)]">{euros(Math.round(shown))}</span><span aria-live="polite" className="sr-only">{euros(fee)}</span><span className="ms-2 align-[0.1em] text-[clamp(1.125rem,2vw,1.75rem)] font-bold max-sm:ms-0 max-sm:block max-sm:pt-1.5">de frais, c’est tout</span></p>
          </div>
          <div className="border-y-[10px] border-[#fff1e9] bg-(--card) px-3 pt-[clamp(1rem,1.7vw,1.75rem)] pb-3 shadow-[inset_0_3px_0_#ee8a72,inset_0_-3px_0_#ee8a72]">
            <h1 className="text-center font-(family-name:--display) text-[clamp(3rem,14.8vw,5.5rem)] leading-[1.02] font-black uppercase lg:leading-[0.84] lg:text-[clamp(3.5rem,6.55vw,5.95rem)] lg:whitespace-nowrap">Les frais sont écrits sur la porte</h1>
          </div>
          <div aria-hidden className="h-3.5 bg-[repeating-linear-gradient(90deg,#fff1e9_0_16px,#ee8a72_16px_28px)]" />
          <div className="h-[clamp(12rem,21vw,19rem)]"><Portico place={place} part={fee / (amount * 100)} run={run} /></div>
          <div aria-hidden className="relative z-10 h-4 bg-[#fff1e9] shadow-[inset_0_-3px_0_#ee8a72] sm:-mx-3" />
        </div>
        <div aria-hidden className="h-4 bg-[#ffd6c9] shadow-[inset_0_-3px_0_#ee8a72]" />
        <div style={TONES.tint} className="px-5 pt-8 pb-12 sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) gap-x-20 gap-y-8 lg:grid-cols-[1fr_1.05fr]">
            <div className="grid content-start gap-5 text-[1.0625rem]">
              <Dial label="Vous envoyez" shown={euros(amount * 100)} value={amount} min={20} max={3_000} step={10} onChange={setAmount} />
              <Choice label="Destination" options={PLACES.map((one) => [one, TOWNS[one].name] as const)} value={place} onChange={setPlace} />
              <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Act className="min-h-13! px-7! text-[1.125rem]!" onClick={() => go(place)}>Passer la porte</Act><Go kind="bare" href="#debut">Demander une autre ville</Go></p>
            </div>
            <dl aria-live="polite" className="text-[1.125rem] tabular-nums">
              {[["Droit de passage", "− 0,35\u00a0€"], ["Part du passeur, 0,42\u00a0%", `− ${euros(fee - 35)}`], ["Reste à changer", euros(left)], [`Un euro, ${town.said}`, `${town.rate.toLocaleString("fr-FR")} ${town.sign}`]].map(([what, much]) => <div key={what} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-1.5"><dt className="text-(--soft)">{what}</dt><dd>{much}</dd></div>)}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-3"><dt>Arrivent à {town.name}</dt><dd className="font-(family-name:--display) text-[clamp(2.75rem,4.6vw,4rem)] leading-none font-black">{landed(left, town)}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Mille euros devant deux portes : l'une écrit ses frais, l'autre les met dans le taux. */
function OtherDoor() {
  const [margin, setMargin] = useState(3);
  const ours = toll(1_000);
  const theirs = Math.round(margin * 1_000);
  const doors = [
    { name: "Octroi", says: euros(ours), takes: ours, tone: { "--door": "#ffd6c9", color: "#16184a" } as CSSProperties },
    { name: "Un bureau «\u00a0sans frais\u00a0»", says: "0\u00a0€", takes: theirs, tone: { "--door": "#16184a", color: "#fff1e9" } as CSSProperties },
  ];
  return (
    <Part name="extra" id="ailleurs" inner="grid items-center gap-x-20 gap-y-12 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <Title>«&nbsp;Sans frais&nbsp;», dit l’autre porte</Title>
        <Lead className="mt-5">Personne ne passe l’argent pour rien. Quand la porte affiche zéro, la part est prise plus loin, dans un taux un peu moins bon. Réglez la marge, regardez la pièce.</Lead>
        <Dial className="mt-8 max-w-md text-[1.0625rem]" label="Marge glissée dans le taux" shown={`${margin.toLocaleString("fr-FR")}\u00a0%`} value={margin} min={0} max={6} step={0.1} onChange={setMargin} />
        <p aria-live="polite" className="mt-5 max-w-md text-[1.375rem] leading-snug font-semibold">{theirs > ours ? `Ce bureau affiche zéro et garde ${euros(theirs)}, soit ${euros(theirs - ours)} de plus que nous.` : `Là, il est vraiment moins cher\u00a0: bonne route. Notre part, c’est ${(ours / 1_000).toLocaleString("fr-FR")}\u00a0% de mille euros.`}</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-6">
        {doors.map(({ name, says, takes, tone }) => (
          <li key={name} style={tone} className="flex flex-col items-center rounded-t-[50vw] bg-(--door) px-3 pt-[24%] pb-6 text-center">
            <p className="font-(family-name:--display) text-[clamp(2.5rem,6vw,5rem)] leading-none font-black tabular-nums">{says}</p>
            <p className="mt-1 text-[1.0625rem]">écrits sur la porte</p>
            <svg viewBox="-125 -125 250 250" role="img" aria-label={`${euros(takes)} pris sur mille euros`} className="my-3 w-full max-w-72">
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
      <NavBar name="Octroi" mark={mark} links={[["Passer la porte", "#demo"], ["L’autre porte", "#ailleurs"], ["Le trajet", "#fonctions"], ["Prix", "#tarifs"], ["Questions", "#questions"]]} act={["Demander une ville", "#debut"]} />
      <main>
        <Gate />
        <OtherDoor />
        <Steps
          tone="card"
          title="Un trajet, quatre gestes"
          items={[
            { title: "Vous dites la somme", text: "La porte affiche aussitôt ses frais et ce qui arrivera, au centime." },
            { title: "Le taux se fige", text: "Trente minutes pour réfléchir, sans qu’un marché change d’avis à votre place." },
            { title: "L’argent passe", text: "Une seule porte. Les banques en chemin sont payées par nous." },
            { title: "Il arrive, compté", text: "La somme promise est la somme reçue. Un écart d’un centime, et les frais vous reviennent." },
          ]}
        />
        <ProofLedger
          title="Qui passe par ici"
          heads={["La maison", "Ce qu’elle envoie", "Vers"]}
          rows={[
            ["Filature Renaudot", "Le salaire de deux brodeuses, le 28 de chaque mois", "Dakar"],
            ["Éditions du Quai Nord", "Les droits d’une autrice, deux fois par an", "New York"],
            ["Thés Marchand-Ito", "Le premier acompte de la récolte de printemps", "Tokyo"],
            ["Atelier Passe-Partout", "La location d’une grue, souvent en urgence", "Londres"],
            ["Collège des Embruns", "Le séjour de vingt-six élèves", "Londres"],
          ]}
          note="Maisons d’exemple&nbsp;: aucune n’existe."
        />
        <Part name="extra" id="mur" tone="tint">
          <blockquote className="font-(family-name:--display) text-[clamp(3.25rem,12.4vw,12rem)] leading-[0.84] font-black uppercase">Le mur murant Paris rend Paris murmurant</blockquote>
          <Lead className="mt-8 max-w-[44em]">Voilà ce que l’on disait vers 1785, quand un mur neuf fit payer l’entrée du vin, du bois et du foin. En juillet 1789, ses barrières ont brûlé avant la prise de la Bastille. L’octroi a survécu jusqu’en 1943, et l’octroi de mer existe toujours outre-mer. Nous avons gardé le mot, et mis les frais dehors.</Lead>
        </Part>
        <PlanVersus
          title="Un prix, et pas de second"
          lead="Trente-cinq centimes par passage, plus 0,42&nbsp;% de la somme. Ni abonnement, ni palier."
          sides={["Un virement «\u00a0sans frais\u00a0»", "Un passage par Octroi"]}
          rows={[
            ["Ce qui est affiché", "Zéro, en grand", "0,35\u00a0€ et 0,42\u00a0%, sur la porte"],
            ["Le taux de change", "Le leur, un peu en dessous du marché", "Celui du marché, à la minute du départ"],
            ["Les banques en chemin", "Elles se servent, vous l’apprenez après", "Payées par nous, déjà comptées"],
            ["L’heure d’arrivée", "«\u00a0Sous quelques jours\u00a0»", "Dite avant le départ"],
            ["Si quelque chose coince", "Un formulaire", "L’argent revient, frais compris"],
          ]}
        />
        <FaqOpen
          tone="card"
          title="Ce qu’on demande au commis"
          items={[
            ["Pourquoi payer, si d’autres sont gratuits\u00a0?", "Parce qu’ils ne le sont pas. Quand rien n’est écrit sur la porte, comparez le taux à celui du marché\u00a0: la différence est leur salaire."],
            ["Le taux bouge pendant que je réfléchis\u00a0?", "Pas le vôtre. Il est figé trente minutes. S’il s’améliore entre-temps, vous prenez le nouveau."],
            ["Et le franc CFA\u00a0?", "Un euro y vaut toujours 655,957 francs. Il ne reste donc que les frais à comparer, ce qui est reposant."],
            ["Y a-t-il une somme trop petite\u00a0?", "Non, mais sur vingt euros nos trente-cinq centimes pèsent lourd. Mieux vaut grouper deux envois."],
            ["Qui garde l’argent en route\u00a0?", "Un établissement agréé, sur un compte séparé du nôtre. Nous n’y touchons pas, et ne le prêtons à personne."],
            ["Me demanderez-vous des papiers\u00a0?", "Une pièce d’identité, la première fois. C’est la loi, la même à toutes les portes sérieuses."],
          ]}
        />
        <EndField
          title="Où faut-il ouvrir une porte&nbsp;?"
          lead="Dites une ville ou un pays. On vous répond avec des frais, pas avec une brochure."
          label="Votre destination"
          hint="Montréal, par exemple"
          act="Demander le prix"
          done={(value) => `«\u00a0${value}\u00a0», c’est noté ici et nulle part ailleurs\u00a0: cette page n’envoie rien.`}
        />
      </main>
      <FootLine name="Octroi" mark={mark} links={[["Passer la porte", "#demo"], ["Prix", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Octroi, ses clients et ses frais sont imaginaires, et aucun virement n’a lieu. Les taux sont des exemples figés, sauf celui du franc CFA, réellement fixe. Les calculs sont justes, et l’entaille de chaque pièce a l’angle exact de ce qui est retiré. Le vers et les dates du mur sont vrais." />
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
const LINK = join(RING, "inline-flex min-h-11 items-center rounded-(--press) text-[0.9375rem] text-(--soft) transition-colors duration-150 hover:text-(--ink)");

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

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** Une seule ligne. */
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

/** Ce que l'on fait aujourd'hui, et ce que l'on ferait demain : deux colonnes, la même question à chaque ligne. */
function PlanVersus({ title, lead, sides, rows, foot, tone, note }: PlanBlock & { sides: readonly [string, string]; rows: readonly (readonly [string, string, string])[]; foot?: ReactNode }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div role="table" aria-label={title} className="mt-12 grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
        <div role="row" className="grid gap-px max-md:sr-only md:grid-cols-[1fr_1.3fr_1.3fr]">
          {/* Un coin vide n’est pas un titre. */}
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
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
