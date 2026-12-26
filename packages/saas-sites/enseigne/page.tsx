"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { EndQuiet, FootGiant } from "../kit/end";
import { FaqLines } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Go, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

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
