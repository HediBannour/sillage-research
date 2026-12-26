"use client";

import "@fontsource/b612/index.css";
import "@fontsource/b612/700.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#12352b",
  card: "#1a4337",
  ink: "#f6f8ef",
  soft: "#c4d6cb",
  line: "#40685a",
  tint: "#ffd84d",
  onTint: "#12352b",
  display: "B612, sans-serif",
  text: "B612, sans-serif",
  dark: true,
  round: 10,
  press: 8,
  weight: 700,
  track: -0.035,
  lead: 1.12,
  size: 3.25,
};
const WRONG = "#ffa894";

const said = (n: number, digits = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
/** La question posée à l'agent, résolue pour de vrai : quatre murs, moins les ouvertures, deux couches, dix mètres carrés au litre. */
function paint(long: number, large: number, height: number) {
  const walls = Math.max(0, 2 * (long + large) * height - 3.4);
  const litres = (walls * 2) / 10;
  return { height, walls, litres, pots: Math.ceil(litres / 2.5) };
}
type Unit = "m" | "cm";
const ASK = "Combien de pots pour repeindre ma chambre\u00a0? Elle fait 4,20\u00a0m sur 3,60\u00a0m, plafond à 250. Deux couches, une porte et une fenêtre.";

/** Un maillon à la craie. Cassé, il s'ouvre, et tout ce qui pend dessous penche. */
function Link({ broken, slack, side }: { broken: boolean; slack: number; side: boolean }) {
  return (
    <svg viewBox="0 0 40 92" aria-hidden className="absolute -top-2 left-0 h-[calc(100%+22px)] w-10 origin-top overflow-visible fill-none stroke-[5] transition-[rotate,translate] duration-700 ease-[cubic-bezier(0.3,1.5,0.5,1)] [stroke-linecap:round] motion-reduce:transition-none" preserveAspectRatio="none" style={{ rotate: `${slack * 5}deg`, translate: `${slack * -4}px ${slack * 3}px`, stroke: broken ? WRONG : "var(--ink)", filter: "url(#chainon-craie)" }}>
      {broken ? <path d="M28 40V22a8 8 0 00-16 0v48a8 8 0 0014 6" vectorEffect="non-scaling-stroke" /> : side ? <path d="M20 14v64" vectorEffect="non-scaling-stroke" /> : <path d="M12 22a8 8 0 0116 0v48a8 8 0 01-16 0z" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

function Traced() {
  const host = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState<Unit>("m");
  const [open, setOpen] = useState(1);
  const [tries, setTries] = useState(0);
  const now = paint(4.2, 3.6, unit === "m" ? 250 : 2.5);
  const bad = unit === "m";
  useTour(host, [[1600, () => setTries(1)], [1300, () => setTries(2)], [1800, () => setUnit("cm")], [900, () => setOpen(4)]], 0.35);
  const steps: readonly { name: string; out: string; more: ReactNode }[] = [
    { name: "Lire la question", out: "Une chambre, quatre murs", more: "Le modèle repère trois nombres et deux ouvertures. Rien à redire." },
    {
      name: "Relever les mesures",
      out: `4,20\u00a0m, 3,60\u00a0m, ${said(now.height)}\u00a0m`,
      more: (
        <>
          <span className="block">{bad ? "La question dit «\u00a0250\u00a0», sans unité. L’agent a lu 250 mètres\u00a0: plus haut que la tour Montparnasse." : "250 centimètres font 2,50 mètres. Un plafond ordinaire."}</span>
          <Choice className="mt-3" label="Unité du plafond" options={[["m", "250 mètres"], ["cm", "250 centimètres"]]} value={unit} onChange={setUnit} />
        </>
      ),
    },
    { name: "Mesurer les murs", out: `${said(now.walls)}\u00a0m²`, more: `2 × (4,20 + 3,60) × ${said(now.height)}, moins 3,4\u00a0m² d’ouvertures.${bad ? " Le calcul est juste\u00a0; c’est son point de départ qui ne l’est pas." : ""}` },
    { name: "Passer deux couches", out: `${said(now.litres)} litres`, more: "Dix mètres carrés au litre, deux fois." },
    { name: "Choisir les pots", out: `${said(now.pots)} pots de 2,5\u00a0L`, more: `${said(now.litres)} ÷ 2,5, arrondi au pot entier.` },
  ];
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) gap-4 lg:grid-cols-[1fr_1.35fr]">
      <div className="flex flex-col rounded-(--round) border-2 border-dashed border-(--line) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">Sans la trace</h2>
        <p className="mt-5 ms-auto max-w-[92%] rounded-[16px] rounded-ee-[4px] bg-(--card) px-4 py-3 leading-relaxed">{ASK}</p>
        <div aria-live="polite" className="mt-4 grid gap-3">
          {Array.from({ length: Math.min(3, tries + 1) }, (_, i) => <p key={i} className="me-auto rounded-[16px] rounded-es-[4px] border border-(--line) px-4 py-3 transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">Il vous faut <b>{said(paint(4.2, 3.6, 250).pots)} pots</b> de peinture.</p>)}
        </div>
        <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><Act kind="line" onClick={() => setTries((n) => n + 1)}>Relancer</Act><span className="text-(--soft)">{tries ? `Relancé ${tries} fois, même réponse.` : "La réponse est absurde. Où est l’erreur\u00a0?"}</span></p>
        <svg viewBox="0 0 300 120" aria-hidden className="mt-auto w-full max-w-sm fill-none pt-8 stroke-(--soft) stroke-3 [stroke-linecap:round]" style={{ filter: "url(#chainon-craie)" }}><path d="M20 100h260M44 100V52h40v48M44 52q20-9 40 0M96 100V52h40v48M96 52q20-9 40 0M148 100V52h40v48M148 52q20-9 40 0M70 50V14h40v36M70 14q20-9 40 0M122 50V14h40v36M122 14q20-9 40 0M212 92c0-26 34-24 34-46 0-20-32-20-34-2M212 108v1" /></svg>
      </div>
      <div className="rounded-(--round) bg-(--card) p-5 sm:p-7">
        <h2 className="text-[1.375rem] font-bold">Avec la trace</h2>
        <ol className="mt-5">
          {steps.map((step, i) => (
            <li key={step.name} className="relative min-h-18 pb-1 ps-14">
              <Link broken={bad && i === 1} slack={bad && i > 1 ? (i % 2 ? 1 : 1.6) : 0} side={i % 2 === 0} />
              <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)} className={join(RING, "flex min-h-12 w-full cursor-pointer flex-wrap items-baseline justify-between gap-x-4 rounded-(--press) text-start")}>
                <span className="font-bold">{step.name}</span>
                <span key={step.out} className="tabular-nums transition-[clip-path] duration-500 motion-reduce:transition-none starting:[clip-path:inset(0_100%_0_0)] [clip-path:inset(0_-4px_0_0)]" style={bad && i > 0 ? { color: WRONG } : i === 4 ? { color: "var(--tint)", fontWeight: 700 } : undefined}>{step.out}{bad && i === 1 && ", à vérifier"}</span>
              </button>
              <div className={join("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><div inert={i !== open} className="overflow-hidden"><div className="pt-1 pb-5 leading-relaxed text-(--soft)">{step.more}</div></div></div>
            </li>
          ))}
        </ol>
        <p aria-live="polite" className="mt-3 rounded-(--press) border-2 border-(--tint) px-4 py-3 text-[1.125rem]">{bad ? "Corrigez l’unité dans la deuxième étape\u00a0: tout ce qui suit se refait." : `Il vous faut ${now.pots} pots de peinture. Les étapes trois à cinq ont été rejouées, rien d’autre.`}</p>
      </div>
    </div>
  );
}

const roll = (n: number) => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Soixante chambres tirées au hasard, une fois pour toutes, et la façon dont chacun écrit la hauteur de son plafond. */
const ROOMS = Array.from({ length: 60 }, (_, i) => {
  const height = 2.3 + Math.round(roll(i + 300) * 14) * 0.05;
  const way = roll(i + 600);
  const cm = String(Math.round(height * 100));
  const m = height.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { long: 2.6 + Math.round(roll(i) * 30) / 10, large: 2.4 + Math.round(roll(i + 100) * 20) / 10, height, words: way < 0.3 ? cm : way < 0.5 ? `${cm}\u00a0cm` : way < 0.72 ? m : `${m}\u00a0m` };
});
const RULES = [["m", "Sans unité, des mètres"], ["cm", "Sans unité, des centimètres"], ["size", "Au-dessus de 10, des centimètres"]] as const;
type Rule = (typeof RULES)[number][0];
function readHeight(words: string, rule: Rule) {
  const value = Number.parseFloat(words.replace(",", "."));
  const cm = words.endsWith("cm") || (!words.endsWith("m") && (rule === "cm" || (rule === "size" && value > 10)));
  return cm ? value / 100 : value;
}
function Exam() {
  const [rule, setRule] = useState<Rule>("m");
  const [at, setAt] = useState(0);
  const marks = ROOMS.map((room) => {
    const found = paint(room.long, room.large, readHeight(room.words, rule)).pots;
    return { found, ok: found === paint(room.long, room.large, room.height).pots };
  });
  const good = marks.filter((mark) => mark.ok).length;
  const [room, mark] = [ROOMS[at], marks[at]];
  const walk = (event: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 12, ArrowUp: -12 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(59, at + step));
    setAt(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="extra" id="examen" tone="card" inner="grid items-start gap-10 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
      <div>
        <Title>Une bonne réponse ne prouve rien. Soixante, un peu plus</Title>
        <Lead className="mt-5">Soixante chambres, quatre façons d’écrire un plafond. Changez la règle de lecture, l’examen se refait en entier.</Lead>
        <fieldset className="mt-7 grid gap-2">
          <legend className="sr-only">Règle de lecture</legend>
          {RULES.map(([key, name]) => <label key={key} className={join("flex min-h-12 cursor-pointer items-center gap-3 rounded-(--press) border-2 px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3", rule === key ? "border-(--tint)" : "border-(--line) hover:border-(--soft)")}><input type="radio" name="chainon-regle" checked={rule === key} onChange={() => setRule(key)} className="size-4 accent-(--tint)" />{name}</label>)}
        </fieldset>
      </div>
      <div>
        <p aria-live="polite" className="text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.04em] tabular-nums">{good} sur 60</p>
        <ul onKeyDown={walk} aria-label="Les soixante essais, flèches pour passer de l’un à l’autre" className="mt-6 grid grid-cols-10 gap-1 sm:grid-cols-12">
          {marks.map(({ ok }, i) => (
            <li key={i}>
              <button type="button" tabIndex={i === at ? 0 : -1} aria-label={`Essai ${i + 1}, ${ok ? "juste" : "faux"}`} onClick={() => setAt(i)} onPointerEnter={() => setAt(i)} className={join(RING, "flex aspect-square w-full cursor-pointer items-center justify-center rounded-[4px]", i === at && "bg-(--paper)")}>
                <svg key={String(ok)} viewBox="0 0 24 24" aria-hidden className="size-[78%] fill-none stroke-[3] transition-[scale] duration-300 [stroke-linecap:round] motion-reduce:transition-none starting:scale-0" style={{ stroke: ok ? "var(--ink)" : WRONG, transitionDelay: `${i * 7}ms`, filter: "url(#chainon-craie)" }}><path d={ok ? "M4 13l5 6L20 5" : "M5 5l14 14M19 5L5 19"} /></svg>
              </button>
            </li>
          ))}
        </ul>
        {room && mark && <p className="mt-5 min-h-14 leading-relaxed text-(--soft)">Essai {at + 1}&nbsp;: {said(room.long)}&nbsp;m sur {said(room.large)}&nbsp;m, plafond à «&nbsp;{room.words}&nbsp;». L’agent dit <b className="text-(--ink)">{mark.found ? `${said(mark.found)} pots` : "aucun pot"}</b>, {mark.ok ? "c’est juste." : `il en fallait ${paint(room.long, room.large, room.height).pots}.`}</p>}
      </div>
    </Part>
  );
}

export function ChainonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-(--tint) stroke-[2.4] [stroke-linecap:round]"><path d="M10 14a4.5 4.5 0 006.4.4l3-3a4.5 4.5 0 00-6.4-6.4L11.5 6.5M14 10a4.5 4.5 0 00-6.4-.4l-3 3a4.5 4.5 0 006.4 6.4L12.5 17.5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* Le grain de la craie : un bruit fin qui mord le trait. */}
      <svg aria-hidden className="absolute size-0"><filter id="chainon-craie" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="bruit" /><feDisplacementMap in="SourceGraphic" in2="bruit" scale="2.4" result="trait" /><feColorMatrix in="bruit" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.5" result="trous" /><feComposite in="trait" in2="trous" operator="in" /></filter></svg>
      <NavIndex name="Chaînon" mark={mark} links={[["La trace", "#demo"], ["L’examen", "#examen"], ["Le chemin", "#fonctions"], ["Tarifs", "#tarifs"]]} notes={["Où l’agent s’est trompé", "Soixante essais d’un coup", "De l’idée à l’alerte", "Gratuit jusqu’à 5\u00a0000"]} act={["Brancher un agent", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto mb-10 grid max-w-(--wide) items-end gap-6 lg:grid-cols-[1.7fr_1fr]">
            <h1 className="text-[clamp(2.75rem,7vw,6rem)] leading-[1.04] font-bold tracking-[-0.055em]">Votre agent s’est trompé. Voici où.</h1>
            <Lead className="lg:pb-2">Chaînon garde chaque étape d’un agent&nbsp;: ce qu’il a lu, calculé, appelé. On ouvre, on corrige un maillon, la suite se refait.</Lead>
          </div>
          <Traced />
        </section>
        <Exam />
        <Steps
          title="Du premier essai à l’alerte de trois heures"
          items={[
            { title: "Construire", text: "Le modèle, ses outils et sa mémoire s’assemblent comme des maillons. Chacun se remplace sans défaire les autres." },
            { title: "Essayer", text: "Vos erreurs passées deviennent des examens. Une version qui en rate un ne part pas." },
            { title: "Mettre en ligne", text: "Une tâche longue survit à une coupure\u00a0: elle reprend au maillon où elle s’était arrêtée." },
            { title: "Surveiller", text: "Quand une étape se met à durer ou à coûter, quelqu’un le sait avant les clients." },
          ]}
        />
        <ProofNames tone="tint" say="Ils préfèrent savoir pourquoi" names={["Assurances Fauvette", "Quincaillerie Nord", "Voyages Mistral", "Clinique des Passereaux", "Régie Bastide"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <PlanTable
          title="On compte les traces, pas les têtes"
          heads={[{ name: "Seul", price: "0\u00a0€" }, { name: "Équipe", price: "35\u00a0€" }, { name: "Maison", price: "Sur devis" }]}
          rows={[
            { label: "Traces par mois", cells: ["5\u00a0000", "50\u00a0000", "Sans limite"] },
            { label: "Gardées", cells: ["14 jours", "13 mois", "Autant que vous voulez"] },
            { label: "Examens automatiques", cells: [true, true, true] },
            { label: "Alertes", cells: [false, true, true] },
            { label: "Installé chez vous", cells: [false, false, true] },
          ]}
          act="Brancher un agent"
          note="Par mois, pour toute l’équipe. Tarifs imaginaires."
        />
        <FaqSplit
          tone="card"
          title="Au tableau"
          items={[
            ["Faut-il réécrire mon agent\u00a0?", "Non. Deux lignes l’enveloppent, quel que soit le modèle ou le langage. Les retirer le laisse intact."],
            ["Que voyez-vous de mes données\u00a0?", "Ce que vous laissez passer. Un filtre masque les noms, les adresses et les numéros avant l’envoi, et vous voyez le résultat."],
            ["Est-ce que cela ralentit les réponses\u00a0?", "Les traces partent après la réponse, en paquet. Si nos serveurs tombent, votre agent ne le remarque pas."],
            ["Peut-on rejouer une vieille erreur\u00a0?", "Oui, avec le modèle du jour ou celui d’alors. C’est même la meilleure façon de savoir si elle est vraiment réglée."],
          ]}
        />
        <EndBand title="Montrez-nous sa dernière bêtise" lead="On vous rend le maillon qui a cédé." act={["Brancher un agent", "#haut"]} />
      </main>
      <FootColophon name="Chaînon" mark={mark} links={[["La trace", "#demo"], ["L’examen", "#examen"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Chaînon, ses clients et ses prix sont imaginaires. Les calculs de peinture et les soixante essais sont faits dans la page, à dix mètres carrés par litre. La tour Montparnasse mesure 210 mètres." />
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

/** L'achevé d'imprimer d'un livre : tout en un paragraphe. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Go href="#debut" className="mt-8">{act}</Go>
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Une phrase, puis les noms sur une ligne. Chacun a son signe. */
function ProofNames({ say, names, note, tone }: { say: ReactNode; names: readonly string[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone} className="py-[calc(var(--air)*0.5)]!">
      <p className="text-[1.0625rem] font-semibold">{say}</p>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-between">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-2.5 font-(family-name:--display) text-[1.125rem] font-(--title-weight)">
            <Crest name={name} />
            {name}
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
