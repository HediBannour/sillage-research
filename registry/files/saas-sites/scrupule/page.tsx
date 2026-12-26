"use client";

import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/eb-garamond/index.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#d9dfd1",
  card: "#e8ece1",
  ink: "#232a16",
  soft: "#4c5540",
  line: "#b3bda5",
  tint: "#4a5a1f",
  onTint: "#ffffff",
  display: "'EB Garamond Variable', 'EB Garamond', serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 4,
  press: 3,
  weight: 440,
  track: -0.03,
  lead: 1.04,
  size: 3.75,
  wide: 78,
};

/** Un scrupule d'apothicaire pesait vingt-quatre grains : la certitude se compte ainsi. */
const FULL = 24;
const ASKED = [
  { ask: "Combien d’os a un adulte\u00a0?", grains: 23, say: "206, le plus souvent. Quelques personnes en ont un ou deux de plus, une côte ou une vertèbre.", why: "Les traités d’anatomie s’accordent. L’écart entre les personnes est bien décrit." },
  { ask: "Qui a inventé le croissant\u00a0?", grains: 11, say: "Personne que l’on puisse nommer. Un pain en croissant existait en Autriche dès le Moyen Âge\u00a0; Paris l’adopte vers 1838, avec une boulangerie viennoise. L’histoire du siège de Vienne est une légende.", why: "La mode parisienne est datée. L’origine, elle, se perd\u00a0: je le dis plutôt que d’en choisir une." },
  { ask: "Ce champignon se mange-t-il\u00a0?", grains: 3, say: "Je ne vous le dirai pas. D’après une description, je peux me tromper, et l’erreur se paie cher. Montrez-le à un pharmacien.", why: "Des espèces mortelles ressemblent à des comestibles. Peu de preuves, un grand risque\u00a0: je m’arrête." },
  { ask: "Combien de gens lisent cette page\u00a0?", grains: 0, say: "Je ne sais pas.", why: "Rien dans ce que j’ai lu ne permet de répondre. Il faudrait les mesures du site, que vous seul avez." },
] as const;
const ROWS = [7, 6, 5, 4, 2];

/** Le trébuchet : à gauche les preuves, un grain à la fois ; à droite huit grains, le tiers d'un scrupule. Tant qu'il ne penche pas de leur côté, l'assistant se tait. */
function Scale({ grains }: { grains: number }) {
  const held = useGlide(grains, 900);
  const tilt = ((held - 8) / 16) * 11 * (Math.PI / 180);
  const arm = 214;
  const [lx, ly] = [320 - Math.cos(tilt) * arm, 84 + Math.sin(tilt) * arm];
  const [rx, ry] = [320 + Math.cos(tilt) * arm, 84 - Math.sin(tilt) * arm];
  const pan = (x: number, y: number) => (
    <>
      <path d={`M${x} ${y}L${x - 78} ${y + 148}M${x} ${y}L${x + 78} ${y + 148}`} strokeWidth="1.4" />
      <path d={`M${x - 88} ${y + 148}H${x + 88}C${x + 74} ${y + 178} ${x - 74} ${y + 178} ${x - 88} ${y + 148}Z`} fill="var(--card)" />
    </>
  );
  let seed = 0;
  return (
    <svg viewBox="0 0 640 380" role="img" aria-label={grains === 0 ? "Une balance. Aucune preuve sur le plateau." : `Une balance. Les preuves pèsent ${grains} grains sur ${FULL}.`} className="h-auto w-full fill-none stroke-(--ink) [stroke-linecap:round] [stroke-linejoin:round]" strokeWidth="2">
      <path d="M320 84V340M262 356c0-14 26-16 58-16s58 2 58 16z" fill="var(--paper)" />
      <path d="M306 28h28" strokeWidth="1.4" />
      {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${320 + i * 14} ${18 + Math.abs(i) * 1.5}v8`} strokeWidth={i ? 1 : 2} />)}
      <path d={`M320 84L${320 + Math.sin(-tilt) * 52} ${84 - Math.cos(tilt) * 52}`} strokeWidth="1.6" />
      <path d={`M${lx} ${ly}C${320 - 90} ${70 + Math.sin(tilt) * 60} ${320 - 40} 72 320 72S${320 + 90} ${70 - Math.sin(tilt) * 60} ${rx} ${ry}C${320 + 80} ${92 - Math.sin(tilt) * 70} 350 96 320 96S${320 - 80} ${92 + Math.sin(tilt) * 70} ${lx} ${ly}Z`} fill="var(--tint)" stroke="none" />
      <circle cx="320" cy="84" r="7" fill="var(--paper)" />
      {pan(lx, ly)}
      {pan(rx, ry)}
      {ROWS.flatMap((many, row) =>
        Array.from({ length: many }, (_, i) => {
          const n = seed++;
          const there = Math.min(1, Math.max(0, held - n));
          return <ellipse key={n} cx={lx + (i - (many - 1) / 2) * 19 + ((n * 5) % 3) - 1} cy={ly + 141 - row * 12 - (1 - there) * 46} rx="9" ry="6.2" transform={`rotate(${(n * 47) % 60 - 30} ${lx + (i - (many - 1) / 2) * 19} ${ly + 141 - row * 12})`} opacity={there} fill={n % 4 === 1 ? "#8d9b4e" : n % 3 ? "#6b7a34" : "#4a5a1f"} stroke="none" />;
        }),
      )}
      <path d={`M${rx - 30} ${ry + 147}v-40h60v40zM${rx - 9} ${ry + 107}v-9a9 9 0 0118 0v9`} fill="var(--ink)" />
      <text x={rx} y={ry + 137} textAnchor="middle" className="fill-(--paper) stroke-none font-(family-name:--display) text-[28px]">8</text>
    </svg>
  );
}

function Weigh() {
  const host = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const { grains, say, why } = ASKED[at] ?? ASKED[0];
  useTour(host, [
    [2600, () => setAt(1)],
    [3000, () => setAt(2)],
    [3000, () => setAt(3)],
  ], 0.35);
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-start gap-x-12 gap-y-8 border-t border-(--ink) pt-6 lg:grid-cols-[17rem_1fr_20rem]">
      <ul className="grid gap-1">
        {ASKED.map(({ ask }, i) => (
          <li key={ask}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={join(RING, "min-h-11 w-full cursor-pointer rounded-(--press) py-2 text-start font-(family-name:--display) text-[1.375rem] leading-tight underline-offset-4 transition-colors duration-150", i === at ? "text-(--ink) underline" : "text-(--soft) hover:text-(--ink)")}>{ask}</button></li>
        ))}
      </ul>
      <Scale grains={grains} />
      <div aria-live="polite">
        <div key={at} className="transition-opacity duration-500 starting:opacity-0">
          <p className="font-(family-name:--display) text-[1.5rem] leading-snug">{say}</p>
          <p className="mt-5 text-[0.9375rem] font-semibold tabular-nums">{grains === 0 ? "Aucun grain\u00a0: pas de réponse" : `${grains} grains sur ${FULL}`}</p>
          <p className="mt-1.5 text-[1rem] leading-relaxed text-(--soft)">{why}</p>
        </div>
      </div>
    </div>
  );
}

/** Une consigne, et ce qu'elle change dans une vraie réponse : la version barrée est celle qu'on ne veut pas. */
const Before = ({ no, yes }: { no: string; yes: string }) => (
  <div className="grid gap-x-12 gap-y-3 border-t border-(--line) py-8 md:grid-cols-2">
    <p className="font-(family-name:--display) text-[1.375rem] leading-snug text-(--soft) line-through decoration-1">{no}</p>
    <p className="font-(family-name:--display) text-[1.375rem] leading-snug">{yes}</p>
  </div>
);

export function ScrupulePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Scrupule" links={[["La pesée", "#demo"], ["La charte", "#fonctions"], ["Le prix", "#tarifs"]]} notes={["Quatre questions, essayées", "Ce qu’il fera, ne fera pas", "Par personne, au mois"]} act={["Lui parler", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-12 pb-(--air) sm:px-8 sm:pt-16 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <h1 className="font-(family-name:--display) text-[clamp(2.75rem,7.6vw,6.75rem)] leading-[1.03] font-(--title-weight) tracking-[-0.045em]">Un assistant qui pèse ses mots, et se tait quand il ne sait pas</h1>
            <p className="mt-7 mb-12 max-w-[44em] text-[1.125rem] leading-relaxed text-(--soft)">Un scrupule, du latin <i>scrupulus</i>, est un petit caillou pointu&nbsp;: celui qui, dans la chaussure, oblige à s’arrêter. C’était aussi un poids d’apothicaire, vingt-quatre grains, à peine plus d’un gramme.</p>
            <Weigh />
          </div>
        </section>
        <Part name="extra" tone="card">
          <Title className="max-w-[14em]">Écrire juste, c’est surtout retirer</Title>
          <div className="mt-10 border-b border-(--line)">
            <Before no="Il est évident que ce contrat ne pose aucun problème." yes="Je vois un point à faire relire&nbsp;: l’article 4 vous engage pour trois ans, sans sortie." />
            <Before no="Les études montrent que cela fonctionne." yes="Deux essais vont dans ce sens, sur peu de personnes. Un troisième dit l’inverse." />
            <Before no="Excellente question&nbsp;! Voici tout ce qu’il faut savoir." yes="Oui, si vous partez avant le 12. Après, non." />
          </div>
        </Part>
        <Columns
          title="La charte tient sur une page"
          lead="Elle est publique, datée, et nous disons ce qui change quand elle change."
          items={[
            { title: "Dire le doute", text: "Une réponse incertaine le montre dans sa première phrase, pas dans une note en bas de page." },
            { title: "Citer, ou s’abstenir", text: "Un fait vient avec l’endroit où il a été lu. Sans endroit, il ne vient pas." },
            { title: "Ne pas flatter", text: "Votre plan a un défaut\u00a0? Vous l’apprenez ici, avant de l’apprendre ailleurs." },
            { title: "Refuser en face", text: "Un refus dit pourquoi, et ce qui reste possible. Jamais de faux-fuyant." },
            { title: "Rendre la main", text: "Pour la santé, le droit ou l’argent, Scrupule prépare vos questions à une personne du métier." },
            { title: "Oublier", text: "Une conversation effacée l’est vraiment, sous trente jours. Elle n’a servi à entraîner personne sans votre accord." },
          ]}
        />
        <ProofLedger
          tone="ink"
          title="Ceux qui ne peuvent pas se tromper"
          heads={["Maison", "Ce qu’ils lui demandent", "Ce qu’ils gardent pour eux"]}
          rows={[
            ["Archives Montcalm", "Relire les notices avant publication", "Trancher une date"],
            ["Pharmacie des Remparts", "Préparer les questions à poser au patient", "Le conseil"],
            ["Revue Lisière", "Chercher la source d’une citation", "La décision de l’imprimer"],
            ["Mairie de Vaubrun", "Résumer un dossier de deux cents pages", "Le vote"],
          ]}
          note="Maisons d’exemple&nbsp;: aucune n’existe."
        />
        <PlanLines
          title="Le prix, sans astérisque"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Curieux", text: "Une trentaine de questions par jour, les mêmes réponses que tout le monde.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Métier", text: "Vos documents, des réponses longues, l’historique que vous choisissez de garder.", prices: ["17\u00a0€", "170\u00a0€"] },
            { name: "Maison", text: "Vos règles ajoutées à la charte, la connexion de l’entreprise, un registre des usages.", prices: ["25\u00a0€ par personne", "250\u00a0€ par personne"] },
          ]}
          act="Lui parler"
        />
        <FaqOpen
          tone="card"
          title="Ce que l’on nous objecte"
          items={[
            ["Un assistant qui doute, est-ce utile\u00a0?", "Demandez-le à quelqu’un qui a suivi une réponse fausse et sûre d’elle. Savoir quand vérifier fait gagner plus de temps que tout croire."],
            ["Comment connaît-il sa propre certitude\u00a0?", "Imparfaitement. Il compare ses réponses à des questions dont on a la clé, et nous publions l’écart entre ce qu’il annonce et ce qui est juste."],
            ["Refuse-t-il trop souvent\u00a0?", "Cela arrive. Chaque refus peut être contesté d’un geste, et ces contestations sont lues par des personnes."],
            ["Lit-il mes conversations pour apprendre\u00a0?", "Non, sauf si vous l’y autorisez, conversation par conversation."],
          ]}
        />
        <EndQuiet title="Posez-lui une question dont vous connaissez la réponse" act={["Commencer", "#haut"]} />
      </main>
      <FootColophon name="Scrupule" links={[["La pesée", "#demo"], ["La charte", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Scrupule, ses clients et ses prix sont imaginaires, et les quatre réponses sont écrites d’avance. Ce qu’elles affirment est vrai&nbsp;; l’étymologie et le poids aussi, dans le système français d’avant 1800." />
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

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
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
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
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
