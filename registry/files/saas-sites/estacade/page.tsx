"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f6fd",
  ink: "#0b1638",
  soft: "#4a5677",
  line: "#d5dcec",
  tint: "#1c4dff",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 18,
  press: 999,
  weight: 620,
  track: -0.04,
  size: 3.5,
};
const CODE = "font-['Commit_Mono',ui-monospace,monospace]";

/** L'estacade vue du quai. Elle avance vers l'horizon, planche après planche ; au bout, le feu s'allume. */
function Pier({ built, className }: { built: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef({ built: 0, side: 0, aim: 0 });
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const s = now.current;
    s.built = still ? 1 : s.built + (built - s.built) * (1 - Math.exp(-delta * 1.7));
    s.side += (s.aim - s.side) * (1 - Math.exp(-delta * 3));
    const horizon = h * 0.2;
    const lens = Math.min(w * 0.62, h * 1.35);
    // Un point du monde, posé sur l'écran : x de côté, y au-dessus du tablier, z vers le large.
    const at = (x: number, y: number, z: number) => [w / 2 + ((x - s.side * (1 - 2 / z)) * lens) / z, horizon + ((1.25 - y) * lens) / z] as const;
    const line = (from: readonly [number, number], to: readonly [number, number]) => {
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.stroke();
    };
    c.lineCap = "round";
    // L'eau : des traits qui se resserrent vers l'horizon.
    for (let i = 0; i < 46; i++) {
      const z = 1.6 + (i / 46) ** 2.6 * 70;
      const [, y] = at(0, -1.1, z);
      const sway = Math.sin(time * 0.7 + i * 1.9) * (w * 0.35) / z;
      c.strokeStyle = `rgb(28 77 255 / ${0.12 + 0.3 / z})`;
      c.lineWidth = Math.max(dpr * 0.6, (dpr * 2.6) / z);
      c.setLineDash([(w * 0.5) / z + 6 * dpr, (w * (0.16 + 0.1 * Math.sin(i * 7.3))) / z + 9 * dpr]);
      c.lineDashOffset = -sway - i * 57;
      line([0, y], [w, y]);
    }
    c.setLineDash([]);
    c.strokeStyle = "rgb(11 22 56 / 0.55)";
    c.lineWidth = dpr;
    line([0, horizon + (2.35 * lens) / 72], [w, horizon + (2.35 * lens) / 72]);
    // Les planches, de la plus loin à la plus proche, chacune sur ses deux pieux.
    const count = 44;
    const depth = (i: number) => 1.35 + i * 0.34 + (i / count) ** 2 * 7;
    for (let i = count - 1; i >= 0; i--) {
      const down = Math.min(1, Math.max(0, s.built * (count + 6) - i));
      if (down === 0) continue;
      const settle = 1 - (1 - down) ** 3;
      const lift = (1 - settle) * 1.1;
      const z = depth(i);
      const next = depth(i + 0.72);
      c.globalAlpha = settle;
      if (i % 3 === 0)
        for (const side of [-0.92, 0.92]) {
          c.strokeStyle = "#0b1638";
          c.lineWidth = Math.max(dpr, (lens * 0.055) / z);
          line(at(side, lift - 0.05, z), at(side, lift - 1.12, z));
        }
      c.beginPath();
      for (const point of [at(-1, lift, z), at(1, lift, z), at(1, lift, next), at(-1, lift, next)]) c.lineTo(...point);
      c.closePath();
      c.fillStyle = i % 2 ? "#1c4dff" : "#3b67ff";
      c.fill();
    }
    c.globalAlpha = 1;
    // Le feu, au bout, et son reflet.
    const lit = Math.max(0, s.built * 9 - 8);
    if (lit > 0) {
      const z = depth(count);
      const [x, y] = at(0, 0.95, z);
      c.strokeStyle = "#0b1638";
      c.lineWidth = 2.5 * dpr;
      line(at(0, 0, z), [x, y]);
      const glow = (14 + 3 * Math.sin(time * 3)) * dpr * Math.min(1, lit);
      const halo = c.createRadialGradient(x, y, 0, x, y, glow * 3.4);
      halo.addColorStop(0, "rgb(255 178 36 / 0.95)");
      halo.addColorStop(0.2, "rgb(255 178 36 / 0.45)");
      halo.addColorStop(1, "rgb(255 178 36 / 0)");
      c.fillStyle = halo;
      c.fillRect(x - glow * 4, y - glow * 4, glow * 8, glow * 8);
      c.fillStyle = "#ffb224";
      c.beginPath();
      c.arc(x, y, 4.5 * dpr, 0, Math.PI * 2);
      c.fill();
    }
    return true;
  });
  return (
    <div
      ref={host}
      aria-hidden
      className={join("relative", className)}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        now.current.aim = ((e.clientX - box.left) / box.width - 0.5) * 0.9;
      }}
    />
  );
}

const BRANCHES = [
  { name: "principale", words: "La boutique telle qu’elle est en ligne", button: "Ajouter au panier", tone: "bg-[#0b1638] text-[#fff]", extra: "" },
  { name: "refonte-panier", words: "Le panier reste sous le pouce", button: "Au panier, 48\u00a0€", tone: "bg-[#1c4dff] text-[#fff]", extra: "Livré jeudi si vous commandez avant midi" },
  { name: "soldes-hiver", words: "Un bandeau et un prix barré", button: "En profiter, 36\u00a0€", tone: "bg-[#c2185b] text-[#fff]", extra: "Moins 25\u00a0% jusqu’à dimanche" },
] as const;
const STAGES = [
  ["Dépendances reprises du cache", "0,8\u00a0s"],
  ["Construction de 214 fichiers", "6,1\u00a0s"],
  ["Types, liens et poids vérifiés", "2,4\u00a0s"],
  ["Certificat posé", "0,3\u00a0s"],
] as const;

/** Le même magasin, dans la version d'une branche. */
function Shop({ branch }: { branch: number }) {
  const { button, tone, extra } = BRANCHES[branch] ?? BRANCHES[0];
  return (
    <div className="flex h-full flex-col bg-[#fff] text-[#0b1638]">
      {branch === 2 && <p className="bg-[#c2185b] px-4 py-2 text-center text-[0.875rem] font-semibold text-[#fff]">{extra}</p>}
      <div className="flex flex-1 gap-4 p-4 sm:p-6">
        <svg viewBox="0 0 120 120" aria-hidden className="w-2/5 self-center">
          <circle cx="60" cy="60" r="52" fill="#e8edfb" />
          <path d="M38 40h38a0 0 0 010 0v26a19 19 0 01-19 19 19 19 0 01-19-19zM76 48h8a9 9 0 010 18h-8" fill="none" stroke="#0b1638" strokeWidth="5" />
          <path d="M50 20c-5 6 5 8 0 14M64 20c-5 6 5 8 0 14" fill="none" stroke="#1c4dff" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className="flex flex-1 flex-col justify-center">
          <p className="text-[1.125rem] leading-tight font-semibold sm:text-[1.25rem]">Tasse du matin</p>
          <p className="mt-1 text-[0.875rem]">{branch === 2 ? <><s>48&nbsp;€</s> 36&nbsp;€</> : "48\u00a0€"}</p>
          {branch === 1 && <p className="mt-2 text-[0.875rem] leading-snug">{extra}</p>}
          <span className={join("mt-4 rounded-[8px] px-3 py-2.5 text-center text-[0.875rem] font-semibold", tone, branch === 1 && "py-3.5!")}>{button}</span>
        </div>
      </div>
    </div>
  );
}

function Launch() {
  const host = useRef<HTMLDivElement>(null);
  const [branch, setBranch] = useState(0);
  /** Étapes finies ; au-delà de la dernière, l'adresse répond. */
  const [done, setDone] = useState(STAGES.length + 1);
  const [split, setSplit] = useState(50);
  const run = useRef<number[]>([]);
  useEffect(() => () => run.current.forEach((timer) => window.clearTimeout(timer)), []);
  const push = (to: number) => {
    run.current.forEach(window.clearTimeout);
    setBranch(to);
    setDone(0);
    run.current = [...STAGES, 0].map((_, i) => window.setTimeout(() => setDone(i + 1), 520 + i * 560));
  };
  useTour(host, [
    [700, () => push(1)],
    [4200, () => setSplit(80)],
    [1000, () => setSplit(20)],
  ]);
  const live = done > STAGES.length;
  const { name, words } = BRANCHES[branch] ?? BRANCHES[0];
  return (
    <div ref={host} className="mt-12 grid overflow-hidden rounded-(--round) border border-(--line) lg:grid-cols-[1fr_1.25fr]">
      <div className="flex flex-col border-(--line) p-5 max-lg:border-b sm:p-7 lg:border-e">
        <p className="font-semibold">Branches</p>
        <ul className="mt-3 grid gap-2">
          {BRANCHES.map((one, i) => (
            <li key={one.name}>
              <button type="button" aria-pressed={i === branch} onClick={() => push(i)} className={join(RING, "flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-4 py-2 text-start transition-colors duration-150", i === branch ? "border-(--tint) bg-(--card)" : "border-(--line) hover:border-(--ink)")}>
                <span className="min-w-0"><span className={join(CODE, "block text-[0.9375rem]")}>{one.name}</span><span className="block text-[0.9375rem] text-(--soft)">{one.words}</span></span>
                <span className="shrink-0 font-semibold text-(--tint)">Pousser</span>
              </button>
            </li>
          ))}
        </ul>
        <ol className={join(CODE, "mt-6 grid gap-1.5 text-[0.9375rem]")}>
          {STAGES.map(([what, took], i) => (
            <li key={what} className={join("flex justify-between gap-4 transition-opacity duration-300", done > i ? "opacity-100" : "opacity-35")}>
              <span className="flex gap-2.5">{done > i ? <Glyph name="check" className="text-(--tint)" /> : <span aria-hidden className="w-[1.25em] shrink-0" />}{what}</span>
              <span className="whitespace-nowrap tabular-nums">{took}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex min-w-0 flex-col bg-(--card) p-5 sm:p-7">
        <p aria-live="polite" className={join(CODE, "flex min-h-11 items-center gap-2.5 truncate rounded-full border border-(--line) bg-(--paper) px-4 text-[0.875rem]")}>
          <span aria-hidden className={join("size-2.5 shrink-0 rounded-full transition-colors duration-300", live ? "bg-[#16a05d]" : "bg-[#ffb224]")} />
          {live ? `${name}.estacade.example` : "Mise en ligne…"}
        </p>
        <div className="relative mt-4 min-h-64 flex-1 overflow-hidden rounded-[12px] border border-(--line) bg-[#fff]">
          <Shop branch={0} />
          <div className="absolute inset-0 transition-[clip-path] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ clipPath: live ? `inset(0 0 0 ${branch ? split : 100}%)` : "inset(0 0 0 100%)" }}><Shop branch={branch} /></div>
          {live && branch > 0 && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-(--tint) transition-[inset-inline-start] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ insetInlineStart: `${split}%` }} />}
        </div>
        <label className="mt-4 block text-[0.9375rem]">
          Comparer avec la version en ligne
          <input type="range" min={0} max={100} value={split} disabled={!live || branch === 0} onChange={(e) => setSplit(e.currentTarget.valueAsNumber)} className={join(RING, "mt-1 block h-11 w-full cursor-pointer rounded-full accent-(--tint) disabled:cursor-default disabled:opacity-40")} />
        </label>
        <p className="mt-2 text-[0.9375rem] text-(--soft)">{branch ? words : "Poussez une autre branche pour voir ce qui change."}</p>
      </div>
    </div>
  );
}

/** Trois versions gardées : on revient à l'une d'elles sans reconstruire. */
function Rollback() {
  const [live, setLive] = useState(0);
  const kept = [["Panier sous le pouce", "il y a 4\u00a0min"], ["Photos plus légères", "hier"], ["Nouvelle page d’accueil", "lundi"]] as const;
  return (
    <ul className="grid gap-2">
      {kept.map(([what, when], i) => (
        <li key={what}>
          <button type="button" aria-pressed={i === live} onClick={() => setLive(i)} className={join(RING, "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[12px] border bg-(--paper) px-4 text-start text-[0.9375rem] transition-colors duration-150", i === live ? "border-(--tint)" : "border-(--line) hover:border-(--ink)")}>
            <span><b className="font-semibold">{what}</b> <span className="text-(--soft)">{when}</span></span>
            <span className={join("whitespace-nowrap", i === live ? "font-semibold text-(--tint)" : "text-(--soft)")}>{i === live ? "En ligne" : "Remettre"}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
const Took = ({ rows }: { rows: readonly (readonly [string, number, string])[] }) => (
  <dl className="grid gap-3 text-[0.9375rem]">
    {rows.map(([what, part, much]) => (
      <div key={what} className="grid grid-cols-[1fr_auto]">
        <dt>{what}</dt><dd className="font-semibold tabular-nums">{much}</dd>
        <dd aria-hidden className="col-span-2 mt-1.5 h-2 rounded-full bg-(--line)"><div className="h-full rounded-full bg-(--tint)" style={{ width: `${part}%` }} /></dd>
      </div>
    ))}
  </dl>
);

export function EstacadePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estacade" mark={<svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-(--tint)"><path d="M2 8h20v3H2zM4 11h3v10H4zM10.5 11h3v7h-3zM17 11h3v4h-3z" /></svg>} links={[["Démonstration", "#demo"], ["Fonctions", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Relier un dépôt", "#debut"]} />
      <main>
        <section data-part="hero" className="relative overflow-hidden pt-16 text-center sm:pt-24">
          <div className="relative z-10 mx-auto max-w-4xl px-5">
            <h1 className="text-[clamp(2.75rem,8.2vw,6rem)] leading-[0.96] font-(--title-weight) tracking-[-0.055em]">Chaque branche a son adresse</h1>
            <Lead className="mx-auto mt-6 max-w-[32em]!">Vous poussez du code. Estacade le construit, le vérifie et lui donne une adresse que vos collègues ouvrent dans la minute.</Lead>
            <p className="mt-8 flex flex-wrap justify-center gap-3"><Go href="#debut">Relier un dépôt</Go><Go kind="line" href="#demo">Voir une mise en ligne</Go></p>
          </div>
          <Pier built={1} className="mt-2 h-[clamp(15rem,40vw,30rem)] w-full" />
        </section>
        <ProofNames tone="card" say="Ces équipes montrent leur travail avant de le publier" names={["Moulin Vert", "Atelier Corvo", "Radio Quai", "Lunetier Sud", "Papeterie Oda"]} note="Clients d’exemple&nbsp;: ces entreprises n’existent pas." />
        <Part name="demo" id="demo">
          <Title>Du commit à l’adresse, sous vos yeux</Title>
          <Lead className="mt-5">Poussez une branche, puis glissez le curseur&nbsp;: à gauche ce qui est en ligne, à droite ce que vous proposez.</Lead>
          <Launch />
        </Part>
        <Bento
          title="Ce que vous n’aurez plus à demander"
          items={[
            { title: "Revenir en arrière", text: "Chaque version reste prête. Remettre celle d’hier ne reconstruit rien.", figure: <Rollback /> },
            { title: "Ne reconstruire que ce qui bouge", text: "Le cache est partagé par toute l’équipe.", figure: <Took rows={[["Première fois", 100, "48\u00a0s"], ["Ensuite", 19, "9\u00a0s"]]} /> },
            { title: "Un regard avant la fusion", text: "Un commentaire posé sur l’adresse arrive dans la demande de fusion, avec la capture et la taille de l’écran." },
            { title: "Vos variables, par branche", text: "La branche d’essai parle à la base d’essai. Celle qui est en ligne ne voit jamais ses clés." },
            { title: "Rien à régler pour commencer", text: "Estacade lit votre projet et reconnaît son outil. Vous gardez la main dans un seul fichier." },
          ]}
          spans={["md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-2", "md:col-span-2"]}
        />
        <PlanCards
          title="Trois formules, sans engagement"
          best={1}
          plans={[
            { name: "Seul", price: "0\u00a0€", per: "pour toujours", text: "Pour un site à soi et ses essais.", points: ["Branches illimitées", "Un projet en ligne", "Retour arrière sur 7 jours"], act: "Commencer" },
            { name: "Équipe", price: "18\u00a0€", per: "par personne et par mois", text: "Pour montrer son travail avant de le publier.", points: ["Commentaires sur les adresses", "Cache partagé", "Retour arrière sur un an"], act: "Essayer 14 jours" },
            { name: "Maison", price: "Sur devis", per: "", text: "Pour garder l’hébergement chez vous.", points: ["Dans votre propre nuage", "Connexion de l’entreprise", "Un interlocuteur nommé"], act: "Écrire à Estacade" },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Avant de vous lancer"
          items={[
            ["Mes adresses d’essai sont-elles publiques\u00a0?", "Non, sauf si vous le décidez. Par défaut, seule votre équipe les ouvre, et les moteurs de recherche ne les voient pas."],
            ["Que se passe-t-il si une construction échoue\u00a0?", "La version en ligne ne bouge pas. Vous recevez la ligne qui a cassé, et la dernière qui passait."],
            ["Puis-je partir\u00a0?", "Oui. Votre code reste dans votre dépôt et le fichier de réglage se lit ailleurs. Il n’y a rien à exporter."],
            ["Et si nous n’avons pas de développeur\u00a0?", "Alors Estacade n’est pas fait pour vous\u00a0: il part d’un dépôt de code. Un outil de création de sites vous servira mieux."],
          ]}
        />
        <EndBand title="Votre prochaine branche peut déjà se visiter" lead="Reliez un dépôt, poussez, envoyez l’adresse. Le premier projet est gratuit." act={["Relier un dépôt", "#haut"]} second={["Relire les tarifs", "#tarifs"]} />
      </main>
      <FootColumns name="Estacade" line="Une adresse pour chaque branche, dès qu’elle est poussée." links={[["Démonstration", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Estacade, ses clients, ses tarifs et ses durées sont imaginaires." />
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

interface Plan {
  name: string;
  price: string;
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
  per: string;
  text: string;
  points: readonly string[];
  act: string;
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

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
function PlanCards({ title, lead, plans, best, tone, note }: PlanBlock & { plans: readonly Plan[]; best?: number }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className={join("mt-12 grid grid-cols-[minmax(0,1fr)] gap-5", plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan, i) => (
          <li key={plan.name} style={i === best ? TONES.tint : undefined} className={join("flex flex-col rounded-(--round) border p-7", i === best ? "border-transparent" : "border-(--line) bg-(--card)")}>
            <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
            <p className="mt-4 flex flex-wrap items-baseline gap-2"><span className="font-(family-name:--display) text-[2.75rem] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums min-[360px]:whitespace-nowrap">{plan.price}</span>{plan.per}</p>
            <p className="mt-4 leading-relaxed text-(--soft)">{plan.text}</p>
            <Points points={plan.points} className="mt-6 mb-8" />
            <Go href="#debut" kind={i === best ? "solid" : "line"} className="mt-auto">{plan.act}</Go>
          </li>
        ))}
      </ul>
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

/**
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
function onThemeChange(read: () => void): () => void {
  readers.add(read);
  if (!unwatch) {
    let frame = 0;
    const tell = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        readers.forEach((one) => one());
      });
    };
    const observer = new MutationObserver(tell);
    for (const el of [document.documentElement, document.body]) observer.observe(el, { attributes: true });
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", tell);
    unwatch = () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      dark.removeEventListener("change", tell);
      unwatch = undefined;
    };
  }
  return () => {
    readers.delete(read);
    if (readers.size === 0) unwatch?.();
  };
}

/**
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
  canvas.style.transition = slots.map((slot) => `${slot} 1ms`).join(",");
  if (options.bleed) canvas.style.height = `calc(100% + ${options.bleed})`;
  host.append(canvas);

  let colors: Rgba[] = [];
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  let known = false;
  let wanted = true;
  let repeat = false;
  let dead = false;
  let size = { width: 0, height: 0 };
  let below = 0;
  let quality = 1;
  let slow = 0;
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
      limit = Infinity;
      if (pace > before * 0.85) quality = 1;
    }
    fit();
  };

  const readColors = () => {
    const style = getComputedStyle(canvas);
    colors = slots.map((slot) => parseColor(style.getPropertyValue(slot)));
  };
  const tick = (now: number) => {
    raf = 0;
    if (dead || canvas.width === 0 || canvas.height === 0) return;
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
    repeat = alone && !wanted;
    if (repeat) wanted = true;
    if (wanted) schedule();
    else last = 0;
  };
  const schedule = () => {
    if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const invalidate = () => {
    wanted = true;
    schedule();
  };
  const pause = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !document.hidden) tick(performance.now());
    else wanted = true;
  });
  const intersection = new IntersectionObserver((entries) => {
    known = true;
    visible = entries.at(-1)?.isIntersecting ?? false;
    if (!visible) pause();
    else if (wanted) schedule();
  });
  const onVisibility = () => {
    if (document.hidden) pause();
    else if (wanted) schedule();
  };
  const onTheme = () => {
    const old = colors.join();
    readColors();
    if (colors.join() !== old) invalidate();
  };

  readColors();
  resize.observe(canvas);
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
  canvas.addEventListener("contextrestored", invalidate);
  const forget = onThemeChange(onTheme);

  return {
    invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      pause();
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("transitionend", onTheme);
      canvas.removeEventListener("contextrestored", invalidate);
      forget();
      canvas.remove();
    },
  };
}

/** Monte une scène 2D dans `host`, qui doit être positionné. */
function mountCanvas2d(
  host: HTMLElement,
  options: { colors?: string[]; draw: (context: CanvasRenderingContext2D, frame: Frame) => boolean },
): Surface | null {
  const canvas = createCanvas();
  const context = canvas.getContext("2d");
  if (!context) return null;
  return startLoop(host, canvas, {
    ...options,
    draw: (frame) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, frame.width, frame.height);
      return options.draw(context, frame);
    },
  });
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

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
function useDrawing(host: RefObject<HTMLElement | null>, draw: (context: CanvasRenderingContext2D, frame: Frame & { still: boolean }) => boolean): () => void {
  const reduced = useReducedMotion(host);
  const latest = useRef(draw);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = draw;
    surface.current?.invalidate();
  });
  useEffect(() => {
    if (!host.current) return;
    const loop = mountCanvas2d(host.current, { draw: (context, frame) => latest.current(context, { ...frame, still: reduced }) && !reduced });
    surface.current = loop;
    return () => {
      loop?.destroy();
      surface.current = null;
    };
  }, [host, reduced]);
  return () => surface.current?.invalidate();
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
