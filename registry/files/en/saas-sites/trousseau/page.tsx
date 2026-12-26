"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#efb93f",
  card: "#f8cf6b",
  ink: "#35102f",
  soft: "#5e3350",
  line: "#cf9a22",
  tint: "#4a1942",
  onTint: "#ffe7b0",
  display: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  text: "'Albert Sans Variable', 'Albert Sans', sans-serif",
  round: 18,
  press: 999,
  weight: 800,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
  wide: 72,
};

interface Opening {
  name: string;
  /** The color of its head, and of the writing on it. */
  tint: string;
  ink: string;
  /** What happens on arrival, then on departure. */
  opens: string;
  shuts: string;
}
const KEYS = {
  payroll: { name: "Payroll", tint: "#efb93f", ink: "#35102f", opens: "First paycheck on the 28th", shuts: "Final pay worked out to the day" },
  health: { name: "Health", tint: "#f4a08f", ink: "#35102f", opens: "Covered starting Monday", shuts: "Coverage extension sent" },
  email: { name: "Email", tint: "#fff3d6", ink: "#35102f", opens: "An address in her name", shuts: "Closed, forwarded to the team" },
  computer: { name: "Laptop", tint: "#b892d6", ink: "#2a0b26", opens: "Delivered Friday", shuts: "Return label sent" },
  badge: { name: "Badge", tint: "#e4602f", ink: "#2a0b26", opens: "Doors from 7\u00a0am to 8\u00a0pm", shuts: "Cut off on the last evening" },
  accounts: { name: "Books", tint: "#8fc7b3", ink: "#2a0b26", opens: "Read and write", shuts: "Access removed" },
  drawings: { name: "Drawings", tint: "#7fb4e0", ink: "#2a0b26", opens: "Folders shared", shuts: "Folders handed over" },
  truck: { name: "Truck", tint: "#8fc7b3", ink: "#2a0b26", opens: "Booked Monday to Thursday", shuts: "Back at the depot" },
  phone: { name: "Phone", tint: "#7fb4e0", ink: "#2a0b26", opens: "Line open", shuts: "Line suspended" },
  screen: { name: "Monitor", tint: "#d8dbe6", ink: "#2a0b26", opens: "Delivered to her home", shuts: "Pickup scheduled for Thursday" },
} satisfies Record<string, Opening>;
type KeyId = keyof typeof KEYS;
const JOBS = {
  accountant: ["payroll", "health", "email", "computer", "badge", "accounts"],
  gardener: ["payroll", "health", "email", "phone", "badge", "truck"],
  designer: ["payroll", "health", "email", "computer", "badge", "drawings"],
} satisfies Record<string, KeyId[]>;
type Job = keyof typeof JOBS;
const TRADE: Record<Job, string> = { accountant: "Accountant", gardener: "Landscaper", designer: "Designer" };
/** The job decides the keys. From home, a monitor replaces the badge. */
const due = (job: Job, home: boolean): KeyId[] => JOBS[job].map((id) => (home && id === "badge" ? "screen" : id));

// --- The ring ----------------------------------------------------------------
interface Hung {
  id: KeyId;
  /** Its place on the ring: zero at the very bottom, in radians. */
  slot: number;
  lean: number;
  speed: number;
  /** Dropped: how far, and how fast. */
  drop: number;
  fall: number;
  gone: boolean;
}
const rough = (n: number) => Math.abs(Math.sin(n * 78.233) * 43758.5453) % 1;
/** One head per key: round, square, six-sided, clover, oval. The hole for the ring is at the origin. */
function headOf(kind: number): Path2D {
  const path = new Path2D();
  if (kind === 1) path.roundRect(-41, -15, 82, 82, 20);
  else if (kind === 2) for (let i = 0; i < 6; i++) path.lineTo(47 * Math.sin((i * Math.PI) / 3), 29 - 47 * Math.cos((i * Math.PI) / 3));
  // The outline only: three overlapping circles would punch holes in each other.
  else if (kind === 3) path.addPath(new Path2D("M-26 15.3A27 27 0 1 1 26 15.3A27 27 0 1 1 0 57.7A27 27 0 1 1-26 15.3z"));
  else path.ellipse(0, 29, kind === 4 ? 49 : 44, kind === 4 ? 38 : 44, 0, 0, Math.PI * 2);
  path.closePath();
  return path;
}
function paintKey(c: CanvasRenderingContext2D, id: KeyId, order: number) {
  const { tint, ink, name } = KEYS[id];
  const long = 138 + rough(order + 3) * 44;
  const blade = new Path2D();
  blade.moveTo(-15, 58);
  blade.lineTo(-15, 60 + long - 18);
  blade.lineTo(-3, 60 + long);
  blade.lineTo(5, 60 + long);
  for (let i = 0; i < 7; i++) {
    const y = 60 + long - 14 - i * ((long - 46) / 6.4);
    blade.lineTo(15 - 9 * rough(order * 9 + i), y);
    blade.lineTo(15 - 9 * rough(order * 9 + i), y - 5);
    blade.lineTo(14, y - 12);
  }
  blade.lineTo(15, 58);
  blade.closePath();
  c.shadowColor = "rgb(24 4 22 / 0.6)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 18;
  const steel = c.createLinearGradient(-15, 0, 15, 0);
  [["#83879a", 0], ["#f6f7fb", 0.22], ["#c3c7d4", 0.5], ["#eceef5", 0.62], ["#7b7f92", 1]].forEach(([color, at]) => steel.addColorStop(Number(at), String(color)));
  c.fillStyle = steel;
  c.fill(blade);
  const head = headOf(order % 5);
  head.addPath(new Path2D("M10 0a10 10 0 11-20 0a10 10 0 1120 0"));
  const plastic = c.createLinearGradient(-40, -14, 34, 78);
  [["#ffffff", 0, 46], ["#ffffff", 0.3, 8], ["#000000", 0.62, 0], ["#1a0416", 1, 26]].forEach(([mix, at, part]) => plastic.addColorStop(Number(at), `color-mix(in srgb, ${mix} ${part}%, ${tint})`));
  c.fillStyle = plastic;
  c.fill(head, "evenodd");
  c.shadowColor = "transparent";
  c.lineWidth = 1.5;
  c.strokeStyle = "rgb(255 255 255 / 0.4)";
  c.stroke(head);
  c.fillStyle = "rgb(60 64 82 / 0.5)";
  c.fillRect(-6, 74, 3.5, long - 40);
  c.fillStyle = "rgb(255 255 255 / 0.75)";
  c.fillRect(-2.5, 74, 1.5, long - 40);
  c.fillStyle = ink;
  c.font = "700 15.5px 'Albert Sans Variable', sans-serif";
  c.textAlign = "center";
  c.fillText(name, 0, 41, 78);
}
/** The scale of the drawing, and the height of the nail: the ring hangs in the middle of the painted keyhole. */
const hang = (width: number, height: number) => {
  const s = Math.min(width / 680, height / 600);
  return [s, Math.max(46 * s, (height - 560 * s) * 0.4)] as const;
};
function Ring({ held }: { held: readonly KeyId[] }) {
  const host = useRef<HTMLDivElement>(null);
  const keys = useRef<Hung[]>([]);
  const hand = useRef({ x: 0, y: 0, push: 0 });
  const rock = useRef({ at: 0, speed: 0 });
  useDrawing(host, (c, { width, height, time, delta, still }) => {
    const [s, nail] = hang(width, height);
    const all = keys.current;
    // Fanned out: far enough apart for every name to be read.
    const spread = Math.min(0.5, 2.55 / Math.max(1, held.length - 1));
    held.forEach((id) => {
      if (all.some((key) => key.id === id && !key.gone)) return;
      // A key slides on from the left; the others jingle.
      all.push({ id, slot: time < 0.2 || still ? 0 : -2.5, lean: 0, speed: 0, drop: 0, fall: 0, gone: false });
      if (time > 0.2) rock.current.speed += 0.35;
    });
    all.forEach((key) => {
      if (key.gone || held.includes(key.id)) return;
      key.gone = true;
      key.fall = -260;
      rock.current.speed -= 0.25;
    });
    const swing = rock.current;
    swing.speed += (-26 * swing.at - 1.7 * swing.speed) * delta;
    swing.at = still ? 0 : swing.at + swing.speed * delta;
    const tilt = swing.at + (still ? 0 : Math.sin(time * 0.9) * 0.012);
    c.setTransform(s, 0, 0, s, width / 2, nail);
    c.rotate(tilt);
    const [cy, R] = [142, 142];
    const chrome = c.createLinearGradient(-R, 0, R, 2 * R);
    [["#f7f8fc", 0], ["#8a8ea3", 0.35], ["#eef0f7", 0.55], ["#6d7187", 0.8], ["#d5d8e4", 1]].forEach(([color, at]) => chrome.addColorStop(Number(at), String(color)));
    // A split ring: two coils, one against the other.
    const wire = (from: number, to: number) => [[4, 4.5], [-4, 4.5]].forEach(([off = 0, wide = 4]) => {
      c.beginPath();
      c.arc(0, cy, R + off, from, to);
      c.lineWidth = wide + 2.5;
      c.strokeStyle = chrome;
      c.stroke();
      c.lineWidth = 1.4;
      c.strokeStyle = "rgb(255 255 255 / 0.65)";
      c.stroke();
    });
    c.shadowColor = "rgb(24 4 22 / 0.5)";
    c.shadowBlur = 20;
    c.shadowOffsetY = 14;
    wire(0, Math.PI * 2);
    c.shadowColor = "transparent";
    const { x: px, y: py, push } = hand.current;
    hand.current.push = push * Math.exp(-delta * 9);
    all.forEach((key) => {
      const place = held.indexOf(key.id);
      const goal = (place - (held.length - 1) / 2) * spread;
      const before = key.slot;
      if (!key.gone) key.slot = still || (time < 0.2 && key.slot === 0) ? goal : key.slot + (goal - key.slot) * (1 - Math.exp(-delta * 6));
      const rest = -Math.max(-1.1, Math.min(1.1, key.slot)) * 0.84;
      if (time < 0.05 || still) key.lean = rest;
      const [ax, ay] = [Math.sin(key.slot) * R, cy + Math.cos(key.slot) * R];
      // A passing hand pushes the key it touches.
      const near = Math.hypot(px - ax + Math.sin(key.lean) * 120, py - ay - Math.cos(key.lean) * 120) < 95;
      if (near) key.speed -= push * 0.02;
      key.speed += (-48 * (key.lean - rest) - 2.1 * key.speed + (before - key.slot) * 90) * delta;
      key.lean += key.speed * delta;
      if (key.gone) {
        key.fall += 2300 * delta;
        key.drop += key.fall * delta;
        key.lean += (key.slot < 0 ? 1.6 : -1.6) * delta;
      }
      c.save();
      c.translate(ax, ay + key.drop);
      c.rotate(key.lean);
      paintKey(c, key.id, Object.keys(KEYS).indexOf(key.id));
      c.restore();
      // The wire passes in front of the head on one side, behind it on the other.
      if (!key.gone) wire(Math.PI / 2 - key.slot, Math.PI / 2 - key.slot + 0.19);
    });
    keys.current = all.filter((key) => key.drop < height / s + 200);
    // The nail.
    c.fillStyle = "#f3c75c";
    c.beginPath();
    c.arc(0, -6, 17, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#b9831a";
    c.beginPath();
    c.arc(3, -3, 9, 0, Math.PI * 2);
    c.fill();
    return true;
  });
  const touch = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [s, nail] = hang(box.width, box.height);
    const x = (event.clientX - box.left - box.width / 2) / s;
    hand.current = { x, y: (event.clientY - box.top - nail) / s, push: Math.max(-60, Math.min(60, x - hand.current.x)) };
  };
  return <div ref={host} aria-hidden onPointerMove={touch} className="absolute inset-0" />;
}

function Hire() {
  const host = useRef<HTMLElement>(null);
  const [job, setJob] = useState<Job>("accountant");
  const [home, setHome] = useState(false);
  const [here, setHere] = useState(true);
  const list = due(job, home);
  const wanted = here ? list : [];
  const [held, setHeld] = useState<readonly KeyId[]>(list);
  // One key at a time: first the ones that no longer belong, then the ones that are missing.
  const extra = held.findLast((id) => !wanted.includes(id));
  const missing = wanted.find((id) => !held.includes(id));
  useEffect(() => {
    if (!extra && !missing) return;
    const timer = window.setTimeout(() => setHeld((old) => (extra ? old.filter((id) => id !== extra) : missing ? [...old, missing] : old)), extra ? 170 : 420);
    return () => window.clearTimeout(timer);
  }, [extra, missing]);
  useTour(host, [[2600, () => setHere(false)], [2700, () => { setJob("gardener"); setHere(true); }], [5200, () => setJob("designer")]], 0.3);
  const busy = Boolean(extra ?? missing);
  return (
    <section ref={host} data-part="hero" className="bg-(--paper)">
      <div id="demo" data-part="demo" className="grid scroll-mt-16 lg:min-h-svh lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <div className="px-5 pt-10 pb-8 sm:px-8 lg:px-10 lg:pt-9 lg:pb-0 xl:px-14">
          <h1 className="text-[clamp(3.25rem,7.3vw,7rem)] leading-[0.88] font-(--title-weight) tracking-[-0.06em]">Hand over<br />the keys.<br />Take back<br />the keys.</h1>
          <Lead className="mt-6 text-(--ink)! lg:max-w-[27em]">Someone joins, and Trousseau opens everything the job calls for: payroll, the laptop, the doors. Someone leaves, and every key is back that same evening.</Lead>
        </div>
        {/* On a phone, the ring follows the headline: you set things right below, and you see the keys arrive. */}
        <div className="relative isolate min-h-[24rem] overflow-hidden bg-[radial-gradient(80%_60%_at_50%_30%,#6b2a60,#4a1942_60%,#3a1234)] sm:min-h-[38rem] lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <svg viewBox="0 0 200 320" aria-hidden className="absolute inset-0 -z-10 m-auto h-[88%]"><path d="M100 8a78 78 0 0140 145l34 159H26l34-159A78 78 0 01100 8z" fill="#34102e" /></svg>
          <Ring held={held} />
        </div>
        <div className="px-5 pt-7 pb-10 sm:px-8 lg:px-10 lg:pb-9 xl:px-14">
          <Choice label="Lina’s job" options={(Object.keys(JOBS) as Job[]).map((one) => [one, TRADE[one]] as const)} value={job} onChange={setJob} />
          <Flip label="Lina works from home" on={home} onChange={setHome} className="mt-2 max-w-sm" />
          <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2"><Act onClick={() => setHere(!here)}>{here ? "Lina leaves" : `Hire Lina, ${TRADE[job].toLowerCase()}`}</Act><Go kind="bare" href="#debut" className="decoration-(--ink)/40!">Try it with your team</Go></p>
          <p aria-live="polite" className="mt-6 min-h-7 text-[1.125rem] font-semibold">{busy ? `${held.length}\u00a0key${held.length === 1 ? "" : "s"} on the ring` : here ? `Lina has her ${held.length}\u00a0keys and never had to ask for a thing.` : "Not a single key still out."}</p>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {list.map((id) => {
              const on = held.includes(id);
              return <li key={id} className="flex items-start gap-3 border-t border-(--ink)/20 py-2 leading-snug"><span className={join("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", on ? "bg-(--tint) text-(--on-tint)" : "border-2 border-(--ink)/45")}>{on && <Glyph name="check" className="size-3!" />}</span><span><b className="font-semibold">{KEYS[id].name}</b><span className="block text-(--soft)">{on ? KEYS[id].opens : here ? "On its way" : KEYS[id].shuts}</span></span></li>;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

const STAFF: readonly { name: string; job: Job }[] = [{ name: "Lina", job: "accountant" }, { name: "Karim", job: "gardener" }, { name: "Odette", job: "designer" }, { name: "Yann", job: "gardener" }, { name: "Mei", job: "accountant" }];
const ALL = Object.keys(KEYS).filter((id) => id !== "screen") as KeyId[];
/** The board in the lodge: the shadow of every key is painted on it, so you see what is missing. */
function Rack() {
  const [gone, setGone] = useState<readonly string[]>(["Yann"]);
  const [asked, setAsked] = useState<KeyId>("truck");
  const having = (id: KeyId) => STAFF.filter(({ job }) => (JOBS[job] as readonly KeyId[]).includes(id));
  const out = having(asked).filter(({ name }) => !gone.includes(name)).map(({ name }) => name);
  return (
    <Part name="extra" id="tableau" tone="tint" inner="grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
      <div>
        <Title>Who has the key to the truck?</Title>
        <Lead className="mt-5">In the caretaker’s lodge, the shadow of every key is painted on the board. An empty shadow means a key is out. Touch a nail to find out who has it, touch a name to see that person leave.</Lead>
        <div role="group" aria-label="Who is still here" className="mt-7 flex flex-wrap gap-2">
          {STAFF.map(({ name, job }) => {
            const here = !gone.includes(name);
            return <button key={name} type="button" aria-pressed={here} onClick={() => setGone(here ? [...gone, name] : gone.filter((one) => one !== name))} className={join(RING, "min-h-11 cursor-pointer rounded-(--press) border px-4 text-start transition-colors duration-150", here ? "border-(--ink)" : "border-dashed border-(--line) text-(--soft)")}><b className="font-semibold">{name}</b>{here ? `, ${TRADE[job].toLowerCase()}` : " handed the keys back"}</button>;
          })}
        </div>
        <p aria-live="polite" className="mt-7 text-[1.5rem] leading-snug font-semibold">{KEYS[asked].name}: {out.length ? `${new Intl.ListFormat("en-GB").format(out)}.` : "every key is on its nail."}</p>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {ALL.map((id) => (
          <li key={id}>
            <button type="button" aria-pressed={id === asked} onClick={() => setAsked(id)} className={join(RING, "flex w-full cursor-pointer flex-col items-center gap-3 rounded-(--round) border px-2 pt-4 pb-3 transition-colors duration-150", id === asked ? "border-(--ink) bg-(--card)" : "border-(--line) hover:border-(--soft)")}>
              <span aria-hidden className="flex h-20 items-start justify-center">
                {having(id).map(({ name }, i) => {
                  const back = gone.includes(name);
                  return <svg key={name} viewBox="0 0 26 66" className={join("h-18 w-auto origin-top stroke-[1.5] transition-[translate] duration-300 motion-reduce:transition-none max-sm:-mx-1 max-[22rem]:-mx-1.5", back ? "" : "translate-y-1")} style={{ rotate: `${(i - (having(id).length - 1) / 2) * 9}deg`, stroke: back ? "transparent" : "var(--soft)", fill: back ? KEYS[id].tint : "none", strokeDasharray: back ? undefined : "2 2.5" }}><path fillRule="evenodd" d="M13 1a11 11 0 015 20.8V44l-3 2 3 3-3 3 3 3v5l-5 5-5-5V21.8A11 11 0 0113 1zm0 3.5a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z" /></svg>;
                })}
              </span>
              <span className="text-[0.9375rem] font-semibold sm:text-[1.0625rem]">{KEYS[id].name}</span>
              <span className="sr-only">{having(id).filter(({ name }) => gone.includes(name)).length} on the nail out of {having(id).length}</span>
            </button>
          </li>
        ))}
      </ul>
    </Part>
  );
}

/** Six euros per person, four and a half from the fifty-first on. */
const monthly = (people: number) => Math.min(people, 50) * 6 + Math.max(0, people - 50) * 4.5;
const euros = (value: number) => `€${value.toLocaleString("en-US", { minimumFractionDigits: value % 1 ? 2 : 0 })}`;

export function TrousseauPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><circle cx="9" cy="8" r="6" fill="none" className="stroke-(--ink)" strokeWidth="2.4" /><path d="M11 13.5l3-1.5 5 9-1 2-2.5-.5-.5-2-2-.5-.5-2z" className="fill-(--tint)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavRail name="Trousseau" mark={mark} links={[["The ring", "#demo"], ["The board", "#tableau"], ["The first day", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Try it", "#debut"]} />
      <div className={RAILED}>
        <main>
          <Hire />
          <Steps
            tone="card"
            title="The first day starts early"
            items={[
              { title: "You write a name", text: "A job, a date. The contract goes out for signature while you put down the pen." },
              { title: "The job chooses", text: "You decided once what an accountant opens. We won’t ask you again." },
              { title: "Everything gets there before she does", text: "The laptop is delivered, the address answers, payroll knows her name." },
              { title: "One day, she hands it all back", text: "One departure date, and every key finds its nail again, at the same minute." },
            ]}
          />
          <Rack />
          <ProofStories
            title="Before, we went looking"
            note="Sample stories: these companies do not exist."
            stories={[
              { who: "Vasseur Plant Nursery", before: "A seasonal worker who left in August could still open the gate in November.", after: "The badge goes dead with the contract. The gate hasn’t changed." },
              { who: "Three Dots Agency", before: "The new hire spent her first week asking for passwords.", after: "The next one spent hers working, which almost surprised her." },
              { who: "Roussel-Diop Associates", before: "Nine programs, nine lists, and nobody to check them.", after: "A single list. It fits on a wall, and you can see the gaps." },
            ]}
          />
          <PlanMeter
            tone="card"
            title="The price of a spare key"
            lead="We count the people who are there. Anyone who leaves stops costing you that very day."
            dial={{ label: "People on your team", min: 3, max: 200, from: 24, show: (value) => `${value}` }}
            price={(value) => euros(monthly(value))}
            lines={(value) => [["Up to 50 people, €6 each", euros(Math.min(value, 50) * 6)], ["Beyond that, €4.50 each", euros(Math.max(0, value - 50) * 4.5)], ["Arrivals and departures", "Included"], ["On average, per person", euros(Math.round((monthly(value) / value) * 100) / 100)]]}
            act="Try it for a month"
            note="Per month, before tax. Equipment is rented or bought separately."
          />
          <FaqStack
            title="Before you hand over the keys"
            items={[
              ["What if she changes roles?", "Only the keys that differ move. Try it above: from accountant to designer, just one drops and just one arrives."],
              ["Who can shut off access?", "The people you name, and every action is signed. For payroll, it takes two of them."],
              ["What if a program isn’t on the list?", "You put up a nail for it. Trousseau then tells the right person, who opens and closes it by hand."],
              ["What does Lina see?", "Her keys, what they are for and until when. Nothing about anyone else’s."],
            ]}
          />
          <EndCard title="Get a spare cut" lead="One month to try, with a real arrival. We help you paint the shadows on the wall." act={["Try it for a month", "#haut"]} />
        </main>
        <FootColumns name="Trousseau" mark={mark} line="The right keys, to the right people, for as long as it takes." links={[["The ring", "#demo"], ["The board", "#tableau"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Trousseau, its team, its customers and its prices are imaginary. The choice of keys, the board and the price are really calculated; the keys themselves more or less obey gravity." />
      </div>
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

/** A rail on the left on large screens, a bar at the top elsewhere. The page shifts to match: `RAILED` on its content. */
const RAILED = "lg:ps-56";
function NavRail({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper) lg:fixed lg:inset-y-0 lg:start-0 lg:w-56 lg:border-e lg:border-b-0">
      <nav aria-label="Main" className="relative flex h-16 items-center justify-between px-5 sm:px-8 lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-5 lg:py-6">
        <Brand name={name} mark={mark} className="lg:mb-6" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(LINK, "max-lg:hidden")}>{label}</a>)}
        <Go href={act[1]} className="mt-auto max-lg:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="lg:hidden" />
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** A centered frame that brings back a drawing from the top of the page. */
function EndCard({ title, lead, act, art, tone }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone}>
      <div className="relative overflow-hidden rounded-[calc(var(--round)*1.5)] border border-(--line) bg-(--card) px-6 py-14 text-center sm:px-12 sm:py-20">
        {art}
        <Title className="relative mx-auto max-w-[16em]">{title}</Title>
        {lead && <Lead className="relative mx-auto mt-5">{lead}</Lead>}
        <Go href={act[1]} className="relative mt-8">{act[0]}</Go>
      </div>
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** A narrow column in the middle: the page tightens before the end. */
function FaqStack({ title, items, tone }: FaqBlock) {
  return (
    <Part name="faq" id="questions" tone={tone} inner="max-w-3xl">
      <Title className="text-center">{title}</Title>
      <div className="mt-10 grid gap-3">{items.map((item) => <Fold key={item[0]} item={item} className="rounded-(--round) border border-(--line) bg-(--card) px-6" />)}</div>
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

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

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

/** Mounts a 2D scene in `host`, which must be positioned. */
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Three stories, side by side: a name, what was stuck, what changed. */
function ProofStories({ title, stories, note, tone }: { title: string; stories: readonly { who: string; before: string; after: string }[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <ul className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-3">
        {stories.map(({ who, before, after }) => (
          <li key={who} className="border-t-2 border-(--ink) pt-5">
            <p className="flex items-center gap-2.5 text-[1.125rem] font-semibold"><Crest name={who} />{who}</p>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-(--soft)">{before}</p>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{after}</p>
          </li>
        ))}
      </ul>
      <Sample>{note}</Sample>
    </Part>
  );
}
