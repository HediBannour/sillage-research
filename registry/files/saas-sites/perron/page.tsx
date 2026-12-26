"use client";

import "@fontsource-variable/familjen-grotesk/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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
