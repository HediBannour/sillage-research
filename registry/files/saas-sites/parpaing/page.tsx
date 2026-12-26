"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Oui ou non. Toute la ligne répond. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
function FaqSplit({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.8fr] lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <div className="border-t border-(--line)">{items.map((item) => <Fold key={item[0]} item={item} className="border-b border-(--line)" />)}</div>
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
