"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { EndQuiet, FootColumns } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofVoice } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffd1e3",
  card: "#ffe6ef",
  ink: "#1a0a12",
  soft: "#6b3f52",
  line: "#f0aac6",
  tint: "#1a0a12",
  onTint: "#ffd1e3",
  display: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  text: "'Familjen Grotesk Variable', 'Familjen Grotesk', sans-serif",
  round: 22,
  press: 22,
  weight: 700,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
  wide: 84,
};

// --- Ce que la lampe a lu ---------------------------------------------------
interface Sheet {
  name: string;
  text: string;
}
const SHELF: readonly Sheet[] = [
  { name: "Réparation", text: "Poignée cassée, baleine tordue, toile percée\u00a0: nous réparons tous nos parapluies, à vie. Comptez dix jours." },
  { name: "Livraison", text: "Nous livrons en France en deux jours, en Belgique et en Suisse en quatre. Le port est offert dès 60\u00a0€." },
  { name: "Retours", text: "Vous avez trente jours pour rendre ou échanger un parapluie, même s’il a vu la pluie. Nous vous remboursons aussitôt." },
  { name: "Paiement", text: "Vous payez par carte, par virement, ou en trois fois sans frais. La facture arrive par courriel." },
  { name: "Horaires", text: "L’atelier est ouvert du mardi au samedi. Nous ouvrons à 10\u00a0h, nous fermons à 18\u00a0h\u00a030. Venez sans rendez-vous." },
];
const WEDDING = "Faites-vous des ombrelles pour un mariage\u00a0?";
const LEARNT: Sheet = { name: "Mariages", text: "Nous faisons des ombrelles de mariage sur commande, de dix à deux cents, en blanc ou en rose. Comptez six semaines." };
const ASKS = ["La poignée de mon parapluie est cassée", "Vous livrez en Suisse\u00a0?", "Puis-je rendre un parapluie déjà mouillé\u00a0?", WEDDING] as const;
/** En dessous, la lampe se tait. */
const ENOUGH = 0.15;

const HOLLOW = new Set("les des une est sont pour dans avec sur que qui quoi vous nous mon mes votre vos nos son ses par pas plus tout tous peut peux puis puisje faites fait faire avez etes etre veux deja quand quel quels quelle quelles cest jai bonjour merci comment".split(" "));
/** Les quatre premières lettres suffisent à rapprocher « livrez » de « livraison ». */
const roots = (text: string) => (text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/y/g, "i").match(/[a-z]{3,}/g) ?? []).filter((word) => !HOLLOW.has(word)).map((word) => word.slice(0, 4));

/** La page qui ressemble le plus à la question : un mot compte d'autant plus qu'il est rare d'une page à l'autre. */
function listen(ask: string, shelf: readonly Sheet[]) {
  const pages = shelf.map(({ name, text }) => roots(`${name} ${name} ${text}`));
  const weigh = (words: readonly string[]) => {
    const sum = new Map<string, number>();
    for (const word of words) sum.set(word, (sum.get(word) ?? 0) + 1 + Math.log((1 + pages.length) / (1 + pages.filter((page) => page.includes(word)).length)));
    return sum;
  };
  const asked = weigh(roots(ask));
  const scores = pages.map((page) => {
    const read = weigh(page);
    const dot = [...asked].reduce((sum, [word, much]) => sum + much * (read.get(word) ?? 0), 0);
    return dot / (Math.hypot(...asked.values()) * Math.hypot(...read.values()) || 1);
  });
  const score = Math.max(0, ...scores);
  return { score, asked, sheet: score >= ENOUGH ? shelf[scores.indexOf(score)] : undefined, near: score > 0 ? shelf[scores.indexOf(score)] : undefined };
}

// --- Une silhouette, debout dans la porte et couchée sur les marches ----------
/** Son contour : l'écart à l'axe, et la hauteur, pour une taille de 1. */
const FIGURE: readonly (readonly [number, number])[] = [
  [-0.085, 0], [-0.1, 0.02], [-0.06, 0.045], [-0.055, 0.16], [-0.06, 0.3], [-0.14, 0.3], [-0.125, 0.42], [-0.1, 0.55], [-0.15, 0.43], [-0.19, 0.44], [-0.195, 0.56], [-0.185, 0.68], [-0.15, 0.79], [-0.07, 0.825], [-0.03, 0.835], [-0.032, 0.86],
  [-0.064, 0.885], [-0.07, 0.935], [-0.045, 0.972], [-0.026, 0.982], [-0.036, 1.01], [0, 1.036], [0.036, 1.01], [0.026, 0.982], [0.045, 0.972], [0.07, 0.935], [0.064, 0.885], [0.032, 0.86], [0.03, 0.835], [0.07, 0.825], [0.15, 0.8],
  [0.2, 0.775], [0.232, 0.86], [0.23, 0.94], [0.215, 0.99], [0.25, 1.03], [0.29, 0.99], [0.272, 0.93], [0.285, 0.8], [0.255, 0.7], [0.17, 0.685], [0.115, 0.65], [0.1, 0.55], [0.125, 0.42], [0.14, 0.3], [0.06, 0.3], [0.055, 0.16], [0.06, 0.045], [0.1, 0.02], [0.085, 0], [0.03, 0], [0.022, 0.1], [0.012, 0.28], [-0.012, 0.28], [-0.022, 0.1], [-0.03, 0],
];
const traced = (put: (x: number, h: number) => readonly [number, number]) => {
  const dots = FIGURE.map(([x, h]) => put(x, h));
  return `${dots.map(([x, y], i) => {
    const [nx, ny] = dots[(i + 1) % dots.length] ?? [x, y];
    const half = `${((x + nx) / 2).toFixed(2)} ${((y + ny) / 2).toFixed(2)}`;
    return i ? `Q${x.toFixed(2)} ${y.toFixed(2)} ${half}` : `M${half}`;
  }).join("")}Z`;
};
const STANDING = traced((x, h) => [x * 100, 104 - h * 100]);
/** Couchée, elle s'élargit en s'éloignant de la porte. */
const LYING = traced((x, h) => [x * 74 * (1 + h * 1.5), h * 50]);
const TREADS = [64, 84, 106, 130, 160] as const;
type Host = "none" | "lamp" | "person";
const SLOW = "duration-900 ease-[cubic-bezier(0.3,0.05,0.15,1)] motion-reduce:transition-none";

/** Le perron : la lumière ne touche que le dessus des marches, l'ombre s'y plie. L'unité vaut un centième de la porte. */
function Stairs({ who, id }: { who: Host; id: string }) {
  const lit = { none: 0, lamp: 0.44, person: 1 }[who];
  return (
    <svg viewBox="-300 0 600 48" aria-hidden className="pointer-events-none absolute top-full left-1/2 w-[calc(var(--door)*6)] max-w-none -translate-x-1/2">
      <defs>
        <clipPath id={`${id}-m`}>{TREADS.map((half, i) => <path key={half} d={`M${3 - half} ${i * 9.6}H${half - 3}L${half} ${i * 9.6 + 4.6}H${-half}z`} />)}</clipPath>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor={who === "person" ? "#ffe08a" : "#fff5f9"} /><stop offset="1" stopColor={who === "person" ? "#ffb85c" : "#ff9ec4"} /></linearGradient>
      </defs>
      {TREADS.map((half, i) => (
        <g key={half}>
          <path d={`M${3 - half} ${i * 9.6}H${half - 3}L${half} ${i * 9.6 + 4.6}H${-half}z`} fill="#452433" />
          <path d={`M${-half} ${i * 9.6 + 4.6}h${half * 2}v5h${-half * 2}z`} fill="#1a0a12" />
        </g>
      ))}
      <g clipPath={`url(#${id}-m)`}>
        <path d="M-50 0H50L112 48H-112z" fill={`url(#${id}-l)`} className={join("transition-[transform,opacity]", SLOW)} style={{ transform: `scaleX(${lit})`, opacity: lit ? 1 : 0 }} />
        <path d={LYING} fill="#1a0a12" className={join("transition-[transform,opacity]", SLOW)} style={{ transform: `scaleY(${who === "person" ? 1 : 0.1})`, opacity: who === "person" ? 1 : 0 }} />
      </g>
    </svg>
  );
}

/** La lampe : un fil, un abat-jour, et trois cercles de lumière. */
const Pendant = ({ on, shade, className }: { on: boolean; shade: string; className?: string }) => (
  <svg viewBox="-60 0 120 150" aria-hidden className={className}>
    {([[54, 0.4], [38, 0.6], [22, 1]] as const).map(([r, much]) => <circle key={r} cy="88" r={r} fill="#ffffff" className={join("transition-opacity", SLOW)} style={{ opacity: on ? much : 0 }} />)}
    <circle cy="85" r="11" fill={on ? "#fff3c4" : "#f9c3d8"} />
    <path d="M-1.5 0h3v44h5c17 2 27 15 27 32v7h-67v-7c0-17 10-30 27-32h5z" fill={shade} />
  </svg>
);

/** La porte : une arche, deux battants, et la lumière de qui se tient derrière. */
function Door({ who, id, children }: { who: Host; id: string; children?: ReactNode }) {
  const turn = { none: 0, lamp: 68, person: 85 }[who];
  const fade = join("absolute inset-0 transition-opacity", SLOW);
  return (
    <div className="relative mx-auto h-(--tall) w-(--door) [perspective:1100px]">
      <span aria-hidden className="absolute -inset-x-3.5 -top-3.5 bottom-0 rounded-t-[999px] bg-[#fff5f9]" />
      <span aria-hidden className="absolute inset-0 overflow-hidden rounded-t-[999px] bg-[radial-gradient(circle_at_50%_18%,#ffeaf2,#ffd6e6_40%,#f294ba)]">
        <span className={fade} style={{ opacity: who === "person" ? 1 : 0, background: "radial-gradient(circle at 50% 26%, #fff9e0, #ffe08a 52%, #ffb04f)" }} />
        <Pendant on={who === "lamp"} shade="#1a0a12" className="absolute top-0 left-1/2 h-[33%] -translate-x-1/2" />
        <svg viewBox="-34 -2 68 106" className={join("absolute bottom-0 left-1/2 h-[79%] -translate-x-1/2 transition-[translate,opacity]", SLOW, who === "person" ? "opacity-100" : "translate-y-[12%] opacity-0")}><path d={STANDING} fill="#1a0a12" /></svg>
      </span>
      {([1, -1] as const).map((side) => (
        <span
          key={side}
          aria-hidden
          style={{ transform: `rotateY(${turn * side}deg)` }}
          className={join("absolute inset-y-0 w-1/2 bg-[#1a0a12] transition-transform", SLOW, side === 1 ? "left-0 origin-left rounded-tl-[calc(var(--door)/2)]" : "right-0 origin-right rounded-tr-[calc(var(--door)/2)]")}
        >
          <span className={join("absolute inset-x-[14%] top-[9%] bottom-[46%] border-2 border-[#5b3445]", side === 1 ? "rounded-tl-[calc(var(--door)*0.36)]" : "rounded-tr-[calc(var(--door)*0.36)]")} />
          <span className="absolute inset-x-[14%] top-[60%] bottom-[6%] border-2 border-[#5b3445]" />
          <span className={join("absolute top-[56%] size-4 rounded-full bg-[#ffd1e3]", side === 1 ? "right-[5%]" : "left-[5%]")} />
        </span>
      ))}
      <Stairs who={who} id={id} />
      <div className="absolute inset-x-2 bottom-4 grid gap-2.5 sm:inset-x-6">{children}</div>
    </div>
  );
}

const BUBBLE = "rounded-[20px] px-4 py-3 text-[1rem] leading-snug transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-y-3 starting:opacity-0";
const Said = ({ mine, className, children }: { mine?: boolean; className?: string; children: ReactNode }) => (
  <div className={join(BUBBLE, mine ? "ms-auto max-w-[88%] rounded-ee-[5px] border-2 border-[#ffd1e3] bg-[#1a0a12] text-[#ffd1e3]" : "me-auto max-w-[94%] rounded-es-[5px] bg-[#ffffff] text-[#1a0a12]", className)}>{children}</div>
);
/** Le texte d'un article, où les mots qui ont fait la ressemblance sont soulignés. */
const Read = ({ text, asked }: { text: string; asked: ReadonlyMap<string, number> }) => (
  <>{text.split(/([\p{L}]+)/u).map((bit, i) => (roots(bit).some((root) => asked.has(root)) ? <mark key={i} className="bg-[#ffe08a] text-inherit">{bit}</mark> : bit))}</>
);

/** Au téléphone, ce qui suit les marches est posé sur le sol noir. */
const GROUND = "max-lg:before:absolute max-lg:before:inset-y-0 max-lg:before:left-1/2 max-lg:before:-z-1 max-lg:before:w-screen max-lg:before:-translate-x-1/2 max-lg:before:bg-[#1a0a12] max-lg:text-(--ink) max-lg:[--card:#2b1620] max-lg:[--ink:#ffd1e3] max-lg:[--line:#5b3445] max-lg:[--paper:#1a0a12] max-lg:[--soft:#dba3b9]";

/** On sonne, la porte s'ouvre. La lampe répond si elle a lu ; sinon, elle va chercher quelqu'un. */
function Stoop() {
  const host = useRef<HTMLDivElement>(null);
  const [shelf, setShelf] = useState<readonly Sheet[]>(SHELF);
  const [away, setAway] = useState<readonly string[]>([]);
  const [visit, setVisit] = useState<{ ask: string; step: number }>({ ask: ASKS[0], step: 1 });
  const { score, asked, sheet, near } = useMemo(() => listen(visit.ask, shelf.filter(({ name }) => !away.includes(name))), [visit.ask, shelf, away]);
  const known = sheet !== undefined;
  const who: Host = visit.step === 0 ? "none" : visit.step === 1 ? "lamp" : "person";
  // 0 : la porte se referme derrière le visiteur précédent. 1 : la lampe. 2 : une personne.
  useEffect(() => {
    if (visit.step === 2 || (visit.step === 1 && known)) return;
    const timer = window.setTimeout(() => setVisit((last) => ({ ...last, step: last.step + 1 })), visit.step ? 2300 : 750);
    return () => window.clearTimeout(timer);
  }, [visit, known]);
  const ring = (ask: string) => setVisit({ ask, step: 0 });
  useTour(host, [[3200, () => ring(WEDDING)]]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ask = String(new FormData(event.currentTarget).get("ask") ?? "").trim();
    if (ask) ring(ask);
  };
  const share = (value: number) => `${Math.round(value * 100)}\u00a0%`;
  return (
    <div ref={host} data-part="demo" id="demo" className="relative mx-auto max-w-(--wide) [--door:min(30rem,100vw-4rem)] [--tall:39rem] lg:[--door:min(30rem,36vw)]">
      <h1 className="relative z-10 text-[clamp(4rem,8.6vw,8rem)] leading-[0.84] font-bold tracking-[-0.06em] lg:absolute lg:inset-x-0 lg:top-0 lg:grid lg:grid-cols-[minmax(0,1fr)_var(--door)_minmax(0,1fr)] lg:gap-x-10">
        <span>On <br className="max-lg:hidden" />sonne,</span> <span className="lg:col-start-3">on <br className="max-lg:hidden" />ouvre</span>
      </h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 lg:grid-cols-[minmax(0,1fr)_var(--door)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="relative z-10 pt-6 lg:pt-[calc(clamp(4rem,8.6vw,8rem)*1.68+2rem)]">
          <p className="max-w-[24em] text-[1.1875rem] leading-snug">Perron répond aux questions de vos clients avec ce que vous avez écrit. S’il ne sait pas, il le dit, et va chercher l’un de vous.</p>
          <Go href="#debut" className="mt-5">Poser une sonnette</Go>
        </div>
        <div className="pt-12 pb-[calc(var(--door)*0.48)] lg:row-span-2 lg:pt-3.5">
          <Door who={who} id="perron-a">
            {/* La zone annoncée reste en place : seul ce qu'elle contient change. */}
            <div aria-live="polite">{who !== "none" && (
              <div key={visit.ask} className="grid gap-2.5">
                <Said mine>{visit.ask}</Said>
                {who === "lamp" && sheet && <Said><Read text={sheet.text} asked={asked} /><small className="mt-2 block text-[0.875rem] text-[#6b3f52]">La lampe, d’après «&nbsp;{sheet.name}&nbsp;». Ressemblance {share(score)}, il en faut {share(ENOUGH)}.</small></Said>}
                {who === "lamp" && !sheet && <Said>Je ne sais pas. {near ? `Le plus proche est «\u00a0${near.name}\u00a0», à ${share(score)}\u00a0: trop peu pour répondre.` : "Rien de ce que j’ai lu n’en parle."} Je vais chercher quelqu’un.</Said>}
                {who === "person" && (
                  <Said>
                    {visit.ask === WEDDING ? "Oui, sur commande, de dix à deux cents, en blanc ou en rose. Il faut compter six semaines. C’est pour quand\u00a0?" : "Bonjour. J’ai votre question sous les yeux, inutile de la répéter. Je vérifie à l’atelier et je reviens ici."}
                    <small className="mt-2 block text-[0.875rem] text-[#6b3f52]">Solène, en personne.</small>
                    {visit.ask === WEDDING && !shelf.includes(LEARNT) && <button type="button" onClick={() => { setShelf([...shelf, LEARNT]); ring(WEDDING); }} className={join(RING, "mt-2 min-h-11 cursor-pointer rounded-(--press) bg-[#ffe08a] px-4 text-[0.9375rem] font-semibold")}>En faire un article, et sonner encore</button>}
                  </Said>
                )}
              </div>
            )}</div>
          </Door>
        </div>
        <div className={join("relative z-10 lg:row-span-2 lg:pt-[calc(clamp(4rem,8.6vw,8rem)*1.68+2.5rem)]", GROUND)}>
          <form onSubmit={submit} className="rounded-(--round) bg-[#1a0a12] p-3 text-[#ffd1e3] max-lg:border max-lg:border-[#5b3445]">
            {ASKS.map((ask) => (
              <button key={ask} type="button" onClick={() => ring(ask)} aria-pressed={visit.ask === ask} className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 rounded-[14px] px-3 py-2 text-start leading-tight hover:bg-[#3a1f2c] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffd1e3]">
                {ask}
                <span aria-hidden className={join("size-5 shrink-0 rounded-full border-2 border-[#ffd1e3] transition-colors duration-300 motion-reduce:transition-none", visit.ask === ask && "bg-[#ffe08a]")} />
              </button>
            ))}
            <span className="mt-2 flex items-center gap-2 border-t border-[#5b3445] pt-3">
              <input name="ask" aria-label="Votre question" placeholder="Ou avec vos mots" autoComplete="off" maxLength={90} className="h-12 min-w-0 flex-1 placeholder-shown:text-ellipsis rounded-[14px] bg-[#3a1f2c] px-3 text-[1rem] placeholder:text-[#dba3b9] focus-visible:outline-2 focus-visible:outline-[#ffd1e3]" />
              <button type="submit" className="min-h-12 cursor-pointer rounded-full bg-[#ffd1e3] px-5 font-bold text-[#1a0a12] transition-[scale] duration-150 motion-reduce:transition-none hover:bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd1e3] active:scale-95">Sonner</button>
            </span>
          </form>
        </div>
        <div className={join("relative z-10 pt-8 max-lg:pb-14", GROUND)}>
          <h2 className="text-[1.0625rem] font-bold">Ce que la lampe a lu</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {shelf.map(({ name }) => {
              const off = away.includes(name);
              return (
                <li key={name}>
                  <button type="button" aria-pressed={!off} onClick={() => { setAway(off ? away.filter((one) => one !== name) : [...away, name]); ring(visit.ask); }} className={join(RING, "min-h-11 cursor-pointer rounded-[8px] border-2 px-3.5 text-[1rem] font-semibold transition-colors duration-300 motion-reduce:transition-none", off ? "border-dashed border-(--soft) text-(--soft) line-through" : "border-(--ink)", !off && visit.step === 1 && sheet?.name === name && "bg-[#ffe08a] text-[#1a0a12]")}>{name}</button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-(--soft)">Retirez un article, elle l’oublie aussitôt.</p>
        </div>
      </div>
    </div>
  );
}

/** Les questions reçues à chaque heure d'un jeudi, dans la maison d'exemple. */
const DAY: readonly number[] = [3, 2, 1, 1, 0, 1, 3, 6, 10, 14, 17, 16, 12, 11, 15, 16, 14, 13, 12, 14, 18, 16, 11, 6];
const TOTAL = DAY.reduce((sum, many) => sum + many, 0);
const hours = (value: number) => {
  const all = Math.round(value * 60);
  return `${Math.floor(all / 60)}\u00a0h${all % 60 ? ` ${all % 60}\u00a0min` : ""}`;
};

/** Vingt-quatre fenêtres : qui veille, et ce qui attend le matin. */
function Night() {
  const [from, setFrom] = useState(9);
  const [long, setLong] = useState(8);
  const [known, setKnown] = useState(65);
  const here = (hour: number) => (hour - from + 24) % 24 < long;
  const lamp = Math.round((TOTAL * known) / 100);
  const left = 1 - known / 100;
  const person = Math.round(DAY.reduce((sum, many, hour) => sum + (here(hour) ? many * left : 0), 0));
  const waits = DAY.map((many, hour) => (here(hour) ? 0 : many * left * (((from - hour + 24) % 24) - 0.5)));
  const wait = TOTAL - lamp - person;
  const mean = waits.reduce((sum, one) => sum + one, 0) / (DAY.reduce((sum, many, hour) => sum + (here(hour) ? 0 : many * left), 0) || 1);
  return (
    <Part name="extra" tone="tint">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
        <Title>La nuit, on laisse une lampe</Title>
        <Lead>Voici {TOTAL} questions, un jeudi, heure par heure. Réglez vos horaires&nbsp;: la lampe règle ce qu’elle a lu, à toute heure&nbsp;; le reste attend quelqu’un.</Lead>
      </div>
      <ul className="mt-12 grid grid-cols-4 gap-x-3 gap-y-6 sm:grid-cols-6 lg:grid-cols-12 lg:gap-x-4">
        {DAY.map((many, hour) => (
          <li key={hour} className="text-center">
            <span className={join("relative block aspect-[3/4.4] overflow-hidden rounded-t-[999px] border-4 border-[#ffd1e3] transition-colors duration-500 motion-reduce:transition-none", here(hour) ? "bg-[#ffd15c]" : "bg-[#5b3445]")}>
              <span aria-hidden className="absolute inset-x-1/2 inset-y-0 w-1 -translate-x-1/2 bg-[#ffd1e3]" />
              <span aria-hidden className="absolute inset-x-0 top-1/2 h-1 bg-[#ffd1e3]" />
              {here(hour)
                ? <svg viewBox="-34 -2 68 70" aria-hidden className="absolute inset-x-0 bottom-0"><path d={STANDING} fill="#1a0a12" transform={hour % 2 ? "scale(-1 1)" : undefined} /></svg>
                : <Pendant on shade="#ffd1e3" className="absolute top-0 left-1/2 w-full -translate-x-1/2" />}
            </span>
            <span className="mt-2 block font-bold tabular-nums">{`${hour}\u00a0h`}</span>
            <span className="block text-[0.9375rem] text-(--soft) tabular-nums">{many}<span className="sr-only"> questions, {here(hour) ? "une personne est là" : "la lampe seule"}</span></span>
          </li>
        ))}
      </ul>
      <div className="mt-10 grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.25fr]">
        <div className="grid content-start gap-2">
          <Dial label="Vous ouvrez à" shown={`${from}\u00a0h`} value={from} min={0} max={23} onChange={setFrom} />
          <Dial label="Et restez" shown={long === 1 ? "une heure" : `${long} heures`} value={long} min={1} max={24} onChange={setLong} />
          <Dial label="Questions qui ont déjà leur article" shown={`${known}\u00a0%`} value={known} min={0} max={100} step={5} onChange={setKnown} />
        </div>
        <dl aria-live="polite" className="grid content-start gap-5 sm:grid-cols-3">
          {([[lamp, "réglées par la lampe, tout de suite"], [person, "réglées par l’un de vous"], [wait, wait > 1 ? `attendent l’ouverture, ${hours(mean)} en moyenne` : wait ? `attend l’ouverture, ${hours(mean)} en moyenne` : long === 24 ? "en attente. Personne ne dort non plus" : "en attente"]] as const).map(([much, what]) => (
            <div key={what} className="flex flex-col border-t-2 border-(--ink) pt-4">
              <dd className="font-(family-name:--display) text-[clamp(3.25rem,6vw,5rem)] leading-none font-bold tracking-[-0.05em] tabular-nums">{much}</dd>
              <dt className="order-last mt-2 leading-snug">{what}</dt>
            </div>
          ))}
        </dl>
      </div>
    </Part>
  );
}

/** Une petite scène de porte, pour les fonctions. */
const Scene = ({ who, id, children }: { who: Host; id: string; children?: ReactNode }) => (
  <div style={{ "--door": "min(19rem, 100vw - 7rem)", "--tall": "25rem" } as CSSProperties} className="relative overflow-hidden rounded-(--round) bg-(--card) px-4 pt-12 pb-32"><Door who={who} id={id}>{children}</Door></div>
);
const euro = (value: number) => `${value.toLocaleString("fr-FR", { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}\u00a0€`;

export function PerronPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-current"><path d="M7 16V9a5 5 0 0110 0v7zM5 17h14v2H5zM2 20h20v2H2z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&_figcaption>:first-child]:shrink-0">
      <NavCorner name="Perron" mark={mark} links={[["La porte", "#demo"], ["Ce qu’elle sait faire", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Poser une sonnette", "#debut"]} />
      <main>
        <section data-part="hero" className="relative isolate overflow-hidden px-5 pt-22 sm:px-8 lg:px-12"><Stoop /></section>
        <Night />
        <ProofVoice
          tone="card"
          voice={{ text: "«\u00a0Elle m’a réveillée deux fois cet hiver. Les deux fois, il y avait un mariage au bout.\u00a0»", who: "Solène Varenne", role: "répare des parapluies depuis trente et un ans" }}
          note="Solène, sa maison et ses parapluies sont inventés pour cette page."
        />
        <Tabs
          title="Une porte bien élevée"
          items={[
            { title: "Elle montre sa page", text: "Chaque réponse porte le nom de l’article dont elle vient. Un clic l’ouvre, à la bonne ligne.", figure: <Scene who="lamp" id="perron-b"><Said mine>C’est ouvert le samedi&nbsp;?</Said><Said>Oui, de 10&nbsp;h à 18&nbsp;h&nbsp;30.<small className="mt-1.5 block text-[0.875rem] underline underline-offset-4">Horaires, ligne 2</small></Said></Scene> },
            { title: "Elle préfère se taire", text: "Sous le seuil que vous fixez, pas de phrase habile. Elle dit qu’elle ne sait pas, et elle appelle.", figure: <Scene who="lamp" id="perron-c"><Said mine>Il va pleuvoir demain&nbsp;?</Said><Said>Aucune idée. Je vends des parapluies, je ne suis pas objective.</Said></Scene> },
            { title: "Personne ne répète", text: "Qui vient à la porte a déjà lu la conversation. Le visiteur reprend où il en était, pas au début.", figure: <Scene who="person" id="perron-d"><Said>Bonsoir. Pour la poignée en bois de votre grand-père, j’ai la même en merisier.</Said></Scene> },
            { title: "Fermée, mais pas sourde", text: "Quand tout le monde dort, un mot se glisse sous la porte. Il vous attend le matin, avec l’adresse où répondre.", figure: <Scene who="none" id="perron-e"><span aria-hidden className="absolute bottom-[-2.25rem] left-1/2 block w-44 -translate-x-1/2 rotate-[-5deg] rounded-[3px] bg-[#ffffff] px-3 py-2 text-[0.9375rem] leading-tight text-[#1a0a12] shadow-[0_6px_0_-2px_#1a0a12]">Je repasserai. Élise, 23&nbsp;h&nbsp;40</span></Scene> },
          ]}
        />
        <PlanMeter
          tone="card"
          title="On paie quand la question est réglée"
          lead="Un siège pour chaque personne qui ouvre la porte, puis quarante centimes par question que la lampe règle seule. Si elle appelle l’un de vous, elle ne compte rien."
          dial={{ label: "Questions réglées par la lampe, par mois", min: 0, max: 1000, step: 10, from: 150, show: (value) => value.toLocaleString("fr-FR") }}
          price={(value) => euro(24 + value * 0.4)}
          lines={(value) => [["Un siège", "24\u00a0€"], [`${value.toLocaleString("fr-FR")} questions à 0,40\u00a0€`, euro(value * 0.4)], ["Questions transmises à une personne", "0\u00a0€"]]}
          act="Poser une sonnette"
          note="Tarifs d’exemple, par mois et hors taxes. Une question est réglée quand la personne le dit, ou qu’elle ne revient pas sous trois jours."
        />
        <FaqTalk
          title="Avant d’entrer"
          items={[
            ["La lampe invente-t-elle parfois\u00a0?", "Elle ne rédige pas, elle cite. Si aucun article ne ressemble assez à la question, elle s’arrête. Le seuil est à vous\u00a0: plus haut, elle appelle plus souvent."],
            ["Le client sait-il à qui il parle\u00a0?", "Toujours. La lampe signe «\u00a0la lampe\u00a0», une personne signe de son prénom. On ne déguise personne."],
            ["Je n’ai aucun article. Je fais quoi\u00a0?", "Vous répondez vous-même pendant une semaine. Chaque réponse peut devenir un article d’un clic, comme celle du mariage, plus haut."],
            ["Et si personne n’est là\u00a0?", "La porte le dit, avec l’heure de retour. Le mot glissé dessous part dans votre courrier, et la suite se fait par écrit."],
            ["Où sont gardées les conversations\u00a0?", "Dans l’Union européenne, un an, puis plus nulle part. Un visiteur peut demander la sienne, ou son effacement, depuis la porte."],
          ]}
        />
        <EndQuiet tone="card" title="Quelqu’un attend peut-être déjà dehors" act={["Poser une sonnette", "#haut"]} />
      </main>
      <FootColumns name="Perron" mark={mark} line="La sonnette des petites maisons. Une lampe, et quelqu’un derrière." links={[["La porte", "#demo"], ["Ce qu’elle sait faire", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Perron, les parapluies Varenne, leurs horaires et leurs tarifs sont imaginaires, et rien de ce que vous tapez ne quitte la page. La ressemblance, elle, est calculée ici même&nbsp;: cosinus de mots pondérés par leur rareté." />
    </div>
  );
}
