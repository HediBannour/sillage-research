"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#fbf3b4",
  card: "#fffbe0",
  ink: "#16321f",
  soft: "#4f5f3e",
  line: "#d9cf85",
  tint: "#1f6b3a",
  onTint: "#fffbe0",
  display: "'Newsreader Variable', Georgia, serif",
  text: "'Newsreader Variable', Georgia, serif",
  round: 5,
  press: 5,
  weight: 480,
  track: -0.035,
  lead: 1,
  size: 4,
};
const LINKS: readonly Way[] = [["The meeting", "#demo"], ["In three steps", "#fonctions"], ["The signs", "#signes"], ["Pricing", "#tarifs"]];

// --- The writing ------------------------------------------------------------
type Curve = readonly [number, number, number, number, number, number];
const flat = (x: number, y: number): readonly Curve[] => [[x * 0.33, y * 0.38, x * 0.66, y * 0.7, x, y]];
/** One sign per sound. Vowels as loops, consonants as strokes. Each curve starts where the previous one stops. */
const SIGNS: Record<string, readonly Curve[]> = {
  a: [[13, 0, 17, -20, 6, -20], [-6, -20, -5, -1, 13, 0]],
  b: [[-11, 6, -12, 19, -1, 25]],
  d: flat(17, -16),
  e: [[9, 0, 12, -12, 4, -12], [-4, -12, -3, -1, 10, 0]],
  f: [[8, 3, 8, 10, 1, 14]],
  g: [[2, -15, 18, -16, 22, 0]],
  i: [[5, 0, 8, -8, 3, -8], [-2, -8, -2, -1, 7, 0]],
  j: flat(-6, 19),
  k: [[1, -9, 11, -10, 13, 0]],
  l: [[3, 12, 18, 13, 24, 0]],
  m: [[7, -3, 15, -3, 23, 0]],
  n: [[4, -2, 8, -2, 12, 0]],
  o: [[9, 0, 12, 13, 4, 13], [-4, 13, -3, 1, 10, 0]],
  p: [[-7, 4, -7, 11, 0, 14]],
  r: [[2, 6, 10, 7, 13, 0]],
  s: [[4, 1, 5, 5, 1, 8]],
  t: flat(9, -9),
  u: [[13, 0, 17, 20, 6, 20], [-6, 20, -5, 1, 13, 0]],
  v: [[12, 5, 12, 18, 1, 25]],
  x: flat(8, 10),
};
const bare = (word: string) => word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z\d]/g, "");
/** You write what you hear, with a French ear: “eau” becomes o, the s of “mots” goes silent. E keeps an é, so that the end of the word does not take it away; ! keeps the consonant before a silent e. */
const SOUNDS: readonly (readonly [RegExp, string])[] = [[/(.)\1/g, "$1"], [/gu(?=[eiyE])/g, "G"], [/e(?=an)/g, ""], [/e?au/g, "o"], [/oi/g, "ua"], [/ou/g, "u"], [/ai|ei/g, "E"], [/(ez|er|et)$/, "E"], [/en(?![aeiouE])/g, "an"], [/ch(?=[lrn])/g, "k"], [/ch/g, "j"], [/ph/g, "f"], [/c(?=[eiyE])/g, "s"], [/g(?=[eiyE])/g, "j"], [/qu?|c/g, "k"], [/z/g, "s"], [/w/g, "v"], [/y/g, "i"], [/h/g, ""], [/([^aeiou])es?$|(.[iu])es?$/, "$1$2!"], [/([^!])[st]+$/, "$1"], [/(?<=[rnou])d$|(?<=u|ua|ri)x$|(?<=[aoum])p$/, ""]];
const heard = (word: string) =>
  SOUNDS.reduce((sum, [from, to]) => sum.replace(from, to), word.toLowerCase().replace(/[éèêë]/g, "E").replace(/ï/g, "I").replace(/ç/g, "s").normalize("NFD").replace(/[^a-zEI]/g, "")).replace("!", "").toLowerCase();

/** The word in a single stroke of the pen, and the frame that just contains it. */
function pen(word: string) {
  let [x, y] = [0, 0];
  let path = "M0 0";
  const seen: [number, number][] = [[0, 0]];
  const run = ([ax, ay, bx, by, cx, cy]: Curve) => {
    path += `C${x + ax} ${y + ay} ${x + bx} ${y + by} ${x + cx} ${y + cy}`;
    for (const t of [0.25, 0.5, 0.75, 1]) {
      const [p, q, r] = [3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      seen.push([x + p * ax + q * bx + r * cx, y + p * ay + q * by + r * cy]);
    }
    x += cx;
    y += cy;
  };
  for (const sound of heard(word)) {
    const curves = SIGNS[sound] ?? [];
    const drop = curves.at(-1)?.[5] ?? 0;
    // Too low or too high: an upstroke brings the pen back to the line.
    if (y > 15 && drop >= 0) run([5, -1, 7, -6, 9, -14]);
    if (y < -15 && drop <= 0) run([1, 5, 3, 9, 6, 14]);
    curves.forEach((curve, i) => run(i ? ([curve[0] - (curves[0]?.[4] ?? 0), curve[1] - (curves[0]?.[5] ?? 0), curve[2] - (curves[0]?.[4] ?? 0), curve[3] - (curves[0]?.[5] ?? 0), curve[4] - (curves[0]?.[4] ?? 0), curve[5] - (curves[0]?.[5] ?? 0)] as const) : curve));
  }
  const [xs, ys] = [seen.map(([one]) => one), seen.map(([, one]) => one)];
  const [left, top] = [Math.min(...xs) - 2, Math.min(...ys) - 2];
  return { path, left, top, wide: Math.max(8, Math.max(...xs) - left + 3), high: Math.max(8, Math.max(...ys) - top + 3) };
}
/**
 * `unit`: the size of one drawing unit. All the signs in one place share it, as if from the same hand.
 * `wait`: the word is drawn after that many milliseconds. Three offset passes make the thick and thin of a nib.
 */
function Sign({ word, unit, wait, className }: { word: string; unit?: string; wait?: number; className?: string }) {
  const { path, left, top, wide, high } = pen(word);
  const style: CSSProperties | undefined = wait === undefined ? undefined : { strokeDasharray: 1, animation: `steno-trace ${0.35 + word.length * 0.07}s ${wait}ms cubic-bezier(0.4,0,0.3,1) both` };
  return (
    <svg viewBox={`${left} ${top} ${wide} ${high}`} aria-hidden style={unit ? { width: `calc(${wide.toFixed(1)} * ${unit})` } : undefined} className={join("max-w-full overflow-visible fill-none stroke-(--tint) stroke-[1.7] [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      {[0, 0.45, 0.9].map((by) => <path key={by} d={path} pathLength={1} style={style} transform={`translate(${by} ${by})`} className="motion-reduce:animate-none!" />)}
    </svg>
  );
}

// --- The meeting ------------------------------------------------------------
interface Said {
  at: string;
  who: string;
  /** What was said, then what is noted from it. */
  text: string;
  note: string;
}
const TALK: readonly Said[] = [
  { at: "0:40", who: "Odette", text: "Right. The lease is signed, we leave Tanner Street on March 14.", note: "Leaving Tanner Street on March 14. The lease is signed." },
  { at: "3:05", who: "Karim", text: "For the budget, I’m at 8,200 euros, truck included. The breakdown goes out Thursday.", note: "Budget: €8,200, truck included. Karim sends the breakdown Thursday." },
  { at: "6:20", who: "Paul", text: "I counted the cartons. Sixty. I’m short forty, at least.", note: "Forty cartons short. Paul has sixty." },
  { at: "9:12", who: "Odette", text: "The press won’t fit through the door. Either we take it apart, or it’s the crane.", note: "The press does not fit through the door. To settle: take it apart, or rent a crane." },
  { at: "12:48", who: "Karim", text: "The crane, I asked, it’s 900 euros for half a day. Without the driver.", note: "Crane: €900 for half a day, driver extra." },
  { at: "15:30", who: "Paul", text: "And the customers, when do we tell them? I’d put a note on the door on March 1.", note: "Tell the customers on March 1, with a note on the door. Paul’s idea." },
  { at: "18:02", who: "Odette", text: "The keys, I’ll take care of them. The final inspection too, while I’m at it.", note: "Odette handles the keys and the final inspection." },
  { at: "21:15", who: "Karim", text: "Internet takes three weeks. We have to order before Friday.", note: "Order the internet before Friday: three weeks’ wait." },
  { at: "24:40", who: "Paul", text: "And the cake, who’s doing that?", note: "The cake: the question was asked, nobody answered." },
];
const stem = (word: string) => bare(word).replace(/[sx]$/, "").slice(0, 6);
/** A space between two words. The one in “8 200” is not: whoever notes “8200” finds the budget. */
const cut = (text: string) => text.split(/(?<!\d)[\s’']+|[\s’']+(?!\d{3})/);
/** Same beginning, or same sound: “budjet” finds “budget”, the way it is drawn. */
const same = (a: string, b: string) => (stem(a).length > 2 || /^\d+$/.test(a)) && (stem(a) === stem(b) || (heard(a).length > 2 && heard(a) === heard(b)));
/** The sentence that says the most about what was scribbled: a long word counts more than a short one, the start of the note more than the end. */
function source(scribble: string): number {
  const scores = TALK.map(({ text, note }) =>
    cut(scribble).reduce((sum, word) => {
      const at = cut(note).findIndex((one) => same(one, word));
      return sum + word.length * ((at < 0 ? 0 : 4 - at * 0.2) + (cut(text).some((one) => same(one, word)) ? 1 : 0));
    }, 0),
  );
  const best = Math.max(...scores);
  return best > 0 ? scores.indexOf(best) : -1;
}
const marked = (text: string, scribble: string): ReactNode[] =>
  text.split(/((?<!\d)[\s’]+|[\s’]+(?!\d{3}))/).map((word, i) => (cut(scribble).some((one) => same(word, one)) ? <mark key={i} className="bg-transparent text-inherit underline decoration-(--tint) decoration-[3px] underline-offset-4">{word}</mark> : word));

function Meeting() {
  const host = useRef<HTMLDivElement>(null);
  const [scribbles, setScribbles] = useState<readonly string[]>(["budget", "press", "customers"]);
  const [draft, setDraft] = useState("");
  const [lit, setLit] = useState(-1);
  const add = (word: string) => {
    const clean = word.trim();
    if (!clean || scribbles.includes(clean)) return setDraft("");
    setScribbles([...scribbles.slice(-4), clean]);
    setLit(source(clean));
    setDraft("");
  };
  const typed = (word: string, wait: number) => [...word].map((_, i) => [i ? 110 : wait, () => setDraft(word.slice(0, i + 1))] as const);
  useTour(host, [...typed("crane", 1700), [700, () => add("crane")], ...typed("keys", 1900), [700, () => add("keys")], [2200, () => setLit(-1)]], 0.35);
  const used = new Map(scribbles.map((word) => [source(word), word]));

  return (
    <div ref={host} id="demo" data-part="demo" className="mx-auto grid max-w-(--wide) scroll-mt-24 grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-12">
      <div className="relative rounded-(--round) bg-(--card) shadow-[0_2px_0_var(--line),0_34px_50px_-34px_rgb(60_50_0/0.6)]">
        {/* The spiral, then the line down the middle: on the left what you throw away, on the right what you keep. */}
        <span aria-hidden className="absolute inset-x-4 -top-4 h-9 bg-[radial-gradient(circle_at_50%_74%,var(--ink)_3.2px,transparent_3.8px),linear-gradient(90deg,transparent_43%,#8a8f86_43%_50%,#e9ece4_50%_57%,transparent_57%)] bg-[size:26px_100%] [background-position:0_0,0_0]" />
        <span aria-hidden className="absolute inset-y-12 left-[31%] w-1 border-x border-(--tint)/45 max-sm:hidden" />
        <div className="flex items-baseline justify-between gap-4 px-5 pt-10 pb-3 text-[1.0625rem] sm:px-7"><b className="font-semibold">Moving the workshop</b><span className="text-(--soft)">26 minutes, three voices</span></div>
        <ul>
          {scribbles.map((word) => {
            const from = source(word);
            const said = TALK[from];
            return (
              <li key={word} onPointerEnter={() => setLit(from)} onPointerLeave={() => setLit(-1)} className={join("group grid items-center gap-x-10 gap-y-1 border-t border-(--line) px-5 py-3 transition-colors duration-200 sm:grid-cols-[calc(31%-2.6rem)_1fr] sm:px-7", lit === from && from >= 0 && "bg-(--paper)")}>
                <div className="flex items-center gap-3 sm:block">
                  <Sign word={word} unit="1.45px" wait={0} className="shrink-0" />
                  <span className="flex items-center text-[1rem] text-(--soft)">{word}
                    <button type="button" aria-label={`Cross out ${word}`} onClick={() => setScribbles(scribbles.filter((one) => one !== word))} className={join(RING, "-my-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full opacity-60 group-hover:opacity-100 focus-visible:opacity-100")}><Glyph name="cross" /></button>
                  </span>
                </div>
                <p className="text-[1.25rem] leading-snug transition-[opacity,translate] duration-500 motion-reduce:transition-none starting:translate-x-2 starting:opacity-0">
                  {said ? <>{marked(said.note, word)} <span className="text-[1rem] whitespace-nowrap text-(--soft)">{said.who}, at {said.at}</span></> : <span className="text-(--soft)">Nobody mentioned it. Maybe that was your job.</span>}
                </p>
              </li>
            );
          })}
        </ul>
        <form onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!draft.trim()) event.currentTarget.querySelector("input")?.focus(); add(draft); }} className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-2 border-t-2 border-(--ink) px-5 py-4 sm:grid-cols-[calc(31%-2.6rem)_minmax(0,1fr)] sm:px-7">
          <div className="flex min-h-14 items-center">{draft && <Sign word={draft} unit="1.45px" />}</div>
          <div className="flex gap-2">
            <input value={draft} maxLength={18} onChange={(e) => setDraft(e.currentTarget.value)} aria-label="Scribble a word from the meeting" placeholder="Carton, cake…" autoComplete="off" className={join(RING, "h-12 min-w-0 flex-1 rounded-(--press) border-2 border-(--ink) bg-(--card) px-3.5 text-[1.125rem] placeholder:text-(--soft)")} />
            <Act type="submit" className="min-h-12!">Note it</Act>
          </div>
        </form>
        <p aria-live="polite" className="sr-only">{scribbles.length > 0 && `${scribbles.at(-1)}: ${TALK[source(scribbles.at(-1) ?? "")]?.note ?? "nobody mentioned it"}`}</p>
      </div>
      <div>
        <h2 className="text-[1.25rem] font-semibold">What was said</h2>
        <ol className="mt-3 max-h-[33rem] overflow-y-auto border-y border-(--line) [scrollbar-width:thin]" tabIndex={0} aria-label="Meeting transcript">
          {TALK.map(({ at, who, text }, i) => (
            <li key={at} className={join("grid grid-cols-[3rem_1fr] gap-2 border-b border-(--line) px-2 py-2.5 text-[1rem] leading-snug transition-colors duration-200 last:border-b-0", lit === i ? "bg-(--tint) text-(--on-tint)" : used.has(i) ? "text-(--ink)" : "text-(--soft)")}>
              <span className="tabular-nums">{at}</span>
              <span><b className="font-semibold">{who}.</b> {lit === i ? text : marked(text, used.get(i) ?? "")}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const ALPHABET = Object.keys(SIGNS);
/** The table of signs, and a first name written with them. The signs in use light up. */
function Chart() {
  const [name, setName] = useState("Capucine");
  const sounds = new Set(heard(name));
  return (
    <section id="signes" data-part="extra" className="scroll-mt-16 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
          <Title>Your first name fits in a single stroke</Title>
          <Lead>Shorthand writes what you hear, without lifting the pen. A loop for each vowel, a stroke for each consonant, and silent letters stay silent.</Lead>
        </div>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
          <div className="flex min-h-[19rem] flex-col justify-between rounded-(--round) bg-(--paper) bg-[linear-gradient(transparent_calc(100%-1px),var(--line)_0)] bg-[size:100%_3rem] p-6 sm:p-8">
            <div className="grid min-h-52 flex-1 place-items-center"><Sign key={name} word={name || "a"} unit="5px" wait={0} className="max-h-60" /></div>
            <label className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[1.125rem]">
              A first name <input value={name} maxLength={14} onChange={(e) => setName(e.currentTarget.value)} autoComplete="off" className={join(RING, "h-12 min-w-0 flex-1 rounded-(--press) border-2 border-(--ink) bg-(--card) px-3.5 text-[1.25rem]")} />
            </label>
          </div>
          <div>
            <ul aria-label="The twenty signs" className="grid grid-cols-5 border-t border-l border-(--line)">
              {ALPHABET.map((letter) => {
                const on = sounds.has(letter);
                return <li key={letter} className={join("relative grid aspect-square place-items-center border-r ps-2 pb-2 border-b border-(--line) transition-colors duration-200", on && "bg-(--ink) text-(--paper) [--tint:var(--paper)]")}><Sign word={letter} unit="min(1.7px,0.38vw)" /><span className="absolute bottom-0.5 left-2 text-[1rem] max-sm:bottom-0 max-sm:left-1.5">{letter}</span></li>;
              })}
            </ul>
            <p className="mt-4 text-[1rem] leading-relaxed text-(--soft)">This alphabet was drawn for this page. It belongs to no method, no exam asks for it, and it hears names with a French accent.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const FREE = 10;
const bill = (many: number) => Math.min(14, Math.max(0, many - FREE) * 0.5);
/** The time spent, with no flattering rounding: one meeting does not last an hour. */
const spent = (many: number) => (many < 2 ? `${many * 40}\u00a0min` : `${Math.floor((many * 40) / 60)}\u00a0h${many % 3 ? `\u00a0${(many * 40) % 60}\u00a0min` : ""}`);
const euros = (sum: number) => sum.toLocaleString("en-US", { style: "currency", currency: "EUR", minimumFractionDigits: sum % 1 ? 2 : 0 });

export function StenoPage() {
  const sign = <Sign word="sténo" className="h-7 w-auto stroke-[2.4]" />;
  const lines = [["Scribble", "three", "words,"], ["keep", "the", "whole", "meeting"]];
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="steno" precedence="low">{"@keyframes steno-trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}"}</style>
      <NavBar name="Sténo" mark={sign} links={LINKS} act={["Take notes", "#debut"]} />
      <main>
        {/* `--pen`: the size of the headline. `--rule`: the gap between the lines on the paper, worked out so that each line of the headline sits on one of them. */}
        <section data-part="hero" className="overflow-hidden pb-24 [--pen:clamp(3.1rem,9.2vw,8.284rem)] [--rule:calc(var(--pen)*0.845)] md:[--rule:calc(var(--pen)*0.4225)]">
          <div className="bg-[linear-gradient(transparent_calc(100%-1px),var(--line)_0)] bg-[size:100%_var(--rule)] px-5 text-[length:var(--pen)] sm:px-8 lg:px-12">
            {/* Each word of the headline, under its sign: the page can be read twice. */}
            <h1 className="mx-auto max-w-(--wide) pt-[1.085em] pb-[0.605em] leading-[0.95] font-[440] tracking-[-0.055em] md:pt-[0.24em] md:pb-[0.1825em]">
              {lines.map((line, row) => (
                <span key={row} className="block">
                  {line.map((word, i) => (
                    <span key={word}>
                      <span className="relative inline-block pt-[0.74em]">
                        <Sign word={word} unit="0.018em" wait={250 + row * 1500 + i * 420} className="absolute bottom-[0.99em] left-1/2 max-w-none! -translate-x-1/2 stroke-[1.35]" />
                        {word}
                      </span>{" "}
                    </span>
                  ))}
                </span>
              ))}
            </h1>
          </div>
          <div className="px-5 sm:px-8 lg:px-12">
            <div className="mx-auto mt-9 mb-16 flex max-w-(--wide) flex-wrap items-end justify-between gap-x-16 gap-y-7">
              <p className="max-w-[29em] text-[1.3125rem] leading-[1.42]">Sténo listens along with you. You jot down a word when something matters. At the end, each word has become a sentence, and you know who said it.</p>
              <p className="flex flex-wrap items-center gap-x-7 gap-y-3"><Go href="#debut">Take notes</Go><Go kind="bare" href="#signes" className="decoration-(--soft)!">Write my first name</Go></p>
            </div>
            <Meeting />
          </div>
        </section>
        <Steps
          title="A meeting is taken down in three steps"
          items={[
            { title: "Before, nothing", text: "No robot joins the call. Sténo listens from your computer, with everybody’s consent: it reminds you to ask for it.", figure: <span className="flex h-20 items-end"><Sign word="before" unit="1.7px" /></span> },
            { title: "During, three words", text: "One word per idea, typos included. The rest of the time, look at people. They notice.", figure: <span className="flex h-20 items-end"><Sign word="during" unit="1.7px" /></span> },
            { title: "After, it is all there", text: "Your words are now sentences. The ones nobody said are not made up: the line stays empty.", figure: <span className="flex h-20 items-end"><Sign word="after" unit="1.7px" /></span> },
          ]}
        />
        <ProofVoice
          tone="ink"
          voice={{ text: "I had written “screw.” I got back the whole sentence, who had said it and which screw we were talking about.", who: "Hermine Szabó", role: "site manager, Ronsard Workshop" }}
          note="Sample person: neither she, nor the workshop, nor the screw exists."
          side={<Sign word="screw" unit="7px" className="mx-auto max-lg:hidden" />}
        />
        <Chart />
        <PlanMeter
          title="The price of a meeting"
          lead="The first ten each month are on us. After that, fifty cents each, with a cap: beyond it, you are the one to feel sorry for."
          dial={{ label: "Meetings per month", min: 0, max: 60, from: 22, show: (many) => String(many) }}
          price={(many) => euros(bill(many))}
          lines={(many) => [["Free", String(Math.min(many, FREE))], [`Paid, at ${euros(0.5)}`, String(Math.max(0, many - FREE))], ["Cap", bill(many) === 14 ? "reached" : euros(14)], ["Your time in them, at 40 minutes each", spent(many)]]}
          act="Take the ten free ones"
          note="Price per person per month."
        />
        <FaqLines
          tone="card"
          title="Proofread and corrected"
          items={[
            ["Do I need to know shorthand?", "No. You type ordinary words. The signs are there because they are beautiful, and because our grandmothers filled whole notebooks with them."],
            ["Do the others know it is listening?", "Yes, because you tell them. Sténo shows the sentence to read out before you start, and does not listen until it has been said."],
            ["Where does the sound go?", "Nowhere. It is transcribed on your computer, then erased. Only the text is left."],
            ["What if it gets something wrong?", "Each sentence keeps the moment it comes from. Tap the time and you can reread what was said."],
          ]}
        />
        <EndField title="The next one starts in ten minutes" lead="Give it a name, the page will be ready." label="What will you be talking about?" hint="Budget, moving, cake…" act="Prepare the page" done={(name) => `“${name}”: page ready. Nothing was sent, this is a demo.`} />
      </main>
      <FootColumns name="Sténo" mark={sign} links={LINKS} line="Three words are enough, if they are the right ones." note="Demo page. Sténo, the meeting and the people in it are imaginary, and so are the prices. The matching between your words and the transcript is done for real, in your browser. The alphabet is an invention." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** On a phone, the links tuck behind a button that the browser can open by itself. Held sideways, the screen is shorter than the list: the list scrolls. */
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

/* The bars share the sections' margin: the name lines up with the titles, at any width. */

/** The best-known bar: the name, the links, the action. It stays at the top. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Main" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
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

/** You start right here: one field, one answer. Nothing is sent, and the page says so. */
function EndField({ title, lead, label, hint, act, done, tone }: EndBlock & { label: string; hint: string; act: string; done: (value: string) => string }) {
  const [sent, setSent] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const value = field?.value.trim() ?? "";
    setSent(value);
    if (!field || value) return;
    // Spaces are not an answer: the field empties, and the browser says again that it expects one.
    field.value = "";
    field.reportValidity();
  };
  return (
    <Part name="end" id="debut" tone={tone} inner="grid items-end gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <form onSubmit={submit}>
        <label className="block text-[1.125rem] font-semibold">
          {label}
          <input name="start" required placeholder={hint} autoComplete="off" onInvalid={() => setSent("")} className={join(RING, "mt-3 block h-14 w-full rounded-(--press) border-2 border-(--ink) bg-transparent px-4 text-[1.125rem] font-normal placeholder:text-(--soft)")} />
        </label>
        <Act type="submit" className="mt-4 min-h-14! w-full text-[1.125rem]!">{act}</Act>
        <p role="status" className="mt-4 min-h-6 text-(--soft)">{sent && done(sent)}</p>
      </form>
    </Part>
  );
}

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** The name, the links, the note: three columns. */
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

/** A question, and its answer. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** One question per row, the answer beside it: the honesty table. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A sequence of steps, in the order they happen. The number means something: they cannot be swapped. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}
/** A single quote, large. The portrait is a sign, not a face. */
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
