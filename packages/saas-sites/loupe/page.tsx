"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EndPoster, FootGiant } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Strip } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavPill } from "../kit/nav";
import { Act, Choice, Dial, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useSeen, useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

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

/** Le film : quatorze secondes, une fenêtre de 860 sur 500. Tout y dépend de l'instant : on peut le lire, le rembobiner, l'arrêter. */
const LONG = 14;
const [WIDE, HIGH] = [860, 500];
const PATH = [[0, 690, 452], [1.3, 162, 337], [2.5, 162, 337], [3.9, 609, 303], [4.5, 609, 303], [5, 643, 303], [6, 643, 303], [7.1, 104, 424], [9.3, 118, 436], [10.3, 738, 449], [11.7, 738, 449], [13, 650, 330], [LONG, 690, 452]] as const;
const CLICKS = [1.6, 4.2, 5.2, 7.4, 10.6] as const;
const smooth = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
/** Où est le curseur, et ce que la fenêtre a déjà reçu. */
function film(t: number) {
  const next = Math.max(1, PATH.findIndex(([at]) => at >= t));
  const [[a, ax, ay], [b, bx, by]] = [PATH[next - 1] ?? PATH[0], PATH[next] ?? PATH[0]];
  const part = smooth((t - a) / (b - a || 1));
  return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, hour: t > 1.6, seats: Number(t > 4.2) + Number(t > 5.2), typed: Math.max(0, Math.min(7, Math.floor((t - 7.6) / 0.2))), sent: t > 10.6, ticket: t > 11.1 };
}

interface Block { from: number; to: number; zoom: number }
/** Un zoom par endroit où l'on a cliqué. Deux clics rapprochés n'en font qu'un. */
const auto = (): Block[] =>
  CLICKS.reduce<Block[]>((all, click) => {
    const last = all.at(-1);
    if (last && click - last.to < 0.6) last.to = click + 1;
    else all.push({ from: click - 0.8, to: click + 1, zoom: [1.9, 2.4, 2.1, 1.8][all.length] ?? 2 });
    return all;
  }, []);
/** La caméra : elle se penche vers le curseur pendant un bloc, et se redresse après. */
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

/** La fenêtre filmée : un cinéma de quartier où l'on réserve deux places. */
const Screen = memo(function Screen({ hour, seats, typed, sent, ticket }: Omit<ReturnType<typeof film>, "x" | "y">) {
  return (
    <div className="absolute overflow-hidden rounded-[14px] bg-[#fffaf5] text-[15px] leading-tight text-[#2a1033] shadow-[0_40px_90px_-20px_rgb(10_2_14/0.75)]" style={{ width: WIDE, height: HIGH }}>
      <div className="flex h-9 items-center gap-1.5 border-b border-[#ecdcd6] bg-[#f6e9e3] px-3.5">{["#ff7a6b", "#ffb84d", "#7fc98a"].map((tone) => <i key={tone} className="size-2.5 rounded-full" style={{ background: tone }} />)}<span className="mx-auto rounded-full bg-[#fffaf5] px-5 py-1 text-[12px] text-[#7a5f7c]">larotonde.exemple</span></div>
      <svg viewBox="0 0 120 160" className="absolute top-14 left-7 w-33 rounded-[8px]"><path d="M0 0h120v160H0z" fill="#3b1550" /><circle cx="82" cy="46" r="26" fill="#ffb37a" /><path d="M0 108l34-26 30 20 26-30 30 26v62H0z" fill="#6d2b7c" /><path d="M46 160c22-30-14-34 10-58l6 0c-14 24 30 26 22 58z" fill="#fdeee4" /></svg>
      <p className="absolute top-14 left-43 w-36 text-[24px] leading-[0.98] font-bold tracking-[-0.04em]">Le Grand Détour</p>
      <p className="absolute top-37 left-43 w-32 text-[13px] leading-snug text-[#7a5f7c]">1&nbsp;h&nbsp;47, avec Bertille Oumarou</p>
      <b className="absolute top-72.5 left-7 text-[13px]">Ce soir</b>
      {["18\u00a0h\u00a010", "20\u00a0h\u00a030", "22\u00a0h\u00a045"].map((name, i) => <span key={name} className={join("absolute top-[318px] flex h-[38px] w-[84px] items-center justify-center rounded-[10px] border-2 font-semibold", hour && i === 1 ? "border-[#7a2f8c] bg-[#7a2f8c] text-[#fff]" : "border-[#e3cfd6]")} style={{ left: 28 + i * 92 }}>{name}</span>)}
      <b className="absolute top-[376px] left-7 text-[13px]">À quel nom&nbsp;?</b>
      <span className={join("absolute top-[400px] left-7 flex h-12 w-[268px] items-center rounded-[10px] border-2 px-3.5 text-[17px]", typed ? "border-[#7a2f8c]" : "border-[#e3cfd6]")}>{"Camille".slice(0, typed)}{typed > 0 && !sent && <i className="ml-px h-5 w-0.5 bg-[#7a2f8c]" />}</span>
      <svg viewBox="0 0 440 26" className="absolute top-14 left-[374px] w-[440px]"><path d="M10 22Q220-8 430 22" fill="none" stroke="#d9c1cd" strokeWidth="6" strokeLinecap="round" /></svg>
      {Array.from({ length: 84 }, (_, i) => {
        const [row, column] = [Math.floor(i / 12), i % 12];
        const [taken, mine] = [(row * 7 + column * 5 + (row % 3)) % 11 < 3 && !(row === 5 && (column === 6 || column === 7)), row === 5 && column - 6 >= 0 && column - 6 < seats];
        return <i key={i} className={join("absolute size-[26px] rounded-t-[9px] rounded-b-[4px]", mine ? "bg-[#ff8a4c]" : taken ? "bg-[#e9d9df]" : "bg-[#b58ac0]")} style={{ left: 392 + column * 34, top: 108 + row * 32 + (row > 3 ? 22 : 0) }} />;
      })}
      <p className="absolute top-[414px] left-[392px] text-[13px] text-[#7a5f7c]">{seats ? `Rangée F, ${seats > 1 ? "sièges 7 et 8" : "siège 7"}` : "Choisissez vos places"}<b className="mt-1 block text-[24px] tracking-[-0.03em] text-[#2a1033]">{seats * 9}&nbsp;€</b></p>
      <span className={join("absolute top-[425px] left-[642px] flex h-12 w-48 items-center justify-center rounded-[10px] text-[17px] font-semibold text-[#fff]", sent ? "bg-[#2f8a5b]" : seats ? "bg-[#7a2f8c]" : "bg-[#c9b3cc]")}>{sent ? "C’est réservé" : "Réserver"}</span>
      <div className={join("absolute top-13 right-5 flex w-72 items-center gap-3.5 rounded-[14px] bg-[#2a1033] p-3.5 text-[#fdeee4] shadow-[0_18px_30px_-12px_rgb(42_16_51/0.7)] transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:transition-none", !ticket && "-translate-y-24 opacity-0")}><span className="flex size-11 items-center justify-center rounded-[10px] bg-[#ff8a4c] text-[20px] font-bold text-[#2a1033]">F</span><span className="text-[13px] leading-snug"><b className="block text-[16px]">Deux places, 20&nbsp;h&nbsp;30</b>Bonne séance, Camille.</span></div>
    </div>
  );
});
/**
 * La fenêtre à un instant, vue par une caméra : `s` pixels par pixel de film, le point visé en `at`.
 * `grain` : à quelle taille elle est dessinée avant d'être mise à l'échelle. Dessinée à sa taille de repos, elle serait floue de près.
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
const clock = (t: number) => `${t.toFixed(1).replace(".", ",")}\u00a0s`;
const times = (n: number) => `× ${n.toFixed(1).replace(".", ",")}`;

/** Le plateau de tournage : l'image d'un bord à l'autre, et la bande de montage dessous. */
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
  /** Un bloc glisse entre ses voisins, sans les pousser. */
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
          <Act onClick={() => setPlaying(!playing)} aria-label={playing ? "Mettre en pause" : "Lire le film"} className="w-12 px-0!"><Glyph name={playing ? "pause" : "play"} className="size-5 fill-current" /></Act>
          <span className="w-14 font-semibold tabular-nums">{clock(t)}</span>
          <Choice label="Manière de s’approcher" options={[["zoom", "Zoom"], ["loupe", "Loupe"]]} value={mode} onChange={setMode} />
          <Dial className="min-w-52 flex-1" label={`Bloc ${picked + 1}`} shown={times(block?.zoom ?? 1)} value={block?.zoom ?? 1} min={1.1} max={3.6} step={0.1} onChange={(value) => { change(picked, { zoom: value }); if (block) setT((block.from + block.to) / 2 + 0.3); setPlaying(false); }} />
          <Act kind="bare" onClick={() => { setBlocks(auto()); setPlaying(true); }}>Zooms automatiques</Act>
        </div>
        <div ref={track} className="relative mt-2 h-24">
          <input type="range" aria-label="Moment du film" aria-valuetext={clock(t)} min={0} max={LONG - 0.01} step={0.05} value={t} onChange={(event) => { setT(event.currentTarget.valueAsNumber); setPlaying(false); }} className={join(RING, "absolute inset-x-0 top-0 h-11 w-full cursor-ew-resize appearance-none rounded-[8px] bg-[repeating-linear-gradient(90deg,#4b2558_0_58px,#432050_58px_60px)] [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0")} />
          {CLICKS.map((when) => <i key={when} aria-hidden className="pointer-events-none absolute top-4 size-3 -translate-x-1/2 rounded-full border-2 border-(--ink)" style={{ left: `${(when / LONG) * 100}%` }} />)}
          {blocks.map((one, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === picked}
              aria-label={`Bloc ${i + 1}, de ${clock(one.from)} à ${clock(one.to)}, ${times(one.zoom)}. Les flèches le déplacent.`}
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

/** Le même instant, dans trois formats : chacun recadre à sa façon, au même moment. */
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
  // Les trois tiennent sur un rang quand la place le permet : leurs largeurs s'ajoutent à 3,34 hauteurs.
  const tall = room > 860 ? (room - 48) / 3.35 : Math.min(420, room * 0.86);
  const shot = camera(t, auto());
  return (
    <Part name="extra" tone="tint" className="overflow-hidden">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Title>Un seul film, trois cadres</Title>
          <Lead className="mt-5">On ne refilme pas pour le téléphone. Loupe sait où l’on regarde, et garde cet endroit au milieu, que l’image soit large, carrée ou debout.</Lead>
        </div>
        <Dial label="Avancer dans le film" shown={clock(t)} value={t} min={0} max={LONG - 0.1} step={0.1} onChange={setT} />
      </div>
      <div ref={host} className="mt-10 flex flex-wrap items-start gap-x-6 gap-y-8">
        {([[16 / 9, "Large, pour la page"], [1, "Carré, pour le fil"], [9 / 16, "Debout, pour le téléphone"]] as const).map(([shape, name]) => {
          const [w, h] = shape > 1 ? [Math.min(room, tall * shape), Math.min(room, tall * shape) / shape] : [tall * shape, tall];
          const far = Math.max(w / WIDE, (h * 0.86) / HIGH);
          const s = far * (0.94 + (shot.zoom - 1) * 0.55);
          // Jamais de bord vide : le point visé s'arrête à une demi-image des bords de la fenêtre.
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
/** Une main qui tremble, et la même ligne une fois lissée : chaque point devient la moyenne de ses voisins. */
const SHAKY = Array.from({ length: 60 }, (_, i) => [16 + i * 4.9, 104 + 52 * Math.sin(i / 9) + 15 * Math.sin(i * 2.7) + 9 * Math.sin(i * 5.3 + 1)] as const);
const calm = SHAKY.map(([x], i) => { const near = SHAKY.slice(Math.max(0, i - 6), i + 7); return [x, near.reduce((sum, [, y]) => sum + y, 0) / near.length] as const; });
const line = (points: readonly (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const VOICE = Array.from({ length: 34 }, (_, i) => ((i > 6 && i < 12) || (i > 21 && i < 27) ? 0.06 : 0.3 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))));

export function LoupePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-[3.2] [stroke-linecap:round]"><circle cx="10" cy="10" r="7" className="stroke-(--tint)" /><path d="M15.5 15.5L21 21" className="stroke-(--ink)" /></svg>;
  const silence = VOICE.filter((one) => one < 0.1).length;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance [&_h2]:[font-stretch:84%] [&_h2]:[word-spacing:0.1em]">
      <NavPill name="Loupe" mark={mark} links={[["Le montage", "#demo"], ["Les réglages", "#fonctions"], ["Prix", "#tarifs"], ["Questions", "#questions"]]} act={["Filmer mon écran", "#debut"]} />
      <main>
        <section data-part="hero">
          <Studio>
            <h1 className="text-[clamp(2.75rem,8vw,4.5rem)] leading-[0.94] font-bold tracking-[-0.045em] [font-stretch:80%] [word-spacing:0.12em] lg:text-[min(6vw,5.375rem)] lg:whitespace-nowrap">Filmez l’écran, il s’approche tout seul</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-12 gap-y-4">
              <p className="max-w-lg text-[1.125rem] leading-snug text-(--soft)">Loupe regarde où vous cliquez et zoome au bon moment. Vous parlez, le montage est fait.</p>
              <p className="flex flex-wrap items-center gap-x-6 gap-y-2"><Go href="#debut">Filmer mon écran</Go><Go kind="bare" href="#fonctions">Les réglages</Go></p>
            </div>
          </Studio>
        </section>
        <ProofBand names={["Atelier Fenouil", "Radio Bastion", "Lucarne", "Maison Tessier", "Clinique du Parc Nord", "Ondine et Fils", "La Gazette du Palier"]} note="Équipes d’exemple&nbsp;: aucune de ces maisons n’existe." />
        <Strip
          tone="card"
          title="Ce que l’on corrigeait à la main"
          items={[
            { title: "Le curseur marche droit", text: "Une main hésite, une souris accroche. Loupe garde le trajet et retire le tremblement.", figure: <Pane><svg viewBox="0 0 320 208" className="size-full fill-none [stroke-linecap:round] [stroke-linejoin:round]"><path d={line(SHAKY)} className="stroke-[#8a4b7f] stroke-2" /><path d={line(calm)} className="stroke-(--tint) stroke-5" /><path transform="translate(300 60) scale(1.6)" d="M0 0l15 8-6.3 1.7-2.8 5.9z" className="fill-(--ink)" /></svg></Pane> },
            { title: "Les touches se voient", text: "Un raccourci passe trop vite pour être lu. Il s’écrit en bas de l’image, le temps qu’il faut.", figure: <Pane className="gap-3">{["Ctrl", "Maj", "P"].map((key) => <span key={key} className="flex h-18 min-w-18 items-center justify-center rounded-[14px] border-b-6 border-[#8a4b7f] bg-(--ink) px-4 text-[1.375rem] font-semibold text-(--paper)">{key}</span>)}</Pane> },
            { title: "Les silences s’en vont", text: `Ici, ${Math.round((silence / VOICE.length) * 100)}\u00a0% de la bande est partie, et personne ne s’en aperçoit.`, figure: <Pane className="gap-1 px-4">{VOICE.map((tall, i) => <i key={i} className={join("flex-1 rounded-full", tall < 0.1 ? "border border-dashed border-(--soft)" : "bg-(--tint)")} style={{ height: tall < 0.1 ? 96 : tall * 130 }} />)}</Pane> },
            { title: "Votre tête, dans un coin", text: "Une pastille, pas un portrait officiel. Elle s’écarte quand elle cache quelque chose.", figure: <Pane className="bg-[linear-gradient(140deg,#57205f,#a63a8c)]"><span className="absolute top-6 left-6 h-36 w-56 rounded-[10px] bg-[#fffaf5]" /><svg viewBox="0 0 100 100" className="absolute right-5 bottom-4 size-28 rounded-full border-4 border-(--ink) bg-[#ffb37a]"><path d="M14 100c2-28 18-34 36-34s34 6 36 34z" fill="#2f6f6a" /><path d="M42 58h16v14q-8 8-16 0z" fill="#b96a45" /><ellipse cx="50" cy="43" rx="19" ry="23" fill="#d58a5f" /><path d="M28 46C24 14 44 12 54 14c22 2 22 22 17 34-2-12-8-16-18-19-8 5-18 5-21 17z" fill="#2a1033" /><path d="M42 53q8 7 16 0" fill="none" stroke="#2a1033" strokeWidth="2.5" strokeLinecap="round" /><circle cx="42" cy="43" r="2" fill="#2a1033" /><circle cx="58" cy="43" r="2" fill="#2a1033" /></svg></Pane> },
            { title: "Le bureau reste privé", text: "Notifications, onglets, dossier «\u00a0à trier depuis 2019\u00a0»\u00a0: tout ce qui dépasse de la fenêtre est remplacé par un fond.", figure: <Pane className="bg-[radial-gradient(circle_at_80%_90%,#ff9d6b,transparent_60%),radial-gradient(circle_at_10%_80%,#a63a8c,transparent_60%),linear-gradient(#2a1033,#57205f)]"><span className="h-28 w-44 rounded-[10px] bg-[#fffaf5] shadow-[0_24px_40px_-12px_rgb(10_2_14/0.8)]" /></Pane> },
          ]}
        />
        <Frames />
        <PlanSingle
          title="Une fois, et c’est à vous"
          price="69&nbsp;€"
          per="payés une seule fois, sur vos deux ordinateurs"
          lead="Pas d’abonnement qui se rappelle à vous en juillet. L’essai est complet, avec un petit filigrane en bas à gauche."
          points={["Films sans limite de durée", "Export jusqu’en 4K, ou en GIF pour les nostalgiques", "Un an de nouveautés, puis la version que vous avez, pour toujours"]}
          act="Filmer mon écran"
          note="Tout se passe sur votre ordinateur&nbsp;: le film n’en sort que si vous l’envoyez."
        />
        <FaqSplit
          tone="card"
          title="Hors champ"
          items={[
            ["Comment sait-il où zoomer\u00a0?", "Il note l’endroit et l’instant de chaque clic. Deux clics voisins donnent un seul zoom, un long silence donne un plan large. La bande du haut est calculée ainsi."],
            ["Et s’il se trompe\u00a0?", "Vous tirez le bloc, la caméra suit. Il n’y a rien à relancer\u00a0: l’image change pendant que vous bougez."],
            ["Mon ordinateur va-t-il souffler\u00a0?", "Un peu pendant l’export, pas pendant le tournage. Le zoom est une consigne, pas une seconde vidéo."],
            ["Cela donne-t-il mal au cœur\u00a0?", "Les départs et les arrivées sont amortis, et l’on peut choisir la loupe, qui laisse l’écran immobile."],
          ]}
        />
        <EndPoster title="Ça tourne" act={["Filmer mon écran", "#haut"]} art={<svg viewBox="0 0 300 300" aria-hidden className="pointer-events-none absolute -end-10 -top-6 w-[27rem] overflow-visible fill-none max-lg:hidden"><path d="M200 200l84 84" stroke="#d97a3f" strokeWidth="34" strokeLinecap="round" /><circle cx="126" cy="126" r="104" className="fill-(--card)" stroke="#ffb37a" strokeWidth="20" /><circle cx="126" cy="126" r="34" fill="#ff5d4f" /><path d="M58 92a78 78 0 0144-38" stroke="#fdeee4" strokeWidth="9" strokeLinecap="round" /></svg>} />
      </main>
      <FootGiant name="Loupe" letter={0.54} links={[["Le montage", "#demo"], ["Les réglages", "#fonctions"], ["Prix", "#tarifs"]]} note="Page de démonstration. Loupe, le cinéma La Rotonde, son film et le prix sont imaginaires. La caméra ne l’est pas&nbsp;: chaque zoom est calculé à partir des clics, et suit les blocs que vous déplacez." />
    </div>
  );
}
