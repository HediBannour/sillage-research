"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#eae9e4",
  card: "#f7f6f3",
  ink: "#1d1c19",
  soft: "#5a574f",
  line: "#cbc8bf",
  tint: "#1d1c19",
  onTint: "#f7f6f3",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 10,
  press: 6,
  weight: 620,
  track: -0.045,
  lead: 1,
  size: 3.75,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
const [RED, GREEN] = ["#a82b19", "#19693a"];

/** Un trait de plume, jamais tout à fait droit : il se dessine de gauche à droite quand la ligne est barrée. */
const Strike = ({ on, seed = 0, color = RED }: { on: boolean; seed?: number; color?: string }) => (
  <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" style={{ clipPath: `inset(-60% ${on ? 0 : 100}% -60% 0)` }} className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.6em] w-full -translate-y-1/2 fill-none transition-[clip-path] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none">
    <path d={seed % 2 ? "M0 6C18 2 30 8 47 5S80 3 100 6" : "M0 4C22 8 41 2 60 5S86 7 100 4"} stroke={color} strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
  </svg>
);

/** Une ligne de code, ou une proposition : ce qui part, ce qui arrive, et pourquoi. */
interface Hunk {
  out: string[];
  into: string[];
  why: string;
}
const FILE: readonly (string | Hunk)[] = [
  "export function total(panier: Article[]) {",
  { out: ["  let somme = 0;", "  for (const a of panier) somme += a.prix;"], into: ["  const somme = panier.reduce(", "    (s, a) => s + a.prix * a.quantite, 0);"], why: "La quantité était oubliée\u00a0: deux bouteilles comptaient pour une." },
  "  const remise = somme > 100 ? 0.1 : 0;",
  { out: ["  return somme - somme * remise;"], into: ["  return Math.round(somme * (1 - remise) * 100) / 100;"], why: "Sans arrondi, le ticket affichait 89,999999." },
  "}",
];
const HUNKS = FILE.filter((line): line is Hunk => typeof line !== "string");
type Choice3 = "open" | "kept" | "barred";
/** La touche de chaque décision : l'initiale du mot écrit sur son bouton. */
const [KEEP, STRIKE] = ["G", "B"];
const BASKET = [{ prix: 4.9, quantite: 3 }, { prix: 38.5, quantite: 2 }, { prix: 17.35, quantite: 1 }];
/** Le fichier tel qu'il sera après vos décisions, exécuté pour de vrai. */
function run(counted: boolean, rounded: boolean) {
  const somme = BASKET.reduce((s, a) => s + a.prix * (counted ? a.quantite : 1), 0);
  const remise = somme > 100 ? 0.1 : 0;
  return rounded ? Math.round(somme * (1 - remise) * 100) / 100 : somme - somme * remise;
}

function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Choice3[]>(HUNKS.map(() => "open"));
  const at = marks.indexOf("open");
  const decide = (choice: Choice3) => at >= 0 && setMarks((all) => all.map((one, i) => (i === at ? choice : one)));
  /** La barre change de boutons après la dernière décision : sans cela, le clavier perdrait sa place. */
  const stay = () => host.current?.focus({ preventScroll: true });
  const answer = (choice: Choice3) => {
    decide(choice);
    if (at === HUNKS.length - 1) stay();
  };
  const press = (event: KeyboardEvent) => {
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    // Sur un bouton, Entrée appartient au bouton. Les deux lettres, elles, marchent partout dans la fenêtre.
    const own = event.target === event.currentTarget;
    const key = event.key.toUpperCase();
    if (key === KEEP || (own && event.key === "Enter")) answer("kept");
    else if (key === STRIKE || (own && event.key === "Backspace")) answer("barred");
    else return;
    event.preventDefault();
  };
  useTour(host, [[1700, () => decide("kept")], [2300, () => decide("barred")], [2600, () => setMarks(HUNKS.map(() => "kept"))]], 0.3);
  let n = -1;
  const says = `total(panier) vaut ${String(run(marks[0] === "kept", marks[1] === "kept")).replace(".", ",")}`;
  return (
    <div ref={host} data-part="demo" id="demo" tabIndex={0} onKeyDown={press} role="group" aria-label="Le fichier et ses propositions" className={join(RING, "overflow-hidden rounded-(--round) border border-(--ink) bg-(--card) shadow-[8px_8px_0_#1d1c19]")}>
      <div className="flex items-center justify-between gap-4 border-b border-(--ink) px-5 py-3 text-[0.9375rem]"><span className={CODE}>panier.ts</span><span aria-live="polite">{at < 0 ? "Relu" : `Proposition ${at + 1} sur ${HUNKS.length}`}</span></div>
      <div tabIndex={0} role="group" aria-label="panier.ts" className={join(RING, CODE, "-outline-offset-2! overflow-x-auto py-4 text-[0.875rem] leading-7 [scrollbar-width:thin] sm:text-[0.9375rem]")}>
        {FILE.map((line, row) => {
          if (typeof line === "string") return <p key={row} className="px-5 whitespace-pre">{line}</p>;
          const i = ++n;
          const mark = marks[i] ?? "open";
          return (
            <div key={row} className={join("my-1.5 border-s-4 py-1 transition-colors duration-300", i === at ? "border-(--ink) bg-[#e3e0d6]" : "border-transparent")}>
              {line.out.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? undefined : RED }}><span className="relative">{words}<Strike on={mark === "kept"} seed={k} /></span></p>)}
              {line.into.map((words, k) => <p key={words} className="px-4 whitespace-pre" style={{ color: mark === "barred" ? "#5a574f" : GREEN }}><span className="relative">{words}<Strike on={mark === "barred"} seed={k + 1} color="#5a574f" /></span></p>)}
              {i === at && <p className="px-4 pt-1 font-['Familjen_Grotesk_Variable'] text-[1rem] leading-snug whitespace-normal">{line.why}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-(--ink) p-3">
        {at >= 0 ? (
          <>
            <button type="button" onClick={() => answer("kept")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) bg-[#19693a] px-4 font-semibold text-[#fff]")}><Glyph name="check" />Garder</button>
            <button type="button" onClick={() => answer("barred")} className={join(RING, "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-(--press) border border-(--ink) px-4 font-semibold")}><Glyph name="cross" />Barrer</button>
            <span className="ms-auto hidden items-center gap-2 text-[0.9375rem] text-(--soft) sm:flex"><Key>{KEEP}</Key><Key>{STRIKE}</Key></span>
          </>
        ) : (
          <>
            <p className={join(CODE, "px-2 text-[0.9375rem]")}>{says}</p>
            <button type="button" onClick={() => (setMarks(HUNKS.map(() => "open")), stay())} className={join(RING, "ms-auto min-h-11 cursor-pointer px-3 font-semibold underline underline-offset-4")}>Relire depuis le début</button>
          </>
        )}
      </div>
    </div>
  );
}

/** Une phrase du titre, avec un mot que l'on barre pour en écrire un meilleur à côté. */
const Edited = () => (
  <h1 className="text-[clamp(3.25rem,7.4vw,6.25rem)] leading-[0.98] font-(--title-weight) tracking-[-0.06em]">
    <style href="rature" precedence="low">{"@keyframes rature-trait{from{clip-path:inset(-60% 100% -60% 0)}to{clip-path:inset(-60% 0 -60% 0)}}@keyframes rature-mot{from{opacity:0;translate:0 0.2em}}"}</style>
    Il propose, vous{" "}
    <span aria-hidden className="relative inline-block text-(--soft)">
      acceptez
      <svg aria-hidden viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute -inset-x-2 top-[32%] h-[0.42em] w-[calc(100%+1rem)] animate-[rature-trait_900ms_cubic-bezier(0.6,0,0.2,1)_500ms_both] fill-none stroke-[#a82b19] motion-reduce:animate-none"><path d="M1 13C20 5 34 15 52 9S80 5 99 10M99 10C78 14 60 8 40 13S16 17 5 14" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>
    </span>{" "}
    <span className="inline-block animate-[rature-mot_400ms_cubic-bezier(0.2,0.8,0.2,1)_1300ms_both] motion-reduce:animate-none">décidez</span>
  </h1>
);

function Rules() {
  const [on, setOn] = useState([true, true, false]);
  const all = ["Ne touche jamais aux tests pour les faire passer", "Une fonction, une seule raison d’exister", "Écris les commentaires en français"];
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) px-5 py-2">
      {all.map((rule, i) => <Flip key={rule} label={rule} on={on[i] ?? false} onChange={(value) => setOn((now) => now.map((one, k) => (k === i ? value : one)))} className="border-b border-(--line) py-2 last:border-b-0" />)}
    </div>
  );
}
const Plan = () => (
  <ol className={join(CODE, "grid gap-3 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[0.9375rem] leading-snug")}>
    {[["Lire panier.ts et ses 4 appels", true], ["Écrire un test qui échoue", true], ["Corriger la somme", true], ["Relancer les 212 tests", false], ["Changer la facture imprimée", null]].map(([what, state]) => (
      <li key={String(what)} className={join("flex items-start gap-3", state === null && "text-(--soft)")}>
        <Glyph name={state ? "check" : state === null ? "cross" : "play"} className={state ? "text-[#19693a]" : ""} />
        <span className="relative">{what}<Strike on={state === null} color="#5a574f" /></span>
      </li>
    ))}
  </ol>
);
const Blame = () => (
  <div className={join(CODE, "overflow-hidden rounded-(--round) border border-(--line) bg-(--card) text-[0.875rem]")}>
    {[["Mina", "const remise = somme > 100 ? 0.1 : 0;", "#1d1c19"], ["Rature", "const somme = panier.reduce(", "#19693a"], ["Mina", "(s, a) => s + a.prix * a.quantite, 0);", "#1d1c19"]].map(([who, line, tone]) => <p key={line} className="flex gap-4 border-b border-(--line) px-5 py-3 last:border-b-0"><span className="w-16 shrink-0 font-['Familjen_Grotesk_Variable'] font-semibold" style={{ color: tone }}>{who}</span><span className="min-w-0 truncate">{line}</span></p>)}
  </div>
);

export function RaturePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-[2.6] [stroke-linecap:round]"><path d="M3 7h18M3 17h11" /><path d="M2 14C8 9 14 15 22 10" className="stroke-[#a82b19]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Rature" mark={mark} links={[["Relire", "#demo"], ["Tenir la plume", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Télécharger", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) items-center gap-12 lg:grid-cols-[1fr_1.12fr] lg:gap-14">
            <div>
              <Edited />
              <Lead className="mt-7">Rature est un éditeur de code qui écrit avec vous. Il explique chaque changement, vous gardez ou vous barrez. Rien n’entre dans le fichier sans être passé sous vos yeux.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Télécharger</Go><Go kind="bare" href="#demo">Relire un fichier</Go></p>
            </div>
            <Desk />
          </div>
        </section>
        <Rows
          tone="card"
          title="Vous tenez toujours la plume"
          items={[
            { title: "Un plan, avant la première ligne", text: "Rature écrit ce qu’il compte faire. Barrez une étape, il ne la fera pas. C’est plus rapide que d’annuler.", figure: <Plan /> },
            { title: "Vos règles, en français", text: "Trois phrases dans un fichier du dépôt valent mieux que cent réglages. Toute l’équipe les partage, l’éditeur les suit.", figure: <Rules /> },
            { title: "On sait qui a écrit quoi", text: "Chaque ligne garde le nom de son auteur, le vôtre ou le sien. Dans six mois, vous saurez à qui poser la question.", figure: <Blame /> },
          ]}
        />
        <ProofVoice tone="ink" voice={{ text: "Je barre une proposition sur trois. Les deux autres m’ont fait gagner mes vendredis.", who: "Joachim Sorel", role: "développeur chez Caisse Claire" }} note="Citation d’exemple&nbsp;: cette personne et cette entreprise sont imaginaires." />
        <Part name="extra" inner="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Title>Ce que nous avons barré nous-mêmes</Title>
          <ul className="grid gap-5 font-(family-name:--display) text-[clamp(1.5rem,3.2vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]">
            {["Le bouton «\u00a0tout accepter\u00a0»", "Un score de productivité", "Les envois automatiques", "Les messages du dimanche"].map((what, i) => <li key={what}><span className="relative text-(--soft)">{what}<Strike on seed={i} /></span></li>)}
          </ul>
        </Part>
        <PlanTable
          tone="card"
          title="Trois encriers"
          heads={[{ name: "Carnet", price: "0\u00a0€" }, { name: "Cahier", price: "18\u00a0€" }, { name: "Registre", price: "34\u00a0€" }]}
          rows={[
            { label: "Propositions par mois", cells: ["200", "Sans limite", "Sans limite"] },
            { label: "Plans relus avant d’écrire", cells: [true, true, true] },
            { label: "Changements sur plusieurs fichiers", cells: [false, true, true] },
            { label: "Règles partagées par l’équipe", cells: [false, false, true] },
            { label: "Code gardé sur vos machines", cells: [true, true, true] },
          ]}
          act="Télécharger"
          note="Par personne et par mois. Les étudiants ont le Cahier pour rien, le temps de leurs études."
        />
        <FaqSplit
          title="À la marge"
          items={[
            ["Mon code quitte-t-il ma machine\u00a0?", "Seulement les passages nécessaires à la question, le temps de la réponse. Un dossier peut être exclu, et rien ne sert à entraîner un modèle."],
            ["Dois-je quitter mon éditeur\u00a0?", "Rature ouvre vos projets, vos thèmes et vos raccourcis. L’ancien reste installé\u00a0: beaucoup reviennent le voir la première semaine."],
            ["Et si la proposition est fausse mais jolie\u00a0?", "C’est le vrai danger. Rature lance les tests avant de vous la montrer, et le dit quand il n’y a pas de test pour elle."],
          ]}
        />
        <EndPoster tone="ink" title="À vous la plume" act={["Télécharger", "#haut"]} />
      </main>
      <FootColumns name="Rature" mark={mark} line="L’éditeur qui se laisse barrer." links={[["Relire", "#demo"], ["Tenir la plume", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Rature, ses clients et ses prix sont imaginaires. Le fichier relu en haut est écrit d’avance, vos décisions sont réelles." />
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

/** Une touche du clavier. */
function Key({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-(--line) px-1.5 font-[inherit] text-[0.8125rem] text-(--soft)">{children}</kbd>;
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

/** De grandes rangées, l'image d'un côté puis de l'autre. */
function Rows({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-14 grid gap-16 lg:gap-24">
        {items.map((item, i) => (
          <li key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className={join("min-w-0", i % 2 === 1 && "lg:order-2")}>{item.figure}</div>
            <div className="max-w-md">
              <h3 className="font-(family-name:--display) text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.15] font-(--title-weight) tracking-(--title-track)">{item.title}</h3>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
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

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** Une seule parole, grande. Le portrait est un signe, pas un visage. */
function ProofVoice({ voice, note, tone, side }: { voice: Voice; note: string; tone?: Tone; side?: ReactNode }) {
  return (
    <Part name="proof" tone={tone} inner={side ? "grid items-center gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16" : "max-w-4xl"}>
      <figure>
        <blockquote className="font-(family-name:--display) text-[clamp(1.5rem,3.4vw,2.75rem)] leading-[1.22] font-(--title-weight) tracking-(--title-track)">{voice.text}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3.5 text-[1.0625rem]">
          <span className="flex size-11 items-center justify-center rounded-full bg-(--tint) text-(--on-tint)"><Crest name={voice.who} /></span>
          <span><b className="font-semibold">{voice.who}</b><br /><span className="text-(--soft)">{voice.role}</span></span>
        </figcaption>
        <Sample>{note}</Sample>
      </figure>
      {side}
    </Part>
  );
}
