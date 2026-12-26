"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
function EndBand({ title, lead, act, second, tone = "tint", art }: EndBlock & { act: Way; second?: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <Title className="max-w-[15em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href={act[1]}>{act[0]}</Go>{second && <Go kind="bare" href={second[1]}>{second[0]}</Go>}</p>
      {art}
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

/** Une question par ligne, la réponse à côté : le tableau de l'honnêteté. */
function FaqLines({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      <dl className="mt-10 border-t-2 border-(--ink)">
        {items.map(([question, answer]) => (
          <div key={question} className="grid gap-x-12 gap-y-2 border-b border-(--line) py-6 md:grid-cols-[1fr_1.5fr]">
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="leading-relaxed text-(--soft)">{answer}</dd>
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

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
