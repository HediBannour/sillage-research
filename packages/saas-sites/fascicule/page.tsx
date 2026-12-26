"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EndField, FootColophon } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavIndex, type Way } from "../kit/nav";
import { Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useTour, type Beat } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#dfe6ec",
  card: "#f4f7f9",
  ink: "#1b2733",
  soft: "#4b5a68",
  line: "#b7c4cf",
  tint: "#bf2a2a",
  onTint: "#ffffff",
  display: "'Newsreader Variable', Georgia, serif",
  text: "'Newsreader Variable', Georgia, serif",
  round: 4,
  press: 4,
  weight: 500,
  track: -0.03,
  lead: 1.02,
  size: 4,
  wide: 78,
};

// --- Ce que la phrase calcule -----------------------------------------------
const ONES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
/** Un nombre en toutes lettres, jusqu'à 99. Au-delà, des chiffres : personne n'écrit « deux cent quarante et une tartes ». */
function words(n: number): string {
  if (n > 99) return String(n);
  if (n <= 16) return ONES[n] ?? "";
  if (n < 20) return `dix-${words(n - 10)}`;
  if (n === 71) return "soixante et onze";
  if (n >= 80) return n === 80 ? "quatre-vingts" : `quatre-vingt-${words(n - 80)}`;
  if (n >= 70) return `soixante-${words(n - 60)}`;
  const rest = n % 10;
  return `${TENS[Math.floor(n / 10)] ?? ""}${rest === 0 ? "" : rest === 1 ? " et un" : `-${words(rest)}`}`;
}
/** Une tarte, vingt et une parts : le mot s'accorde. */
const she = (n: number) => words(n).replace(/un$/, "une");
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const figure = (n: number, digits = 2) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });
const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });

type Asked = "guests" | "slices" | "cut" | "price" | "room";
type Found = "tarts" | "gap" | "cost" | "rain";
/** Le résultat que chaque nombre bouscule en premier : c'est lui que le crayon entoure. */
const HITS: Record<Asked, Found> = { guests: "tarts", slices: "tarts", cut: "tarts", price: "cost", room: "rain" };
interface Baker {
  who: string;
  what: string;
  many: number;
}
const BAKERS: readonly Baker[] = [
  { who: "Odile", what: "poireaux", many: 3 },
  { who: "Samir", what: "pommes", many: 4 },
  { who: "Les Vasseur", what: "tomates", many: 2 },
];

/** Un nombre dans la phrase : on le tire du doigt ou de la souris, on le tape, ou les flèches le poussent. */
function Loose({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  const grip = useRef<{ x: number; from: number } | null>(null);
  /** Un nombre effacé reste vide, le temps d'en taper un autre. */
  const [blank, setBlank] = useState(false);
  const put = (next: number) => onChange(Math.min(max, Math.max(1, Math.round(next))));
  return (
    <label
      onPointerDown={(e) => {
        grip.current = { x: e.clientX, from: value };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const held = grip.current;
        if (held && Math.abs(e.clientX - held.x) > 3) put(held.from + (e.clientX - held.x) / 7);
      }}
      onLostPointerCapture={() => {
        grip.current = null;
      }}
      className="relative mx-0.5 inline-flex cursor-ew-resize touch-pan-y items-center rounded-[4px] bg-[color-mix(in_oklab,var(--tint)_11%,transparent)] align-baseline text-(--tint) transition-colors duration-150 select-none after:absolute after:-inset-x-1 after:-inset-y-1.5 hover:bg-[color-mix(in_oklab,var(--tint)_20%,transparent)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--ink)"
    >
      <span className="sr-only">{label}</span>
      <svg viewBox="0 0 6 10" aria-hidden className="ms-1.5 h-2 w-1.5 fill-current"><path d="M6 0v10L0 5z" /></svg>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={blank ? "" : value}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const empty = e.currentTarget.value === "";
          setBlank(empty);
          if (!empty) put(e.currentTarget.valueAsNumber);
        }}
        onBlur={() => setBlank(false)}
        className="pointer-events-none min-w-[1ch] appearance-none bg-transparent px-1.5 text-center font-[inherit] text-[1em] font-semibold tabular-nums outline-none [field-sizing:content] [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <svg viewBox="0 0 6 10" aria-hidden className="me-1.5 h-2 w-1.5 fill-current"><path d="M0 0v10l6-5z" /></svg>
    </label>
  );
}

/** Le tour de crayon : une ellipse un peu ratée, qui dépasse son départ comme le fait une main. */
function turn(x: number, y: number, w: number, h: number): (readonly [number, number])[] {
  return Array.from({ length: 31 }, (_, i) => {
    const a = -2.5 + (i / 30) * 7.1;
    const loose = 1 + i * 0.005 + Math.sin(i * 0.9) * 0.018;
    return [x + w / 2 + Math.cos(a) * (w / 2 + 13) * loose, y + h / 2 + Math.sin(a) * (h / 2 + 5) * loose] as const;
  });
}

const BUTTON = join(RING, "grid size-11 cursor-pointer place-items-center rounded-[4px] text-[1.375rem] leading-none text-(--tint) hover:bg-[color-mix(in_oklab,var(--tint)_12%,transparent)]");

/** La double page du milieu, agrafes visibles. À droite, un vrai texte dont les résultats se recalculent. */
function Spread() {
  const page = useRef<HTMLDivElement>(null);
  const mark = useRef<SVGPathElement>(null);
  const pencil = useRef<SVGSVGElement>(null);
  const [asked, setAsked] = useState<Record<Asked, number>>({ guests: 42, slices: 2, cut: 8, price: 7, room: 36 });
  const [bakers, setBakers] = useState(BAKERS);
  const [aim, setAim] = useState<{ of: Found; n: number }>({ of: "tarts", n: 0 });
  const point = (of: Found) => setAim(({ n }) => ({ of, n: n + 1 }));
  const ask = (key: Asked, value: number) => {
    setAsked((all) => ({ ...all, [key]: value }));
    point(HITS[key]);
  };
  const { guests, slices, cut, price, room } = asked;
  const tarts = Math.ceil((guests * slices) / cut);
  const left = tarts * cut - guests * slices;
  const promised = bakers.reduce((sum, { many }) => sum + many, 0);
  const gap = tarts - promised;
  const paul = bakers.length > 3;
  const call = () => {
    setBakers(paul ? bakers.slice(0, 3) : [...bakers, { who: "Paul", what: "citron", many: Math.max(1, gap) }]);
    point("gap");
  };
  const why: Record<Found, string> = {
    tarts: `${guests} × ${slices} ÷ ${cut} = ${figure((guests * slices) / cut)}${left ? ". On arrondit au-dessus." : ". Tout juste."}`,
    gap: `${tarts} − (${bakers.map(({ many }) => many).join(" + ")}) = ${gap < 0 ? "−" : ""}${Math.abs(gap)}.`,
    cost: `${tarts} × ${price} = ${tarts * price}, à partager en ${guests}.`,
    rain: guests > room ? `${guests} − ${room} = ${guests - room}.` : `${guests} ne dépasse pas ${room}.`,
  };

  useTour(page, [
    ...Array.from({ length: 12 }, (_, i): Beat => [i ? 70 : 1800, () => ask("guests", 43 + i)]),
    [2900, call],
    ...Array.from({ length: 3 }, (_, i): Beat => [i ? 160 : 2900, () => ask("price", 8 + i)]),
  ]);

  // Le crayon attend que le nombre se pose, va au résultat, en fait le tour, puis se range.
  useEffect(() => {
    const host = page.current;
    const line = mark.current;
    const pen = pencil.current;
    if (!host || !line || !pen) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (moving: boolean) => {
      const goal = host.querySelector(`[data-sum="${aim.of}"]`)?.getBoundingClientRect();
      if (!goal) return;
      const from = host.getBoundingClientRect();
      const way = turn(goal.left - from.left, goal.top - from.top, goal.width, goal.height);
      line.setAttribute("d", way.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(""));
      host.style.setProperty("--note", `${Math.round(goal.top - from.top)}px`);
      const long = line.getTotalLength();
      line.style.strokeDasharray = `${long}`;
      if (!moving) return;
      const first = way[0] ?? [0, 0];
      const going = { duration: 620, delay: 420, easing: "ease-in-out" };
      line.animate([{ strokeDashoffset: long }, { strokeDashoffset: 0 }], { ...going, fill: "backwards" });
      pen.animate(
        [
          { transform: getComputedStyle(pen).transform, offset: 0, easing: "ease-in-out" },
          { transform: `translate(${first[0]}px, ${first[1]}px) rotate(38deg)`, offset: 0.23, easing: "linear" },
          ...way.slice(1).map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px) rotate(${38 + Math.sin(i / 5) * 3}deg)`, offset: 0.23 + ((i + 1) / 30) * 0.34, easing: "linear" })),
          { transform: getComputedStyle(pen).transform, offset: 1, easing: "ease-in-out" },
        ],
        1820,
      );
    };
    if (still || !aim.n) {
      draw(false);
    }
    line.style.opacity = still || !aim.n ? "1" : "0";
    const timer = window.setTimeout(() => {
      line.style.opacity = "1";
      if (!still && aim.n) draw(true);
    }, 260);
    const watch = new ResizeObserver(() => draw(false));
    watch.observe(host);
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      for (const old of [...line.getAnimations(), ...pen.getAnimations()]) old.cancel();
    };
  }, [aim]);

  /** Un résultat, que l'on touche pour voir son calcul. Il garde sa ponctuation avec lui : elle ne passe jamais seule à la ligne. */
  const sum = (of: Found, text: ReactNode, after: string) => (
    <button type="button" data-sum={of} aria-pressed={aim.of === of} aria-describedby="fascicule-calcul" onClick={() => point(of)} className={join(RING, "relative inline-block cursor-pointer rounded-[4px] text-start font-semibold after:absolute after:-inset-x-1 after:-inset-y-2")}>{text}<span className="font-normal">{after}</span></button>
  );
  const loose = (key: Asked, label: string, max: number) => <Loose label={label} value={asked[key]} max={max} onChange={(value) => ask(key, value)} />;

  return (
    <div className="relative mx-auto grid max-w-(--wide) bg-(--card) shadow-[2px_1px_0_#c3ced6,4px_2px_0_#f4f7f9,5px_3px_0_#c3ced6,7px_4px_0_#f4f7f9,8px_5px_0_#b4c1cb,0_50px_60px_-36px_rgb(27_39_51/0.55)] lg:grid-cols-[1fr_1.12fr]">
      <div className="flex flex-col px-6 pt-12 pb-8 sm:px-12 lg:min-h-[45rem] lg:px-14 lg:pt-16">
        <h1 className="font-(family-name:--display) text-[clamp(3.25rem,7vw,6.25rem)] leading-none font-(--title-weight) tracking-[-0.045em]">Changez un chiffre, la phrase suit</h1>
        <p className="mt-8 max-w-[24em] text-[1.25rem] leading-normal">Fascicule est un document où le tableau, le bouton et la formule tiennent dans le texte. Tirez le nombre d’invités, page 5.</p>
        <p className="mt-8 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut" className="min-h-12! text-[1.0625rem]!">Ouvrir un fascicule</Go><Go kind="bare" href="#pliage" className="text-[1.0625rem]!">Voir comment il se plie</Go></p>
        <p aria-hidden className="mt-auto pt-10 text-(--soft)">4</p>
      </div>

      <div ref={page} id="demo" data-part="demo" className="relative min-w-0 scroll-mt-6 border-(--line) px-4 pt-10 pb-8 min-[22.5rem]:px-6 max-lg:border-t-2 max-lg:border-dashed sm:px-12 lg:pt-14 lg:ps-14 xl:pe-46">
        <div className="text-[1.1875rem] leading-[2.05] sm:text-[1.25rem]">
          <h2 className="text-[1.625rem] leading-tight font-semibold">Le repas de la rue</h2>
          <p className="mt-3">
            Samedi, nous serons {loose("guests", "Invités", 96)} à table. À raison de {loose("slices", "Parts par personne", 5)} {slices > 1 ? "parts" : "part"} chacun et de {loose("cut", "Parts dans une tarte", 16)} par tarte, il en faut{" "}
            {sum("tarts", tarts === 1 ? "une seule" : she(tarts), ".")} {left === 0 ? "Pas une miette de trop." : `Il restera ${she(left)} part${left > 1 ? "s" : ""}, pour qui débarrasse.`}
          </p>
          <table className="my-3 w-full border-collapse leading-tight">
            <caption className="sr-only">Qui apporte quoi</caption>
            <tbody>
              {bakers.map(({ who, what, many }, i) => (
                <tr key={who} className="border-y border-(--line) transition-colors duration-700 starting:bg-[color-mix(in_oklab,var(--tint)_22%,transparent)]">
                  <th scope="row" className="py-0.5 pe-1.5 text-start font-semibold sm:pe-3">{who}</th>
                  <td className="py-0.5 pe-1.5 sm:pe-3">{what}</td>
                  <td className="py-0.5">
                    <span className="flex items-center justify-end">
                      {([-1, 1] as const).map((step) => (
                        <button key={step} type="button" aria-label={`${step < 0 ? "Une tarte de moins" : "Une tarte de plus"} pour ${who}`} onClick={() => { setBakers(bakers.map((one, k) => (k === i ? { ...one, many: Math.max(0, many + step) } : one))); point("gap"); }} className={join(BUTTON, step > 0 && "order-2")}>{step < 0 ? "−" : "+"}</button>
                      ))}
                      <span className="order-1 w-7 text-center font-semibold tabular-nums">{many}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            {upper(she(promised))} {promised > 1 ? "sont promises" : "est promise"}, {sum("gap", gap > 0 ? `il en manque ${she(gap)}` : gap === 0 ? "le compte y est" : `c’est ${she(-gap)} de trop`, ".")}{" "}
            <button type="button" onClick={call} className={join(RING, "relative inline-flex h-9 cursor-pointer items-center rounded-(--press) bg-(--ink) px-3.5 align-middle text-[1rem] leading-none font-semibold text-(--card) transition-[scale] duration-150 after:absolute after:-inset-1 active:scale-[0.97]")}>{paul ? "Libérer Paul" : "Demander à Paul"}</button>
          </p>
          <p className="mt-2">
            À {loose("price", "Prix d’une tarte", 60)}&nbsp;€ pièce, la caisse sort {sum("cost", euros(tarts * price), ",")} soit {euros(Math.round((tarts * price * 100) / guests) / 100)} chacun. La salle tient {loose("room", "Places dans la salle", 99)} assis&nbsp;: s’il pleut,{" "}
            {sum("rain", guests > room ? `${words(guests - room)} ${guests - room > 1 ? "resteront" : "restera"} sous l’auvent` : "tout le monde rentre", ".")}
          </p>
        </div>
        <p id="fascicule-calcul" aria-live="polite" className="mt-5 border-s-2 border-(--tint) ps-3 text-[1.1875rem] leading-snug text-(--tint) italic transition-[top] duration-500 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none xl:absolute xl:end-6 xl:top-(--note) xl:mt-0 xl:w-36">{why[aim.of]}</p>
        <p aria-hidden className="mt-8 text-end text-(--soft)">5</p>

        <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible"><path ref={mark} className="fill-none stroke-(--tint) stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]" /></svg>
        {/* Le crayon rouge, mine à gauche : son origine est sa pointe. Au repos, il est posé là où il ne cache aucun mot. */}
        <svg ref={pencil} viewBox="0 0 330 20" aria-hidden className="pointer-events-none absolute start-0 top-0 z-20 h-5 w-[20.625rem] origin-[0_50%] drop-shadow-[0_9px_5px_rgb(27_39_51/0.35)] [transform:translate(1rem,0.75rem)_rotate(-1.5deg)] lg:[transform:translate(-25rem,39rem)_rotate(-9deg)] lg:max-xl:[transform:translate(-25rem,43rem)_rotate(-9deg)]">
          <path d="M0 10L9 6.5v7z" fill="#bf2a2a" /><path d="M9 6.5L34 0q4 4 0 7 4 3 0 6 4 4 0 7L9 13.5z" fill="#ecd2a8" />
          <path d="M34 0h262v7H34q4-3 0-7z" fill="#d94a42" /><path d="M34 7h262v6H34q4-3 0-6z" fill="#bf2a2a" /><path d="M34 13h262v7H34q4-4 0-7z" fill="#8d1a1c" /><path d="M296 0h18v20h-18z" fill="#c9ced3" /><path d="M301 0h2v20h-2zM307 0h2v20h-2z" fill="#8f979e" /><path d="M314 0h10a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-10z" fill="#e7a29a" />
        </svg>
      </div>

      {/* Le pli : une ombre d'un côté, un reflet de l'autre, et deux agrafes. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 start-[47.17%] w-40 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(27_39_51/0.06)_30%,rgb(27_39_51/0.24)_49.5%,rgb(255_255_255/0.9)_50.5%,rgb(255_255_255/0.4)_62%,transparent)] max-lg:hidden">
        {["top-[22%]", "bottom-[22%]"].map((place) => <span key={place} className={join("absolute start-1/2 h-11 w-[5px] -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#7c8790,#f2f5f7_45%,#8c979f)] shadow-[2px_2px_2px_rgb(27_39_51/0.45)]", place)} />)}
      </div>
    </div>
  );
}

// --- La feuille qui se plie -------------------------------------------------
/** Une page imprimée. `down` : la tête en bas, comme sur la feuille à plat. */
const Leaf = ({ n, back, down }: { n: number; back?: boolean; down?: boolean }) => (
  <span style={{ transform: back ? "rotateY(180deg)" : undefined }} className="absolute inset-0 bg-(--ink) text-(--paper) shadow-[inset_0_0_0_1px_rgb(27_39_51/0.2)] backface-hidden">
    <span className={join("absolute inset-0 flex flex-col p-[9%]", down && "rotate-180")}>
      <span className="font-(family-name:--display) text-[5.5rem] leading-[0.8] tracking-[-0.06em] tabular-nums">{n}</span>
      <span className="mt-[12%] h-2 w-3/5 bg-current" />
      <span className={join("mt-[8%] flex-1 bg-[repeating-linear-gradient(180deg,currentcolor_0_2px,transparent_2px_11px)] opacity-35", n % 3 === 1 && "w-3/5")} />
    </span>
  </span>
);
/** Une feuille vue du côté intérieur. Le haut descend sur le bas, puis la gauche passe sur la droite : la page 1 se retrouve dessus. */
function Folding() {
  const host = useRef<HTMLDivElement>(null);
  const [fold, setFold] = useState(16);
  const [pages, setPages] = useState(13);
  useTour(host, Array.from({ length: 84 }, (_, i): Beat => [i ? (i === 34 || i === 35 ? 900 : 42) : 700, () => setFold(16 + i + 1)]), 0.6);
  const first = Math.min(1, fold / 48);
  const second = Math.min(1, Math.max(0, (fold - 52) / 44));
  const sheets = Math.ceil(pages / 8);
  const half = (left: boolean) => (
    <span style={{ transform: left ? `rotateY(${second * 176}deg)` : undefined }} className={join("absolute inset-y-0 w-1/2 transform-3d", left ? "start-0 origin-right" : "end-0")}>
      <span className="absolute inset-x-0 bottom-0 h-1/2 transform-3d"><Leaf n={left ? 2 : 7} /><Leaf n={left ? 1 : 8} back /></span>
      <span style={{ transform: `rotateX(${first * -178.5}deg)` }} className="absolute inset-x-0 top-0 h-1/2 origin-bottom transform-3d"><Leaf n={left ? 3 : 6} down /><Leaf n={left ? 4 : 5} back down /></span>
    </span>
  );
  return (
    <Part name="extra" id="pliage" tone="ink" className="overflow-hidden" inner="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
      <div ref={host}>
        <Title>Huit pages, une feuille, deux plis</Title>
        <Lead className="mt-5">Un document Fascicule s’imprime en vrai fascicule. À plat, l’ordre paraît battu comme un jeu de cartes&nbsp;; deux pages côte à côte font pourtant toujours neuf.</Lead>
        <Dial className="mt-10" label="Plier" shown={fold < 50 ? "Premier pli" : fold < 96 ? "Second pli" : "Prêt à agrafer"} value={fold} min={0} max={100} onChange={setFold} />
        <p aria-live="polite" className="mt-3 min-h-14 text-[1.125rem] leading-snug">
          {fold < 6 ? "Le 3 et le 6 ont la tête en bas. C’est voulu." : fold < 46 ? "Le haut de la feuille descend sur le bas." : fold < 56 ? "Voilà 4 et 5, côte à côte et à l’endroit." : fold < 96 ? "La gauche passe sur la droite." : "La page 1 est dessus. On pique au milieu, on rogne la tête, et tout est dans l’ordre."}
        </p>
        <Dial className="mt-8 border-t border-(--line) pt-7" label="Votre document fait" shown={`${pages} page${pages > 1 ? "s" : ""}`} value={pages} min={1} max={48} onChange={setPages} />
        <p className="mt-3 text-[1.125rem]">{upper(she(sheets))} feuille{sheets > 1 && "s"} à plier, {sheets * 8 === pages ? "aucune page blanche" : `${she(sheets * 8 - pages)} page${sheets * 8 - pages > 1 ? "s" : ""} blanche${sheets * 8 - pages > 1 ? "s" : ""} à la fin`}.</p>
      </div>
      <div aria-hidden className="grid h-[27rem] place-items-center [perspective:1500px] sm:h-[38rem]">
        <span style={{ transform: `rotateX(${44 - second * 26}deg) rotateZ(${-24 + second * 16}deg) translate(${second * -22}%,${first * -12 - second * 8}%)` }} className="relative block aspect-[3/4] w-[14.5rem] transform-3d sm:w-[25rem] lg:max-xl:w-[20rem]">
          <span className="absolute inset-0 translate-z-[-2px] bg-[rgb(0_0_0/0.35)] blur-[18px]" style={{ clipPath: `inset(${first * 50}% 0 0 ${second * 50}%)` }} />
          {half(false)}
          {half(true)}
        </span>
      </div>
    </Part>
  );
}

const SIGNATURE = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6">
    <path d="M12 5C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1z" className="fill-none stroke-(--ink) stroke-[1.8] [stroke-linejoin:round]" /><path d="M12 8v3M12 14v3" className="stroke-(--tint) stroke-[2.6] [stroke-linecap:round]" />
  </svg>
);
const LINKS: readonly Way[] = [["La page", "#demo"], ["Le pliage", "#pliage"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];

export function FasciculePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Fascicule" mark={SIGNATURE} links={LINKS} notes={["Un texte qui compte", "D’une feuille à huit pages", "Gratuit pour lire", "Les vraies"]} act={["Ouvrir un fascicule", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-3 pt-6 pb-20 sm:px-8 sm:pt-10 lg:px-12"><Spread /></section>

        <Spec
          title="Ce qui tient dans une phrase"
          lead="On écrit d’abord. Le reste se glisse entre deux mots, sans changer d’outil ni de page."
          items={[
            { title: "Un nombre", text: "On le tire, il bouge. Tout ce qui en dépend se réécrit, accords compris\u00a0: une part, deux parts." },
            { title: "Un tableau", text: "Trois lignes ou trois mille. Le même peut vivre dans deux documents\u00a0: on le corrige dans l’un, l’autre le sait." },
            { title: "Un bouton", text: "Prévenir Paul, archiver la semaine, remettre à zéro. Il porte le nom de ce qu’il fait." },
            { title: "Une formule", text: "Elle s’écrit avec le nom des choses\u00a0: invités × parts ÷ 8. Et elle se relit dans la marge, au crayon rouge." },
            { title: "Une condition", text: "S’il pleut, un paragraphe\u00a0; sinon, un autre. Le lecteur ne voit que celui qui le concerne." },
            { title: "Une relecture", text: "Chacun son crayon, chacun sa couleur. On accepte une correction d’un geste, on garde les autres." },
          ]}
        />

        <Folding />

        <ProofVoice
          voice={{ text: "Notre budget était un tableur que personne n’ouvrait et une note que personne ne croyait. Maintenant la note se calcule, et on en parle en la lisant.", who: "Clémence Oualid", role: "coordinatrice d’une cantine associative" }}
          note="Personne et cantine inventées pour cette page."
        />

        <PlanLines
          tone="card"
          title="Le prix du papier"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Brouillon", text: "Trois fascicules, autant de lecteurs que vous voulez, l’impression pliée comprise.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Cahier", text: "Fascicules sans compter, tableaux partagés entre eux, un an de versions. Par personne qui écrit.", prices: ["8\u00a0€", "80\u00a0€"] },
            { name: "Collection", text: "Droits par paragraphe, modèles maison, sauvegarde chez vous. Par personne qui écrit.", prices: ["17\u00a0€", "170\u00a0€"] },
          ]}
          act="Ouvrir un fascicule"
          note="Hors taxes. Lire, commenter et imprimer ne coûtent rien. À l’année, deux mois sont offerts."
        />

        <FaqOpen
          title="Questions en marge"
          items={[
            ["Faut-il connaître les formules\u00a0?", "Non. On écrit «\u00a0invités × parts\u00a0», Fascicule propose le reste. Si le résultat étonne, un clic montre le calcul."],
            ["Et mes documents d’aujourd’hui\u00a0?", "Un traitement de texte, un tableur ou du Markdown se déposent tels quels. Les tableaux restent des tableaux."],
            ["Qui voit les chiffres sensibles\u00a0?", "On cache une ligne, une colonne ou un paragraphe à qui n’a pas à les lire. Il ne sait pas qu’ils existent."],
            ["Peut-on repartir avec tout\u00a0?", "En Markdown et en CSV, d’un seul geste. Les formules sortent écrites en toutes lettres."],
          ]}
        />

        <EndField
          tone="card"
          title="Commencez par la première phrase"
          lead="Donnez un titre à ce qu’il faut compter. La page 1 vous attend, les sept autres suivront."
          label="Titre du fascicule"
          hint="Le repas de la rue"
          act="Ouvrir la page 1"
          done={(value) => `«\u00a0${value}\u00a0»\u00a0: page 1 ouverte, crayon taillé. Rien n’a été envoyé, c’est une démonstration.`}
        />
      </main>
      <FootColophon name="Fascicule" mark={SIGNATURE} links={LINKS} note="Page de démonstration. Fascicule, ses lecteurs et ses tarifs sont imaginaires. Les calculs du texte sont faits devant vous, et le pliage est vrai&nbsp;: prenez une feuille, numérotez-la ainsi, pliez." />
    </div>
  );
}
