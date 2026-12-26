"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, memo, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#2a1033",
  card: "#3a1b46",
  ink: "#fdeee4",
  soft: "#d6bbd2",
  line: "#5b3567",
  tint: "#ffb37a",
  onTint: "#2a1033",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  dark: true,
  round: 20,
  press: 12,
  weight: 650,
  track: -0.045,
  lead: 0.98,
  size: 4,
};

/** The film: fourteen seconds, a window 860 by 500. Everything in it depends on the moment: it can be played, rewound, stopped. */
const LONG = 14;
const [WIDE, HIGH] = [860, 500];
const PATH = [[0, 690, 452], [1.3, 162, 337], [2.5, 162, 337], [3.9, 609, 303], [4.5, 609, 303], [5, 643, 303], [6, 643, 303], [7.1, 104, 424], [9.3, 118, 436], [10.3, 738, 449], [11.7, 738, 449], [13, 650, 330], [LONG, 690, 452]] as const;
const CLICKS = [1.6, 4.2, 5.2, 7.4, 10.6] as const;
const smooth = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
/** Where the cursor is, and what the window has already received. */
function film(t: number) {
  const next = Math.max(1, PATH.findIndex(([at]) => at >= t));
  const [[a, ax, ay], [b, bx, by]] = [PATH[next - 1] ?? PATH[0], PATH[next] ?? PATH[0]];
  const part = smooth((t - a) / (b - a || 1));
  return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, hour: t > 1.6, seats: Number(t > 4.2) + Number(t > 5.2), typed: Math.max(0, Math.min(7, Math.floor((t - 7.6) / 0.2))), sent: t > 10.6, ticket: t > 11.1 };
}

interface Block { from: number; to: number; zoom: number }
/** One zoom per place clicked. Two clicks close together make only one. */
const auto = (): Block[] =>
  CLICKS.reduce<Block[]>((all, click) => {
    const last = all.at(-1);
    if (last && click - last.to < 0.6) last.to = click + 1;
    else all.push({ from: click - 0.8, to: click + 1, zoom: [1.9, 2.4, 2.1, 1.8][all.length] ?? 2 });
    return all;
  }, []);
/** The camera: it leans toward the cursor during a block, and straightens up after. */
function camera(t: number, blocks: readonly Block[]) {
  let [hold, push, x, y] = [0, 0, 0, 0];
  for (const { from, to, zoom } of blocks) {
    const part = smooth((t - from) / 0.75) * (1 - smooth((t - to) / 0.75));
    if (!part) continue;
    const [here, middle] = [film(Math.max(from, Math.min(to, t))), film((from + to) / 2)];
    hold += part;
    push += part * (zoom - 1);
    x += part * (here.x * 0.45 + middle.x * 0.55);
    y += part * (here.y * 0.45 + middle.y * 0.55);
  }
  const near = Math.min(1, hold);
  return { near, zoom: 1 + push, x: WIDE / 2 + ((hold ? x / hold : 0) - WIDE / 2) * near, y: HIGH / 2 + ((hold ? y / hold : 0) - HIGH / 2) * near };
}

/** The filmed window: a neighborhood movie theater where someone books two seats. */
const Screen = memo(function Screen({ hour, seats, typed, sent, ticket }: Omit<ReturnType<typeof film>, "x" | "y">) {
  return (
    <div className="absolute overflow-hidden rounded-[14px] bg-[#fffaf5] text-[15px] leading-tight text-[#2a1033] shadow-[0_40px_90px_-20px_rgb(10_2_14/0.75)]" style={{ width: WIDE, height: HIGH }}>
      <div className="flex h-9 items-center gap-1.5 border-b border-[#ecdcd6] bg-[#f6e9e3] px-3.5">{["#ff7a6b", "#ffb84d", "#7fc98a"].map((tone) => <i key={tone} className="size-2.5 rounded-full" style={{ background: tone }} />)}<span className="mx-auto rounded-full bg-[#fffaf5] px-5 py-1 text-[12px] text-[#7a5f7c]">larotonde.example</span></div>
      <svg viewBox="0 0 120 160" className="absolute top-14 left-7 w-33 rounded-[8px]"><path d="M0 0h120v160H0z" fill="#3b1550" /><circle cx="82" cy="46" r="26" fill="#ffb37a" /><path d="M0 108l34-26 30 20 26-30 30 26v62H0z" fill="#6d2b7c" /><path d="M46 160c22-30-14-34 10-58l6 0c-14 24 30 26 22 58z" fill="#fdeee4" /></svg>
      <p className="absolute top-14 left-43 w-36 text-[24px] leading-[0.98] font-bold tracking-[-0.04em]">The Big Detour</p>
      <p className="absolute top-37 left-43 w-32 text-[13px] leading-snug text-[#7a5f7c]">1&nbsp;hr&nbsp;47&nbsp;min, with Bertille Oumarou</p>
      <b className="absolute top-72.5 left-7 text-[13px]">Tonight</b>
      {["6:10\u00a0pm", "8:30\u00a0pm", "10:45\u00a0pm"].map((name, i) => <span key={name} className={join("absolute top-[318px] flex h-[38px] w-[84px] items-center justify-center rounded-[10px] border-2 font-semibold", hour && i === 1 ? "border-[#7a2f8c] bg-[#7a2f8c] text-[#fff]" : "border-[#e3cfd6]")} style={{ left: 28 + i * 92 }}>{name}</span>)}
      <b className="absolute top-[376px] left-7 text-[13px]">Under what name?</b>
      <span className={join("absolute top-[400px] left-7 flex h-12 w-[268px] items-center rounded-[10px] border-2 px-3.5 text-[17px]", typed ? "border-[#7a2f8c]" : "border-[#e3cfd6]")}>{"Camille".slice(0, typed)}{typed > 0 && !sent && <i className="ml-px h-5 w-0.5 bg-[#7a2f8c]" />}</span>
      <svg viewBox="0 0 440 26" className="absolute top-14 left-[374px] w-[440px]"><path d="M10 22Q220-8 430 22" fill="none" stroke="#d9c1cd" strokeWidth="6" strokeLinecap="round" /></svg>
      {Array.from({ length: 84 }, (_, i) => {
        const [row, column] = [Math.floor(i / 12), i % 12];
        const [taken, mine] = [(row * 7 + column * 5 + (row % 3)) % 11 < 3 && !(row === 5 && (column === 6 || column === 7)), row === 5 && column - 6 >= 0 && column - 6 < seats];
        return <i key={i} className={join("absolute size-[26px] rounded-t-[9px] rounded-b-[4px]", mine ? "bg-[#ff8a4c]" : taken ? "bg-[#e9d9df]" : "bg-[#b58ac0]")} style={{ left: 392 + column * 34, top: 108 + row * 32 + (row > 3 ? 22 : 0) }} />;
      })}
      <p className="absolute top-[414px] left-[392px] text-[13px] text-[#7a5f7c]">{seats ? `Row F, ${seats > 1 ? "seats 7 and 8" : "seat 7"}` : "Pick your seats"}<b className="mt-1 block text-[24px] tracking-[-0.03em] text-[#2a1033]">€{seats * 9}</b></p>
      <span className={join("absolute top-[425px] left-[642px] flex h-12 w-48 items-center justify-center rounded-[10px] text-[17px] font-semibold text-[#fff]", sent ? "bg-[#2f8a5b]" : seats ? "bg-[#7a2f8c]" : "bg-[#c9b3cc]")}>{sent ? "You’re booked" : "Book now"}</span>
      <div className={join("absolute top-13 right-5 flex w-72 items-center gap-3.5 rounded-[14px] bg-[#2a1033] p-3.5 text-[#fdeee4] shadow-[0_18px_30px_-12px_rgb(42_16_51/0.7)] transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:transition-none", !ticket && "-translate-y-24 opacity-0")}><span className="flex size-11 items-center justify-center rounded-[10px] bg-[#ff8a4c] text-[20px] font-bold text-[#2a1033]">F</span><span className="text-[13px] leading-snug"><b className="block text-[16px]">Two seats, 8:30&nbsp;pm</b>Enjoy the movie, Camille.</span></div>
    </div>
  );
});
/**
 * The window at one moment, seen by a camera: `s` pixels per film pixel, the point aimed at in `at`.
 * `grain`: the size it is drawn at before being scaled. Drawn at its resting size, it would be blurry up close.
 */
const World = ({ t, s, grain, x, y, at }: { t: number; s: number; grain: number; x: number; y: number; at: readonly [number, number] }) => {
  const { x: px, y: py, ...shot } = film(t);
  const click = CLICKS.find((when) => t >= when && t < when + 0.55);
  return (
    <div aria-hidden className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ width: WIDE * grain, height: HIGH * grain, transform: `translate(${at[0] - x * s}px, ${at[1] - y * s}px) scale(${s / grain})` }}>
      <div className="relative" style={{ width: WIDE, height: HIGH, zoom: grain }}>
        <Screen {...shot} />
        {click !== undefined && <i className="absolute size-16 rounded-full border-4 border-[#ff8a4c]" style={{ left: px - 32, top: py - 32, scale: 0.3 + ((t - click) / 0.55) * 0.9, opacity: 1 - (t - click) / 0.55 }} />}
        <svg viewBox="0 0 24 24" className="absolute w-9 fill-[#2a1033] stroke-[#fff] stroke-[1.6] drop-shadow-[0_4px_5px_rgb(42_16_51/0.4)] [stroke-linejoin:round]" style={{ left: px - 5, top: py - 4, scale: click === undefined ? 1 : 0.86 }}><path d="M3 2l17 9.5-7.2 1.9L9.5 20z" /></svg>
      </div>
    </div>
  );
};
const clock = (t: number) => `${t.toFixed(1)}\u00a0s`;
const times = (n: number) => `× ${n.toFixed(1)}`;

/** The film set: the picture from edge to edge, and the timeline below. */
function Studio({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; from: number; i: number } | null>(null);
  const [size, setSize] = useState<readonly [number, number]>([1416, 440]);
  const [t, setT] = useState(0.7);
  const [playing, setPlaying] = useState(false);
  const [blocks, setBlocks] = useState(auto);
  const [picked, setPicked] = useState(1);
  const [mode, setMode] = useState<"zoom" | "loupe">("zoom");
  const seen = useSeen(host, 0.2);
  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setSize([entry.contentRect.width, entry.contentRect.height]));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !seen) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const by = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      setT((was) => (was + by) % LONG);
      raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, seen]);
  useTour(host, [[700, () => setPlaying(true)], [14500, () => setMode("loupe")], [13500, () => setMode("zoom")]], 0.3);
  const [w, h] = size;
  const at = [w / 2, h / 2] as const;
  const base = Math.min((w - 28) / WIDE, (h - 44) / HIGH);
  const { near, zoom, x, y } = camera(t, blocks);
  const strong = w >= 900 ? 1 : 1.45;
  const now = film(t);
  const glass = Math.min(135, w * 0.26);
  const spot = [at[0] + (now.x - WIDE / 2) * base, at[1] + (now.y - HIGH / 2) * base] as const;
  const block = blocks[picked] ?? blocks[0];
  const change = (i: number, part: Partial<Block>) => setBlocks((all) => all.map((one, k) => (k === i ? { ...one, ...part } : one)));
  /** A block slides between its neighbors, without pushing them. */
  const slide = (i: number, from: number) => {
    const one = blocks[i];
    if (!one) return;
    const long = one.to - one.from;
    const start = Math.max((blocks[i - 1]?.to ?? -0.1) + 0.1, Math.min((blocks[i + 1]?.from ?? LONG + 0.1) - 0.1 - long, from));
    change(i, { from: start, to: start + long });
    setT(start + long / 2);
  };
  const move = (event: PointerEvent) => {
    const from = grip.current;
    if (from && track.current) slide(from.i, from.from + ((event.clientX - from.x) / track.current.clientWidth) * LONG);
  };
  const press = (i: number) => (event: KeyboardEvent) => {
    const one = blocks[i];
    const way = { ArrowLeft: -0.2, ArrowRight: 0.2 }[event.key];
    if (!one || !way) return;
    event.preventDefault();
    setPlaying(false);
    slide(i, one.from + way);
  };
  return (
    <div ref={host} data-part="demo" id="demo" className="-mt-17 flex min-h-[max(52rem,100svh)] flex-col">
      <div className="mx-auto w-full max-w-(--wide) px-5 pt-26 pb-6 sm:px-8 xl:px-0">{children}</div>
      <div ref={screen} className="relative mx-3 min-h-[17rem] flex-1 overflow-hidden rounded-[28px] bg-[radial-gradient(60%_90%_at_82%_100%,#ff9d6b,transparent_70%),radial-gradient(60%_90%_at_14%_100%,#a63a8c,transparent_72%),linear-gradient(#3b1550,#6b2a72)]">
        {mode === "zoom" ? <World t={t} s={base * (1 + (zoom - 1) * strong)} grain={base * 2} x={x} y={y} at={at} /> : (
          <>
            <World t={t} s={base} grain={base * 2} x={WIDE / 2} y={HIGH / 2} at={at} />
            {near > 0 && (
              <div aria-hidden className="absolute" style={{ left: spot[0], top: spot[1], scale: 0.4 + 0.6 * near, opacity: near }}>
                <span className="absolute h-8 w-40 origin-left rounded-full bg-[linear-gradient(#ffd0a8,#d97a3f)] shadow-[0_18px_30px_-8px_rgb(20_4_26/0.7)]" style={{ rotate: "45deg", translate: `${glass * 0.7}px ${glass * 0.7 - 16}px` }} />
                <span className="absolute overflow-hidden rounded-full shadow-[0_30px_60px_-14px_rgb(20_4_26/0.8)]" style={{ width: glass * 2, height: glass * 2, left: -glass, top: -glass }}>
                  <World t={t} s={base * (1 + (zoom - 1) * strong)} grain={base * 2} x={now.x} y={now.y} at={[glass, glass]} />
                  <span className="absolute inset-0 rounded-full border-[11px] border-[#ffb37a] bg-[radial-gradient(circle_at_32%_24%,rgb(255_255_255/0.5),transparent_34%)] shadow-[inset_0_0_30px_rgb(42_16_51/0.45)]" />
                </span>
              </div>
            )}
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-(--wide) px-5 pt-4 pb-6 sm:px-8 xl:px-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Act onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play the film"} className="w-12 px-0!"><Glyph name={playing ? "pause" : "play"} className="size-5 fill-current" /></Act>
          <span className="w-14 font-semibold tabular-nums">{clock(t)}</span>
          <Choice label="How to get closer" options={[["zoom", "Zoom"], ["loupe", "Loupe"]]} value={mode} onChange={setMode} />
          <Dial className="min-w-52 flex-1" label={`Block ${picked + 1}`} shown={times(block?.zoom ?? 1)} value={block?.zoom ?? 1} min={1.1} max={3.6} step={0.1} onChange={(value) => { change(picked, { zoom: value }); if (block) setT((block.from + block.to) / 2 + 0.3); setPlaying(false); }} />
          <Act kind="bare" onClick={() => { setBlocks(auto()); setPlaying(true); }}>Automatic zooms</Act>
        </div>
        <div ref={track} className="relative mt-2 h-24">
          <input type="range" aria-label="Position in the film" aria-valuetext={clock(t)} min={0} max={LONG - 0.01} step={0.05} value={t} onChange={(event) => { setT(event.currentTarget.valueAsNumber); setPlaying(false); }} className={join(RING, "absolute inset-x-0 top-0 h-11 w-full cursor-ew-resize appearance-none rounded-[8px] bg-[repeating-linear-gradient(90deg,#4b2558_0_58px,#432050_58px_60px)] [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0")} />
          {CLICKS.map((when) => <i key={when} aria-hidden className="pointer-events-none absolute top-4 size-3 -translate-x-1/2 rounded-full border-2 border-(--ink)" style={{ left: `${(when / LONG) * 100}%` }} />)}
          {blocks.map((one, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === picked}
              aria-label={`Block ${i + 1}, from ${clock(one.from)} to ${clock(one.to)}, ${times(one.zoom)}. The arrow keys move it.`}
              onClick={() => setPicked(i)}
              onKeyDown={press(i)}
              onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); grip.current = { x: event.clientX, from: one.from, i }; setPicked(i); setPlaying(false); }}
              onPointerMove={move}
              onPointerUp={() => (grip.current = null)}
              onPointerCancel={() => (grip.current = null)}
              className={join(RING, "absolute bottom-0 h-11 cursor-grab touch-none overflow-hidden rounded-[8px] text-[0.9375rem] font-semibold tabular-nums active:cursor-grabbing", i === picked ? "bg-(--tint) text-(--on-tint)" : "bg-[#8a4b7f] text-[#fff]")}
              style={{ left: `${(one.from / LONG) * 100}%`, width: `${((one.to - one.from) / LONG) * 100}%` }}
            >
              {times(one.zoom)}
            </button>
          ))}
          <span aria-hidden className="pointer-events-none absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 bg-(--ink) before:absolute before:-top-1 before:left-1/2 before:size-3 before:-translate-x-1/2 before:rounded-full before:bg-(--ink)" style={{ left: `${(t / LONG) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

/** The same moment in three formats: each one crops in its own way, at the same time. */
function Frames() {
  const host = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(4.9);
  const [room, setRoom] = useState(1216);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => entry && setRoom(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // All three fit on one row when there is room: their widths add up to 3.34 heights.
  const tall = room > 860 ? (room - 48) / 3.35 : Math.min(420, room * 0.86);
  const shot = camera(t, auto());
  return (
    <Part name="extra" tone="tint" className="overflow-hidden">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>One film, three frames</Title>
          <Lead className="mt-5">No reshoots for the phone. Loupe knows where people are looking, and keeps that spot in the middle, whether the picture is wide, square or vertical.</Lead>
        </div>
        <Dial label="Move through the film" shown={clock(t)} value={t} min={0} max={LONG - 0.1} step={0.1} onChange={setT} />
      </div>
      <div ref={host} className="mt-10 flex flex-wrap items-start gap-x-6 gap-y-8">
        {([[16 / 9, "Wide, for the page"], [1, "Square, for the feed"], [9 / 16, "Vertical, for the phone"]] as const).map(([shape, name]) => {
          const [w, h] = shape > 1 ? [Math.min(room, tall * shape), Math.min(room, tall * shape) / shape] : [tall * shape, tall];
          const far = Math.max(w / WIDE, (h * 0.86) / HIGH);
          const s = far * (0.94 + (shot.zoom - 1) * 0.55);
          // Never an empty edge: the point aimed at stops half a picture away from the edges of the window.
          const keep = (want: number, view: number, whole: number) => (view > whole ? whole / 2 : Math.max(view / 2 - 20, Math.min(whole - view / 2 + 20, want)));
          return (
            <figure key={name} style={{ width: w }}>
              <div className="relative overflow-hidden rounded-(--round) bg-[linear-gradient(140deg,#57205f,#a63a8c)]" style={{ height: h }}><World t={t} s={s} grain={far * 1.4} x={keep(film(t).x, w / s, WIDE)} y={keep(film(t).y, h / s, HIGH)} at={[w / 2, h / 2]} /></div>
              <figcaption className="mt-3 font-semibold">{name}</figcaption>
            </figure>
          );
        })}
      </div>
    </Part>
  );
}

const Pane = ({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) => <div aria-hidden style={style} className={join("relative flex h-52 items-center justify-center overflow-hidden rounded-[14px] bg-(--paper)", className)}>{children}</div>;
/** A shaky hand, and the same line once smoothed: each point becomes the average of its neighbors. */
const SHAKY = Array.from({ length: 60 }, (_, i) => [16 + i * 4.9, 104 + 52 * Math.sin(i / 9) + 15 * Math.sin(i * 2.7) + 9 * Math.sin(i * 5.3 + 1)] as const);
const calm = SHAKY.map(([x], i) => { const near = SHAKY.slice(Math.max(0, i - 6), i + 7); return [x, near.reduce((sum, [, y]) => sum + y, 0) / near.length] as const; });
const line = (points: readonly (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const VOICE = Array.from({ length: 34 }, (_, i) => ((i > 6 && i < 12) || (i > 21 && i < 27) ? 0.06 : 0.3 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))));

export function LoupePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-[3.2] [stroke-linecap:round]"><circle cx="10" cy="10" r="7" className="stroke-(--tint)" /><path d="M15.5 15.5L21 21" className="stroke-(--ink)" /></svg>;
  const silence = VOICE.filter((one) => one < 0.1).length;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance [&_h2]:[font-stretch:84%] [&_h2]:[word-spacing:0.1em]">
      <NavPill name="Loupe" mark={mark} links={[["The edit", "#demo"], ["The settings", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Record my screen", "#debut"]} />
      <main>
        <section data-part="hero">
          <Studio>
            <h1 className="text-[clamp(2.75rem,8vw,4.5rem)] leading-[0.94] font-bold tracking-[-0.045em] [font-stretch:80%] [word-spacing:0.12em] lg:text-[min(6vw,5.375rem)] lg:whitespace-nowrap">Record your screen, it leans in by itself</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-12 gap-y-4">
              <p className="max-w-lg text-[1.125rem] leading-snug text-(--soft)">Loupe watches where you click and zooms at the right moment. You talk, and the edit is done.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut">Record my screen</Go><Go kind="bare" href="#fonctions">The settings</Go></p>
            </div>
          </Studio>
        </section>
        <ProofBand names={["Fennel Studio", "Radio Bastion", "Lucarne", "Maison Tessier", "North Park Clinic", "Ondine & Sons", "The Hallway Gazette"]} note="Sample teams: none of these companies exist." />
        <Strip
          tone="card"
          title="What we used to fix by hand"
          items={[
            { title: "The cursor walks a straight line", text: "A hand hesitates, a mouse snags. Loupe keeps the path and takes out the shake.", figure: <Pane><svg viewBox="0 0 320 208" className="size-full fill-none [stroke-linecap:round] [stroke-linejoin:round]"><path d={line(SHAKY)} className="stroke-[#8a4b7f] stroke-2" /><path d={line(calm)} className="stroke-(--tint) stroke-5" /><path transform="translate(300 60) scale(1.6)" d="M0 0l15 8-6.3 1.7-2.8 5.9z" className="fill-(--ink)" /></svg></Pane> },
            { title: "Keystrokes can be seen", text: "A shortcut goes by too fast to read. It is spelled out at the bottom of the picture, for as long as it takes.", figure: <Pane className="gap-3">{["Ctrl", "Shift", "P"].map((key) => <span key={key} className="flex h-18 min-w-18 items-center justify-center rounded-[14px] border-b-6 border-[#8a4b7f] bg-(--ink) px-4 text-[1.375rem] font-semibold text-(--paper)">{key}</span>)}</Pane> },
            { title: "Silences see themselves out", text: `Here, ${Math.round((silence / VOICE.length) * 100)}% of the track is gone, and nobody can tell.`, figure: <Pane className="gap-1 px-4">{VOICE.map((tall, i) => <i key={i} className={join("flex-1 rounded-full", tall < 0.1 ? "border border-dashed border-(--soft)" : "bg-(--tint)")} style={{ height: tall < 0.1 ? 96 : tall * 130 }} />)}</Pane> },
            { title: "Your face, in a corner", text: "A small circle, not an official portrait. It steps aside when it’s hiding something.", figure: <Pane className="bg-[linear-gradient(140deg,#57205f,#a63a8c)]"><span className="absolute top-6 left-6 h-36 w-56 rounded-[10px] bg-[#fffaf5]" /><svg viewBox="0 0 100 100" className="absolute right-5 bottom-4 size-28 rounded-full border-4 border-(--ink) bg-[#ffb37a]"><path d="M14 100c2-28 18-34 36-34s34 6 36 34z" fill="#2f6f6a" /><path d="M42 58h16v14q-8 8-16 0z" fill="#b96a45" /><ellipse cx="50" cy="43" rx="19" ry="23" fill="#d58a5f" /><path d="M28 46C24 14 44 12 54 14c22 2 22 22 17 34-2-12-8-16-18-19-8 5-18 5-21 17z" fill="#2a1033" /><path d="M42 53q8 7 16 0" fill="none" stroke="#2a1033" strokeWidth="2.5" strokeLinecap="round" /><circle cx="42" cy="43" r="2" fill="#2a1033" /><circle cx="58" cy="43" r="2" fill="#2a1033" /></svg></Pane> },
            { title: "Your desktop stays private", text: "Notifications, tabs, the “to sort since 2019” folder: anything that sticks out of the window is replaced by a backdrop.", figure: <Pane className="bg-[radial-gradient(circle_at_80%_90%,#ff9d6b,transparent_60%),radial-gradient(circle_at_10%_80%,#a63a8c,transparent_60%),linear-gradient(#2a1033,#57205f)]"><span className="h-28 w-44 rounded-[10px] bg-[#fffaf5] shadow-[0_24px_40px_-12px_rgb(10_2_14/0.8)]" /></Pane> },
          ]}
        />
        <Frames />
        <PlanSingle
          title="Once, and it’s yours"
          price="€69"
          per="a single payment, for both your computers"
          lead="No subscription sneaking up on you in July. The trial is the full thing, with a small watermark at the bottom left."
          points={["Films of any length", "Export up to 4K, or as a GIF for the nostalgic", "A year of new features, then the version you have, forever"]}
          act="Record my screen"
          note="Everything happens on your computer: the film only leaves it if you send it."
        />
        <FaqSplit
          tone="card"
          title="Off camera"
          items={[
            ["How does it know where to zoom?", "It notes the place and the moment of every click. Two neighboring clicks make a single zoom, a long silence makes a wide shot. The timeline above is worked out that way."],
            ["What if it gets it wrong?", "You drag the block, the camera follows. There is nothing to run again: the picture changes as you move."],
            ["Will my computer start huffing and puffing?", "A little during export, not while recording. The zoom is an instruction, not a second video."],
            ["Will it make me queasy?", "Starts and stops are cushioned, and you can switch to the loupe, which leaves the screen still."],
          ]}
        />
        <EndPoster title="We’re rolling" act={["Record my screen", "#haut"]} art={<svg viewBox="0 0 300 300" aria-hidden className="pointer-events-none absolute -end-10 -top-6 w-[27rem] overflow-visible fill-none max-lg:hidden"><path d="M200 200l84 84" stroke="#d97a3f" strokeWidth="34" strokeLinecap="round" /><circle cx="126" cy="126" r="104" className="fill-(--card)" stroke="#ffb37a" strokeWidth="20" /><circle cx="126" cy="126" r="34" fill="#ff5d4f" /><path d="M58 92a78 78 0 0144-38" stroke="#fdeee4" strokeWidth="9" strokeLinecap="round" /></svg>} />
      </main>
      <FootGiant name="Loupe" letter={0.54} links={[["The edit", "#demo"], ["The settings", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Loupe, La Rotonde movie theater, its film and the price are imaginary. The camera isn’t: every zoom is calculated from the clicks, and follows the blocks you move." />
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

/** A floating pill in the middle: the page passes underneath. */
function NavPill({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-3 z-60 px-3">
      <nav aria-label="Main" className="relative mx-auto flex h-14 w-full items-center gap-6 rounded-full border border-(--line) bg-(--paper) ps-5 pe-1.5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.4)] md:w-fit [&_details>div]:mt-2 [&_details>div]:rounded-[24px] [&_details>div]:border">
        <Brand name={name} mark={mark} className="text-[1.125rem]" />
        <div className="hidden gap-5 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="rounded-full! max-md:hidden">{act[0]}</Go>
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

/** The name, as wide as the page. `letter`: the average width of a letter, as a share of its size; a wide typeface needs 0.7 or more. */
function FootGiant({ name, links, note, tone = "paper", letter = 0.58 }: FootProps & { tone?: Tone; letter?: number }) {
  const size = Math.min(30, 92 / (letter * Math.max(4, name.length)));
  return (
    <footer data-part="foot" style={TONES[tone]} className="overflow-hidden px-5 pt-(--air) pb-6 sm:px-8 lg:px-12">
      <div className="flex flex-wrap gap-x-7">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</div>
      <p className="mt-4 max-w-[44em] text-[0.9375rem] leading-relaxed text-(--soft)">{note}</p>
      <p aria-hidden style={{ fontSize: `${size}vw` }} className={join(HUGE, "mt-8 -mb-[0.12em] leading-[0.8] whitespace-nowrap")}>{name}</p>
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

/** The title on the left, the questions on the right, folded. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A strip of large cards that you drag. The cut edge says there are more. */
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

/** A single price, said big. Nothing to compare. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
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

/** True as long as part of the element is on screen. */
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
