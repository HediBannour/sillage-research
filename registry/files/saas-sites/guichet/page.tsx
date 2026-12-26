"use client";

import "@fontsource-variable/public-sans/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fdeee9",
  ink: "#2b0f0a",
  soft: "#75463b",
  line: "#f0cfc5",
  tint: "#c9341d",
  onTint: "#ffffff",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  round: 14,
  press: 10,
  weight: 780,
  track: -0.045,
  lead: 1.02,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

const PAINTS = [["Tomate", "#c9341d"], ["Bleu de Prusse", "#1b4f8f"], ["Sapin", "#1d6b47"], ["Encre", "#2b0f0a"]] as const;
const DOORS = [["courriel", "Un lien par courriel"], ["cle", "Une clé d’accès"], ["maison", "Le compte de l’entreprise"]] as const;
type Door = (typeof DOORS)[number][0];

/** La carte de connexion, telle que vos utilisateurs la verront. */
function Card({ round, paint, doors, onEnter }: { round: number; paint: string; doors: Door[]; onEnter: (name: string) => void }) {
  const enter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("mail") ?? "");
    onEnter(typed.split("@")[0]?.replace(/[._-]+/g, " ").trim() || "Vous");
  };
  return (
    <form onSubmit={enter} className="grid gap-3 border border-[#e6e1df] bg-[#fff] p-5 text-[#2b0f0a] shadow-[0_18px_40px_-22px_rgb(43_15_10/0.7)] transition-[border-radius] duration-200" style={{ borderRadius: round * 1.4, "--tint": paint } as CSSProperties}>
      <p className="text-[1.25rem] font-bold">Entrer chez Botte &amp; Fils</p>
      {doors.includes("courriel") && (
        <>
          <label className="text-[0.9375rem] font-semibold">Votre courriel<input name="mail" type="email" required placeholder="camille@exemple.fr" autoComplete="off" className={join(RING, "mt-1.5 block h-11 w-full border border-[#cfc6c3] px-3 text-[1rem] font-normal placeholder:text-[#7a6a65]")} style={{ borderRadius: round }} /></label>
          <button type="submit" className={join(RING, "min-h-11 cursor-pointer bg-(--tint) px-4 text-[0.9375rem] font-bold text-[#fff] transition-[background-color,border-radius] duration-200")} style={{ borderRadius: round }}>Recevoir mon lien</button>
        </>
      )}
      {doors.filter((door) => door !== "courriel").map((door) => (
        <button key={door} type="submit" formNoValidate className={join(RING, "flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-[#cfc6c3] px-4 text-[0.9375rem] font-semibold transition-[border-radius] duration-200")} style={{ borderRadius: round }}>{door === "cle" ? "Toucher ma clé d’accès" : "Continuer avec l’entreprise"}</button>
      ))}
      {doors.length === 0 && <p className="text-[0.9375rem]">Aucune porte ouverte&nbsp;: personne n’entre. Rallumez-en une.</p>}
    </form>
  );
}

/** Le guichet : une vitre percée, un comptoir, et la fente d'où sort le ticket. */
function Counter({ ticket, children }: { ticket: { n: number; who: string; at: string } | null; children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[27rem]">
      <style href="guichet" precedence="low">{"@keyframes guichet-ticket{from{translate:0 -102%}60%{translate:0 -30%}72%{translate:0 -34%}to{translate:0 0}}"}</style>
      <div className="relative rounded-t-[13.5rem] bg-(--tint) px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="relative overflow-hidden rounded-t-[12rem] bg-[#ffd9cd] px-4 pt-24 pb-8 sm:px-8">
          <span aria-hidden className="absolute inset-x-0 top-9 mx-auto size-11 bg-[radial-gradient(circle,#c9341d_0_2.6px,transparent_3px)] bg-size-[11px_11px] [clip-path:circle(50%)]" />
          <span aria-hidden className="pointer-events-none absolute -inset-y-10 start-[12%] w-16 rotate-[18deg] bg-[#fff] opacity-45" />
          <span aria-hidden className="pointer-events-none absolute -inset-y-10 start-[36%] w-5 rotate-[18deg] bg-[#fff] opacity-45" />
          <div className="relative">{children}</div>
        </div>
      </div>
      <div className="relative -mx-3 h-12 rounded-[8px] bg-(--ink) sm:-mx-5"><span aria-hidden className="absolute inset-x-[16%] top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#000]" /></div>
      <div aria-live="polite" className="mx-auto -mt-6 h-40 w-[62%] overflow-hidden">
        {ticket && (
          <div key={ticket.n} className="animate-[guichet-ticket_1.1s_cubic-bezier(0.3,0.7,0.2,1)_both] bg-[#fff8f0] px-5 pt-8 pb-7 text-center shadow-[0_14px_24px_-16px_rgb(43_15_10/0.8)] [mask:conic-gradient(from_135deg_at_top,#000_90deg,#0000_0)_bottom/14px_51%_repeat-x,linear-gradient(#000_0_0)_top/100%_calc(100%-7px)_no-repeat] motion-reduce:animate-none">
            <p className="text-[2rem] leading-none font-black tabular-nums">{ticket.n}</p>
            <p className="mt-2 truncate font-semibold capitalize">{ticket.who}</p>
            <p className="text-[0.9375rem] text-(--soft)">Entrée à {ticket.at}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Desk() {
  const host = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(10);
  const [paint, setPaint] = useState<string>(PAINTS[0][1]);
  const [doors, setDoors] = useState<Door[]>(["courriel", "cle"]);
  const [ticket, setTicket] = useState<{ n: number; who: string; at: string } | null>(null);
  const enter = (who: string) => setTicket((last) => ({ n: (last?.n ?? 480) + 1, who, at: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) }));
  const toggle = (door: Door) => (on: boolean) => setDoors((all) => DOORS.map(([key]) => key).filter((key) => (key === door ? on : all.includes(key))));
  useTour(host, [
    [1200, () => setRound(22)],
    [900, () => setPaint(PAINTS[1][1])],
    [900, () => toggle("maison")(true)],
    [1000, () => enter("Camille")],
  ], 0.2);
  const code = `<Guichet\n  coins={${round}}\n  couleur="${paint}"\n  portes={[${doors.map((door) => `"${door}"`).join(doors.length > 2 ? ",\n    " : ", ")}]}\n/>`;
  return (
    <div ref={host} data-part="demo" id="demo" className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
      <Counter ticket={ticket}><Card round={round} paint={paint} doors={doors} onEnter={enter} /></Counter>
      <div className="grid content-start gap-5">
        <Dial label="Coins" shown={`${round}\u00a0px`} value={round} min={0} max={22} onChange={setRound} />
        <fieldset>
          <legend className="text-[0.9375rem]">Couleur</legend>
          <div className="mt-2 flex gap-3">
            {PAINTS.map(([name, value]) => (
              <label key={value} className={join("relative size-11 cursor-pointer rounded-full border-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)", paint === value ? "border-(--card) ring-2 ring-(--ink)" : "border-(--paper)")} style={{ background: value }}>
                <input type="radio" name="guichet-couleur" checked={paint === value} onChange={() => setPaint(value)} aria-label={name} className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none" />
              </label>
            ))}
          </div>
        </fieldset>
        <div>{DOORS.map(([door, label]) => <Flip key={door} label={label} on={doors.includes(door)} onChange={toggle(door)} className="border-b border-(--line)" />)}</div>
        <pre tabIndex={0} role="region" aria-label="Le code qui donne cette carte" className={join(RING, CODE, "overflow-x-auto rounded-(--press) bg-(--ink) p-4 text-[0.875rem] leading-relaxed text-[#ffe9e2] [scrollbar-width:thin]")}>{code}</pre>
      </div>
    </div>
  );
}

const People = () => (
  <ul className="grid gap-px overflow-hidden rounded-(--round) border border-(--line) bg-(--line)">
    {[["Camille Roux", "Paris, il y a 2\u00a0min", true], ["Idriss Benali", "Lille, hier", true], ["Compte inconnu", "Trois essais ratés, bloqué", false]].map(([who, what, fine]) => (
      <li key={String(who)} className="flex items-center gap-4 bg-(--paper) px-5 py-4"><span className={join("flex size-9 items-center justify-center rounded-full", fine ? "bg-(--card)" : "bg-(--tint) text-(--on-tint)")}><Glyph name={fine ? "check" : "cross"} /></span><span><b className="font-semibold">{who}</b><br /><span className="text-(--soft)">{what}</span></span></li>
    ))}
  </ul>
);
function Roles() {
  const [role, setRole] = useState(1);
  const rights = [["Lire une facture", 0], ["Corriger une facture", 1], ["Inviter quelqu’un", 2], ["Fermer le compte", 2]] as const;
  const roles = ["Lecture", "Comptable", "Direction"];
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--paper) p-6">
      <Dial label="Camille est" shown={roles[role] ?? ""} value={role} min={0} max={2} onChange={setRole} />
      <ul className="mt-4 grid gap-2">{rights.map(([right, from]) => <li key={right} className={join("relative flex items-center gap-3 rounded-(--press) px-4 py-3 transition-colors duration-200", role >= from ? "bg-(--card) font-semibold" : "text-(--soft)")}><Glyph name={role >= from ? "check" : "minus"} className={role >= from ? "text-(--tint)" : ""} />{right}<span className="sr-only">{role >= from ? ", permis" : ", refusé"}</span></li>)}</ul>
    </div>
  );
}
const Devices = () => (
  <div className="grid gap-3 sm:grid-cols-2">
    {[["Ordinateur du bureau", "Ouverte depuis lundi"], ["Téléphone", "Ouverte ce matin"], ["Tablette prêtée", "Fermée à distance"], ["Navigateur du train", "Fermée après 30\u00a0min"]].map(([what, state], i) => (
      <div key={what} className={join("rounded-(--round) border p-5", i < 2 ? "border-(--tint) bg-(--card)" : "border-dashed border-(--line)")}><p className="font-semibold">{what}</p><p className="mt-1 text-(--soft)">{state}</p></div>
    ))}
  </div>
);

export function GuichetPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M3 21V12a9 9 0 0118 0v9zM7 17h10v-5a5 5 0 00-10 0z" fillRule="evenodd" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Guichet" mark={mark} links={[["Le comptoir", "#demo"], ["Derrière la vitre", "#fonctions"], ["Faire ou prendre", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir un guichet", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-26 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-(--wide) gap-12 xl:grid-cols-[1fr_1.45fr] xl:gap-14">
            <div className="self-center">
              <h1 className="text-[clamp(3rem,6.6vw,5.25rem)] leading-[0.95] font-(--title-weight) tracking-[-0.055em]">Bonjour, c’est pour entrer</h1>
              <Lead className="mt-6">Guichet accueille vos utilisateurs, vérifie qui ils sont et leur donne le bon badge. Vous collez une balise, il tient le comptoir.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir un guichet</Go><Go kind="bare" href="#tarifs">Le faire soi-même&nbsp;?</Go></p>
            </div>
            <Desk />
          </div>
        </section>
        <ProofBand names={["Botte & Fils", "Musée des Phares", "Cantine Mobile", "Notaires Réunis", "École du Soir", "Fournil Ramon"]} note="Clients d’exemple&nbsp;: ces maisons n’existent pas." />
        <Tabs
          tone="card"
          title="Derrière la vitre"
          items={[
            { title: "Qui est là, qui insiste", text: "Un mot de passe essayé trois fois ferme la porte dix minutes. La personne reçoit un courriel, vous aussi si vous le voulez.", figure: <People /> },
            { title: "Chacun son badge", text: "Des rôles que vous nommez, vérifiés par le serveur à chaque demande, jamais seulement par l’écran.", figure: <Roles /> },
            { title: "Une session se ferme de loin", text: "Un appareil perdu se déconnecte depuis un autre, en un geste, et la clé qu’il gardait ne vaut plus rien.", figure: <Devices /> },
          ]}
        />
        <PlanVersus
          title="Le faire soi-même, ou le prendre"
          lead="Un formulaire de connexion se code en une après-midi. Le reste, moins."
          sides={["À la main", "Avec Guichet"]}
          rows={[
            ["Mots de passe", "Les hacher, les saler, suivre les recommandations quand elles changent", "Fait, et relu chaque année par un cabinet extérieur"],
            ["Clés d’accès", "Lire la norme, essayer sur chaque téléphone", "Une ligne à ajouter"],
            ["Oubli du mot de passe", "Un courriel, un lien qui expire, un écran, ses cas d’erreur", "Compris, à vos couleurs"],
            ["Prix", "Votre temps, puis celui de la personne qui reprendra le code", "0\u00a0€ jusqu’à 5\u00a0000 personnes par mois, 25\u00a0€ au-delà, puis 2 centimes chacune"],
          ]}
          foot={<Go href="#debut" className="mt-8">Ouvrir un guichet</Go>}
        />
        <Part name="extra" tone="ink" inner="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <Title className="text-[clamp(2.25rem,5.4vw,4.5rem)]!">Une clé d’accès ne se devine pas, ne se recopie pas, ne se donne pas au téléphone</Title>
          <div className="grid gap-5 text-[1.125rem] leading-relaxed text-(--soft)">
            <p>Votre appareil garde un secret et signe la demande. Le site ne reçoit que la signature&nbsp;: il n’a rien à perdre, et un faux site n’a rien à voler.</p>
            <p>Guichet la propose à la deuxième visite, quand la personne sait pourquoi elle revient. Elle garde toujours une autre porte.</p>
          </div>
        </Part>
        <FaqSplit
          title="Au suivant"
          items={[
            ["Où sont gardées les adresses de mes utilisateurs\u00a0?", "Dans l’Union européenne, chiffrées. Vous pouvez les exporter à tout moment, empreintes de mots de passe comprises, pour partir sans que personne ait à se réinscrire."],
            ["Et si Guichet tombe en panne\u00a0?", "Les personnes déjà entrées le restent\u00a0: leur badge se vérifie chez vous, sans nous appeler. Seules les nouvelles entrées attendent."],
            ["Puis-je changer les mots de l’écran\u00a0?", "Tous. Et vous pouvez n’utiliser que les fonctions, avec vos propres écrans."],
            ["Combien de temps pour l’installer\u00a0?", "Une balise et deux clés à copier. La plupart des équipes y passent une matinée, surtout à choisir la couleur."],
          ]}
        />
        <EndBand title="Le guichet est ouvert" lead="Cinq mille personnes par mois passent sans payer, et vous non plus." act={["Ouvrir un guichet", "#haut"]} second={["Revoir le comptoir", "#demo"]} />
      </main>
      <FootGiant name="Guichet" links={[["Le comptoir", "#demo"], ["Derrière la vitre", "#fonctions"], ["Faire ou prendre", "#tarifs"]]} note="Page de démonstration. Guichet, ses clients et ses tarifs sont imaginaires. Rien de ce que vous tapez au comptoir ne quitte cette page." />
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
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

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** Une bande qui défile. Elle s'arrête sous le pointeur, ou d'un bouton pour le doigt et le clavier. En mouvement réduit, une liste posée. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // Une rangée couvre au moins l'écran : plus courte, elle laisserait un trou à droite à la fin de chaque tour.
  const row = (copy: boolean) => (
    <ul aria-hidden={copy} className={join("flex min-w-[100vw] shrink-0 items-center justify-around gap-12 pe-12 motion-reduce:min-w-0 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-4", copy && "motion-reduce:hidden")}>
      {names.map((name) => (
        <li key={name} className="flex items-center gap-3 font-(family-name:--display) text-[1.375rem] whitespace-nowrap font-(--title-weight)">
          <Crest name={name} />
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <Part name="proof" tone={tone} className="overflow-hidden border-y border-(--line) px-0! py-8!" inner="max-w-none">
      <style href="saas-band" precedence="low">{"@keyframes saas-band{to{translate:-50% 0}}"}</style>
      <div className={join("flex w-max animate-[saas-band_36s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:px-5", held && "[animation-play-state:paused]")}>
        {row(false)}
        {row(true)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1 px-5 text-(--soft) motion-reduce:mt-6">
        <p className="text-center text-[0.9375rem]">{note}</p>
        <button type="button" aria-label={held ? "Reprendre le défilement" : "Arrêter le défilement"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
