"use client";

import "@fontsource-variable/jost/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f4",
  ink: "#000000",
  soft: "#4d4d4d",
  line: "#d4d4d4",
  tint: "#000000",
  onTint: "#ffffff",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  round: 2,
  press: 2,
  weight: 460,
  track: -0.045,
  lead: 1,
  size: 4,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";
/** Le liseré des lettres « par avion » : la seule couleur de la page. */
const AIR = "repeating-linear-gradient(-45deg,#d7263d 0 14px,#fff 14px 28px,#1f4fbf 28px 42px,#fff 42px 56px)";

/** Où en est la lettre : ouverte, pliée, glissée, fermée, partie, arrivée. */
const STAGES = ["flat", "folded", "slipped", "sealed", "gone", "back"] as const;
const PACE = [0, 60, 900, 1650, 2350, 3300];
const NEWS = [["Remise au facteur", "tout de suite"], ["Acceptée par sa boîte", "0,8\u00a0s"], ["Ouverte", "2\u00a0min"], ["Lien suivi", "2\u00a0min"]] as const;

function Letter({ to, about }: { to: string; about: string }) {
  return (
    <div className="flex h-full flex-col bg-[#fff] p-5 text-[0.875rem] leading-snug text-[#000]">
      <p className="text-(--soft)">À {to}</p>
      <p className="mt-1 text-[1.125rem] font-semibold">{about.trim() || "Sans objet"}</p>
    </div>
  );
}

function Post() {
  const host = useRef<HTMLDivElement>(null);
  const [to, setTo] = useState("nour@exemple.fr");
  const [about, setAbout] = useState("Votre commande est partie");
  const [stage, setStage] = useState(0);
  const [news, setNews] = useState(0);
  const runs = useRef<number[]>([]);
  const [stuck, setStuck] = useState(false);
  const send = () => {
    runs.current.forEach(window.clearTimeout);
    setNews(0);
    setStage(0);
    // Sans adresse, la lettre ne part pas : le facteur le dit au lieu de faire semblant.
    const wrong = !/^\S+@\S+\.\S+$/.test(to.trim());
    setStuck(wrong);
    if (wrong) return;
    runs.current = [...PACE.map((at, i) => window.setTimeout(() => setStage(i), at)), ...NEWS.map((_, i) => window.setTimeout(() => setNews(i + 1), 2500 + i * 650)), window.setTimeout(() => setStage(0), 4000)];
  };
  useEffect(() => () => runs.current.forEach(window.clearTimeout), []);
  useTour(host, [
    [1100, send],
    [6200, () => setAbout("Le colis attend au relais")],
    [900, send],
  ], 0.3);
  const now = STAGES[stage] ?? "flat";
  const after = (step: (typeof STAGES)[number]) => STAGES.indexOf(now) >= STAGES.indexOf(step);
  const field = "min-w-0 flex-1 border-b border-dashed border-[#8c8c8c] bg-transparent text-[1rem] text-[#fff] focus-visible:border-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] lg:text-[1.0625rem]";
  return (
    <div ref={host} data-part="demo" id="demo" className="grid items-stretch gap-px bg-(--ink) lg:grid-cols-[1.1fr_1fr]">
      <div className={join(CODE, "flex min-w-0 flex-col justify-between gap-8 bg-[#000] p-6 text-[1rem] leading-9 text-[#fff] sm:p-9 lg:text-[1.0625rem] lg:leading-10")}>
        <div className="min-w-0">
          <p><span className="text-[#a6a6a6]">await</span> pli.envoyer({"{"}</p>
          <p className="ps-5">de: <span className="text-[#ffb3bd]">&quot;La boutique &lt;bonjour@exemple.fr&gt;&quot;</span>,</p>
          <label className="flex gap-2 ps-5">à: <input value={to} onChange={(e) => (setTo(e.currentTarget.value), setStuck(false))} aria-label="Adresse de la personne" spellCheck={false} className={field} />,</label>
          <label className="flex gap-2 ps-5">objet: <input value={about} onChange={(e) => setAbout(e.currentTarget.value)} aria-label="Objet du message" className={field} />,</label>
          <p className="ps-5">corps: <span className="text-[#b9cdfb]">&lt;Expedition colis={"{"}4812{"}"} /&gt;</span>,</p>
          <p>{"}"});</p>
        </div>
        <div className="font-['Jost_Variable',Jost,sans-serif] leading-snug">
          <Act onClick={send} className="w-full bg-[#fff]! text-[#000]! text-[1.0625rem]!">Envoyer</Act>
          <p role="status" className={join("text-[#ffb3bd]", stuck && "mt-3")}>{stuck && "Il manque une adresse complète\u00a0: la lettre reste sur le comptoir."}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col justify-between overflow-hidden bg-(--card) p-6 sm:p-9">
        <div aria-hidden className={join("relative mx-auto mt-24 h-44 w-full max-w-[20rem] [perspective:900px] transition-[translate,rotate,opacity] motion-reduce:transition-none", now === "gone" ? "translate-x-[150%] -rotate-6 opacity-0 duration-800 ease-[cubic-bezier(0.6,0,0.9,0.5)]" : now === "back" ? "-translate-x-[60%] opacity-0 duration-0" : "duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)]")}>
          {/* Du fond vers l'avant : le dos, le rabat ouvert, la lettre, la poche. Fermé, le rabat repasse devant. */}
          <div className="absolute inset-0 border border-(--ink) bg-[#e9e9e9]" />
          <div className={join("absolute inset-x-4 top-0 z-10 [transform-style:preserve-3d] transition-[translate,scale] duration-700 ease-[cubic-bezier(0.5,0,0.2,1)]", after("slipped") && now !== "back" ? "translate-y-3 scale-[0.96]" : "-translate-y-20")}>
            <div className="h-20 border border-(--line) bg-[#fff] shadow-[0_8px_20px_-14px_#000]"><Letter to={to} about={about} /></div>
            <div className={join("h-14 origin-top border border-t-0 border-(--line) bg-[#fff] transition-transform duration-600 ease-[cubic-bezier(0.5,0,0.2,1)]", after("folded") && now !== "back" ? "[transform:rotateX(-176deg)]" : "")}><span className="mx-5 mt-3 block h-1.5 rounded-full bg-(--line)" /><span className="mx-5 mt-2.5 block h-1.5 w-1/2 rounded-full bg-(--line)" /></div>
          </div>
          <svg viewBox="0 0 320 176" preserveAspectRatio="none" className="absolute inset-0 z-10 size-full fill-[#fff] stroke-(--ink)" strokeWidth="1.2"><path d="M.6.6 160 104 319.4.6V175.4H.6z" /><path d="M.6 175.4 128 84M319.4 175.4 192 84" fill="none" /></svg>
          <svg viewBox="0 0 320 112" preserveAspectRatio="none" className={join("absolute inset-x-0 top-0 h-28 w-full origin-top fill-[#fff] stroke-(--ink) transition-transform duration-500 ease-[cubic-bezier(0.5,0,0.2,1)]", after("sealed") && now !== "back" ? "z-20" : "z-0 [transform:rotateX(178deg)]")} strokeWidth="1.2"><path d="M.6.6 160 110 319.4.6z" /></svg>
          <div className="absolute inset-x-0 bottom-0 z-10 h-3" style={{ background: AIR }} />
        </div>
        <ol aria-live="polite" className="mt-10 grid gap-1 text-[1.0625rem]">
          {NEWS.map(([what, when], i) => <li key={what} className={join("flex items-center justify-between gap-4 border-b border-(--line) py-2 transition-colors duration-300", news <= i && "text-(--soft)")}><span className="flex items-center gap-2.5">{news > i ? <Glyph name="check" /> : <span aria-hidden className="size-[1.25em]" />}{what}</span><span className="tabular-nums">{news > i ? when : "…"}</span></li>)}
        </ol>
      </div>
    </div>
  );
}

/** Trois lignes dans la zone du domaine, et ce qu'une boîte de réception en conclut. */
function Papers() {
  const [spf, setSpf] = useState(true);
  const [dkim, setDkim] = useState(false);
  const [dmarc, setDmarc] = useState(false);
  const proven = spf || dkim;
  const verdict = proven && dmarc ? ["Tout droit dans la boîte", "Le domaine est prouvé, et vous avez dit quoi faire des imitations."] : proven ? ["Reçue, sans garantie", "On sait d’où elle vient. Mais rien n’interdit à un autre de signer de votre nom."] : ["Probablement écartée", dmarc ? "Vous demandez de refuser ce qui n’est pas prouvé, et vous ne prouvez rien." : "Personne ne peut dire qui a écrit cette lettre."];
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div className="divide-y divide-(--line) border-y border-(--line)">
        <Flip label={<><b className="font-semibold">SPF</b><br /><span className="text-(--soft)">Qui a le droit d’expédier</span></>} on={spf} onChange={setSpf} className="py-3" />
        <Flip label={<><b className="font-semibold">DKIM</b><br /><span className="text-(--soft)">Une signature sur la lettre</span></>} on={dkim} onChange={setDkim} className="py-3" />
        <Flip label={<><b className="font-semibold">DMARC</b><br /><span className="text-(--soft)">La consigne en cas de doute</span></>} on={dmarc} onChange={setDmarc} className="py-3" />
      </div>
      <div aria-live="polite" className="flex min-h-52 flex-col justify-end border-8 border-transparent bg-(--card) p-5" style={{ borderImage: `${AIR} 8` }}>
        <p className="text-[1.625rem] leading-tight font-medium">{verdict[0]}</p>
        <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{verdict[1]}</p>
      </div>
    </div>
  );
}

export function PliPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-(--ink) stroke-2"><path d="M2 5h20v14H2zM2 5l10 8L22 5" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <div aria-hidden className="h-2" style={{ background: AIR }} />
      <NavPill name="Pli" mark={mark} links={[["Envoyer", "#demo"], ["Les papiers", "#fonctions"], ["Le prix", "#tarifs"], ["Questions", "#questions"]]} act={["Prendre une clé", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-14 pb-(--air) sm:px-8 sm:pt-20 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="grid items-end gap-8 lg:grid-cols-[1.7fr_1fr]">
              <h1 className="text-[clamp(3.25rem,10vw,8.5rem)] leading-[1.06] font-(--title-weight) tracking-[-0.06em]">Du code qui part par la poste</h1>
              <div className="pb-3"><Lead className="text-[1.25rem]!">Six lignes, et la lettre est dans la boîte. Pli envoie les messages que votre logiciel doit à ses clients&nbsp;: un reçu, un lien, une mauvaise nouvelle bien dite.</Lead></div>
            </div>
            <div className="mt-12"><Post /></div>
          </div>
        </section>
        <ProofNames say="Ils confient leurs reçus au facteur" names={["Boutique Halo", "Taxi Mimosa", "Billets Ravel", "Chèvre & Chou", "Dépôt Nord"]} note="Expéditeurs d’exemple&nbsp;: ces entreprises n’existent pas." />
        <Part name="extra" tone="card" inner="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>
            <Title>Une lettre sans papiers n’arrive pas</Title>
            <Lead className="mt-5">Une boîte de réception vérifie trois lignes de votre domaine avant de lire quoi que ce soit. Essayez de les retirer.</Lead>
          </div>
          <Papers />
        </Part>
        <Spec
          title="Dans la sacoche"
          items={[
            { title: "Des lettres en composants", text: "Vous écrivez vos messages comme vos écrans. Pli en tire la version riche et la version en texte seul, toujours les deux." },
            { title: "Un essai qui ne part pas", text: "Une clé d’essai fait tout, sauf déranger quelqu’un. Vous lisez la lettre telle qu’une boîte l’afficherait." },
            { title: "Des nouvelles, à votre porte", text: "Remise, retour, plainte\u00a0: chaque évènement arrive sur votre serveur, signé, et repart s’il ne répond pas." },
            { title: "Une seule fois", text: "Donnez un numéro à la lettre. Si votre serveur la renvoie par erreur, Pli la reconnaît et la garde." },
            { title: "À l’heure dite", text: "Demain à neuf heures, à l’heure de la personne. Une lettre programmée s’annule jusqu’à la dernière seconde." },
          ]}
        />
        <PlanSingle tone="ink" title="Le timbre" price="0,04&nbsp;c" per="par lettre remise, et rien d’autre" lead="Pas de formule, pas de palier. Les trois mille premières lettres du mois sont offertes, tous les mois." points={["40 centimes les mille lettres", "Une lettre refusée n’est pas comptée", "Journal gardé trente jours"]} act="Prendre une clé" />
        <FaqTalk
          title="Courrier des lecteurs"
          items={[
            ["Puis-je envoyer une lettre d’information\u00a0?", "Pas ici. Pli porte ce qu’une personne attend\u00a0: un reçu, une alerte, un lien. Mélanger les deux abîme la réputation de votre domaine."],
            ["Une «\u00a0ouverture\u00a0», c’est fiable\u00a0?", "À peu près. Beaucoup de boîtes chargent les images à la place de la personne. Nous l’affichons, avec cette réserve, et vous pouvez la couper."],
            ["Que devient le contenu de mes lettres\u00a0?", "Il s’efface au bout de trente jours, ou dès la remise si vous le demandez. Les adresses ne servent à rien d’autre qu’à livrer."],
            ["Et si l’adresse est fausse\u00a0?", "La boîte la refuse, vous le savez dans la seconde, et Pli n’écrira plus à cette adresse avant que vous ne la corrigiez."],
          ]}
        />
        <EndQuiet title="La levée est dans une minute" act={["Prendre une clé d’essai", "#haut"]} />
      </main>
      <FootColumns name="Pli" mark={mark} line="Le courrier de vos logiciels." links={[["Envoyer", "#demo"], ["Les papiers", "#fonctions"], ["Le prix", "#tarifs"]]} note="Page de démonstration. Pli, ses clients, ses prix et ses délais sont imaginaires, et aucune lettre ne part vraiment. Les trois papiers existent&nbsp;: ce sont les normes SPF, DKIM et DMARC, dont les effets sont ici simplifiés." />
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

/** Une pastille flottante, au milieu : la page passe dessous. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Principale" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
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

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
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
