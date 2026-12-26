"use client";

import "@fontsource-variable/archivo/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f4f4f4",
  ink: "#0a0a0a",
  soft: "#575757",
  line: "#d9d9d9",
  tint: "#0a0a0a",
  onTint: "#ffffff",
  display: "'Archivo Variable', Archivo, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  round: 20,
  press: 10,
  weight: 760,
  track: -0.045,
  lead: 0.98,
  size: 4,
};
/** The only color on the page, and only the cord has it. */
const RED = "#e10600";

const SHARED = ["Balance", "90 days of transactions", "Account holder’s name"] as const;
const NEVER = ["Your username", "Your password", "The right to pay"] as const;
/** Three made-up banks, and what each would answer, in the order of SHARED. */
const BANKS = [
  { name: "Canal Bank", at: "at Canal Bank", gives: ["€2,418.07", "43 transactions", "Camille Fauvet"] },
  { name: "Dunes Credit", at: "at Dunes Credit", gives: ["€611.30", "18 transactions", "C. Fauvet"] },
  { name: "Boreal Savings", at: "at Boreal Savings", gives: ["€12,050.00", "2 transactions", "Miss Fauvet"] },
] as const;

interface Knot {
  x: number;
  y: number;
  /** Where it was one frame earlier: its speed comes from that. */
  px: number;
  py: number;
}
const KNOTS = 30;

function Wall() {
  const host = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cable = useRef<HTMLDivElement>(null);
  const jack = useRef<HTMLSpanElement>(null);
  const plug = useRef<HTMLDivElement>(null);
  const holes = useRef<(HTMLSpanElement | null)[]>([]);
  const rope = useRef<Knot[]>([]);
  const hand = useRef<{ x: number; y: number } | null>(null);
  const seat = useRef({ in: false, since: 0 });
  const [bank, setBank] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [share, setShare] = useState<readonly boolean[]>([true, true, false]);

  const redraw = useDrawing(cable, (c, { width, height, dpr, time, delta, still }) => {
    const box = stage.current?.getBoundingClientRect();
    const spot = (el: Element | null | undefined) => {
      const at = el?.getBoundingClientRect();
      return at && box ? { x: at.left + at.width / 2 - box.left, y: at.top + at.height / 2 - box.top } : { x: 0, y: 0 };
    };
    const [W, H] = [width / dpr, height / dpr];
    const from = spot(jack.current);
    const sockets = holes.current.map(spot);
    // Long enough for the farthest socket, with a little slack.
    const step = (Math.max(...sockets.map(({ x, y }) => Math.hypot(x - from.x, y - from.y))) * 1.16 + 30) / (KNOTS - 1);
    const goal = bank === null ? null : (sockets[bank] ?? null);
    // Sockets in a column: large screen. In a row: the cord rests on the edge of the app, instead of hiding its text.
    const wide = Math.abs((sockets[0]?.x ?? 0) - (sockets[1]?.x ?? 0)) < 9;
    const ground = (i: number) => (wide ? H - 34 : from.y - (i === KNOTS - 1 ? 25 : 5));
    let all = rope.current;
    if (!all.length) rope.current = all = Array.from({ length: KNOTS }, (_, i) => {
      const u = i / (KNOTS - 1);
      const [x, y] = [from.x + (W * (wide ? 0.6 : 0.62) - from.x) * u, from.y + ((wide ? H * 0.86 : from.y - 90) - from.y) * u + Math.sin(u * Math.PI) * (wide ? 60 : -40)];
      return { x, y, px: x, py: y };
    });
    const last = all[KNOTS - 1];
    if (!last) return false;
    const rounds = still ? 260 : 3;
    for (let round = 0; round < rounds; round++) {
      all.forEach((knot, i) => {
        if (!i) return;
        const [vx, vy] = [(knot.x - knot.px) * 0.986, (knot.y - knot.py) * 0.986];
        const floor = ground(i);
        [knot.px, knot.py] = [knot.x, knot.y];
        knot.x += vx;
        knot.y = Math.min(floor, knot.y + vy + (i === KNOTS - 1 ? 0.32 : 0.22));
        if (knot.y === floor) knot.px += (knot.x - knot.px) * 0.4;
      });
      const pull = hand.current ?? goal;
      if (pull) {
        const ease = hand.current || still ? 1 : 1 - Math.exp(-delta * 2.6);
        last.x = last.px += (pull.x - last.px) * ease;
        last.y = last.py += (pull.y - last.py) * ease;
      }
      for (let pass = 0; pass < 26; pass++) {
        const head = all[0];
        if (head) [head.x, head.y] = [from.x, from.y];
        for (let i = 1; i < KNOTS; i++) {
          const [a, b] = [all[i - 1], all[i]];
          if (!a || !b) continue;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const far = Math.hypot(dx, dy) || 1;
          const fix = (far - step) / far / 2;
          const stuck = i === KNOTS - 1 && pull;
          a.x += dx * fix * (i === 1 ? 0 : stuck ? 2 : 1);
          a.y += dy * fix * (i === 1 ? 0 : stuck ? 2 : 1);
          b.x -= dx * fix * (stuck ? 0 : i === 1 ? 2 : 1);
          b.y -= dy * fix * (stuck ? 0 : i === 1 ? 2 : 1);
        }
      }
    }
    const seated = Boolean(goal && !hand.current && Math.hypot(goal.x - last.x, goal.y - last.y) < 3);
    if (seated !== seat.current.in) {
      seat.current = { in: seated, since: time };
      setLive(seated);
    }
    plug.current?.style.setProperty("translate", `${last.x}px ${last.y}px`);

    c.scale(dpr, dpr);
    c.lineCap = c.lineJoin = "round";
    const bank_ = seated && goal;
    if (bank_) {
      // The plug, seen from behind, and the ripple of the click.
      const age = time - seat.current.since;
      if (age < 0.6 && !still) {
        c.strokeStyle = `rgb(225 6 0 / ${1 - age / 0.6})`;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(goal.x, goal.y, 40 + age * 110, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = "#0a0a0a";
      c.beginPath();
      c.arc(goal.x, goal.y, 37, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#5c5c5c";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(goal.x, goal.y, 29, 0, Math.PI * 2);
      c.stroke();
    }
    const trace = () => {
      c.beginPath();
      all.forEach((knot, i) => {
        const next = all[i + 1];
        if (!i) c.moveTo(knot.x, knot.y);
        else if (next) c.quadraticCurveTo(knot.x, knot.y, (knot.x + next.x) / 2, (knot.y + next.y) / 2);
        else c.lineTo(knot.x, knot.y);
      });
      c.stroke();
    };
    c.strokeStyle = RED;
    c.lineWidth = 9;
    trace();
    c.save();
    c.translate(-1.2, -1.8);
    c.strokeStyle = "rgb(255 255 255 / 0.55)";
    c.lineWidth = 1.6;
    trace();
    c.restore();
    if (bank_) {
      // One bead per thing shared: it goes from the bank to the app, never the other way.
      c.fillStyle = "#ffffff";
      share.forEach((on, i) => {
        const at = (1 - ((time * 0.34 + i / 3) % 1)) * (KNOTS - 1);
        const [a, b] = [all[Math.floor(at)], all[Math.ceil(at)]];
        if (!on || !a || !b) return;
        c.beginPath();
        c.arc(a.x + (b.x - a.x) * (at % 1), a.y + (b.y - a.y) * (at % 1), 3.1, 0, Math.PI * 2);
        c.fill();
      });
      c.fillStyle = "#0a0a0a";
      c.beginPath();
      c.arc(goal.x, goal.y, 9, 0, Math.PI * 2);
      c.fill();
    } else {
      const before = all[KNOTS - 3] ?? last;
      c.save();
      c.translate(last.x, last.y);
      c.rotate(Math.atan2(last.y - before.y, last.x - before.x));
      c.fillStyle = "#0a0a0a";
      c.fill(new Path2D("M-24-7h10v14h-10zM-12-9q18-14 32-14h16v46H20Q6 23-12 9z"));
      c.fill(new Path2D("M36-14h22a3 3 0 010 6H36zM36 8h22a3 3 0 010 6H36z"));
      c.strokeStyle = "#ffffff";
      c.lineWidth = 1.4;
      c.stroke(new Path2D("M-20-6v12M-16-7v14M26-17v34"));
      c.restore();
    }
    return true;
  });

  const plugIn = (index: number | null) => {
    hand.current = null;
    setBank(index);
    // In reduced motion, a plug dropped in thin air changes no state: the picture has to be asked for again.
    redraw();
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    if (event.type === "pointerdown") {
      event.currentTarget.setPointerCapture(event.pointerId);
      setBank(null);
    } else if (!event.buttons && event.type !== "pointerup") return;
    const at = { x: event.clientX - box.left, y: event.clientY - box.top };
    const away = holes.current.map((el) => {
      const hole = el?.getBoundingClientRect();
      return hole ? Math.hypot(hole.left + hole.width / 2 - event.clientX, hole.top + hole.height / 2 - event.clientY) : Infinity;
    });
    const best = Math.min(...away);
    const caught = best < 95 ? away.indexOf(best) : null;
    if (event.type === "pointerup") {
      setNear(null);
      plugIn(caught);
    } else {
      hand.current = at;
      setNear(caught);
      redraw();
    }
  };
  useTour(host, [[1700, () => setBank(0)], [3600, () => setShare([true, true, true])], [2600, () => setShare([true, false, false])], [2600, () => setBank(2)]], 0.3);
  const plugged = live && bank !== null ? BANKS[bank] : null;
  return (
    <section ref={host} data-part="hero" className="overflow-hidden">
      <div ref={stage} id="demo" data-part="demo" className="relative mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] gap-x-10 px-5 pt-8 pb-14 sm:px-8 lg:grid-cols-[1fr_13rem] lg:grid-rows-[auto_1fr] lg:px-12 xl:px-[7rem]">
        <div>
          <h1 className="text-[clamp(3rem,14.5vw,4.75rem)] leading-[0.88] font-[800] tracking-[-0.065em] [font-stretch:112%] lg:text-[clamp(5rem,8vw,7.5rem)]">One cord to<br />the bank, and<br />nothing more</h1>
          <Lead className="mt-6 max-w-[29em] text-(--ink)!">Cordon connects an app to an account, read-only. You plug in, you choose what goes through, you unplug. Grab the plug and try it.</Lead>
        </div>
        <ul className="mt-8 flex items-end justify-between gap-3 lg:row-span-2 lg:mt-3 lg:flex-col lg:items-center lg:justify-around">
          {BANKS.map(({ name }, i) => (
            <li key={name}>
              <button type="button" aria-pressed={bank === i} onClick={() => plugIn(bank === i ? null : i)} className={join(RING, "group flex w-[min(6rem,26vw)] cursor-pointer flex-col items-center gap-3 rounded-(--round) text-center text-[1rem] leading-tight font-semibold max-lg:flex-col-reverse sm:w-36 lg:text-[1.0625rem]")}>
                <span aria-hidden className={join("flex size-[min(6rem,26vw)] items-center justify-center rounded-(--round) border-2 bg-(--paper) transition-[scale,box-shadow] duration-200 sm:size-36", near === i ? "scale-108 border-(--ink) shadow-[0_0_0_4px_#0a0a0a]" : "border-(--ink) group-hover:shadow-[0_0_0_3px_#d9d9d9]")}>
                  <span ref={(el) => { holes.current[i] = el; }} className="relative flex size-[min(4.75rem,20vw)] items-center justify-center gap-5.5 rounded-full border-2 border-(--ink) bg-(--card) shadow-[inset_0_5px_0_#d9d9d9] sm:size-24 sm:gap-7"><span className="size-2.5 rounded-full bg-(--ink)" /><span className="size-2.5 rounded-full bg-(--ink)" /><span className="absolute top-2.5 size-3 rounded-full border-2 border-(--ink) bg-(--paper)" /></span>
                </span>
                <span className="relative z-30 [text-shadow:2px_0_#fff,-2px_0_#fff,0_2px_#fff,0_-2px_#fff,1.5px_1.5px_#fff,-1.5px_-1.5px_#fff,1.5px_-1.5px_#fff,-1.5px_1.5px_#fff]">{name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div data-fil className="relative z-10 mt-44 w-full max-w-[29rem] self-end rounded-(--round) border-2 border-(--ink) bg-(--paper) p-5 sm:p-6 lg:mt-12">
          <span ref={jack} aria-hidden className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-(--ink) lg:top-1/3 lg:-right-1.5 lg:left-auto" />
          <p aria-live="polite" className="text-[1.25rem] leading-snug font-bold tracking-[-0.02em]">{plugged ? (share.includes(true) ? `Lutine is reading your account ${plugged.at}` : "The cord is plugged in, but nothing goes through") : "Lutine, a spending diary, is waiting for an account"}</p>
          <div className="mt-3">
            {SHARED.map((what, i) => (
              <Flip key={what} on={share[i] ?? false} onChange={(on) => setShare(share.map((old, at) => (at === i ? on : old)))} className="border-t border-(--line) py-1.5" label={<span className="flex flex-wrap justify-between gap-x-4"><span>{what}</span><b className="font-semibold tabular-nums">{!share[i] ? <span className="font-normal text-(--soft)">Blocked</span> : plugged ? plugged.gives[i] : <span className="font-normal text-(--soft)">Waiting</span>}</b></span>} />
            ))}
          </div>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4 border-t-2 border-(--ink) pt-3">
            <ul className="text-[0.9375rem] text-(--soft)"><li className="font-semibold text-(--ink)">Never in this cord</li>{NEVER.map((what) => <li key={what} className="flex items-center gap-1.5"><Glyph name="cross" className="size-3.5!" />{what}</li>)}</ul>
            <Act onClick={() => plugIn(bank === null ? 0 : null)}>{bank === null ? "Plug in" : "Unplug"}</Act>
          </div>
        </div>
        <div ref={cable} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
        <div ref={plug} aria-hidden onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={() => { setNear(null); plugIn(null); }} className="absolute top-0 left-0 z-20 -m-11 size-22 cursor-grab touch-none rounded-full active:cursor-grabbing" />
      </div>
    </section>
  );
}

/** The cord leaves the app and runs down the whole page, from one margin to the other. Scrolling pulls it. */
function Thread() {
  const host = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  const [way, setWay] = useState("");
  useEffect(() => {
    const main = host.current?.parentElement;
    if (!main) return;
    const watch = new ResizeObserver(() => {
      const base = main.getBoundingClientRect();
      const [from, button] = ["[data-fil]", "#debut a"].map((what) => main.querySelector(what)?.getBoundingClientRect());
      if (!from || !button) return;
      const left = Math.max(9, (base.width - 1216) / 2 - 44);
      const r = Math.min(34, left * 0.9);
      let x = from.left - base.left + from.width / 2;
      let path = `M${x} ${from.bottom - base.top}`;
      const turn = (y: number, next: number, side: number) => {
        path += `V${y - r}Q${x} ${y} ${x + side * r} ${y}H${next - side * r}Q${next} ${y} ${next} ${y + r}`;
        x = next;
      };
      [...main.querySelectorAll(":scope > [data-part]")].slice(1).forEach((part, i) => turn(part.getBoundingClientRect().top - base.top, i % 2 ? base.width - left : left, i % 2 ? 1 : -1));
      const y = button.top - base.top + button.height / 2;
      setWay(`${path}V${y - r}Q${x} ${y} ${x - r} ${y}H${button.right - base.left + 26}`);
    });
    watch.observe(main);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const path = line.current;
    if (!path || !way) return;
    const full = path.getTotalLength();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pull = () => {
      const goal = innerHeight * 0.7 - (host.current?.getBoundingClientRect().top ?? 0);
      let [low, high] = [0, full];
      if (calm) low = full;
      else for (let i = 0; i < 14; i++) {
        const half = (low + high) / 2;
        if (path.getPointAtLength(half).y < goal) low = half;
        else high = half;
      }
      const [tip, before] = [path.getPointAtLength(low), path.getPointAtLength(Math.max(0, low - 6))];
      path.style.strokeDasharray = `${low} ${full + 9}`;
      head.current?.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${(Math.atan2(tip.y - before.y, tip.x - before.x) * 180) / Math.PI})`);
    };
    pull();
    addEventListener("scroll", pull, { passive: true });
    return () => removeEventListener("scroll", pull);
  }, [way]);
  return (
    <svg ref={host} aria-hidden className="pointer-events-none absolute inset-0 z-20 size-full">
      {way && <><path ref={line} d={way} fill="none" stroke={RED} strokeWidth="5" /><g ref={head}><path d="M-3-6h14q5 0 5 5v2q0 5-5 5H-3z" fill={RED} /><path d="M15-4h9M15 4h9" stroke={RED} strokeWidth="3" strokeLinecap="round" /></g></>}
    </svg>
  );
}

const CORES = [
  { x: 50, y: 26, text: "A number, and its time. Without you, we read it again no more than four times a day: that is the European rule." },
  { x: 70.8, y: 62, text: "The date, the description, the amount. Ninety days back, not one more." },
  { x: 29.2, y: 62, text: "Enough to check that the account really is yours. No address, no phone number." },
] as const;
/** The cord cut clean: three conductors, and the empty places for what will never be there. */
function Section() {
  const [open, setOpen] = useState(0);
  return (
    <Part name="extra" id="coupe" inner="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <div className="relative mx-auto aspect-square w-full max-w-[34rem]">
        <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0">
          <circle cx="50" cy="50" r="46" fill="#fff" stroke={RED} strokeWidth="6.5" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="#0a0a0a" strokeWidth=".4" />
          {[[50, 74.5], [29.5, 38], [70.5, 38]].map(([x = 0, y = 0]) => <g key={x} fill="none" stroke="#8a8a8a" strokeWidth=".5"><circle cx={x} cy={y} r="6.5" strokeDasharray="1.5 1.2" /><path d={`M${x - 2.4} ${y - 2.4}l4.8 4.8m0-4.8l-4.8 4.8`} /></g>)}
          {CORES.map(({ x, y }, i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="14.5" fill={open === i ? "#0a0a0a" : "#fff"} stroke="#0a0a0a" strokeWidth=".9" className="transition-[fill] duration-200" />
              {[[0, 1], [4.1, 6], [8.2, 12]].flatMap(([far = 0, many = 1]) => Array.from({ length: many }, (_, k) => <circle key={`${far}-${k}`} cx={far * Math.cos((k / many) * Math.PI * 2)} cy={far * Math.sin((k / many) * Math.PI * 2)} r="1.85" fill={open === i ? "#fff" : "#0a0a0a"} />))}
            </g>
          ))}
        </svg>
        {CORES.map(({ x, y }, i) => <button key={x} type="button" aria-pressed={open === i} onClick={() => setOpen(i)} className={join(RING, "absolute size-[30%] -translate-1/2 cursor-pointer rounded-full")} style={{ left: `${x}%`, top: `${y}%` }}><span className="sr-only">{SHARED[i]}</span></button>)}
      </div>
      <div>
        <Title>Cut clean through, this is all it holds</Title>
        <div role="group" aria-label="The wires inside" className="mt-8 border-t-2 border-(--ink)">
          {SHARED.map((what, i) => (
            <button key={what} type="button" aria-expanded={open === i} onClick={() => setOpen(i)} className={join(RING, "block w-full cursor-pointer border-b border-(--line) py-4 text-start")}>
              <span className="text-[1.25rem] font-bold tracking-[-0.02em]">{what}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><span className="overflow-hidden"><span className="block pt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{CORES[i]?.text}</span></span></span>
            </button>
          ))}
        </div>
        <Lead className="mt-6">The three empty slots are for the username, the password and the right to pay. They will stay empty: you give those to your bank, on its own page, and to nobody else.</Lead>
      </div>
    </Part>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** A bank description becomes a sentence: we drop the jargon, read the date and give the name its lowercase back. */
function plain(raw: string): string {
  const [, day = "1", month = "1"] = /(\d{2})(\d{2})\b/.exec(raw) ?? [];
  const name = raw.replace(/\b(CB|PRLV|SEPA|VIR|INST|FR|\d+)\b/g, "").trim().toLowerCase().replace(/^\S|(?<=\s)\S(?=\S{3})/g, (letter) => letter.toUpperCase());
  return `${name}, ${MONTHS[Number(month) - 1] ?? ""} ${Number(day)}`;
}
const Code = ({ children }: { children: string }) => <pre className="rounded-[12px] bg-(--ink) p-4 font-['Commit_Mono',monospace] text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-wrap text-[#fff]">{children}</pre>;

export function CordonPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none" strokeWidth="2.6" strokeLinecap="round"><path d="M2 19c8 4 3-13 11-10" stroke={RED} /><path d="M13 5h4a4 4 0 010 8h-4zM18.5 7H23M18.5 11H23" className="fill-(--ink) stroke-(--ink)" strokeWidth="1.8" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Cordon" mark={mark} links={[["The socket", "#demo"], ["The cross section", "#coupe"], ["For your teams", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Plug in", "#debut"]} />
      <main className="relative">
        <Wall />
        <ProofBand names={["Lutine", "Lined Notebook", "Fair Rent", "Three Columns", "Piggy Bank & Co.", "Step by Step"]} note="Sample apps: none of them exist." />
        <Section />
        <Bento
          tone="card"
          title="On your side of the wall"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "A single call", text: "The same for every bank. So is the answer.", figure: <Code>{"GET /accounts/acc_1/balance\n\n{ \"balance\":\u00a02418.07, \"currency\":\u00a0\"EUR\", \"read\":\u00a0\"09:41\" }"}</Code> },
            { title: "It lets you know", text: "A transaction comes in, your server gets a call. No need to ask “are we there yet?” every minute." },
            { title: "It unplugs", text: "From the app, from the bank or on its own: after 180 days, consent has to be given again." },
            { title: "It translates", text: "Banks write like telegrams. We give back sentences.", figure: <dl className="grid gap-2">{["CB CORNER BAKERY 1207 FR", "PRLV SEPA BOXING CLUB 0109", "VIR INST OFFICE RENT 0503"].map((raw) => <div key={raw} className="grid gap-x-6 border-t border-(--line) pt-2 sm:grid-cols-2"><dt className="font-['Commit_Mono',monospace] text-[0.9375rem] text-(--soft)">{raw}</dt><dd className="font-semibold">{plain(raw)}</dd></div>)}</dl> },
          ]}
        />
        <PlanMeter
          title="We count the cords plugged in"
          lead="A hundred connected accounts are free, for good. Once unplugged, a cord costs nothing."
          dial={{ label: "Connected accounts", min: 0, max: 20_000, step: 100, from: 2_500, show: (value) => value.toLocaleString("en-US") }}
          price={(value) => `€${(Math.max(0, value - 100) * 0.18).toLocaleString("en-US", { maximumFractionDigits: 0 })}`}
          lines={(value) => [["Free", Math.min(100, value).toLocaleString("en-US")], ["Counted, 18 cents each", Math.max(0, value - 100).toLocaleString("en-US")], ["Reads", "As many as you like"]]}
          act="Plug in"
          note="Per month, before tax. No commitment: the button to leave is in the same place as the one to join."
        />
        <FaqTalk
          tone="card"
          title="Before you stick your fingers in the socket"
          items={[
            ["Can the app pay on my behalf?", "No. This cord is read-only. Paying would take another one, and another consent from you."],
            ["Do you see my password?", "No. You type it at your bank, on its own page. It answers us with a yes or a no."],
            ["How do I know what is plugged in?", "A page lists your cords, with the date and what goes through each one. Pull on one to unplug it."],
            ["What if my bank is down?", "The cord stays in place, carrying nothing. The app sees the time of the last read, and can say so."],
          ]}
        />
        <EndPoster tone="tint" title="Get plugged in" act={["Try the socket", "#haut"]} />
        <Thread />
      </main>
      <FootLine name="Cordon" mark={mark} links={[["The socket", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Cordon, Lutine, the three banks and the account holder are imaginary; nothing is connected and no number is asked for. The four reads a day without you and the consent to renew every 180 days are real European rules." />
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

/** You pick the question, the answer arrives as in a conversation. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Boxes of unequal sizes. `spans`: how many of the six columns each one takes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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
