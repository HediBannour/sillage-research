"use client";

import "@fontsource-variable/public-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#0a0f24",
  card: "#141b3a",
  ink: "#f5f2ea",
  soft: "#aeb5d3",
  line: "#2c3763",
  tint: "#ff9f2e",
  onTint: "#1d0f00",
  display: "'Public Sans Variable', 'Public Sans', sans-serif",
  text: "'Public Sans Variable', 'Public Sans', sans-serif",
  dark: true,
  round: 12,
  press: 8,
  weight: 760,
  track: -0.045,
  lead: 1.02,
  size: 3.5,
};
const euros = (cents: number) => `€${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** The rate: 1.3% plus twenty cents, rounded to the cent. */
const toll = (cents: number) => Math.round(cents * 0.013) + 20;

/** The highway in long exposure. Each car leaves two streaks; the one that has just paid leaves two brighter ones. */
const ROAD = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uGone;
out vec4 color;
const float HY = .44;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
// The axis of the road: w is 1 at the edge of the picture and 0 at the horizon, where it heads off to the left.
float axis(float w) { return .13 + (uPointer.x - .5) * .05 - .4 * w + .09 * sin(min(w, .95) * 4.6) - .02 / (w + .05); }
float spread(float d, float r) { return exp(-d * d / (r * r)) + .3 * r * r / (d * d + r * r * 3.); }
void main() {
  vec2 p = vec2(gl_FragCoord.x - uRes.x * .5, gl_FragCoord.y) / uRes.y;
  float up = max(0., p.y - HY), down = (HY - p.y) / HY;
  vec3 c = mix(vec3(.075, .1, .23), vec3(.036, .055, .137), smoothstep(0., .42, up));
  c += vec3(.62, .27, .1) * exp(-up * 13.) * (.35 + .65 * exp(-pow((p.x + .12) * 1.5, 2.)));
  float ridge = HY + .008 + .05 * noise(p.x * 2.7 + 7.) + .012 * noise(p.x * 13.);
  if (p.y < ridge) {
    c = mix(vec3(.02, .027, .066), c, .22);
    vec2 grid = vec2(p.x * 150., (p.y - HY) * 210.), at = fract(grid) - .5;
    float pick = hash(floor(grid.x) * 1.7 + floor(grid.y) * 57.3);
    c += step(.83, pick) * exp(-dot(at, at) * 26.) * vec3(1., .68, .32) * (.4 + .8 * hash(pick * 91.)) * smoothstep(ridge, HY, p.y + .012);
  }
  if (down > 0.) {
    float z = 1. / down, u = (p.x - axis(down)) / down;
    c = mix(vec3(.018, .024, .056), vec3(.045, .05, .088), smoothstep(.9, .84, abs(u)));
    // The wet asphalt keeps a little of each line of cars.
    c += vec3(.2, .18, .14) * exp(-pow((u + .4) / .27, 2.)) * .5 + vec3(.26, .03, .02) * exp(-pow((u - .4) / .27, 2.)) * .5;
    float thin = .007 + .0011 / down, dash = smoothstep(.02, .08, abs(fract(z * .6) - .5) - .2);
    float mark = (smoothstep(thin, 0., abs(abs(u) - .3)) + smoothstep(thin, 0., abs(abs(u) - .5))) * dash;
    mark += smoothstep(thin, 0., abs(abs(u) - .1)) + smoothstep(thin, 0., abs(abs(u) - .72));
    c += mark * vec3(.36, .38, .44) * smoothstep(.02, .3, down);
  }
  vec3 light = vec3(0.);
  for (int i = 0; i < 44; i++) {
    float n = float(i), side = i < 22 ? -1. : 1., car = floor(n * .5);
    float high = .07 + .09 * hash(car + 40.) + (hash(car + 9.) > .78 ? .2 : 0.);
    float w = down / (1. - high);
    if (w < .003) continue;
    float z = 1. / w, lane = floor(hash(car + 2.) * 3.);
    float off = side * (.2 + lane * .2 + (hash(car + 70.) - .5) * .07) + (mod(n, 2.) - .5) * .085 + .03 * sin(z * .2 + car * 2.);
    float run = fract(z * .05 - side * uTime * (.09 + .08 * hash(car + 20.)) + hash(car + 5.));
    float lit = mix(.7, .28 + 1.5 * pow(side > 0. ? run : 1. - run, 2.6), smoothstep(.015, .05, w));
    // A turn signal, in long exposure, becomes a dotted line.
    bool turning = i == 30 || i == 9;
    if (turning) lit = 1.1 * smoothstep(.1, .16, abs(fract(z * 1.1 - side * uTime * .3) - .5) - .08);
    vec3 tone = turning ? vec3(1., .5, .08) : side > 0. ? vec3(1., .1, .045) : mix(vec3(1., .88, .7), vec3(.74, .86, 1.), step(.62, hash(car + 31.)));
    light += tone * lit * spread(abs(p.x - axis(w) - off * w), .0012 + .0036 * w) * smoothstep(0., .035, w);
  }
  if (uGone < 5.) {
    float ahead = .7 + 9. * pow(uGone, 2.1), w = down / .88, z = 1. / max(w, .001);
    float lit = step(z, ahead) * exp(-(ahead - z) * .035) * smoothstep(5., 1.6, uGone);
    for (int i = 0; i < 2; i++) light += vec3(1., .6, .2) * 2.2 * lit * spread(abs(p.x - axis(w) - (.4 + (float(i) - .5) * .11) * w), .0018 + .0075 * w) * smoothstep(0., .03, w);
  }
  // The streetlights follow the right edge: at a small aperture, each one makes a star.
  for (int k = 0; k < 9; k++) {
    float n = float(k), w = 1. / (1.7 + n * 1.1 + n * n * .5);
    vec2 q = p - vec2(axis(w) + .86 * w, HY + HY * w * .8);
    float far = length(q), star = pow(abs(cos(atan(q.y, q.x) * 3.)), 40.);
    light += vec3(1., .56, .2) * (.00055 * w / (far * far + .00002 + .0002 * w * w) + star * .0016 * w / (far + .002) * smoothstep(.16 * w + .03, 0., far));
    if (q.y < 0. && q.y > -HY * w * 1.8) c = mix(c, vec3(.1, .1, .16), smoothstep(.0035 * w + .0006, 0., abs(q.x)) * .8);
  }
  color = vec4(1. - exp(-(c + light) * 1.15), 1.);
}`;

type Reply = "yes" | "ask" | "no";
const REPLIES = [["yes", "Approves"], ["ask", "Verifies"], ["no", "Declines"]] as const;
interface Crossing {
  n: number;
  reply: Reply;
  cents: number;
  confirmed: boolean;
}
type Event = readonly [name: string, detail: string, ms: number];
/** What your server receives, in order. The durations are examples. */
function eventsOf({ reply, cents, confirmed }: Crossing): readonly Event[] {
  const open: Event = ["payment.opened", euros(cents), 0];
  if (reply === "no") return [open, ["payment.declined", "card limit reached", 310], ["customer.notified", "another card is offered", 340]];
  const ask: readonly Event[] = reply === "ask" ? [["verification.requested", "on the customer’s phone", 260]] : [];
  if (reply === "ask" && !confirmed) return [open, ...ask];
  const late = reply === "ask" ? 4200 : 0;
  return [open, ...ask, ["payment.captured", euros(cents), 290 + late], ["receipt.sent", "to customer@example.com", 420 + late], ["payout.scheduled", `${euros(cents - toll(cents))} tomorrow`, 430 + late]];
}

function Poste() {
  const host = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [amount, setAmount] = useState(48);
  const [reply, setReply] = useState<Reply>("yes");
  const [passage, setPassage] = useState<Crossing | null>(null);
  const [seen, setSeen] = useState(0);
  const events = passage ? eventsOf(passage) : [];
  const shown = events.slice(0, seen);
  const up = shown.some(([name]) => name === "payment.captured");
  const refused = shown.some(([name]) => name === "payment.declined");
  const waiting = passage?.reply === "ask" && !passage.confirmed && seen >= 2;
  const pay = (answer: Reply, cents: number) => {
    setReply(answer);
    setSeen(0);
    setPassage((last) => ({ n: (last?.n ?? 0) + 1, reply: answer, cents, confirmed: false }));
  };
  useEffect(() => {
    if (seen >= events.length) return;
    const timer = setTimeout(() => setSeen(seen + 1), seen === 0 ? 120 : 420);
    return () => clearTimeout(timer);
  }, [seen, events.length, passage]);
  // The time since the barrier went up: the shader turns it into a streak.
  const gone = useRef(99);
  const was = useRef(false);
  useShader(scene, ROAD, ({ gl, uniform, delta }) => {
    gone.current = up && !was.current ? 0 : gone.current + delta;
    was.current = up;
    gl.uniform1f(uniform("uGone"), gone.current);
  }, 1.25);
  useTour(host, [
    [1300, () => pay("yes", 4800)],
    [5200, () => pay("no", 4800)],
    [3600, () => setAmount(126)],
    [900, () => pay("yes", 12600)],
  ], 0.3);
  return (
    <section ref={host} data-part="hero" className="relative isolate overflow-hidden px-5 pt-24 pb-10 sm:px-8 lg:min-h-[max(100svh,52rem)] lg:px-12 lg:pt-28">
      <div ref={scene} aria-hidden className="absolute inset-0 -z-20 bg-(--paper)" />
      <div className="mx-auto grid max-w-(--wide) gap-14 lg:grid-cols-[1fr_24.5rem] lg:gap-10">
        <div className="relative z-10">
          <h1 className="text-[clamp(3.75rem,9.6vw,8.5rem)] leading-[0.94] font-(--title-weight) tracking-[-0.06em]">Pay at full speed</h1>
          <Lead className="mt-7 max-w-[30em]! text-(--ink)!">Péage takes payments on your site, by card, transfer or direct debit. The barrier lifts, the customer drives through, and the money arrives with its papers in order.</Lead>
          <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Open a lane</Go><Go kind="bare" href="#tarifs">What it costs</Go></p>
        </div>
        <div data-part="demo" id="demo" className="relative">
          {/* The barrier starts at the booth and passes behind the headline; on a phone, once lifted, it tucks into the margin. */}
          <div aria-hidden className={join("absolute -end-2.5 bottom-[calc(100%+0.75rem)] -z-10 h-4 w-[94vw] origin-right transition-[rotate] duration-1000 ease-[cubic-bezier(0.34,1.3,0.5,1)] motion-reduce:transition-none lg:end-full lg:bottom-28 lg:h-8 lg:w-[74vw]", up ? "rotate-90 lg:rotate-80" : "rotate-0")}>
            <span className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.45),transparent_35%,transparent_55%,rgb(5_8_20/0.6)),repeating-linear-gradient(90deg,#f4efe4_0_7rem,#d9271f_7rem_14rem)] [clip-path:polygon(0_30%,100%_0,100%_100%,0_70%)]" />
            {[6, 38, 70].map((x) => <span key={x} className="absolute -top-1 size-3 rounded-full bg-[#ff5a3c] shadow-[0_0_16px_5px_rgb(255_70_40/0.75)]" style={{ insetInlineStart: `${x}%` }} />)}
          </div>
          <div className="rounded-(--round) border border-(--line) bg-(--card) p-5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)] sm:p-6">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 48 48" aria-hidden className="size-14 shrink-0 rounded-full bg-[#04060f] fill-none stroke-5 [stroke-linecap:round] [stroke-linejoin:round]">
                {up ? <path d="M24 12v22M14 25l10 10 10-10" className="stroke-[#4be08a]" /> : <path d="M15 15l18 18M33 15L15 33" className="stroke-[#ff5a47]" />}
              </svg>
              <p aria-live="polite"><b className="text-[1.25rem] font-bold">{up ? "Go ahead" : "Barrier down"}</b><br /><span className="text-(--soft)">{up ? "Drive safely" : waiting ? "The customer is confirming on their phone" : refused ? "Card declined by its bank" : "Lane 4, test card ···· 0000"}</span></p>
            </div>
            <Dial className="mt-5" label="Amount" shown={euros(amount * 100)} value={amount} min={2} max={400} step={2} onChange={setAmount} />
            <p className="mt-1 mb-2 text-[0.9375rem]">The customer’s bank</p>
            <Choice label="The customer’s bank" options={REPLIES} value={reply} onChange={setReply} item="flex-1 px-2!" />
            {waiting && passage ? <Act className="mt-4 w-full" onClick={() => setPassage({ ...passage, confirmed: true })}>Confirm for the customer</Act> : <Act className="mt-4 w-full" onClick={() => { if (!passage || seen >= events.length) pay(reply, amount * 100); }}>Pay {euros(amount * 100)}</Act>}
            <h2 className="mt-6 flex justify-between gap-4 border-b border-(--line) pb-2 text-[0.9375rem]"><span>Received by your server</span><span className="whitespace-nowrap text-(--soft)">{passage ? `Car ${passage.n}` : "Waiting"}</span></h2>
            <ol aria-live="polite" className="min-h-[13.5rem]">
              {!passage && <li className="py-3 text-(--soft)">Events will show up here, in order.</li>}
              {shown.map(([name, detail, ms]) => (
                <li key={`${passage?.n}-${name}`} className="flex items-baseline justify-between gap-4 border-b border-(--line) py-1.5 text-[0.9375rem] leading-snug transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-x-4 starting:opacity-0">
                  <span><b className="font-semibold">{name}</b><br /><span className="text-(--soft)">{detail}</span></span><span className="whitespace-nowrap text-(--soft) tabular-nums">{ms}&nbsp;ms</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Four lanes seen from above. The length of the line is the time limit, on a scale where each step multiplies by ten. */
const LANES = [
  { name: "Instant transfer", say: "Arrives in ten seconds at most, nights and Sundays included.", mark: "10\u00a0s", seconds: 10 },
  { name: "SEPA transfer", say: "Arrives the next business day.", mark: "1\u00a0day", seconds: 86_400 },
  { name: "SEPA direct debit", say: "Refundable for eight weeks, no reason needed.", mark: "8\u00a0weeks", seconds: 4_838_400 },
  { name: "Card", say: "Open to dispute for thirteen months, if the cardholder never authorized it.", mark: "13\u00a0months", seconds: 34_200_000 },
] as const;

/** Your server stops answering: the events line up, then go through in order. */
function Queue() {
  const [on, setOn] = useState(false);
  const [sent, setSent] = useState(3);
  const [got, setGot] = useState(0);
  const late = sent - got;
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <Flip label="Your server is up" on={on} onChange={(now) => { setOn(now); if (now) setGot(sent); }} />
      <div className="mt-4 flex items-center gap-4 rounded-(--press) bg-[#1b2242] py-5 ps-4 pe-6">
        <ol aria-label="Events on the way" className="flex min-h-20 flex-1 flex-row-reverse flex-wrap content-center justify-start gap-2">
          {Array.from({ length: sent }, (_, i) => <li key={i} className={join("flex h-9 w-14 items-center justify-center rounded-[8px_14px_14px_8px] border-e-4 font-bold tabular-nums transition-[background-color,translate] duration-500 motion-reduce:transition-none", i < got ? "border-[#e8fff2] bg-[#7fdca6] text-[#07351c]" : "border-[#ffe3bd] bg-[#ff9f2e] text-[#1d0f00]")} style={{ transitionDelay: `${i * 90}ms` }}>{i + 1}</li>)}
        </ol>
        <span aria-hidden className={join("h-20 w-2.5 origin-bottom rounded-full bg-[repeating-linear-gradient(#f4efe4_0_1rem,#d9271f_1rem_2rem)] transition-[rotate] duration-700 motion-reduce:transition-none", on && "rotate-80")} />
      </div>
      <p aria-live="polite" className="mt-4 min-h-12 leading-snug text-(--soft)">{on ? `${got}\u00a0events received, first to last. None of them cut in line.` : `${late ? `${late}\u00a0event${late > 1 ? "s are waiting" : " is waiting"}` : "Nothing is waiting yet"}. We retry after 1, 5, 30 and 120 minutes, then once a day for three days.`}</p>
      <Act kind="line" disabled={sent >= 14} className="mt-3" onClick={() => { setSent(sent + 1); if (on) setGot(sent + 1); }}>One more customer</Act>
    </div>
  );
}
/** Forty sample payments, and the doubt score of each, from 0 to 99. */
const DOUBTS = Array.from({ length: 40 }, (_, i) => Math.round(99 * ((i * 0.618034 + 0.13) % 1) ** 3.2));
function Doubt() {
  const [limit, setLimit] = useState(55);
  const held = DOUBTS.filter((doubt) => doubt >= limit).length;
  return (
    <div className="rounded-(--round) border border-(--line) bg-(--card) p-6">
      <Dial label="Verify at or above" shown={`${limit} out of 100`} value={limit} min={5} max={95} step={5} onChange={setLimit} />
      <ul aria-hidden className="mt-3 grid grid-cols-8 gap-1.5 sm:grid-cols-10 sm:gap-2">{DOUBTS.map((doubt, i) => <li key={i} className={join("flex aspect-square items-center justify-center rounded-full text-[0.8125rem] tabular-nums transition-colors duration-200", doubt >= limit ? "bg-[#d9271f] text-[#fff]" : "border border-(--line) text-(--soft)")}>{doubt}</li>)}</ul>
      <p aria-live="polite" className="mt-5 text-(--soft)"><b className="font-semibold text-(--ink)">{held}&nbsp;customer{held > 1 && "s"} out of 40</b> confirm{held === 1 && "s"} on {held > 1 ? "their phones" : "their phone"}. The other&nbsp;{40 - held} don’t notice a thing.</p>
    </div>
  );
}

export function PeagePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M4 21V9h4v12zM7 13L22 4" className="fill-(--ink) stroke-(--tint) stroke-[3.5]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Péage" mark={mark} links={[["The booth", "#demo"], ["Past the barrier", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Open a lane", "#debut"]} />
      <main>
        <Poste />
        <ProofBand names={["Kerloc Cider", "Arpège Bikes", "Canal Theater", "Ndiaye Grocery", "Alder Campground", "Okoye Eyewear"]} note="Sample customers: none of these companies exist." />
        <Part name="extra">
          <Title className="max-w-[15em]">Not all payments travel in the same lane</Title>
          <Lead className="mt-5">These time limits come from European rules, not from us. The line shows how long to keep an eye on a payment; each step of the scale multiplies by ten.</Lead>
          <ul className="mt-12 overflow-hidden rounded-(--round) bg-[#1b2242]">
            {LANES.map(({ name, say, mark: shown, seconds }, i) => {
              const far = (Math.log10(seconds) / Math.log10(34_200_000)) * 100;
              const tone = i === 3 ? "255 90 60" : i === 2 ? "255 159 46" : "255 246 226";
              return (
                <li key={name} className="relative border-b-3 border-dashed border-[#f5f2ea]/35 px-5 pt-5 pb-10 last:border-b-0 sm:px-8">
                  <span aria-hidden className="absolute bottom-4.5 left-0 h-2.5 border-y-3" style={{ width: `calc(${far}% * 0.86)`, borderImage: `linear-gradient(90deg, rgb(${tone} / 0), rgb(${tone}) 92%) 1`, filter: `drop-shadow(0 0 7px rgb(${tone} / 0.8))` }} />
                  <span className="absolute bottom-3 text-[0.9375rem] font-semibold tabular-nums max-sm:hidden" style={{ insetInlineStart: `calc(${far}% * 0.86 + 0.8rem)` }}>{shown}</span>
                  <p className="grid gap-x-8 sm:grid-cols-[15rem_1fr]"><b className="text-[1.125rem] font-bold">{name}</b><span className="text-(--soft)">{say}</span></p>
                </li>
              );
            })}
          </ul>
        </Part>
        <Rows
          tone="ink"
          title="Past the barrier, nothing gets lost"
          items={[
            { title: "Your server sleeps, the line waits", text: "An update, an outage: the events stop at the booth and keep their place. When the server wakes up, they go through one by one.", figure: <Queue /> },
            { title: "Doubt only stops the doubtful", text: "Every payment gets a score. You set how high it has to be before we ask for verification, and you see how many people that bothers.", figure: <Doubt /> },
          ]}
        />
        <PlanMeter
          title="You only pay for what gets through"
          lead="No subscription, no setup fee. A barrier that stays down costs nothing."
          dial={{ label: "Collected per month", min: 0, max: 60_000, step: 500, from: 12_000, show: (value) => `€${value.toLocaleString("en-US")}` }}
          price={(value) => euros(Math.round(value * 1.3) + Math.round(value / 48) * 20)}
          lines={(value) => [
            ["Payments, averaging €48", Math.round(value / 48).toLocaleString("en-US")],
            ["1.3% of the amount", euros(Math.round(value * 1.3))],
            ["20 cents per payment", euros(Math.round(value / 48) * 20)],
            ["You keep", euros(value * 100 - Math.round(value * 1.3) - Math.round(value / 48) * 20)],
          ]}
          act="Open a lane"
          note="A refund gives back our 1.3% too. The twenty cents are still owed to the bank."
        />
        <FaqLines
          title="Questions asked at the booth"
          items={[
            ["What if the customer clicks twice?", "They pay once. Every attempt carries a number; two requests with the same number make a single payment, even when the network stutters."],
            ["Where do card numbers go?", "Never through your servers. The payment page is on our side, in your colors. You get a token that works for you and nobody else."],
            ["When does the money arrive?", "The next business day for cards. An instant transfer is yours right away."],
            ["Can I leave?", "Yes. Your customers and their subscriptions can be exported to another licensed provider, and the barrier stays up during the move."],
          ]}
        />
        <EndPoster tone="tint" title="The lane is clear" act={["Open a lane", "#haut"]} />
      </main>
      <FootLine name="Péage" mark={mark} links={[["The booth", "#demo"], ["Past the barrier", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Péage, its customers, its prices and its response times are imaginary; no payment takes place and the card is made up. The four European time limits are real." />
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

/** Yes or no. The whole row responds. */
function Flip({ label, on, onChange, className }: { label: ReactNode; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={join(RING, "flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 text-start text-[0.9375rem]", className)}>
      <span>{label}</span>
      <span aria-hidden className={join("flex h-6 w-10 shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150", on ? "border-(--tint) bg-(--tint)" : "border-(--soft)")}>
        <span className={join("size-4.5 rounded-full transition-[translate,background-color] duration-200", on ? "translate-x-4 bg-(--on-tint) rtl:-translate-x-4" : "bg-(--soft)")} />
      </span>
    </button>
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
    const away = ({ target }: globalThis.Event) => target instanceof Node && !menu.contains(target) && shut();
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

/** The name, a single word, and nothing else: everything fits behind “Menu”. */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          {/* The margin pushes the list to the bottom. “justify-end” would push its beginning out of view, with no way to scroll back to it, as soon as it is taller than the screen. */}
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

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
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

/** A single line. */
function FootLine({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="border-t border-(--line) px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-(--wide) flex-wrap items-center gap-x-7 gap-y-1">
        <span className="me-auto flex items-center gap-2.5 font-semibold">{mark}{name}</span>
        {links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}
        <p className="w-full pt-3 text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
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

/** Large rows, the image on one side then the other. */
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

/**
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface GlFrame extends Frame {
  gl: WebGL2RenderingContext;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

interface GlSurfaceOptions {
  fragment: string;
  maxDpr?: number;
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Creates the scene's own resources. Called again if the context comes back after a loss. The function returned frees them. */
  setup?: (gl: WebGL2RenderingContext) => (() => void) | undefined;
  /** Sets the uniforms. Returns true to request the next frame. */
  draw: (frame: GlFrame) => boolean;
  /** `true` at the first frame drawn: the fallback can leave, the canvas has taken its place. `false` if the browser takes the context back, or refuses the shader. */
  onLive?: (live: boolean) => void;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Starts the compilation, without asking whether it worked: the answer would mean waiting. */
function link(gl: WebGL2RenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader); // freed with the program
  }
  gl.linkProgram(program);
  return program;
}

/**
 * Mounts a full-frame fragment shader in `host`, which must be positioned.
 * Returns null if WebGL2 is unavailable: the caller keeps its static fallback.
 */
function mountGlSurface(host: HTMLElement, options: GlSurfaceOptions): Surface | null {
  const canvas = createCanvas();
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  let aside: KHR_parallel_shader_compile | null = null;
  let program: WebGLProgram | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  let release: (() => void) | undefined;
  let waiting = 0;
  let ready = false;
  let shown = false;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (program && !locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const loop = startLoop(host, canvas, {
    colors: options.colors,
    maxDpr: options.maxDpr,
    minDpr: options.minDpr,
    floor: options.floor,
    bleed: options.bleed,
    draw: (frame) => {
      if (!ready || gl.isContextLost()) return false;
      gl.viewport(0, 0, frame.width, frame.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      const next = options.draw({ ...frame, gl, uniform });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        options.onLive?.(true);
      }
      return next;
    },
  });
  const settle = () => {
    // Context lost on the way: `webglcontextrestored` will start everything over.
    if (gl.isContextLost()) return;
    if (aside && program && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
      waiting = requestAnimationFrame(settle);
      return;
    }
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      options.onLive?.(false);
      return;
    }
    vao = gl.createVertexArray();
    locations.clear();
    release = options.setup?.(gl);
    ready = true;
    loop.invalidate();
  };
  const build = () => {
    cancelAnimationFrame(waiting);
    // An extension dies with its context: ask for it again at every build.
    aside = gl.getExtension("KHR_parallel_shader_compile");
    program = link(gl, options.fragment);
    settle();
  };
  const onLost = (event: globalThis.Event) => {
    // Without this, the browser never gives the context back.
    event.preventDefault();
    ready = shown = false;
    options.onLive?.(false);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", build);
  build();

  let dead = false;
  return {
    invalidate: loop.invalidate,
    destroy() {
      if (dead) return;
      dead = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", build);
      cancelAnimationFrame(waiting);
      loop.destroy();
      release?.();
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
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
    const ours = ({ isTrusted, target }: globalThis.Event) => isTrusted && target instanceof Element && (el.contains(target) || target.closest(CONTROLS) !== null);
    const stop = (event: globalThis.Event) => {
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

/** The moment shown in reduced motion: the scene is already formed there. */
const FROZEN = 6.4;
/** A full-frame shader in `host`. It receives `uRes`, `uTime` and `uPointer`, from 0 to 1 starting at the bottom left corner; `pose` adds its own. */
function useShader(host: RefObject<HTMLElement | null>, fragment: string, pose?: (frame: GlFrame) => void, maxDpr = 1.5): void {
  const reduced = useReducedMotion(host);
  const latest = useRef(pose);
  const surface = useRef<Surface | null>(null);
  useEffect(() => {
    latest.current = pose;
    surface.current?.invalidate();
  });
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const goal = { x: 0.5, y: 0.5 };
    const pointer = { x: 0.5, y: 0.5 };
    const loop = mountGlSurface(el, {
      fragment,
      maxDpr,
      draw: (frame) => {
        const { gl, uniform, width, height, time, delta } = frame;
        const ease = 1 - Math.exp(-delta * 4);
        pointer.x += (goal.x - pointer.x) * ease;
        pointer.y += (goal.y - pointer.y) * ease;
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uTime"), reduced ? FROZEN : time);
        gl.uniform2f(uniform("uPointer"), pointer.x, pointer.y);
        latest.current?.(frame);
        return !reduced;
      },
    });
    surface.current = loop;
    const point = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = (event.clientX - box.left) / box.width;
      goal.y = 1 - (event.clientY - box.top) / box.height;
    };
    if (!reduced) addEventListener("pointermove", point, { passive: true });
    return () => {
      removeEventListener("pointermove", point);
      loop?.destroy();
      surface.current = null;
    };
  }, [host, fragment, maxDpr, reduced]);
}

/** A scrolling band. It stops under the pointer, or with a button for fingers and keyboards. With reduced motion, a still list. */
function ProofBand({ names, note, tone }: { names: readonly string[]; note: string; tone?: Tone }) {
  const [held, setHeld] = useState(false);
  // A row covers at least the screen: any shorter, it would leave a gap on the right at the end of each lap.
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
        <button type="button" aria-label={held ? "Resume scrolling" : "Stop scrolling"} onClick={() => setHeld(!held)} className={join(RING, "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 hover:text-(--ink) motion-reduce:hidden")}>
          <Glyph name={held ? "play" : "pause"} />
        </button>
      </div>
    </Part>
  );
}
