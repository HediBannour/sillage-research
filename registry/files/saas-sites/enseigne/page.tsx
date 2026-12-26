"use client";

import "@fontsource-variable/anybody/wdth-italic.css";
import "@fontsource-variable/instrument-sans/wdth.css";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#000000",
  card: "#10131d",
  ink: "#ffffff",
  soft: "#b6bccb",
  line: "#2c3245",
  tint: "#2b5cff",
  onTint: "#ffffff",
  display: "'Anybody Variable', Anybody, sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 14,
  press: 10,
  weight: 850,
  track: -0.015,
  lead: 1.12,
  size: 3.5,
};
const LETTERS = "font-(family-name:--display) font-black italic tracking-normal";
/** Douze ombres d'un pas chacune : la lettre a une épaisseur, comme une lettre découpée. */
const THICK = Array.from({ length: 12 }, (_, i) => `${(i + 1) * 0.0065}em ${(i + 1) * 0.0065}em 0 #0a1e78`).join(",");

/**
 * Un mot qui remplit sa ligne. On le mesure serré à 50 %, puis écarté à 150 % : entre les deux, sa largeur suit l'axe en ligne droite.
 * `room` et `tall` sont en centièmes du conteneur : la place à remplir, et le corps que l'on voudrait.
 */
function Fit({ text, room, tall }: { text: string; room: number; tall: number }) {
  const ruler = useRef<HTMLSpanElement>(null);
  const [[tight, loose], setReach] = useState<readonly [number, number]>([text.length * 0.3, text.length * 0.84]);
  useEffect(() => {
    let alive = true;
    void document.fonts.ready.then(() => {
      const el = ruler.current;
      if (!alive || !el) return;
      const [least, most] = ["50%", "150%"].map((stretch) => {
        el.style.fontStretch = stretch;
        return el.getBoundingClientRect().width / 100;
      });
      if (least && most) setReach([least, most]);
    });
    return () => {
      alive = false;
    };
  }, [text]);
  const size = Math.max(Math.min(tall, room / tight), Math.min(tall * 1.8, room / loose));
  const stretch = 50 + ((room / size - tight) / (loose - tight)) * 100;
  return (
    <span className="block whitespace-pre" style={{ fontSize: `${size}cqw`, fontStretch: `${Math.max(50, Math.min(150, stretch))}%` }}>
      <span ref={ruler} aria-hidden className="invisible absolute text-[100px]">{text}</span>
      {text}
    </span>
  );
}

/** Les ampoules du cadre. La lumière court de l'une à l'autre, et leur nombre suit la largeur. */
function Bulbs() {
  const host = useRef<HTMLDivElement>(null);
  useDrawing(host, (c, { width: w, height: h, time }) => {
    const gap = h * 0.083;
    const [x, y] = [gap * 0.6, gap * 0.6];
    const corners = [[x, y], [w - x, y], [w - x, h - y], [x, h - y], [x, y]] as const;
    let n = 0;
    corners.slice(1).forEach(([bx, by], side) => {
      const [ax, ay] = corners[side] ?? [x, y];
      const many = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / gap));
      for (let i = 0; i < many; i++, n++) {
        const [px, py] = [ax + ((bx - ax) * i) / many, ay + ((by - ay) * i) / many];
        const lit = (0.5 + 0.5 * Math.cos((n / 4 - time * 0.8) * Math.PI * 2)) ** 1.5;
        const halo = c.createRadialGradient(px, py, 0, px, py, gap * 0.75);
        halo.addColorStop(0, `rgb(255 236 170 / ${0.75 * lit})`);
        halo.addColorStop(1, "rgb(255 236 170 / 0)");
        c.fillStyle = halo;
        c.fillRect(px - gap, py - gap, gap * 2, gap * 2);
        c.fillStyle = `color-mix(in srgb, #fffbe9 ${Math.round(30 + lit * 70)}%, #1c3cb4)`;
        c.beginPath();
        c.arc(px, py, gap * 0.2, 0, Math.PI * 2);
        c.fill();
      }
    });
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

const Loaf = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 220 150" className={className}>
    <path d="M12 96C8 44 58 14 112 14s102 32 96 82c-4 34-46 44-96 44s-96-10-100-44z" fill="#a4531a" />
    <path d="M24 88C24 48 66 26 112 26s86 22 86 58c0 22-38 30-86 30s-88-6-88-26z" fill="#cf7d2c" />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${52 + i * 34} 96C${44 + i * 34} 70 ${60 + i * 32} 44 ${78 + i * 30} 36c4 20-8 46-26 60z`} fill="#ffe3ae" />)}
  </svg>
);
/** Le site d'une boulangerie. Il ne connaît que sa propre largeur : ses colonnes se replient quand elle diminue. */
const Bakery = ({ label }: { label: string }) => (
  <div role="img" aria-label={label} className="@container h-[18.5rem] overflow-hidden rounded-b-[14px] bg-[#ffdc34] font-['Bricolage_Grotesque_Variable','Bricolage_Grotesque',sans-serif] text-[1.0625rem] text-[#1d1403]">
    <div className="flex items-center justify-between px-5 pt-4 font-semibold @min-[52rem]:px-9">
      <b className="text-[1.625rem] leading-none font-extrabold tracking-[-0.04em]">Fauve</b>
      <span className="hidden gap-7 @min-[34rem]:flex"><span>Pains</span><span>Horaires</span><span>Nous trouver</span></span>
      <span className="grid w-6 gap-1.5 @min-[34rem]:hidden">{[0, 1, 2].map((i) => <span key={i} className="h-0.5 bg-current" />)}</span>
    </div>
    <div className="grid items-center gap-x-8 gap-y-3 px-5 pt-4 @min-[34rem]:grid-cols-[1.3fr_1fr] @min-[52rem]:grid-cols-[1.35fr_1fr_1fr] @min-[52rem]:px-9 @min-[52rem]:pt-6">
      <p className="text-[clamp(2.25rem,5.6cqw,4.25rem)] leading-[0.92] font-extrabold tracking-[-0.055em]">Le pain sort à sept heures</p>
      <Loaf className="w-full max-w-64 justify-self-center" />
      <ul className="col-span-full @min-[52rem]:col-span-1">
        {[["Miche de seigle", "4,20\u00a0€"], ["Baguette tordue", "1,30\u00a0€"], ["Brioche du jeudi", "6\u00a0€"]].map(([what, much]) => <li key={what} className="flex justify-between border-t-2 border-[#1d1403] py-2.5"><span>{what}</span><b className="font-bold">{much}</b></li>)}
      </ul>
    </div>
  </div>
);

/** L'enseigne et la page, tenues par la même poignée. */
function Front() {
  const host = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; part: number } | null>(null);
  const [room, setRoom] = useState(1216);
  const [goal, setGoal] = useState(1);
  const [held, setHeld] = useState(false);
  const part = useGlide(goal, held ? 1 : 1300);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const low = Math.min(0.74, 330 / room);
  const share = low + (1 - low) * part;
  const px = Math.round(room * share);
  const said = `${px} pixels, ${px >= 832 ? "trois colonnes" : px >= 544 ? "deux colonnes" : "une colonne"}`;
  const set = (value: number) => setGoal(Math.max(0, Math.min(1, value)));
  // La page est centrée : tirer d'un pixel l'élargit de deux.
  const pull = (event: PointerEvent) => from.current && set(from.current.part + ((event.clientX - from.current.x) * 2) / (room * (1 - low)));
  const press = (event: KeyboardEvent) => {
    const to = { ArrowLeft: goal - 0.05, ArrowDown: goal - 0.05, ArrowRight: goal + 0.05, ArrowUp: goal + 0.05, Home: 0, End: 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    set(to);
  };
  const drop = () => {
    from.current = null;
    setHeld(false);
  };
  useTour(host, [[1300, () => set(0.46)], [2000, () => set(0)], [2200, () => set(1)]], 0.4);
  return (
    <div ref={host} data-part="demo" id="demo" className="@container relative mx-auto max-w-(--wide) border-x border-dashed border-(--line)">
      <div className="relative mx-auto" style={{ width: `${share * 100}%` }}>
        <div className="relative flex min-h-34 items-center justify-center overflow-hidden rounded-t-[14px] bg-(--tint)" style={{ height: `${22.5 + 6 * part}cqw` }}>
          <Bulbs />
          <h1 className={join(LETTERS, "relative leading-[0.86] text-[#fff]")} style={{ textShadow: THICK }}>
            <Fit text="On vous" room={share * 100 - 7 - 4 * part} tall={13.4} />
            <Fit text="voit d’ici" room={share * 100 - 7 - 4 * part} tall={12.6} />
          </h1>
        </div>
        <Bakery label={`Le site d’une boulangerie, à l’essai. ${said}.`} />
        <button
          type="button"
          role="slider"
          aria-label="Largeur de la page"
          aria-valuemin={Math.round(room * low)}
          aria-valuemax={Math.round(room)}
          aria-valuenow={px}
          aria-valuetext={said}
          onKeyDown={press}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            from.current = { x: event.clientX, part };
            setHeld(true);
            set(part);
          }}
          onPointerMove={pull}
          onPointerUp={drop}
          onPointerCancel={drop}
          className={join(RING, "absolute -end-5 top-[64%] flex h-28 w-10 cursor-ew-resize touch-none items-center justify-center rounded-full border-4 border-[#000] bg-[#fff] max-sm:-end-4")}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-[#000] stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg>
        </button>
      </div>
      <p aria-hidden className="pt-4 text-center text-(--soft) tabular-nums"><b className="font-semibold text-(--ink)">{px}&nbsp;px</b> de large, {said.split(", ")[1]}</p>
    </div>
  );
}

/** On tape un nom, il prend toute la planche. */
function Named() {
  const [name, setName] = useState("Chez Ondine");
  return (
    <div className="@container">
      <p className={join(LETTERS, "relative flex h-[34cqw] items-center justify-center overflow-hidden rounded-(--round) bg-(--tint) leading-none text-[#fff]")} style={{ textShadow: THICK }}><Fit text={name || "Votre nom"} room={88} tall={17} /></p>
      <label className="mt-4 block text-[0.9375rem] text-(--soft)">Le nom de votre maison<input value={name} maxLength={24} onChange={(event) => setName(event.currentTarget.value)} className={join(RING, "mt-2 block h-12 w-full rounded-(--press) border border-(--soft) bg-transparent px-4 text-[1.125rem] text-(--ink)")} /></label>
    </div>
  );
}
/** La même page, trois fois : les blocs gardent leur ordre, seules les colonnes changent. */
const Sizes = () => (
  <div aria-hidden className="flex h-64 items-stretch gap-4">
    {([["basis-[56%]", "grid-cols-3"], ["basis-[29%]", "grid-cols-2"], ["basis-[15%]", "grid-cols-1"]] as const).map(([wide, columns]) => (
      <div key={wide} className={join("grid content-start gap-2 overflow-hidden rounded-(--round) bg-[#ffdc34] p-2.5", wide, columns)}>
        <span className="col-span-full h-16 rounded-[6px] bg-(--tint)" />
        <span className="col-span-full h-3 w-3/4 bg-[#1d1403]" />
        {[0, 1, 2].map((i) => <span key={i} className="h-22 rounded-[6px] bg-[#1d1403]" />)}
      </div>
    ))}
  </div>
);
/** L'écriteau de la porte : ouvert d'un côté, fermé de l'autre. */
function Door() {
  const [open, setOpen] = useState(true);
  const face = join(LETTERS, "absolute inset-0 flex items-center justify-center rounded-(--round) text-[3.25rem] [backface-visibility:hidden]");
  return (
    <div className="text-center">
      <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} className={join(RING, "relative mx-auto block h-56 w-full max-w-84 cursor-pointer rounded-(--round) [perspective:1000px]")}>
        <span className="sr-only">Publier la page</span>
        <svg viewBox="0 0 336 80" aria-hidden className="absolute inset-x-0 top-0 fill-none stroke-(--soft) stroke-2"><path d="M60 80L168 8l108 72" /><circle cx="168" cy="8" r="6" className="fill-(--ink) stroke-none" /></svg>
        <span aria-hidden className="absolute inset-x-0 top-18 bottom-0 transition-[rotate] duration-700 ease-[cubic-bezier(0.3,1.5,0.5,1)] [transform-style:preserve-3d] motion-reduce:transition-none" style={{ rotate: open ? "y 0deg" : "y 180deg" }}>
          <span className={join(face, "bg-(--tint) text-[#fff]")}>Ouvert</span>
          <span className={join(face, "[rotate:y_180deg] bg-[#fff] text-[#000]")}>Fermé</span>
        </span>
      </button>
      <p aria-live="polite" className="mt-5 text-(--soft)">{open ? "La page est en ligne depuis ce matin." : "Vos visiteurs lisent\u00a0: «\u00a0On revient lundi.\u00a0»"}</p>
    </div>
  );
}

const SCREENS = [["Montre", "198", 50], ["Téléphone", "390", 66], ["Tablette", "820", 94], ["Portable", "1\u00a0440", 120], ["Télévision", "1\u00a0920", 150]] as const;

export function EnseignePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-(--tint)"><path d="M3 2h2.5v20H3zM8 5h13l-3 5 3 5H8z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance [&_h2]:[font-stretch:118%]">
      <NavCorner name="Enseigne" mark={mark} links={[["Tirer la poignée", "#demo"], ["En boutique", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser mon enseigne", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden px-5 pt-22 pb-(--air) sm:px-8 lg:px-12">
          <Front />
          <div className="mx-auto mt-7 flex max-w-3xl flex-col items-center text-center">
            <Lead>Vous dessinez une page, une seule. Enseigne l’accroche sur tous les écrans, et chaque lettre prend la place qu’on lui laisse.</Lead>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"><Go href="#debut">Poser mon enseigne</Go><Go kind="bare" href="#fonctions">Entrer dans la boutique</Go></p>
          </div>
        </section>
        <ProofBand names={["Cordonnerie Prado", "Café Tranquille", "Garage Duvivier", "Fleurs d’Adjoa", "Librairie Contrevent", "Vélos Pélican"]} note="Commerces d’exemple&nbsp;: aucune de ces vitrines n’existe." />
        <Rows
          title="Tenir boutique sans tenir un chantier"
          items={[
            { title: "Un titre trop long se resserre", text: "Il ne déborde pas, il ne passe pas à la ligne au milieu d’un mot. Essayez avec le vôtre, même s’il est interminable.", figure: <Named /> },
            { title: "Les blocs se rangent, rien ne disparaît", text: "Pas de version pour téléphone à recopier, puis à oublier. C’est la même page\u00a0: elle change ses colonnes, pas son contenu.", figure: <Sizes /> },
            { title: "Publier, c’est retourner l’écriteau", text: "D’un côté la page est en ligne. De l’autre elle attend derrière la porte, avec un mot pour ceux qui passent.", figure: <Door /> },
          ]}
        />
        <Part name="extra" tone="tint">
          <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16"><Title>Du poignet au salon, un mur dix fois plus large</Title><Lead>Cinq écrans courants, et leur largeur en pixels. D’une ligne à l’autre, la hauteur des lettres ne change pas&nbsp;: seule leur largeur respire.</Lead></div>
          <ul className="@container mt-12">
            {SCREENS.map(([name, wide, stretch]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 border-t border-(--line) py-[1cqw] max-sm:flex-col max-sm:gap-0 max-sm:py-3">
                <span className={join(LETTERS, "text-[10.2cqw] leading-none max-sm:text-[10.8cqw]")} style={{ fontStretch: `${stretch}%` }}>{name}</span>
                <span className="whitespace-nowrap tabular-nums">{wide}&nbsp;px</span>
              </li>
            ))}
          </ul>
        </Part>
        <PlanCards
          title="Le loyer"
          best={1}
          plans={[
            { name: "Étal", price: "0\u00a0€", per: "pour toujours", text: "Une page, le temps de voir si la rue est passante.", points: ["Une page publiée", "Adresse en enseigne.exemple", "Vos lettres élastiques"], act: "Poser mon étal" },
            { name: "Boutique", price: "14\u00a0€", per: "par mois", text: "Un vrai site, avec votre nom sur la porte.", points: ["Cent pages, votre adresse", "Un catalogue que l’équipe remplit", "Formulaires et réservations"], act: "Ouvrir boutique" },
            { name: "Galerie", price: "42\u00a0€", per: "par mois", text: "Plusieurs vitrines tenues par plusieurs personnes.", points: ["Cinq sites, dix personnes", "Une page à l’essai avant la vraie", "Chaque vitrine en plusieurs langues"], act: "Prendre la galerie" },
          ]}
          note="Le nombre de visiteurs ne change pas le loyer. Une bonne journée ne se paie pas deux fois."
        />
        <FaqLines
          tone="card"
          title="On entre pour demander"
          items={[
            ["Faut-il savoir coder\u00a0?", "Non. Et si quelqu’un sait, il peut poser son propre bloc, écrit en React, entre deux des vôtres."],
            ["Toutes les polices savent-elles s’étirer\u00a0?", "Non. Il faut une police dessinée avec un axe de largeur, comme Anybody, celle de cette page. Avec les autres, Enseigne ajuste la taille et les retours à la ligne."],
            ["Puis-je emporter mon site\u00a0?", "Oui, en un dossier de fichiers HTML et CSS que n’importe quel hébergeur sait servir. L’enseigne se décroche, le mur reste à vous."],
            ["Et sur une machine lente\u00a0?", "La page part déjà composée. Les lettres s’étirent sans image, avec une seule police de soixante kilo-octets."],
          ]}
        />
        <EndQuiet title="La rue est longue, il reste de la place" act={["Poser mon enseigne", "#haut"]} />
      </main>
      <div className="[font-stretch:88%]"><FootGiant name="Enseigne" links={[["Tirer la poignée", "#demo"], ["En boutique", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Enseigne, la boulangerie Fauve, les commerces et les tarifs sont imaginaires. Les lettres, elles, s’étirent pour de vrai&nbsp;: leur largeur est mesurée, puis calculée, à chaque pixel de la poignée." /></div>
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
    let finger: globalThis.PointerEvent | null = null;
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
    const press = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "touch") return stop(event);
      if (!ours(event)) return;
      finger = event;
      window.clearTimeout(timer);
    };
    const lift = (event: globalThis.PointerEvent) => {
      if (!finger) return;
      const pulled = event.type === "pointerup" && Math.hypot(event.clientX - finger.clientX, event.clientY - finger.clientY) > 8;
      finger = null;
      if (pulled) end();
      else next();
    };
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
    const hover = (event: globalThis.PointerEvent) => {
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
