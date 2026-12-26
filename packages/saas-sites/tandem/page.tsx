"use client";

import { useRef, useState, type ReactNode } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanVersus } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#e3dcfa",
  card: "#f3effd",
  ink: "#0d0a14",
  soft: "#4f4863",
  line: "#bfb3e6",
  tint: "#0d0a14",
  onTint: "#ffffff",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 22,
  press: 14,
  weight: 700,
  track: -0.045,
  lead: 0.98,
  size: 4,
  wide: 80,
};
const INK = "#0d0a14";
const euros = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
/** Ce que paie le client par contrat signé. L'indépendante, rien. */
const FEE = 19;

// --- Le vélo -----------------------------------------------------------------
type Spot = readonly [number, number];
const HUB = 392;
/** Un tour de pédalier en fait trois à la roue : 48 dents devant, 16 derrière. Une étape, c'est ce chemin-là, au sol. */
const LAP = 3 * 2 * Math.PI * 128;
const fix = (n: number) => Math.round(n * 10) / 10;
const trail = (...spots: Spot[]) => `M${spots.map(([x, y]) => `${fix(x)} ${fix(y)}`).join("L")}`;
/** Où tombe le genou, ou le coude : deux os de longueur connue entre deux points connus. */
function joint([x, y]: Spot, [u, v]: Spot, a: number, b: number, way: 1 | -1): Spot {
  const far = Math.min(a + b - 0.5, Math.hypot(u - x, v - y));
  const turn = Math.atan2(v - y, u - x) + way * Math.acos((a * a + far * far - b * b) / (2 * a * far));
  return [x + Math.cos(turn) * a, y + Math.sin(turn) * a];
}
interface Rider {
  hip: Spot;
  crank: number;
  hand: Spot;
  skin: string;
  shirt: string;
  legs: readonly [near: string, far: string];
  shoe: string;
}
const NORA: Rider = { hip: [384, 88], crank: 470, hand: [574, 160], skin: "#9a5638", shirt: "#ffd23f", legs: ["#2b2440", "#1b162c"], shoe: "#ff5a3c" };
const PAUL: Rider = { hip: [660, 88], crank: 740, hand: [944, 128], skin: "#f3b48f", shirt: "#2f6bff", legs: ["#4a4266", "#352e4d"], shoe: "#ffffff" };
/** La pédale à l'angle `turn`, en tours ; `side` : la jambe de ce côté-ci, ou l'autre. */
const pedal = (crank: number, turn: number, side: 1 | -1): Spot => [crank + Math.sin(turn * 2 * Math.PI) * 78 * side, HUB - Math.cos(turn * 2 * Math.PI) * 78 * side];
function Leg({ rider: { hip, crank, legs, shoe }, turn, side }: { rider: Rider; turn: number; side: 1 | -1 }) {
  const [px, py] = pedal(crank, turn, side);
  const foot: Spot = [px - 4, py - 22];
  return (
    <>
      <path d={trail(hip, joint(hip, foot, 190, 186, -1), foot)} stroke={legs[side > 0 ? 0 : 1]} strokeWidth="38" />
      <path d={`M${fix(foot[0] - 20)} ${fix(foot[1] + 14)}v-20q26-8 34 4 26 2 30 16z`} fill={shoe} stroke="none" />
    </>
  );
}
const Crank = ({ at, turn, side }: { at: number; turn: number; side: 1 | -1 }) => {
  const [x, y] = pedal(at, turn, side);
  return <path d={`${trail([at, HUB], [x, y])}M${fix(x - 17)} ${fix(y)}h34`} stroke={INK} strokeWidth="14" />;
};
function Body({ rider: { hip, hand, skin, shirt }, lean, hair, hat }: { rider: Rider; lean: number; hair?: ReactNode; hat?: ReactNode }) {
  const chest: Spot = [hip[0] + 40 + lean * 52, hip[1] - 172 + lean * 26];
  const [hx, hy] = [chest[0] + 26 + lean * 24, chest[1] - 74 + lean * 14];
  const elbow = joint(chest, hand, 150, 150, 1);
  return (
    <>
      <path d={trail(hip, chest)} stroke={shirt} strokeWidth="74" />
      <path d={trail([chest[0] + 4, chest[1] - 20], [hx - 6, hy + 22])} stroke={skin} strokeWidth="28" />
      <g transform={`translate(${fix(hx)} ${fix(hy)}) rotate(${fix(lean * 7)})`} stroke="none">
        {hair}
        <circle r="41" fill={skin} />
        {hat}
        <circle cx="24" cy="-2" r="4.5" fill={INK} />
        <path d="M14 17q10 6 19-2" fill="none" stroke={INK} strokeWidth="4" />
      </g>
      <g className="tandem-bras"><path d={trail(chest, elbow)} stroke={shirt} strokeWidth="34" /><path d={trail(elbow, hand)} stroke={skin} strokeWidth="24" /></g>
    </>
  );
}
const SPOKES = Array.from({ length: 18 }, (_, i) => {
  const [a, b] = [(i / 9) * Math.PI, (i / 9) * Math.PI + (i % 2 ? 0.5 : -0.5)];
  return trail([Math.cos(b) * 12, Math.sin(b) * 12], [Math.cos(a) * 113, Math.sin(a) * 113]);
}).join("");
const Wheel = ({ x, turn }: { x: number; turn: number }) => (
  <g transform={`translate(${x} ${HUB}) rotate(${fix((turn * 3 * 360) % 360)})`}><circle r="128" stroke={INK} strokeWidth="13" /><circle r="115" stroke="#c2b7e6" strokeWidth="5" /><path d={SPOKES} stroke={INK} strokeWidth="2" /><circle r="14" fill={INK} /></g>
);
/** Un plateau : ses dents sont comptées, pas décorées. */
function Cog({ teeth, r, className, transform }: { teeth: number; r: number; className?: string; transform?: string }) {
  const pitch = (2 * Math.PI * (r + 5)) / teeth;
  return <g transform={transform} className={className}><circle r={r} strokeWidth="9" /><circle r={r + 5} strokeWidth="9" strokeDasharray={`${fix(pitch * 0.56)} ${(pitch - fix(pitch * 0.56)).toFixed(4)}`} />{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M0 0V-${r}`} strokeWidth="8" transform={`rotate(${i * 72})`} />)}</g>;
}
const BIRDS_EYE = "M-1600 527V396C-1480 330-1360 330-1240 380S-980 300-800 330-560 420-400 380-120 330 0 396 240 330 360 380 620 300 800 330 1040 420 1200 380 1480 330 1600 396 1840 330 1960 380 2220 300 2400 330 2640 420 2800 380 3080 330 3200 396V527z";
/** Des arbres et des maisons, tous les 1400. */
const TOWN = "M96 527V420a62 62 0 1124 0v107zM330 527V400l70-56 70 56v127zM640 527V356c-34-20-34-150 12-190 46 40 46 170 12 190v171zM860 527V432h40v-60h84v155zM1130 527V430a48 48 0 1122 0v97zM1230 527v-96l58-40 58 40v96z";
const STAGES = [
  { name: "Proposition", text: "Nora écrit ce qu’elle fera, pour combien et pour quand.", nora: "J’envoie mon devis", paul: "Je l’accepte" },
  { name: "Contrat", text: "Deux signatures. Puis Paul glisse la somme dans la sacoche.", nora: "Je signe", paul: "Je signe et je dépose" },
  { name: "Étape", text: "Le menu est livré. L’argent, lui, n’a pas bougé.", nora: "Je livre le menu", paul: "C’est bon pour moi" },
  { name: "Paiement", text: "La sacoche a deux serrures. Il faut les deux clés.", nora: "Je tourne ma clé", paul: "Je tourne la mienne" },
] as const;
const arc = (from: Spot, to: Spot, high: number, t: number): Spot => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(Math.PI * t) * high];
function Ride({ road, nora, paul }: { road: number; nora: boolean; paul: boolean }) {
  const leanNora = useGlide(nora ? 1 : 0, 450);
  const leanPaul = useGlide(paul ? 1 : 0, 450);
  const turn = road + 0.09;
  const gone = road * LAP;
  // L'argent ne voyage que pendant deux trajets : vers la sacoche, puis vers Nora.
  const coin = road > 1.05 && road < 1.985 ? arc([930, 100], [576, 190], 190, (road - 1.05) / 0.935) : road > 3.05 && road < 3.985 ? arc([576, 190], [430, -20], 160, (road - 3.05) / 0.935) : null;
  return (
    <svg viewBox="0 -240 1306 806" preserveAspectRatio="xMidYMax meet" aria-hidden className="absolute inset-0 size-full overflow-visible fill-none [stroke-linecap:round] [stroke-linejoin:round]">
      <path d={BIRDS_EYE} fill="#d6ccf5" transform={`translate(${fix(-((gone * 0.1) % 1600))} 0)`} />
      {[-1400, 0, 1400, 2800].map((x) => <path key={x} d={TOWN} fill="#c3b6ec" transform={`translate(${fix(x - ((gone * 0.3) % 1400))} 0)`} />)}
      {[...STAGES.map((stage) => stage.name), "Payé"].map((name, i) => {
        // Un pas devant la roue : la borne se lit encore quand une seule pédale a appuyé.
        const x = 1230 + i * LAP - gone;
        return x > -900 && x < 2400 ? (
          <g key={name} transform={`translate(${fix(x)} 527)`}><path d="M-72 0v-112a72 58 0 01144 0V0z" fill="#ffffff" /><path d="M-72-92v-20a72 58 0 01144 0v20z" fill="#ffd23f" /><text y="-42" textAnchor="middle" fill={INK} fontSize="25" fontWeight="700">{name}</text><text y="-112" textAnchor="middle" fill={INK} fontSize="30" fontWeight="700">{i + 1}</text></g>
        ) : null;
      })}
      <path d="M-1400 527H2600" stroke={INK} strokeWidth="5" />
      <path d="M-1400 550H2600" stroke={INK} strokeWidth="4" strokeDasharray="70 60" strokeDashoffset={fix(gone % 130)} />
      <Leg rider={NORA} turn={turn} side={-1} />
      <Leg rider={PAUL} turn={turn} side={-1} />
      <Crank at={470} turn={turn} side={-1} />
      <Crank at={740} turn={turn} side={-1} />
      <Wheel x={230} turn={turn} />
      <Wheel x={970} turn={turn} />
      <path d="M740 333H470L230 367M740 451H470L230 417" stroke={INK} strokeWidth="7" strokeDasharray="9 5" strokeLinecap="butt" strokeDashoffset={fix(-turn * 2 * Math.PI * 59)} />
      <circle cx="230" cy={HUB} r="24" stroke={INK} strokeWidth="8" />
      <path d="M230 392L388 168M230 392H470L388 168M470 392H740M470 392L664 168L740 392L892 188M388 178H892M388 168V178M880 150L916 262Q932 330 970 392" stroke="#ff5a3c" strokeWidth="20" />
      <path d="M388 168L374 112M664 168L650 112M876 140L866 108H918q34 4 30 34t-40 22M656 140L604 134q-32 0-34 30" stroke={INK} strokeWidth="12" />
      <path d="M318 104q26-14 62-6 34 6 62 2-8 20-36 20-40 2-62-4-24-4-26-12zM594 104q26-14 62-6 34 6 62 2-8 20-36 20-40 2-62-4-24-4-26-12z" fill={INK} />
      {[470, 740].map((x) => <Cog key={x} teeth={48} r={50} className="stroke-[#0d0a14]" transform={`translate(${x} ${HUB}) rotate(${fix((turn * 360) % 360)})`} />)}
      <path d="M520 196h112v76q0 10-10 10h-92q-10 0-10-10z" fill={INK} />
      <path d="M514 190h124v34q-30 14-62 14t-62-14z" fill="#3b3157" />
      <circle cx="552" cy="254" r="11" fill={nora ? "#ffd23f" : "#4b4168"} />
      <circle cx="600" cy="254" r="11" fill={paul ? "#5b8bff" : "#4b4168"} />
      <Crank at={470} turn={turn} side={1} />
      <Crank at={740} turn={turn} side={1} />
      <Body rider={NORA} lean={leanNora} hair={<path d="M-52-24a45 45 0 0189-12L4 38A45 45 0 01-49 6a22 22 0 01-3-30zM-56-34a22 22 0 1144 0 22 22 0 01-44 0z" fill="#17101f" />} />
      <Leg rider={NORA} turn={turn} side={1} />
      <Body rider={PAUL} lean={leanPaul} hat={<path d="M-44-6a45 45 0 0186-18l26 8q4 9-8 10l-62-2z" fill="#1c8a5a" />} />
      <Leg rider={PAUL} turn={turn} side={1} />
      {coin && <g transform={`translate(${fix(coin[0])} ${fix(coin[1])})`}><circle r="34" fill="#ffd23f" stroke={INK} strokeWidth="7" /><path d="M11-13a16 16 0 100 26M-15-5H4M-15 5H4" stroke={INK} strokeWidth="6" /></g>}
    </svg>
  );
}

/** Deux pédales. Une seule fait grincer la chaîne ; les deux font une étape. */
function Together() {
  const host = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const [push, setPush] = useState({ nora: false, paul: false });
  const [sum, setSum] = useState(2400);
  const road = useGlide(stage + (push.nora || push.paul ? 0.025 : 0), 2300);
  const now = STAGES[stage];
  const press = (who: "nora" | "paul") => {
    if (stage >= STAGES.length || push[who]) return;
    if (push[who === "nora" ? "paul" : "nora"]) {
      setStage(stage + 1);
      setPush({ nora: false, paul: false });
    } else setPush({ ...push, [who]: true });
  };
  const restart = () => {
    setStage(0);
    setPush({ nora: false, paul: false });
  };
  useTour(host, STAGES.flatMap((_, i) => [[i ? 2500 : 1500, () => press(i % 2 ? "paul" : "nora")], [1000, () => press(i % 2 ? "nora" : "paul")]] as const), 0.35);
  const side = (who: "nora" | "paul", name: string, role: string, other: string) => (
    <div className={join("flex flex-col gap-3", who === "paul" && "lg:text-end")}>
      <p className="leading-tight"><b className="block text-[1.375rem]">{name}</b><span className="text-(--soft)">{role}</span></p>
      <Act onClick={() => press(who)} aria-disabled={!now || push[who]} className={join("min-h-16! w-full px-3! text-[1.0625rem]! leading-tight", (!now || push[who]) && "bg-(--card)! text-(--ink)!")}>
        {!now ? <><Glyph name="check" />Arrivée</> : push[who] ? <><Glyph name="check" />On attend {other}</> : now[who]}
      </Act>
    </div>
  );
  const purse = [["Chez Paul", stage < 2], ["Dans la sacoche", stage === 2 || stage === 3], ["Chez Nora", stage > 3]] as const;
  return (
    <div ref={host} id="demo" data-part="demo" className="scroll-mt-16">
      <div className="relative h-[66vw] overflow-hidden sm:h-[56vw] lg:h-[clamp(24rem,52vh,34rem)]"><Ride road={road} {...push} /></div>
      <div className="bg-(--paper) px-5 pt-5 pb-10 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-(--wide) grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-[15rem_1fr_15rem] lg:items-start lg:gap-x-14">
          {side("nora", "Nora", "Graphiste, à l’arrière", "Paul")}
          <div className="col-span-2 max-lg:row-start-1 lg:col-span-1">
            <p aria-live="polite" className="min-h-14 text-center text-[1.1875rem] leading-snug">{now ? <><b>{stage + 1}. {now.name}.</b> {now.text}</> : <><b>Arrivés.</b> Nora a reçu {euros(sum)}, sans un centime de moins. Paul a payé {euros(sum + FEE)}, et il a son menu.</>}</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {purse.map(([where, here]) => <div key={where} className={join("rounded-[14px] px-2 py-2.5 leading-tight transition-colors duration-300 motion-reduce:transition-none", here ? "bg-(--ink) text-(--card)" : "bg-(--card) text-(--soft)")}><dt className="text-[0.9375rem]">{where}</dt><dd className="mt-0.5 text-[1.25rem] font-bold tabular-nums">{here ? euros(sum) : "0\u00a0€"}</dd></div>)}
            </dl>
            {now ? <Dial className="mt-3" label="Prix du menu et de l’ardoise" shown={euros(sum)} value={sum} min={300} max={9000} step={100} onChange={setSum} /> : <p className="mt-3 text-center"><Act kind="line" onClick={restart}>Refaire la route</Act></p>}
          </div>
          {side("paul", "Paul", "Café Perdrix, au guidon", "Nora")}
        </div>
      </div>
    </div>
  );
}

// --- Le braquet --------------------------------------------------------------
/** Une étape de plus, un pignon plus grand derrière : on force moins, on tourne plus. */
const SPROCKETS = [11, 13, 16, 20, 25, 32] as const;
function Gears() {
  const [parts, setParts] = useState(3);
  const teeth = SPROCKETS[parts - 1] ?? 16;
  const metres = (48 / teeth) * 2.1;
  // Les rayons sont proportionnels aux dents, comme sur un vrai vélo : la chaîne a le même pas partout.
  const [big, small] = [48 * 2.6, teeth * 2.6];
  const tilt = Math.asin((big - small) / 430);
  const edge = (x: number, r: number, way: 1 | -1): Spot => [x - Math.sin(tilt) * (r + 5), 150 + way * -Math.cos(tilt) * (r + 5)];
  return (
    <Part name="extra" id="braquet" tone="card" inner="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
      <svg viewBox="-110 0 700 300" aria-hidden className="w-full fill-none stroke-(--ink)">
        <path d={`${trail(edge(0, small, 1), edge(430, big, 1))}${trail(edge(0, small, -1), edge(430, big, -1))}`} strokeWidth="9" strokeDasharray="14 7" />
        <Cog teeth={teeth} r={small} transform="translate(0 150)" className="stroke-[#ff5a3c]" />
        <Cog teeth={48} r={big} transform="translate(430 150)" />
        <text x="0" y="292" textAnchor="middle" fontSize="24" fontWeight="700" className="fill-(--ink) stroke-none">{teeth} dents</text>
        <text x="430" y="158" textAnchor="middle" fontSize="24" fontWeight="700" strokeWidth="14" className="fill-(--ink) stroke-(--card) [paint-order:stroke]">48 dents</text>
      </svg>
      <div>
        <Title>Choisissez votre braquet</Title>
        <Lead className="mt-5">En une seule étape, on va loin d’un coup, et l’on tombe de haut. En six, on mouline, mais personne ne s’essouffle.</Lead>
        <Dial className="mt-8" label="Découper le projet en" shown={parts > 1 ? `${parts} étapes` : "une seule étape"} value={parts} min={1} max={6} onChange={setParts} />
        <div aria-hidden className="mt-2 flex gap-1.5">{Array.from({ length: parts }, (_, i) => <span key={i} className="h-3 flex-1 rounded-full bg-(--ink)" />)}</div>
        <p aria-live="polite" className="mt-6 text-[1.25rem] leading-snug"><b>{euros(2400 / parts)} à la fois, sur 2&nbsp;400&nbsp;€.</b> Si l’un des deux s’arrête, il n’y a jamais plus que cela en suspens.</p>
        <p className="mt-3 text-(--soft)">Sur la route, ce pignon vous avance de {metres.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}&nbsp;m par tour de pédale. Il faut {Math.round(1000 / metres)} tours pour faire un kilomètre.</p>
      </div>
    </Part>
  );
}

const Signatures = () => (
  <svg viewBox="0 0 300 90" aria-hidden className="w-full max-w-sm fill-none stroke-(--ink) stroke-3 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M14 60c10-34 18-46 22-40s-8 44-2 44 14-42 22-42-6 40 2 40 8-20 16-20 4 18 12 18 10-14 18-16 10 10 20 6" />
    <path d="M176 66c4-22 10-52 18-54s16 14 2 24-18 4-12 8 20-14 26-8-6 18 2 18 8-16 16-16 0 16 8 16 16-40 22-46-6 44 2 46 14-8 20-12" />
    <path d="M8 82h118M168 82h124" className="opacity-40" />
  </svg>
);
const LINKS = [["La route", "#demo"], ["Le braquet", "#braquet"], ["Qui paie quoi", "#tarifs"], ["Questions", "#questions"]] as const;

export function TandemPage() {
  const mark = <svg viewBox="0 0 30 20" aria-hidden className="w-8 fill-none stroke-(--ink) stroke-[2.4]"><circle cx="6" cy="13" r="4.8" /><circle cx="24" cy="13" r="4.8" /><path d="M6 13l5-8h10l3 8M11 5l3 8 4-8M8 3h5M17 3h5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Tandem" mark={mark} links={LINKS} act={["Trouver son équipier", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden">
          <div className="px-5 pt-8 sm:px-8 lg:px-12 lg:pt-7">
            <div className="mx-auto max-w-(--wide)">
              <h1 className="font-(family-name:--display) text-[clamp(3.25rem,15.5vw,6.5rem)] leading-[0.88] font-bold tracking-[-0.06em] lg:text-[clamp(5rem,9.3vw,8.4rem)] lg:whitespace-nowrap">Personne ne pédale seul</h1>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-x-12 gap-y-5">
                <Lead className="max-w-[40em]! text-(--ink)!">Un indépendant, un client, une chaîne. La proposition, le contrat, l’étape et le paiement n’avancent que si les deux appuient. Et nous ne prenons rien sur le travail.</Lead>
                <p className="flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut" className="min-h-13! px-7!">Trouver son équipier</Go><Go kind="bare" href="#tarifs">Qui paie quoi</Go></p>
              </div>
            </div>
          </div>
          <Together />
        </section>
        <Gears />
        <Bento
          title="Ce qui tient les deux roues ensemble"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-2", "md:col-span-2"]}
          items={[
            { title: "Un contrat sans latin", text: "Deux pages. Ce qui est fait, ce qui ne l’est pas, combien de retouches, et ce qui se passe si l’un des deux descend de vélo.", figure: <Signatures /> },
            { title: "La sacoche", text: "L’argent d’une étape est déposé avant qu’elle commence. Le client ne peut plus le reprendre seul, l’indépendant ne peut pas encore l’ouvrir." },
            { title: "Un devis qui se lit", text: "Trois lignes et un total. Le client peut en retirer une, pas en changer le prix." },
            { title: "Un arbitre", text: "En cas de désaccord, une personne lit le contrat, regarde le travail, et répond en cinq jours." },
            { title: "La route parcourue", text: "Chaque projet fini laisse une trace dans votre carnet\u00a0: ce qui a été fait, en combien de temps, avec qui." },
          ]}
        />
        <ProofStories
          tone="card"
          title="Trois paires qui roulent encore"
          stories={[
            { who: "Samia et la librairie Nord", before: "Trois sites livrés cette année-là, dont un jamais payé.", after: "La somme est dans la sacoche avant la première maquette. Samia dort mieux, le libraire aussi." },
            { who: "Teo et les bains d’Orvane", before: "Un logo, onze retouches, et plus personne pour dire laquelle était la bonne.", after: "Le contrat en prévoit deux. La deuxième a suffi." },
            { who: "Agathe et la mairie d’Orvane", before: "Un bon de commande, un tampon, puis quatre mois de silence.", after: "Quatre étapes de 900\u00a0€, chacune payée le jour où l’on a dit oui." },
          ]}
          note="Paires et communes inventées pour l’exemple."
        />
        <PlanVersus
          title="Zéro pour cent, et c’est vraiment zéro"
          lead="Le client paie un forfait par contrat signé. Il sait lequel, et pourquoi."
          sides={["Nora, indépendante", "Paul, client"]}
          rows={[
            ["Ouvrir son carnet", "0\u00a0€", "0\u00a0€"],
            ["Par contrat signé", "0\u00a0€", euros(FEE)],
            ["Sur le prix du travail", "0\u00a0%", "0\u00a0%"],
            ["Pour un projet à 2\u00a0400\u00a0€", `Elle reçoit ${euros(2400)}`, `Il paie ${euros(2400 + FEE)}`],
            ["Si le projet s’arrête", "Les étapes validées lui sont payées", "Le reste de la sacoche lui revient"],
          ]}
          note="Tarif imaginaire. C’est celui que la route, en haut de la page, applique au centime."
        />
        <FaqLines
          tone="card"
          title="Avant de monter en selle"
          items={[
            ["Et si mon client ne valide jamais\u00a0?", "Il a dix jours pour dire oui, ou dire ce qui manque. Le onzième, l’étape est validée d’office. C’est écrit dans le contrat, au-dessus des signatures."],
            ["Et si le travail ne me convient pas\u00a0?", "Dites pourquoi, dans le fil de l’étape. Les retouches prévues sont dues. Au-delà, c’est un nouveau devis ou un arbitre."],
            ["Où dort l’argent, pendant ce temps\u00a0?", "Sur un compte séparé du nôtre, au nom du projet. Nous ne pouvons ni le prêter ni nous en servir."],
            ["Je travaille déjà avec quelqu’un. Je peux l’amener\u00a0?", "Oui, et rien ne change entre vous. Vous y gagnez un contrat, une sacoche et un peu de paix."],
          ]}
        />
        <EndBand title="La place avant est libre. L’arrière aussi." lead="Dites de quel côté vous montez, on s’occupe de la chaîne." act={["Trouver son équipier", "#haut"]} second={["Refaire la route", "#demo"]} />
      </main>
      <FootColumns name="Tandem" mark={mark} links={LINKS} line="Le travail indépendant, à deux." note="Tandem est imaginaire, comme Nora, Paul, le Café Perdrix et le forfait. Le vélo, lui, est juste&nbsp;: un tour de pédalier en fait trois à la roue, et c’est cette distance qui sépare deux bornes." />
    </div>
  );
}
