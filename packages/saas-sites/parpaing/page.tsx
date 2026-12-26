"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Choice, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#d3d2ce",
  card: "#e4e3df",
  ink: "#1c1b19",
  soft: "#4a4843",
  line: "#a9a7a0",
  tint: "#c24106",
  onTint: "#ffffff",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  round: 4,
  press: 4,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
};

/** Le grain du béton : trois semis de points dont les pas ne tombent jamais ensemble. */
const GRAIN = "radial-gradient(circle at 30% 40%, rgb(20 18 14 / 0.17) 0 0.8px, transparent 1.2px) 0 0 / 11px 13px, radial-gradient(circle at 70% 20%, rgb(255 255 255 / 0.3) 0 1px, transparent 1.4px) 0 0 / 17px 19px, radial-gradient(circle at 40% 80%, rgb(20 18 14 / 0.14) 0 1.4px, transparent 1.9px) 0 0 / 31px 29px";
/** Une peinture : la face, le dessus que le ciel éclaire, le côté dans l'ombre, et le texte. */
const PAINT = {
  raw: ["#bcbab3", "#dedcd6", "#8b8881", "#1c1b19"],
  orange: ["#cf4a0b", "#f58a50", "#8a2e03", "#ffffff"],
  dark: ["#33312d", "#5a5751", "#171614", "#f3f1ec"],
} as const;

interface Block {
  id: string;
  /** Colonnes et rangs occupés. Zéro colonne : toute la largeur. */
  wide: number;
  tall: number;
  paint: keyof typeof PAINT;
  show: ReactNode;
}
// Chaque bloc mesure son texte à sa propre taille : à six colonnes comme au téléphone, un mot rapetisse au lieu d'être coupé.
const Pair = ({ big, small }: { big: string; small: string }) => <span className="flex h-full flex-col justify-center px-[2cqw] [container-type:size]"><b className="text-[min(27cqh,calc(24cqw/var(--span)))] leading-none font-extrabold tracking-[-0.04em]">{big}</b><span className="mt-[5cqh] text-[min(15.4cqh,calc(20cqw/var(--span)))] leading-tight">{small}</span></span>;
/** Les prises d'un mur d'escalade : huit fois la même forme, tournée et grossie, sans ordre apparent. */
const Holds = () => (
  <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className="size-full">
    <path d="M0 150L70 0h90l-34 150zM206 150L250 0h70v150z" fill="#45423d" />
    {([[42, 34, 13, "#ffb23e"], [96, 98, 17, "#cf4a0b"], [148, 46, 11, "#8fd0c4"], [188, 112, 14, "#ffb23e"], [226, 58, 18, "#f3f1ec"], [280, 100, 12, "#8fd0c4"], [288, 30, 10, "#cf4a0b"], [58, 128, 9, "#f3f1ec"]] as const).map(([x, y, r, tone], i) => <path key={i} d={`M${x - r} ${y}q0-${r} ${r}-${r}t${r} ${r * 0.8}q2 ${r}-${r * 0.9} ${r}t-${r * 1.1}-${r * 0.8}z`} fill={tone} transform={`rotate(${i * 47} ${x} ${y})`} />)}
  </svg>
);
/** Le site d'une salle d'escalade, bloc par bloc. */
const PAGE: Block[] = [
  { id: "menu", wide: 0, tall: 1, paint: "raw", show: <span className="flex h-full items-center justify-between px-[3cqw] [container-type:size]"><b className="text-[min(24.4cqh,5.2cqw)] font-black tracking-[-0.04em]">Basalte</b>{["Voies", "Cours", "Horaires"].map((way) => <span key={way} className="text-[min(18cqh,3.9cqw)]">{way}</span>)}</span> },
  { id: "titre", wide: 2, tall: 2, paint: "orange", show: <span className="flex h-full items-center px-[2.6cqw] [container-type:size]"><b className="text-[min(25.2cqh,22cqw)] leading-[0.92] font-black tracking-[-0.055em]">Grimpez à midi</b></span> },
  { id: "photo", wide: 2, tall: 2, paint: "dark", show: <Holds /> },
  { id: "prix", wide: 1, tall: 1, paint: "raw", show: <Pair big="12&nbsp;€" small="la séance" /> },
  { id: "heures", wide: 1, tall: 1, paint: "raw", show: <Pair big="7&nbsp;h à 23&nbsp;h" small="tous les jours" /> },
  { id: "avis", wide: 2, tall: 1, paint: "dark", show: <span className="flex h-full items-center px-[2.6cqw] [container-type:size]"><span className="text-[min(20.4cqh,8.5cqw)] leading-tight">«&nbsp;Venu pour le café. Je redescends demain.&nbsp;»</span></span> },
  { id: "voies", wide: 1, tall: 1, paint: "orange", show: <Pair big="84" small="voies ouvertes" /> },
  { id: "cours", wide: 2, tall: 1, paint: "raw", show: <Pair big="Les enfants" small="le mercredi, avec Oriane" /> },
  { id: "plan", wide: 1, tall: 1, paint: "raw", show: <Pair big="Quai 9" small="hangar B" /> },
];
const THICK = 46;

/** Le mur. Chaque bloc est une vraie case de la grille ; vu de face, le mur est une page. */
function Wall({ style, askew }: { style: CSSProperties; askew: boolean }) {
  const wall = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<string, readonly [number, number]>());
  const columns = Number(/\d+/.exec(String(style.gridTemplateColumns))?.[0] ?? 4);
  // Un bloc qui change de case est soulevé, porté, puis reposé, au lieu d'y sauter.
  useLayoutEffect(() => {
    const el = wall.current;
    if (!el?.parentElement) return;
    // De biais, le mur penche et prend de la hauteur : on recule d'autant, pour le voir en entier.
    const seen = askew ? el.offsetHeight * 0.92 + el.offsetWidth * 0.25 + THICK : el.offsetHeight;
    el.style.setProperty("--fit", Math.min(1, (el.parentElement.clientHeight - 36) / seen).toFixed(3));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !!el.closest('[data-motion="reduce"]');
    [...el.children].forEach((child, i) => {
      if (!(child instanceof HTMLElement)) return;
      const [was, now] = [spots.current.get(child.id), [child.offsetLeft, child.offsetTop] as const];
      spots.current.set(child.id, now);
      if (!was || calm || Math.hypot(was[0] - now[0], was[1] - now[1]) < 40) return;
      const [x, y] = [was[0] - now[0], was[1] - now[1]];
      child.animate([{ translate: `${x}px ${y}px 0` }, { translate: `${x * 0.9}px ${y * 0.9}px 90px`, offset: 0.3 }, { translate: "0 0 90px", offset: 0.75 }, { translate: "0 0 0" }], { duration: 900, delay: i * 45, easing: "cubic-bezier(0.4,0,0.2,1)", fill: "backwards" });
    });
  }, [style, askew]);
  return (
    // Le cadre garde sa hauteur : un mur plus haut pousserait les réglages hors de l'écran, sous le doigt qui les tient.
    <div className="@container relative flex h-[36rem] items-center justify-center overflow-hidden lg:h-[44rem]">
      <div ref={wall} aria-hidden style={{ ...style, transform: askew ? "scale3d(var(--fit),var(--fit),var(--fit)) rotateX(-24deg) rotateY(-37deg)" : "scale3d(var(--fit),var(--fit),var(--fit)) rotateX(0deg) rotateY(0deg)" }} className="w-[88cqw] transition-[transform,gap] duration-1000 ease-[cubic-bezier(0.6,0,0.2,1)] [transform-style:preserve-3d] motion-reduce:transition-none">
        {PAGE.map(({ id, wide, tall, paint, show }, i) => {
          const [face, top, side, text] = PAINT[paint];
          return (
            <div key={id} id={`parpaing-${id}`} className="relative transition-[translate] duration-700 ease-[cubic-bezier(0.3,0,0.3,1)] [transform-style:preserve-3d] motion-reduce:transition-none starting:[translate:0_-900px_0]" style={{ "--span": wide || 1, gridColumn: wide ? `span ${Math.min(wide, columns)}` : "1 / -1", gridRow: `span ${tall}`, transitionDelay: `${(PAGE.length - i) * 70}ms` } as CSSProperties}>
              <span className="absolute inset-0 overflow-hidden" style={{ background: `${GRAIN}, ${face}`, color: text }}>{show}</span>
              <span className="absolute inset-x-0 bottom-full origin-bottom [transform:rotateX(90deg)] p-[9px]" style={{ height: THICK, background: `${GRAIN}, ${top}` }}><span className="block h-full" style={{ background: `repeating-linear-gradient(90deg, ${side} 0 38px, ${top} 38px 48px)` }} /></span>
              <span className="absolute inset-y-0 left-full origin-left [transform:rotateY(90deg)]" style={{ width: THICK, background: `${GRAIN}, ${side}` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Le chantier : quatre réglages, et la règle CSS qu'ils écrivent. C'est elle, telle quelle, qui tient le mur. */
function Yard({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(4);
  const [gap, setGap] = useState(10);
  const [row, setRow] = useState(78);
  const [dense, setDense] = useState(false);
  const [view, setView] = useState<"askew" | "front">("askew");
  const rules = { display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gridAutoRows: `${row}px`, gap: `${gap}px`, gridAutoFlow: dense ? "row dense" : "row" };
  const [style, setStyle] = useState<CSSProperties>(rules);
  if (Object.values(style).join() !== Object.values(rules).join()) setStyle(rules);
  const css = Object.entries(rules).map(([key, value]) => `  ${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value};`).join("\n");
  useTour(host, [
    [2200, () => setColumns(3)],
    [1900, () => setDense(true)],
    [2000, () => setView("front")],
    [2600, () => setColumns(5)],
    [1900, () => { setView("askew"); setColumns(4); }],
  ], 0.3);
  return (
    <div ref={host} data-part="demo" id="demo">
      <div className="grid items-center gap-x-6 lg:grid-cols-[1fr_1.15fr]">
        {children}
        <Wall style={style} askew={view === "askew"} />
      </div>
      <div className="grid items-center gap-x-10 gap-y-4 rounded-(--round) border-2 border-(--ink) bg-(--card) p-5 sm:p-6 lg:grid-cols-[1fr_1fr_1.25fr]">
        <div><Dial label="Colonnes" shown={`${columns}`} value={columns} min={2} max={6} onChange={setColumns} /><Dial label="Joints" shown={`${gap}\u00a0px`} value={gap} min={0} max={28} onChange={setGap} /></div>
        <div>
          <Dial label="Hauteur d’un rang" shown={`${row}\u00a0px`} value={row} min={64} max={104} onChange={setRow} />
          <Flip label="Boucher les trous" on={dense} onChange={setDense} />
        </div>
        <div className="grid gap-3">
          <Choice label="Point de vue" options={[["askew", "Vu du chantier"], ["front", "Vu de face"]]} value={view} onChange={setView} />
          <pre tabIndex={0} role="region" aria-label="La règle CSS du mur" className={join(RING, "overflow-x-auto rounded-(--round) bg-(--ink) px-4 py-3 font-['Commit_Mono',ui-monospace,monospace] text-[0.875rem] leading-[1.45] text-(--card)")}>{`.mur {\n${css}\n}`}</pre>
        </div>
      </div>
    </div>
  );
}

/** Un rang par façon de partager le mur en parts égales. Un nombre qui se partage bien monte haut. */
function Twelve() {
  const [many, setMany] = useState(12);
  const shares = Array.from({ length: many - 1 }, (_, i) => i + 2).filter((share) => many % share === 0);
  return (
    <Part name="extra" tone="ink" inner="grid items-end gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
      <div>
        <Title>Pourquoi douze colonnes&nbsp;?</Title>
        <Lead className="mt-5">Parce que douze se partage en deux, trois, quatre et six sans casser un bloc. Dix ne connaît que deux et cinq. Sept ne se partage pas du tout.</Lead>
        <Dial className="mt-8 max-w-sm" label="Colonnes du mur" shown={`${many}`} value={many} min={5} max={24} onChange={setMany} />
        <p aria-live="polite" className="mt-3 text-[1.125rem]">{shares.length > 1 ? `${many} monte à ${shares.length} rangs.` : `${many} ne monte qu’un rang\u00a0: c’est un nombre premier.`}</p>
      </div>
      <div aria-hidden className="flex min-h-[25rem] flex-col justify-end gap-1.5">
        {shares.map((share) => (
          <div key={share} className="grid min-h-0 flex-[0_1_4.6rem] gap-1.5" style={{ gridTemplateColumns: `repeat(${share}, 1fr)` }}>
            {Array.from({ length: share }, (_, i) => <span key={i} className="flex items-center justify-center overflow-hidden font-extrabold tabular-nums transition-[translate,opacity] duration-300 motion-reduce:transition-none starting:-translate-y-6 starting:opacity-0" style={{ background: `${GRAIN}, ${(i + share) % 5 ? PAINT.raw[0] : PAINT.orange[0]}`, color: (i + share) % 5 ? PAINT.raw[3] : PAINT.orange[3] }}>{share <= 12 && many / share}</span>)}
          </div>
        ))}
      </div>
    </Part>
  );
}

const Sketch = ({ d, fill }: { d: string; fill?: string }) => <svg viewBox="0 0 200 110" aria-hidden className="w-full max-w-60 fill-none stroke-(--ink) stroke-2 [stroke-linejoin:round]">{fill && <path d={fill} className="fill-(--tint)" />}<path d={d} /></svg>;

export function ParpaingPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M2 8l8-4 12 5v8l-8 4L2 16z" className="fill-(--ink)" /><path d="M14 21v-8l8-4v8z" className="fill-(--tint)" /><path d="M6.5 8.2l3-1.5 3.2 1.3-3 1.5zM12 10.5l3-1.5 3.2 1.3-3 1.5z" className="fill-(--paper)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Parpaing" mark={mark} links={[["Le chantier", "#demo"], ["Les travaux", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser un bloc", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-8 pb-(--air) sm:px-8 lg:px-12 lg:pt-0">
          <div className="mx-auto max-w-(--wide)">
            <Yard>
              <div>
                <h1 className="text-[clamp(3.25rem,7.3vw,6.25rem)] leading-[0.88] font-black tracking-[-0.06em]">Montez un mur, vous avez une page</h1>
                <Lead className="mt-7">Parpaing assemble des blocs dans une vraie grille. Vous élargissez, vous écartez, vous bouchez les trous. Le code qui s’écrit est celui qui tient le mur.</Lead>
                <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Poser un bloc</Go><Go kind="bare" href="#fonctions">L’ordre des travaux</Go></p>
              </div>
            </Yard>
          </div>
        </section>
        <Steps
          tone="card"
          title="Un chantier a un ordre, le vôtre aussi"
          items={[
            { title: "La dalle", text: "Les couleurs, les polices et les écarts se coulent une fois. Tout ce qui vient après repose dessus.", figure: <Sketch d="M20 58l80-34 80 34-80 34zM20 58v12l80 34 80-34V58M100 92v12" fill="M20 58l80-34 80 34-80 34z" /> },
            { title: "Les murs", text: "Un bloc, puis l’autre. Vous les nommez, et le nom devient une classe que l’on retrouve dans le code.", figure: <Sketch d="M30 100V40h140v60zM30 60h140M30 80h140M76 40v20M122 40v20M53 60v20M99 60v20M145 60v20M76 80v20M122 80v20" fill="M99 60h46v20H99z" /> },
            { title: "Les fenêtres", text: "Un bloc s’ouvre sur vos données\u00a0: les articles, les horaires, les prix. L’équipe les change sans toucher au mur.", figure: <Sketch d="M30 100V22h140v78zM74 40h52v44H74zM100 40v44M74 62h52" fill="M74 40h52v44H74z" /> },
            { title: "Les clés", text: "On publie, ou l’on emporte le dossier. HTML et CSS lisibles, sans rien qui dépende de nous.", figure: <Sketch d="M62 62a22 22 0 10-1 8h70v16h14V70h14v12h12V56H61zM40 56a6 6 0 100 12 6 6 0 000-12z" fill="M62 62a22 22 0 10-1 8h70v16h14V70h14v12h12V56H61z" /> },
          ]}
        />
        <Twelve />
        <ProofLedger
          title="Des murs qui tiennent"
          heads={["Maison", "Ce qu’elle a monté", "Le temps du chantier"]}
          rows={[
            ["Halle Basalte", "Sept pages, un planning qui change tous les lundis", "Quatre jours"],
            ["Musée du Gravier", "Une visite en six langues, trois cents fiches", "Cinq semaines"],
            ["Atelier Kowalski", "Un catalogue de poignées de porte", "Un week-end pluvieux"],
            ["Ville de Vaubrun", "Le menu de onze cantines", "Neuf jours"],
          ]}
          note="Chantiers d’exemple&nbsp;: ces maisons n’existent pas."
        />
        <PlanMeter
          tone="card"
          title="On paie la page montée"
          lead="Construire ne coûte rien, même grand, même longtemps. Le compteur tourne quand la page est publiée."
          dial={{ label: "Pages publiées", min: 0, max: 400, step: 20, from: 40, show: (n) => (n === 0 ? "Aucune" : `${n}`) }}
          price={(n) => `${n === 0 ? 0 : 9 + Math.round(Math.min(n, 100) * 0.2 + Math.max(0, n - 100) * 0.05)}\u00a0€`}
          lines={(n) => [["Le terrain et l’adresse", n === 0 ? "0\u00a0€" : "9\u00a0€"], ["Les cent premières pages, à 20 centimes", `${Math.round(Math.min(n, 100) * 0.2)}\u00a0€`], ["Les suivantes, à 5 centimes", `${Math.round(Math.max(0, n - 100) * 0.05)}\u00a0€`]]}
          act="Poser un bloc"
          note="Par mois, visites comprises. Une page rangée dans les brouillons ne compte pas."
        />
        <FaqSplit
          title="Avant le premier coup de truelle"
          items={[
            ["Faut-il connaître CSS\u00a0?", "Non, mais on l’apprend en route. Chaque réglage écrit sa ligne dans le code, et la règle change sous vos yeux."],
            ["Le code est-il propre\u00a0?", "Une classe par bloc, une grille par section, aucun nom tiré au sort. Une développeuse le relit sans soupirer, c’est notre seul test."],
            ["Et sur téléphone\u00a0?", "Le mur passe à deux colonnes, puis à une, dans l’ordre où vous avez posé les blocs. Vous pouvez changer cet ordre, écran par écran."],
            ["Puis-je déplacer le mur ailleurs\u00a0?", "Le bouton «\u00a0Prendre les clés\u00a0» rend un dossier. Il s’ouvre dans un navigateur, même sans compte chez nous."],
          ]}
        />
        <EndBand title="Le premier bloc est le plus lourd" lead="Il est déjà posé. Il reste à choisir le deuxième." act={["Poser un bloc", "#haut"]} second={["Revoir le mur", "#demo"]} />
      </main>
      <FootColumns name="Parpaing" mark={mark} line="Des pages montées bloc par bloc, et du code qui tient debout." links={[["Le chantier", "#demo"], ["L’ordre des travaux", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Parpaing, la salle Basalte, les chantiers et les tarifs sont imaginaires. La règle CSS affichée est bien celle qui s’applique au mur, et les parts de douze sont de l’arithmétique." />
    </div>
  );
}
