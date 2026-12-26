"use client";

import "@fontsource-variable/newsreader/index.css";
import { type ComponentProps, type CSSProperties, type FormEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

// --- What the sentence works out --------------------------------------------
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty"];
/** A number in words, up to 99. Beyond that, digits: nobody writes “two hundred and forty-one tarts”. */
function words(n: number): string {
  if (n > 99) return String(n);
  if (n <= 16) return ONES[n] ?? "";
  if (n < 20) return `${words(n - 10).replace(/t$/, "")}teen`;
  if (n === 71) return "seventy-one";
  if (n >= 80) return n === 80 ? "eighty" : `${n < 90 ? "eighty" : "ninety"}${n % 10 ? `-${words(n % 10)}` : ""}`;
  if (n >= 70) return `seventy${n % 10 ? `-${words(n % 10)}` : ""}`;
  const rest = n % 10;
  return `${TENS[Math.floor(n / 10)] ?? ""}${rest === 0 ? "" : rest === 1 ? "-one" : `-${words(rest)}`}`;
}
/** French numbers agree with a feminine noun; English ones pass through unchanged. */
const she = (n: number) => words(n).replace(/un$/, "one");
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const figure = (n: number, digits = 2) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
const euros = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });

type Asked = "guests" | "slices" | "cut" | "price" | "room";
type Found = "tarts" | "gap" | "cost" | "rain";
/** The result each number knocks over first: that's the one the pencil circles. */
const HITS: Record<Asked, Found> = { guests: "tarts", slices: "tarts", cut: "tarts", price: "cost", room: "rain" };
interface Baker {
  who: string;
  what: string;
  many: number;
}
const BAKERS: readonly Baker[] = [
  { who: "Odile", what: "leeks", many: 3 },
  { who: "Samir", what: "apples", many: 4 },
  { who: "The Vasseurs", what: "tomatoes", many: 2 },
];

/** A number in the sentence: drag it with a finger or the mouse, type it, or nudge it with the arrow keys. */
function Loose({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  const grip = useRef<{ x: number; from: number } | null>(null);
  /** A deleted number stays empty while another one is being typed. */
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

/** The pencil's loop: a slightly botched ellipse that overshoots its start, the way a hand does. */
function turn(x: number, y: number, w: number, h: number): (readonly [number, number])[] {
  return Array.from({ length: 31 }, (_, i) => {
    const a = -2.5 + (i / 30) * 7.1;
    const loose = 1 + i * 0.005 + Math.sin(i * 0.9) * 0.018;
    return [x + w / 2 + Math.cos(a) * (w / 2 + 13) * loose, y + h / 2 + Math.sin(a) * (h / 2 + 5) * loose] as const;
  });
}

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

const BUTTON = join(RING, "grid size-11 cursor-pointer place-items-center rounded-[4px] text-[1.375rem] leading-none text-(--tint) hover:bg-[color-mix(in_oklab,var(--tint)_12%,transparent)]");

/** The center spread, staples showing. On the right, real text whose results work themselves out again. */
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
    setBakers(paul ? bakers.slice(0, 3) : [...bakers, { who: "Paul", what: "lemon", many: Math.max(1, gap) }]);
    point("gap");
  };
  const why: Record<Found, string> = {
    tarts: `${guests} × ${slices} ÷ ${cut} = ${figure((guests * slices) / cut)}${left ? ". Rounded up." : ". On the nose."}`,
    gap: `${tarts} − (${bakers.map(({ many }) => many).join(" + ")}) = ${gap < 0 ? "−" : ""}${Math.abs(gap)}.`,
    cost: `${tarts} × ${price} = ${tarts * price}, shared by ${guests}.`,
    rain: guests > room ? `${guests} − ${room} = ${guests - room}.` : `${guests} is no more than ${room}.`,
  };

  useTour(page, [
    ...Array.from({ length: 12 }, (_, i): Beat => [i ? 70 : 1800, () => ask("guests", 43 + i)]),
    [2900, call],
    ...Array.from({ length: 3 }, (_, i): Beat => [i ? 160 : 2900, () => ask("price", 8 + i)]),
  ]);

  // The pencil waits for the number to settle, goes to the result, circles it, then puts itself away.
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

  /** A result you touch to see how it was worked out. It keeps its punctuation with it: a comma never wraps to the next line alone. */
  const sum = (of: Found, text: ReactNode, after: string) => (
    <button type="button" data-sum={of} aria-pressed={aim.of === of} aria-describedby="fascicule-calcul" onClick={() => point(of)} className={join(RING, "relative inline-block cursor-pointer rounded-[4px] text-start font-semibold after:absolute after:-inset-x-1 after:-inset-y-2")}>{text}<span className="font-normal">{after}</span></button>
  );
  const loose = (key: Asked, label: string, max: number) => <Loose label={label} value={asked[key]} max={max} onChange={(value) => ask(key, value)} />;

  return (
    <div className="relative mx-auto grid max-w-(--wide) bg-(--card) shadow-[2px_1px_0_#c3ced6,4px_2px_0_#f4f7f9,5px_3px_0_#c3ced6,7px_4px_0_#f4f7f9,8px_5px_0_#b4c1cb,0_50px_60px_-36px_rgb(27_39_51/0.55)] lg:grid-cols-[1fr_1.12fr]">
      <div className="flex flex-col px-6 pt-12 pb-8 sm:px-12 lg:min-h-[45rem] lg:px-14 lg:pt-16">
        <h1 className="font-(family-name:--display) text-[clamp(3.25rem,7vw,6.25rem)] leading-none font-(--title-weight) tracking-[-0.045em]">Change a number, the sentence follows</h1>
        <p className="mt-8 max-w-[24em] text-[1.25rem] leading-normal">Fascicule is a document where the table, the button and the formula live in the text. Drag the number of guests, on page 5.</p>
        <p className="mt-8 flex flex-wrap gap-x-6 gap-y-3"><Go href="#debut" className="min-h-12! text-[1.0625rem]!">Open a booklet</Go><Go kind="bare" href="#pliage" className="text-[1.0625rem]!">See how it folds</Go></p>
        <p aria-hidden className="mt-auto pt-10 text-(--soft)">4</p>
      </div>

      <div ref={page} id="demo" data-part="demo" className="relative min-w-0 scroll-mt-6 border-(--line) px-4 pt-10 pb-8 min-[22.5rem]:px-6 max-lg:border-t-2 max-lg:border-dashed sm:px-12 lg:pt-14 lg:ps-14 xl:pe-46">
        <div className="text-[1.1875rem] leading-[2.05] sm:text-[1.25rem]">
          <h2 className="text-[1.625rem] leading-tight font-semibold">The block party</h2>
          <p className="mt-3">
            On Saturday, there will be {loose("guests", "Guests", 96)} of us at the table. At {loose("slices", "Slices per person", 5)} {slices > 1 ? "slices" : "slice"} each and {loose("cut", "Slices in a tart", 16)} to a tart, we need{" "} {sum("tarts", tarts === 1 ? "just one" : she(tarts), ".")} {left === 0 ? "Not a crumb too many." : `That leaves ${she(left)} slice${left > 1 ? "s" : ""}, for whoever clears the table.`}
          </p>
          <table className="my-3 w-full border-collapse leading-tight">
            <caption className="sr-only">Who’s bringing what</caption>
            <tbody>
              {bakers.map(({ who, what, many }, i) => (
                <tr key={who} className="border-y border-(--line) transition-colors duration-700 starting:bg-[color-mix(in_oklab,var(--tint)_22%,transparent)]">
                  <th scope="row" className="py-0.5 pe-1.5 text-start font-semibold sm:pe-3">{who}</th>
                  <td className="py-0.5 pe-1.5 sm:pe-3">{what}</td>
                  <td className="py-0.5">
                    <span className="flex items-center justify-end">
                      {([-1, 1] as const).map((step) => (
                        <button key={step} type="button" aria-label={`${step < 0 ? "One tart fewer" : "One more tart"} for ${who}`} onClick={() => { setBakers(bakers.map((one, k) => (k === i ? { ...one, many: Math.max(0, many + step) } : one))); point("gap"); }} className={join(BUTTON, step > 0 && "order-2")}>{step < 0 ? "−" : "+"}</button>
                      ))}
                      <span className="order-1 w-7 text-center font-semibold tabular-nums">{many}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            {upper(she(promised))} {promised > 1 ? "are promised" : "is promised"}, {sum("gap", gap > 0 ? `we’re ${she(gap)} short` : gap === 0 ? "that’s the right count" : `that’s ${she(-gap)} too many`, ".")}{" "}
            <button type="button" onClick={call} className={join(RING, "relative inline-flex h-9 cursor-pointer items-center rounded-(--press) bg-(--ink) px-3.5 align-middle text-[1rem] leading-none font-semibold text-(--card) transition-[scale] duration-150 after:absolute after:-inset-1 active:scale-[0.97]")}>{paul ? "Let Paul off" : "Ask Paul"}</button>
          </p>
          <p className="mt-2">
            At €{loose("price", "Price of a tart", 60)} apiece, the kitty pays out {sum("cost", euros(tarts * price), ",")} or {euros(Math.round((tarts * price * 100) / guests) / 100)} each. The hall has {loose("room", "Seats in the hall", 99)} seats: if it rains,{" "} {sum("rain", guests > room ? `${words(guests - room)} ${guests - room > 1 ? "end up" : "ends up"} under the awning` : "everyone fits", ".")}
          </p>
        </div>
        <p id="fascicule-calcul" aria-live="polite" className="mt-5 border-s-2 border-(--tint) ps-3 text-[1.1875rem] leading-snug text-(--tint) italic transition-[top] duration-500 ease-[cubic-bezier(0.3,0.9,0.3,1)] motion-reduce:transition-none xl:absolute xl:end-6 xl:top-(--note) xl:mt-0 xl:w-36">{why[aim.of]}</p>
        <p aria-hidden className="mt-8 text-end text-(--soft)">5</p>

        <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible"><path ref={mark} className="fill-none stroke-(--tint) stroke-[2.5] [stroke-linecap:round] [stroke-linejoin:round]" /></svg>
        {/* The red pencil, lead to the left: its origin is its tip. At rest, it lies where it hides no word. */}
        <svg ref={pencil} viewBox="0 0 330 20" aria-hidden className="pointer-events-none absolute start-0 top-0 z-20 h-5 w-[20.625rem] origin-[0_50%] drop-shadow-[0_9px_5px_rgb(27_39_51/0.35)] [transform:translate(1rem,0.75rem)_rotate(-1.5deg)] lg:[transform:translate(-25rem,39rem)_rotate(-9deg)] lg:max-xl:[transform:translate(-25rem,43rem)_rotate(-9deg)]">
          <path d="M0 10L9 6.5v7z" fill="#bf2a2a" /><path d="M9 6.5L34 0q4 4 0 7 4 3 0 6 4 4 0 7L9 13.5z" fill="#ecd2a8" />
          <path d="M34 0h262v7H34q4-3 0-7z" fill="#d94a42" /><path d="M34 7h262v6H34q4-3 0-6z" fill="#bf2a2a" /><path d="M34 13h262v7H34q4-4 0-7z" fill="#8d1a1c" /><path d="M296 0h18v20h-18z" fill="#c9ced3" /><path d="M301 0h2v20h-2zM307 0h2v20h-2z" fill="#8f979e" /><path d="M314 0h10a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-10z" fill="#e7a29a" />
        </svg>
      </div>

      {/* The fold: a shadow on one side, a highlight on the other and two staples. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 start-[47.17%] w-40 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(27_39_51/0.06)_30%,rgb(27_39_51/0.24)_49.5%,rgb(255_255_255/0.9)_50.5%,rgb(255_255_255/0.4)_62%,transparent)] max-lg:hidden">
        {["top-[22%]", "bottom-[22%]"].map((place) => <span key={place} className={join("absolute start-1/2 h-11 w-[5px] -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#7c8790,#f2f5f7_45%,#8c979f)] shadow-[2px_2px_2px_rgb(27_39_51/0.45)]", place)} />)}
      </div>
    </div>
  );
}

// --- The sheet that folds ---------------------------------------------------
/** A printed page. `down`: upside down, as on the flat sheet. */
const Leaf = ({ n, back, down }: { n: number; back?: boolean; down?: boolean }) => (
  <span style={{ transform: back ? "rotateY(180deg)" : undefined }} className="absolute inset-0 bg-(--ink) text-(--paper) shadow-[inset_0_0_0_1px_rgb(27_39_51/0.2)] backface-hidden">
    <span className={join("absolute inset-0 flex flex-col p-[9%]", down && "rotate-180")}>
      <span className="font-(family-name:--display) text-[5.5rem] leading-[0.8] tracking-[-0.06em] tabular-nums">{n}</span>
      <span className="mt-[12%] h-2 w-3/5 bg-current" />
      <span className={join("mt-[8%] flex-1 bg-[repeating-linear-gradient(180deg,currentcolor_0_2px,transparent_2px_11px)] opacity-35", n % 3 === 1 && "w-3/5")} />
    </span>
  </span>
);
/** A sheet seen from the inside. The top comes down over the bottom, then the left goes over the right: page 1 ends up on top. */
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
        <Title>Eight pages, one sheet, two folds</Title>
        <Lead className="mt-5">A Fascicule document prints as a real booklet. Laid flat, the order looks shuffled like a deck of cards; yet two pages side by side always add up to nine.</Lead>
        <Dial className="mt-10" label="Fold" shown={fold < 50 ? "First fold" : fold < 96 ? "Second fold" : "Ready to staple"} value={fold} min={0} max={100} onChange={setFold} />
        <p aria-live="polite" className="mt-3 min-h-14 text-[1.125rem] leading-snug">
          {fold < 6 ? "The 3 and the 6 are upside down. That’s on purpose." : fold < 46 ? "The top of the sheet comes down over the bottom." : fold < 56 ? "There are 4 and 5, side by side and right side up." : fold < 96 ? "The left goes over the right." : "Page 1 is on top. Staple the middle, trim the head, and everything is in order."}
        </p>
        <Dial className="mt-8 border-t border-(--line) pt-7" label="Your document runs" shown={`${pages} page${pages > 1 ? "s" : ""}`} value={pages} min={1} max={48} onChange={setPages} />
        <p className="mt-3 text-[1.125rem]">{upper(she(sheets))} sheet{sheets > 1 && "s"} to fold, {sheets * 8 === pages ? "no page left blank" : `${she(sheets * 8 - pages)} page${sheets * 8 - pages > 1 ? "s" : ""} ${sheets * 8 - pages > 1 ? "are" : "is"} blank at the end`}.</p>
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
const LINKS: readonly Way[] = [["The page", "#demo"], ["The fold", "#pliage"], ["Pricing", "#tarifs"], ["Questions", "#questions"]];

export function FasciculePage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavIndex name="Fascicule" mark={SIGNATURE} links={LINKS} notes={["Text that counts", "One sheet, eight pages", "Free to read", "The real ones"]} act={["Open a booklet", "#debut"]} />
      <main>
        <section data-part="hero" className="overflow-x-clip px-3 pt-6 pb-20 sm:px-8 sm:pt-10 lg:px-12"><Spread /></section>

        <Spec
          title="What fits in a sentence"
          lead="You write first. The rest slips in between two words, without changing tools or pages."
          items={[
            { title: "A number", text: "Drag it, it moves. Everything that depends on it rewrites itself, plurals included: one slice, two slices." },
            { title: "A table", text: "Three rows or three thousand. The same one can live in two documents: fix it in one, the other knows." },
            { title: "A button", text: "Let Paul know, archive the week, reset to zero. It’s named after what it does." },
            { title: "A formula", text: "It’s written with the names of things: guests × slices ÷ 8. And it reads back in the margin, in red pencil." },
            { title: "A condition", text: "If it rains, one paragraph; if not, another. Readers only see the one that concerns them." },
            { title: "A review", text: "To each a pencil, to each a color. You accept one correction with a tap, and keep the others." },
          ]}
        />

        <Folding />

        <ProofVoice
          voice={{ text: "Our budget was a spreadsheet nobody opened and a memo nobody believed. Now the memo does its own math, and we talk about it while we read it.", who: "Clémence Oualid", role: "coordinator of a community kitchen" }}
          note="Person and kitchen invented for this page."
        />

        <PlanLines
          tone="card"
          title="The price of paper"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Draft", text: "Three booklets, as many readers as you like, folded printing included.", prices: ["€0", "€0"] },
            { name: "Notebook", text: "As many booklets as you like, tables shared between them, a year of versions. Per person who writes.", prices: ["€8", "€80"] },
            { name: "Collection", text: "Per-paragraph permissions, house templates, a backup on your own server. Per person who writes.", prices: ["€17", "€170"] },
          ]}
          act="Open a booklet"
          note="Before tax. Reading, commenting and printing cost nothing. Paid yearly, two months are on us."
        />

        <FaqOpen
          title="Questions in the margin"
          items={[
            ["Do I need to know formulas?", "No. You write “guests × slices,” Fascicule suggests the rest. If a result surprises you, one click shows the math."],
            ["What about the documents I have now?", "A word-processor file, a spreadsheet or some Markdown drops in as is. Tables stay tables."],
            ["Who sees the sensitive figures?", "You hide a row, a column or a paragraph from anyone who shouldn’t read it. They don’t know it exists."],
            ["Can I leave with everything?", "As Markdown and CSV, in one go. Formulas come out written in plain words."],
          ]}
        />

        <EndField
          tone="card"
          title="Start with the first sentence"
          lead="Give a title to whatever needs counting. Page 1 is waiting, the other seven will follow."
          label="Booklet title"
          hint="The block party"
          act="Open page 1"
          done={(value) => `“${value}”: page 1 is open, pencil sharpened. Nothing was sent, this is a demo.`}
        />
      </main>
      <FootColophon name="Fascicule" mark={SIGNATURE} links={LINKS} note="Demo page. Fascicule, its readers and its prices are imaginary. The math in the text is worked out in front of you, and the folding is real: take a sheet, number it like this, fold." />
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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
function Choice<T extends string>({ label, options, value, onChange, className, item }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; className?: string; item?: string }) {
  const name = useId();
  return (
    <fieldset className={join("flex flex-wrap gap-1.5", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={join(
            "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-(--press) border px-4 text-[0.9375rem] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--ink)",
            value === key ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)",
            item,
          )}
        >
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="absolute inset-0 cursor-pointer appearance-none rounded-[inherit] outline-none" />
          {text}
        </label>
      ))}
    </fieldset>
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

/** A table of contents at the top of the page: each entry says what it holds. */
function NavIndex({ name, mark, links, act, notes }: NavProps & { notes: readonly string[] }) {
  return (
    <header data-part="nav" className="relative z-60 border-b-2 border-(--ink)">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-start gap-8 px-5 py-4 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto" />
        <div className="hidden gap-8 md:flex">
          {links.map(([label, href], i) => (
            <a key={href} href={href} className={join(RING, "group block max-w-40 rounded-(--press) py-1.5 text-[0.9375rem] leading-snug")}>
              <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{label}</span>
              <span className="mt-0.5 block text-(--soft)">{notes[i]}</span>
            </a>
          ))}
        </div>
        <Go href={act[1]} className="max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="md:hidden" />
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

/** The colophon of a book: everything in one paragraph. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Everything is open: nothing to unfold, you skim. */
function FaqOpen({ title, lead, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <dl className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
        {items.map(([question, answer]) => (
          <div key={question}>
            <dt className="text-[1.125rem] font-semibold">{question}</dt>
            <dd className="mt-2 leading-relaxed text-(--soft)">{answer}</dd>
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

/** A spec sheet: the name on the left, what it does on the right. Nothing to illustrate, everything to read. */
function Spec({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone} inner="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
      </div>
      <dl className="border-t border-(--line)">
        {items.map((item) => (
          <div key={item.title} className="grid gap-x-8 gap-y-1 border-b border-(--line) py-5 sm:grid-cols-[13rem_1fr]">
            <dt className="text-[1.125rem] font-semibold">{item.title}</dt>
            <dd className="leading-relaxed text-(--soft)">{item.text}{item.figure}</dd>
          </div>
        ))}
      </dl>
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

/** Monthly or yearly: two ways to pay for the same thing, in rows. */
function PlanLines({ title, lead, modes, rows, act, tone, note }: PlanBlock & { modes: readonly [string, string]; rows: readonly { name: string; text: string; prices: readonly [string, string] }[]; act: string }) {
  const [mode, setMode] = useState<"0" | "1">("0");
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Title>{title}</Title>
        <Choice label={title} options={[["0", modes[0]], ["1", modes[1]]]} value={mode} onChange={setMode} />
      </div>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-10 border-t-2 border-(--ink)">
        {rows.map(({ name, text, prices }) => (
          <li key={name} className="grid items-baseline gap-x-8 gap-y-1 border-b border-(--line) py-6 sm:grid-cols-[12rem_1fr_auto]">
            <h3 className="font-(family-name:--display) text-[1.5rem] font-(--title-weight)">{name}</h3>
            <p className="leading-relaxed text-(--soft)">{text}</p>
            <p className="whitespace-nowrap text-[1.5rem] font-semibold tabular-nums">{prices[Number(mode)]}</p>
          </li>
        ))}
      </ul>
      <Go href="#debut" className="mt-8">{act}</Go>
      <Note>{note}</Note>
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
