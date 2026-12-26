"use client";

import "@fontsource/barlow-semi-condensed/index.css";
import "@fontsource/barlow-semi-condensed/600.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Une bande de grandes cartes que l'on tire. Le bord coupé dit qu'il y en a d'autres. */
function Strip({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} className="overflow-hidden">
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul tabIndex={0} aria-label={title} className={join(RING, "-mx-5 mt-12 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8")}>
        {items.map((item) => (
          <li key={item.title} className="flex w-[min(82vw,24rem)] shrink-0 snap-start flex-col rounded-(--round) border border-(--line) bg-(--card) p-6">
            <div className="mb-6 min-w-0">{item.figure}</div>
            <h3 className="mt-auto text-[1.25rem] font-semibold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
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

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Vrai tant qu'une part de l'élément est à l'écran. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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

/** Des billets de longueurs inégales, posés en colonnes. */
function ProofWall({ title, voices, note, tone }: { title: string; voices: readonly Voice[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title className="max-w-[16em]">{title}</Title>
      <div className="mt-10 gap-5 sm:columns-2 lg:columns-3">
        {voices.map((voice) => (
          <figure key={voice.who} className="mb-5 break-inside-avoid rounded-(--round) border border-(--line) bg-(--card) p-6">
            <blockquote className="text-[1.0625rem] leading-relaxed">{voice.text}</blockquote>
            <figcaption className="mt-5 text-[0.9375rem]"><b className="font-semibold">{voice.who}</b>, <span className="text-(--soft)">{voice.role}</span></figcaption>
          </figure>
        ))}
      </div>
      <Sample>{note}</Sample>
    </Part>
  );
}
