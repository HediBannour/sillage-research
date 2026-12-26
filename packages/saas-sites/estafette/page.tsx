"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { EndBand, FootColumns } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Strip } from "../kit/features";
import { RING, TONES, dressed, join, type Look } from "../kit/look";
import { NavBar, type Way } from "../kit/nav";
import { Crest, Dial, Go, Lead, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useSeen, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#eef1fb",
  card: "#ffffff",
  ink: "#14206b",
  soft: "#4a5490",
  line: "#c5cdef",
  tint: "#cf4409",
  onTint: "#ffffff",
  display: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  text: "'Barlow Semi Condensed', 'Arial Narrow', sans-serif",
  round: 6,
  press: 5,
  weight: 600,
  track: -0.025,
  lead: 0.98,
  size: 4.25,
};
const LINKS: readonly Way[] = [["Trier", "#demo"], ["Dans la sacoche", "#fonctions"], ["Les tournées", "#tournees"], ["Tarifs", "#tarifs"]];

type Slot = "r" | "p" | "c";
interface Letter {
  who: string;
  about: string;
  /** La réponse proposée, puis le moment où la lettre reviendrait. */
  reply: string;
  back: string;
  /** Ce qu'en fait la démonstration. */
  as: Slot;
}
const LETTERS: readonly Letter[] = [
  { who: "Léa Montbrun", about: "On décale à jeudi\u00a0?", reply: "Oui, jeudi.", back: "mercredi, 18\u00a0h", as: "r" },
  { who: "Syndic Les Acacias", about: "Compte rendu, 48 pages jointes", reply: "Bien reçu.", back: "samedi", as: "c" },
  { who: "Noé", about: "C’est quoi le code du portail", reply: "Je t’appelle.", back: "ce midi", as: "r" },
  { who: "Papeterie Barbier", about: "Les agrafes sont en fête", reply: "Non merci.", back: "jamais\u00a0?", as: "c" },
  { who: "Atelier Thorel", about: "Devis à signer avant lundi", reply: "Je le lis.", back: "vendredi, 9\u00a0h", as: "p" },
  { who: "Ines Kerbrat", about: "Deux questions sur la page 3", reply: "Oui, et non.", back: "demain, 9\u00a0h", as: "r" },
  { who: "Cabinet du Dr Vasseur", about: "Rappel\u00a0: mardi, 8\u00a0h\u00a015", reply: "J’y serai.", back: "lundi, 20\u00a0h", as: "p" },
  { who: "Tout l’étage", about: "Re\u00a0: Re\u00a0: Re\u00a0: le gâteau", reply: "Gardez-m’en.", back: "16\u00a0h", as: "c" },
  { who: "Mairie de Sauvagnat", about: "Il manque encore une pièce", reply: "La voici.", back: "demain, 14\u00a0h", as: "r" },
];
const SLOTS: readonly (readonly [Slot, string, string])[] = [["r", "Répondre", "Répondu"], ["p", "Plus tard", "Plus tard"], ["c", "Classer", "Classé"]];
const PAPERS = ["#ffffff", "#f7e8c9", "#ffffff", "#dbe3ff"];
const STAMPS = ["#cf4409", "#14206b", "#2f7d5b", "#8a2f63"];
/** Un écart toujours le même pour une même lettre, entre -1 et 1. */
const wobble = (n: number, salt: number) => Math.sin(n * 12.9898 + salt * 78.233);
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

const instant = () => performance.now();
function Envelope({ letter, n, mark }: { letter: Letter; n: number; mark?: { word: string; at: string } }) {
  return (
    <span style={{ background: PAPERS[n % 4] }} className="@container relative block aspect-[1.56] w-full overflow-hidden rounded-[5px] border-[1.5px] border-[#14206b] text-[#14206b] shadow-[0_18px_30px_-18px_rgb(10_16_60/0.55)]">
      <span className="absolute inset-[6.5cqw] flex flex-col justify-between">
        <span className="max-w-[72%] text-[5.6cqw] leading-tight">{letter.who}</span>
        <span className="max-w-[78%] text-[9.4cqw] leading-[0.98] font-semibold tracking-[-0.015em]">{letter.about}</span>
      </span>
      <svg viewBox="0 0 46 56" aria-hidden className="absolute top-[6cqw] right-[6cqw] w-[15cqw]">
        <rect x="3" y="3" width="40" height="50" fill={STAMPS[n % 4]} stroke={PAPERS[n % 4]} strokeWidth="4.4" strokeDasharray="0 6.43" strokeLinecap="round" />
      </svg>
      <Crest name={letter.who} className="absolute top-[11cqw] right-[8.8cqw] size-[9.4cqw]! text-[#ffffff]" />
      {mark && (
        <svg viewBox="0 0 150 80" aria-hidden className="absolute top-[1cqw] right-[2cqw] w-[56cqw] -rotate-6 fill-none stroke-[#cf4409] stroke-[2.6] transition-[scale,opacity] duration-150 ease-in motion-reduce:transition-none starting:scale-[1.9] starting:opacity-0">
          <path d="M4 22c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 34c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 46c8-7 14-7 22 0s14 7 22 0 14-7 22 0M4 58c8-7 14-7 22 0s14 7 22 0 14-7 22 0" />
          <circle cx="108" cy="40" r="37" />
          <circle cx="108" cy="40" r="31" strokeWidth="1.4" />
          <text x="108" y="38" textAnchor="middle" className="fill-[#cf4409] stroke-none text-[15px] font-semibold">{mark.word}</text>
          <text x="108" y="54" textAnchor="middle" className="fill-[#cf4409] stroke-none text-[14px]">{mark.at}</text>
        </svg>
      )}
    </span>
  );
}

function Sorting() {
  const host = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<readonly { as: Slot; at: number }[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const total = LETTERS.length;
  const at = done.length;
  const over = at === total;
  const last = done.at(-1)?.at ?? 0;
  const spent = over || start === null ? last : Math.max(last, now - start);
  // Le chronomètre part à la première lettre : il ne compte donc que les suivantes.
  const each = at > 1 ? last / (at - 1) : 0;
  const morning = Math.round((each * 60) / 1000);
  const left = Math.floor(60 - morning / 60);

  useEffect(() => {
    if (start === null || over) return;
    const timer = window.setInterval(() => setNow(instant()), 100);
    return () => window.clearInterval(timer);
  }, [start, over]);
  const treat = (as: Slot) => {
    if (over) return;
    const time = instant();
    if (start === null) setStart(time);
    setNow(time);
    setDone([...done, { as, at: time - (start ?? time) }]);
  };
  const undo = () => {
    setDone(done.slice(0, -1));
    if (done.length === 1) setStart(null);
  };
  const again = () => {
    setDone([]);
    setStart(null);
    // Le bouton s'en va avec le panneau : les touches doivent encore trouver la boîte.
    host.current?.focus({ preventScroll: true });
  };
  const leave = useTour(host, [1500, 950, 700, 1050, 640, 900, 760, 820, 600].map((wait, i) => [wait, () => treat(LETTERS[i]?.as ?? "c")] as const), 0.5);
  const type = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "z") undo();
    else if (key === "r" || key === "p" || key === "c") treat(key);
    else return;
    leave();
  };
  // Les touches sont dessinées, on les essaie sans rien choisir d'abord : tant que la boîte est à l'écran, elles vont à elle.
  const seen = useSeen(host, 0.5);
  const latest = useRef(type);
  useEffect(() => {
    latest.current = type;
  });
  useEffect(() => {
    if (!seen) return;
    const press = (event: globalThis.KeyboardEvent) => {
      if (event.target === document.body) latest.current(event);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [seen]);

  const current = LETTERS[at];
  const counts = { r: 0, p: 0, c: 0 };
  const placed = done.map(({ as }) => counts[as]++);
  /** La hauteur d'une lettre dans son casier : la pile se tasse quand elle grandit. */
  const lift = (as: Slot, k: number, step: number, room: number) => k * Math.min(step, room / Math.max(1, counts[as] - 1));
  const bold = "text-[clamp(2.25rem,4vw,3.5rem)] leading-none font-semibold tracking-[-0.03em]";

  return (
    <>
      <div style={TONES.ink} className="flex items-center gap-6 px-5 py-8 max-[22.4375rem]:flex-col max-[22.4375rem]:items-start max-md:order-last sm:px-8 md:bg-transparent! md:pt-7 md:pb-0 lg:ps-12 lg:pe-(--edge)">
        <svg viewBox="0 0 120 132" aria-hidden className="w-28 shrink-0 fill-none stroke-(--ink) stroke-[3] [stroke-linecap:round]">
          <path d="M52 4h16M60 4v12M100 22l7 7" strokeWidth="6" />
          <circle cx="60" cy="74" r="52" />
          {Array.from({ length: 60 }, (_, i) => <path key={i} transform={`rotate(${i * 6} 60 74)`} strokeWidth={i % 5 ? 1.2 : 3} d={`M60 28v${i % 5 ? 4 : 8}`} />)}
          <path d="M60 86V34" strokeWidth="4" className="stroke-(--tint)" transform={`rotate(${(spent / 1000) * 6} 60 74)`} />
          <circle cx="60" cy="74" r="5" className="fill-(--tint) stroke-(--tint)" />
        </svg>
        <div>
          <p className="text-[3rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">{clock(spent)}</p>
          <p className="mt-2 max-w-[24em] text-[1.125rem] leading-snug text-(--soft)">
            {at > 1 ? `À ce rythme, soixante lettres prennent ${clock(morning * 1000)}. ${left > 0 ? `De votre heure, il reste ${left} ${left > 1 ? "minutes" : "minute"}.` : "L’heure y passe, mais tout est trié."}` : "Le chronomètre part à la première lettre. Il est vrai, vos doigts aussi."}
          </p>
        </div>
      </div>
      <div
        ref={host}
        id="demo"
        data-part="demo"
        tabIndex={0}
        role="group"
        aria-label="Boîte de réception. R répond, P remet à plus tard, C classe, Z reprend la dernière."
        onKeyDown={type}
        className={join(RING, "relative col-span-full mt-6 h-[39rem] scroll-mt-16 md:mt-2 overflow-hidden outline-offset-[-6px]! max-md:bg-[linear-gradient(var(--paper)_34%,var(--ink)_34%)] md:h-[27rem]")}
        style={{ containerType: "size" }}
      >
        <p className="absolute top-4 right-5 text-end md:top-auto md:right-auto md:bottom-7 md:left-(--edge) md:text-start"><span className={join("block", bold)}>9&nbsp;h&nbsp;00</span><span className="text-[1.125rem] text-(--soft)">{over ? "plus une lettre" : `${total - at} à trier`}</span></p>
        <div style={{ ...TONES.ink, background: "none" }} className="absolute inset-x-5 bottom-4 h-[9.5rem] md:inset-x-auto md:right-(--edge) md:bottom-7 md:h-[17.5rem] md:w-[26cqw]">
          <p className="flex items-baseline gap-3 max-md:hidden"><span className={bold}>10&nbsp;h&nbsp;00</span><span className="text-[1.125rem] text-(--soft)">{at === 0 ? "rien n’a bougé" : `${at} de moins`}</span></p>
          <div className="grid h-full grid-cols-3 gap-2.5 md:mt-5 md:h-[12.6rem]">
            {SLOTS.map(([slot, , word]) => (
              <div key={slot} className="flex flex-col justify-between rounded-[6px] border-2 border-(--line) bg-[#0c1450] shadow-[inset_0_14px_22px_-10px_rgb(0_0_0/0.65)]">
                <span />
                <span className="flex items-baseline justify-between gap-1 border-t-2 border-(--line) bg-(--paper) px-2.5 py-1.5 text-[1rem] whitespace-nowrap max-[24rem]:px-1.5 max-[24rem]:text-[0.9375rem] md:max-lg:flex-col md:max-lg:items-center md:max-lg:gap-0 md:max-lg:px-0.5 md:max-lg:text-[0.875rem] md:max-lg:leading-snug lg:text-[1.0625rem]">{word}<b className="font-semibold tabular-nums">{counts[slot]}</b></span>
              </div>
            ))}
          </div>
        </div>
        {/* Chaque lettre reste le même élément du début à la fin : du tas, à la main, au casier. */}
        {LETTERS.map((letter, i) => {
          const mark = done[i];
          const slot = SLOTS.findIndex(([key]) => key === mark?.as);
          const k = placed[i] ?? 0;
          const heap = { "--x": `${17 + wobble(i, 1) * 6.5}cqw`, "--y": `${37 + wobble(i, 2) * 12}cqh`, "--mx": `${30 + wobble(i, 1) * 8}cqw`, "--my": `${15 + wobble(i, 2) * 3.5}cqh`, "--r": `${wobble(i, 3) * 15}deg` };
          const hand = { "--x": "50cqw", "--y": "35cqh", "--mx": "50cqw", "--my": "36cqh", "--r": "-2deg", "--s": 1, "--ms": 1 };
          const shelf = { "--x": `calc(${78.2 + slot * 8.9 + wobble(i, 4) * 0.4}cqw - var(--edge))`, "--y": `${72.6 - lift(mark?.as ?? "c", k, 6.2, 18)}cqh`, "--mx": `${19.5 + slot * 30.5}cqw`, "--my": `${86.3 - lift(mark?.as ?? "c", k, 2.6, 9)}cqh`, "--r": `${wobble(i, 5) * 5}deg`, "--s": 0.315, "--ms": 0.33 };
          const place = "absolute top-0 left-0 w-[66cqw] md:w-[min(22rem,25cqw)] [translate:calc(var(--mx)-50%)_calc(var(--my)-50%)] [rotate:var(--r)] [scale:var(--ms)] md:[translate:calc(var(--x)-50%)_calc(var(--y)-50%)] md:[scale:var(--s)]";
          return (
            <div key={letter.who} aria-hidden={i !== at}>
              <span aria-hidden style={{ ...heap, "--s": 0.62, "--ms": 0.44 } as CSSProperties} className={join(place, "aspect-[1.56] rounded-[5px] border-[2.5px] border-dashed border-(--line)")} />
              <div style={{ ...(mark ? shelf : i === at ? hand : { ...heap, "--s": 0.62, "--ms": 0.44 }), zIndex: mark ? 10 + k : i === at ? 40 : 30 - i } as CSSProperties} className={join(place, "transition-[translate,rotate,scale] duration-500 ease-[cubic-bezier(0.3,0.9,0.25,1)] motion-reduce:transition-none", mark && "delay-200")}>
                <Envelope letter={letter} n={i} mark={mark && { word: SLOTS[slot]?.[2] ?? "", at: clock(mark.at) }} />
              </div>
            </div>
          );
        })}
        <div className="absolute inset-x-5 top-[52.5cqh] z-50 md:inset-x-auto md:top-auto md:bottom-6 md:left-1/2 md:-translate-x-1/2">
          {over ? (
            <div className="grid justify-items-center gap-3 rounded-[8px] border-[1.5px] border-(--ink) bg-(--card) p-5 text-center md:min-w-[22rem] md:-translate-y-16">
              <p className="text-[1.75rem] leading-tight font-semibold">Boîte vide en {clock(spent)}</p>
              <button type="button" onClick={again} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) bg-(--tint) px-6 text-[1.0625rem] font-semibold text-(--on-tint)")}>À vous de battre ça</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 rounded-[8px] border-[1.5px] border-(--ink) bg-(--card) p-1.5 md:grid-cols-[repeat(2,8.75rem)] lg:grid-cols-[repeat(2,9.75rem)]">
              {([...SLOTS.map(([key, act]) => [key, act, key === "r" ? `«\u00a0${current?.reply}\u00a0»` : key === "p" ? current?.back : "On n’en parle plus", () => treat(key)] as const), ["z", "Reprendre", at ? "La dernière" : "Rien à reprendre", undo] as const]).map(([key, act, more, run]) => (
                <button key={key} type="button" aria-disabled={key === "z" && at === 0} onClick={run} className={join(RING, "group flex min-h-13 cursor-pointer items-center gap-2.5 rounded-[5px] p-1.5 text-start leading-tight hover:bg-(--paper) aria-disabled:cursor-default aria-disabled:opacity-55")}>
                  <kbd className="grid size-9 shrink-0 place-items-center rounded-[6px] border-[1.5px] border-(--ink) font-[inherit] text-[1.125rem] font-semibold uppercase shadow-[0_3px_0_var(--ink)] transition-[translate,box-shadow] duration-75 motion-reduce:transition-none group-active:translate-y-[3px] group-active:shadow-none">{key}</kbd>
                  <span className="min-w-0"><b className="block text-[1rem] font-semibold">{act}</b><span className="block truncate text-[0.875rem] text-(--soft)">{more}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <p aria-live="polite" className="sr-only">{over ? `Boîte vide en ${clock(spent)}.` : `Lettre de ${current?.who}\u00a0: «\u00a0${current?.about}\u00a0» Il en reste ${total - at}.`}</p>
      </div>
    </>
  );
}

/** Une journée de courrier d'exemple : une volée à neuf heures, une autre après le repas. */
const ARRIVALS = Array.from({ length: 47 }, (_, i) => {
  const [a, b] = [Math.abs(wobble(i + 1, 7)), wobble(i + 1, 9)];
  return i % 5 < 2 ? 9.1 + b * 0.8 : i % 5 === 2 ? 14.3 + b * 0.7 : 8.1 + a * 10.4;
}).sort((a, b) => a - b);
/** Une durée, avec des espaces qui ne se coupent pas en fin de ligne. */
const spell = (hours: number) => {
  const minutes = Math.round(hours * 60);
  return minutes < 60 ? `${minutes}\u00a0min` : `${Math.floor(minutes / 60)}\u00a0h${minutes % 60 ? `\u00a0${String(minutes % 60).padStart(2, "0")}` : ""}`;
};
/** Une heure de la journée : en anglais, elle ne se dit pas comme une durée. */
const oclock = (hours: number) => {
  const [h, m] = [Math.floor(Math.round(hours * 60) / 60), Math.round(hours * 60) % 60];
  return `${h}\u00a0h${m ? `\u00a0${String(m).padStart(2, "0")}` : ""}`;
};

interface Drop {
  hour: number;
  at: number;
  rank: number;
}

/** La journée de profil. Sur un téléphone, les mêmes lettres à une autre échelle. */
function Day({ drops, many, tight }: { drops: readonly Drop[]; many: number; tight?: boolean }) {
  const [width, base, size, edge] = tight ? [390, 164, 0.62, 16] : [1100, 240, 1, 30];
  const across = (hour: number) => edge + ((hour - 8) / 11) * (width - 2 * edge);
  const row = many > 4 ? 3 : 5;
  return (
    <svg viewBox={`0 0 ${width} ${base + (tight ? 28 : 42)}`} role="img" aria-label={`Une journée de 47 lettres, remises en ${many} ${many > 1 ? "tournées" : "tournée"}.`} className={join("mt-10 w-full overflow-visible", tight ? "text-[14px] sm:hidden" : "text-[17px] max-sm:hidden")}>
      <path d={`M${across(8)} ${base}H${across(19)}`} className="stroke-(--ink) stroke-2" />
      {drops.map(({ hour }, i) => <path key={i} d={`M${across(hour)} ${base}v${9 * size}`} className="stroke-(--ink) stroke-[1.5]" />)}
      {[8, 10, 12, 14, 16, 18].map((hour) => <text key={hour} x={across(hour)} y={base + (tight ? 25 : 36)} textAnchor="middle" className="fill-(--soft)">{oclock(hour)}</text>)}
      {Array.from({ length: many }, (_, i) => {
        const at = 8 + (11 / many) * (i + 1);
        return (
          <g key={`${many}-${i}`}>
            <path d={`M${across(at)} ${base}V${tight ? 24 : 30}`} className="stroke-(--tint) stroke-2 [stroke-dasharray:2_7] [stroke-linecap:round]" />
            <text x={across(at)} y={tight ? 13 : 17} textAnchor="middle" className="fill-(--ink) font-semibold">{oclock(at)}</text>
          </g>
        );
      })}
      {drops.map(({ at, rank }, i) => (
        <g key={i} style={{ translate: `${across(at) - (7 + (row - (rank % row)) * 26) * size}px ${base - (22 + Math.floor(rank / row) * 20) * size}px`, transitionDelay: `${i * 9}ms` }} className="transition-[translate] duration-500 ease-[cubic-bezier(0.3,0.9,0.25,1)] motion-reduce:transition-none">
          <path transform={`scale(${size})`} d="M1.5 0h20a1.5 1.5 0 011.5 1.5v13a1.5 1.5 0 01-1.5 1.5h-20a1.5 1.5 0 01-1.5-1.5v-13a1.5 1.5 0 011.5-1.5zM1 1.5l10.5 8 10.5-8" className="fill-(--card) stroke-(--ink) stroke-[1.4]" />
        </g>
      ))}
    </svg>
  );
}

/** Le courrier arrive quand il veut, il est remis à heures fixes. L'attente moyenne se calcule lettre par lettre. */
function Rounds() {
  const [many, setMany] = useState(2);
  const gap = 11 / many;
  const seen = Array.from({ length: many }, () => 0);
  const drops: Drop[] = ARRIVALS.map((hour) => {
    const round = Math.min(many - 1, Math.ceil((hour - 8) / gap) - 1);
    const rank = seen[round] ?? 0;
    seen[round] = rank + 1;
    return { hour, at: 8 + gap * (round + 1), rank };
  });
  const wait = drops.reduce((sum, { hour, at }) => sum + at - hour, 0) / drops.length;
  return (
    <section id="tournees" data-part="extra" className="scroll-mt-16 px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
          <Title>Le facteur ne sonne pas à chaque lettre</Title>
          <Lead>Estafette garde ce qui arrive et passe aux heures que vous choisissez. Entre deux tournées, rien ne clignote.</Lead>
        </div>
        <Day drops={drops} many={many} />
        <Day drops={drops} many={many} tight />
        <div className="mt-6 grid items-center gap-x-14 gap-y-4 border-t-2 border-(--ink) pt-6 lg:grid-cols-[1fr_1.25fr]">
          <Dial label="Tournées par jour" shown={String(many)} value={many} min={1} max={6} onChange={setMany} />
          <p aria-live="polite" className="text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight font-semibold tracking-[-0.015em]">{many === 1 ? "Une tournée" : `${many} tournées`} au lieu de 47 sonneries. {spell(gap)} de calme d’affilée, et une lettre attend {spell(wait)} en moyenne.</p>
        </div>
      </div>
    </section>
  );
}

const Sketched = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 280 150" aria-hidden className="w-full fill-none stroke-(--ink) stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]">{children}</svg>;
const FEATURES = [
  { title: "Elle répond comme vous", text: "Estafette a lu vos vieilles lettres, sur votre ordinateur. Elle sait que vous n’écrivez jamais «\u00a0cordialement\u00a0».", figure: <Sketched><path d="M30 26h150v92H72l-22 20v-20H30z" fill="var(--paper)" /><path d="M50 52h96M50 72h110M50 92h52" /><path d="M250 30l-62 74-10 22 22-11 62-74zM238 44l12 11" fill="var(--card)" /><path d="M112 92h54" className="stroke-(--tint) stroke-[4]" /></Sketched> },
  { title: "Une lettre partie se rattrape", text: "Pendant trente secondes, elle est encore au bout d’une ficelle. Tirez.", figure: <Sketched><path d="M156 38l100-14 12 66-102 18z" fill="var(--card)" /><path d="M158 40l60 26 38-40" /><path d="M160 74C110 60 120 118 80 104S50 60 20 96" className="stroke-(--tint)" /><path d="M20 96c-9 12 4 21 11 11" className="stroke-(--tint)" /><path d="M118 36h20M108 56h26M130 132h34" className="stroke-(--line)" /></Sketched> },
  { title: "Elle relance à votre place", text: "Pas de nouvelles depuis mardi\u00a0? La lettre remonte sur le tas, avec un mot poli déjà écrit.", figure: <Sketched><path d="M40 60h110v72H40z" fill="var(--card)" /><path d="M40 60l55 42 55-42" /><path d="M176 96a44 44 0 1112 22" /><path d="M210 66v28l18 12" className="stroke-(--tint)" /><path d="M176 74v24h22" /></Sketched> },
  { title: "Un non, une bonne fois", text: "Vous quittez une liste d’envoi, elle ne revient pas sous un autre nom.", figure: <Sketched><path d="M54 24h88l-12 22 14 20-16 22 10 20-12 22H54z" fill="var(--card)" /><path d="M166 24h62v106h-78l12-22-10-20 16-22-14-20z" fill="var(--paper)" /><path d="M74 56h34M74 76h40M190 56h20M186 76h24" /><path d="M146 8v10M158 6v8M134 140v6" className="stroke-(--tint)" /></Sketched> },
  { title: "Écrite le soir, partie le matin", text: "On peut répondre à minuit sans que cela se sache.", figure: <Sketched><path d="M20 126h240" /><path d="M84 126a38 38 0 0176 0z" fill="var(--tint)" className="stroke-(--tint)" /><path d="M122 62v10M72 82l8 8M172 82l-8 8M52 118h10M182 118h10" className="stroke-(--tint)" /><path d="M250 38a26 26 0 11-28-32 21 21 0 0028 32z" fill="var(--paper)" /></Sketched> },
] as const;

export function EstafettePage() {
  // Le postillon : un cavalier réduit à trois traits et une sacoche.
  const sign = (
    <svg viewBox="0 0 32 32" aria-hidden className="size-8">
      <path d="M3 8.5h26v17H3z" className="fill-(--ink)" />
      <path d="M3 9l13 10L29 9" className="fill-none stroke-(--paper) stroke-[2.4]" />
      <path d="M1 29h14M5 5h16" className="stroke-(--tint) stroke-[2.4] [stroke-linecap:round]" />
    </svg>
  );
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estafette" mark={sign} links={LINKS} act={["Ouvrir ma boîte", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-hidden md:bg-[linear-gradient(90deg,var(--paper)_50%,var(--ink)_50%)]">
          {/* `--edge` : le bord de la colonne du site, compté depuis celui de l’écran. */}
          <div className="@container mx-auto max-w-[100rem] [--edge:max(2.6cqw,calc((100cqw-76rem)/2))]">
            <div className="grid md:grid-cols-2">
              <h1 className="col-span-full grid px-5 pt-10 text-[clamp(3.5rem,8.6vw,8.25rem)] leading-[0.86] font-semibold tracking-[-0.045em] sm:px-8 md:grid-cols-2 md:px-0 md:pt-9">
                <span className="md:ps-(--edge)">La même <br className="max-md:hidden" />boîte,</span> <span className="md:ps-8 md:text-(--paper) lg:ps-12">une heure <br className="max-md:hidden" />plus tard</span>
              </h1>
              <div className="px-5 pt-7 sm:px-8 md:ps-(--edge)">
                <p className="max-w-[27em] text-[1.25rem] leading-snug">Estafette est un courrier qui se trie au clavier. Une lettre, une touche, la suivante est déjà là. Le reste de l’heure est à vous.</p>
                <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir ma boîte</Go><Go kind="bare" href="#tournees" className="decoration-(--soft)!">Choisir ses tournées</Go></p>
              </div>
              <Sorting />
            </div>
          </div>
        </section>
        <Strip tone="card" title="Dans la sacoche" items={FEATURES} />
        <Rounds />
        {/* Sur l’orange, le texte second du kit manque de contraste : il prend la couleur du texte. */}
        <div className="contents [&_li[style]>p]:text-(--ink)">
        <PlanCards
          tone="card"
          title="Affranchissement"
          best={1}
          plans={[
            { name: "Carte postale", price: "0\u00a0€", per: "pour toujours", text: "Une boîte, le tri au clavier, les trois casiers.", points: ["Une adresse", "Une tournée par jour", "Trente secondes de ficelle"], act: "Commencer" },
            { name: "Lettre", price: "9\u00a0€", per: "par mois", text: "Toutes vos adresses dans la même sacoche, et les réponses qui vous ressemblent.", points: ["Adresses sans limite", "Autant de tournées que voulu", "Réponses et relances écrites", "Téléphone et ordinateur"], act: "Ouvrir ma boîte" },
            { name: "Bureau de poste", price: "14\u00a0€", per: "par personne et par mois", text: "Une boîte commune, où deux personnes ne répondent plus à la même lettre.", points: ["Tout ce qu’il y a dans Lettre", "Boîtes partagées", "Qui a répondu quoi, et quand"], act: "Venir à plusieurs" },
          ]}
        />
        </div>
        <ProofWall
          title="Reçu ce matin, déjà classé"
          voices={[
            { text: "Mon premier café refroidissait. Maintenant c’est la boîte qui est vide et le café qui est chaud.", who: "Basile Orsoni", role: "chef de gare" },
            { text: "Trois touches. J’ai mis plus de temps à choisir la photo de profil.", who: "Mei Castaing", role: "architecte d’intérieur" },
            { text: "Je répondais à tout, tout de suite. J’étais très appréciée et je ne faisais rien d’autre. Deux tournées par jour, et personne ne s’est plaint, sauf moi, la première semaine.", who: "Clothilde Renard", role: "directrice d’école" },
            { text: "J’ai rattrapé une lettre à la vingt-neuvième seconde. Je n’en dirai pas plus.", who: "Aymeric Faure", role: "notaire de campagne" },
            { text: "Je la trie dans l’ascenseur. Il n’a que six étages.", who: "Rokia Dembélé", role: "cheffe de chantier" },
          ]}
          note="Correspondants d’exemple. Aucun n’existe, leurs lettres non plus."
        />
        <FaqSplit
          tone="card"
          title="Poste restante"
          items={[
            ["Faut-il changer d’adresse\u00a0?", "Non. Estafette se branche sur celle que vous avez. Si vous partez, vos lettres sont restées chez votre hébergeur."],
            ["Et si je déteste le clavier\u00a0?", "Tout se fait aussi au doigt et à la souris. Le chronomètre, lui, ne ment pas."],
            ["Qui lit mes lettres\u00a0?", "Vous. Les réponses proposées se préparent sur votre appareil, et rien n’est envoyé sans votre touche."],
            ["D’où vient le nom\u00a0?", "De l’italien staffetta, le petit étrier. L’estafette portait à cheval une dépêche d’un relais à l’autre, sans la lire, et sans poser de question."],
          ]}
        />
        <EndBand tone="ink" title="Il est 9&nbsp;h&nbsp;01, et le café est encore chaud" lead="La première boîte est offerte. La première heure aussi, si on y pense." act={["Ouvrir ma boîte", "#demo"]} />
      </main>
      <FootColumns name="Estafette" mark={sign} links={LINKS} line="Une lettre, une touche, la suivante." note="Page de démonstration. Estafette, ses clients et ses tarifs sont imaginaires, le courrier affiché aussi. Le chronomètre, le rythme et l’attente moyenne sont mesurés et calculés ici même. L’origine du nom est vraie." />
    </div>
  );
}
