"use client";

import "@fontsource-variable/jost/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import "@fontsource-variable/unbounded/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#123524",
  card: "#1a4330",
  ink: "#fdf3f1",
  soft: "#bcd3c6",
  line: "#2f5c46",
  tint: "#ff9db5",
  onTint: "#123524",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  dark: true,
  round: 18,
  press: 999,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 3.75,
};

/** What a spotlight brings: a light, and with it the colors, the typeface and the corners of every slide. */
interface Scheme {
  name: string;
  light: string;
  back: string;
  fore: string;
  main: string;
  other: string;
  font: string;
  weight: number;
  corner: number;
  track: number;
}
const RIG: readonly [Scheme, ...Scheme[]] = [
  { name: "Matinee", light: "#ffe2a0", back: "#fff2d2", fore: "#2b1b0e", main: "#ff6b3d", other: "#ffc44a", font: "'Jost Variable', Jost, sans-serif", weight: 600, corner: 20, track: -0.045 },
  { name: "Poster", light: "#ff9db5", back: "#ff9db5", fore: "#123524", main: "#123524", other: "#fff4ec", font: "'Archivo Variable', Archivo, sans-serif", weight: 900, corner: 3, track: -0.06 },
  { name: "Gala", light: "#efcd7f", back: "#151116", fore: "#f7ead0", main: "#e0b860", other: "#96303e", font: "'Bodoni Moda Variable', 'Bodoni Moda', serif", weight: 500, corner: 0, track: -0.035 },
  { name: "Nocturne", light: "#8fb4ff", back: "#241d6b", fore: "#eef1ff", main: "#79e8f5", other: "#ff7ac0", font: "'Unbounded Variable', Unbounded, sans-serif", weight: 500, corner: 30, track: -0.07 },
];

const hex = (h: number, s: number, l: number) => `#${[0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }).join("")}`;
/** The contrast of the WCAG standard: the ratio between two lightnesses. */
const glow = (tone: string) => [0.2126, 0.7152, 0.0722].reduce((sum, part, i) => { const v = Number.parseInt(tone.slice(1 + i * 2, 3 + i * 2), 16) / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0.05);
const ratio = (a: string, b: string) => Math.max(glow(a), glow(b)) / Math.min(glow(a), glow(b));
/** One hue is enough: the text darkens until it reads comfortably. */
const mine = (hue: number): Scheme => {
  const back = hex(hue, 0.86, 0.76);
  let dark = 0.4;
  while (dark > 0.02 && ratio(back, hex(hue, 0.7, dark)) < 8) dark -= 0.01;
  return { name: "Yours", light: hex(hue, 0.95, 0.72), back, fore: hex(hue, 0.7, dark), main: hex((hue + 160) % 360, 0.75, 0.34), other: hex((hue + 40) % 360, 0.95, 0.9), font: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif", weight: 750, corner: 12, track: -0.05 };
};

const STOPS = [["Nantes", 320], ["Angers", 410], ["Tours", 290], ["Bourges", 520], ["Dijon", 640], ["Belfort", 480], ["Colmar", 730]] as const;
const COSTS = [["The bus", 2300], ["The sandwiches", 1500], ["The valve oil", 380]] as const;
const seats = STOPS.reduce((sum, [, many]) => sum + many, 0);
const total = COSTS.reduce((sum, [, much]) => sum + much, 0);
/** The pie chart: what each share takes, and where it starts, out of a hundred. */
const PARTS = COSTS.map(([what, much], i) => ({ what, part: (much / total) * 100, from: (COSTS.slice(0, i).reduce((sum, [, one]) => sum + one, 0) / total) * 100 }));
const said = (n: number) => n.toLocaleString("en-US");

/** A slide. Everything that changes with the light is carried here; what it says doesn't move. */
const Slide = ({ scheme: s, className, children }: { scheme: Scheme; className?: string; children: ReactNode }) => (
  <div className={join("@container relative isolate min-w-0 overflow-hidden shadow-[0_24px_40px_-24px_rgb(0_0_0/0.8)]", className)} style={{ "--main": s.main, "--other": s.other, "--back": s.back, background: s.back, color: s.fore, fontFamily: s.font, fontWeight: s.weight, letterSpacing: `${s.track}em`, borderRadius: s.corner } as CSSProperties}>
    {children}
    {/* The flash of the spotlight coming on. */}
    <span key={s.name} className="pointer-events-none absolute inset-0 bg-[#fff] opacity-0 transition-opacity duration-700 motion-reduce:hidden starting:opacity-80" />
  </div>
);

/** The room: five spotlights on a bar, a curtain and the slides on the stage. */
function Stage({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const beams = useRef<{ level: number[] }>({ level: [1, 0, 0, 0, 0] });
  const [{ from, to, step }, setCue] = useState({ from: 0, to: 0, step: 0 });
  const [hue, setHue] = useState(168);
  const [title, setTitle] = useState("The brass band hits the road");
  const wave = useGlide(step, 1100) - step + 1;
  const rig = [...RIG, mine(hue)];
  const now = rig[to] ?? RIG[0];
  const cue = (next: number) => next !== to && setCue({ from: to, to: next, step: step + 1 });
  /** The light spreads to the slides step by step, starting from the spotlight. */
  const at = (x: number, y: number) => (wave > Math.min(0.94, Math.hypot(x - (0.08 + to * 0.13), y * 0.7) * 0.86) ? now : (rig[from] ?? now));
  useTour(host, [[2300, () => cue(1)], [2300, () => cue(2)], [2300, () => cue(3)], [2300, () => cue(4)], [900, () => setHue(48)], [900, () => setHue(330)], [1500, () => cue(0)]], 0.3);
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const box = host.current?.getBoundingClientRect();
    if (!box) return false;
    const lamps = [...(host.current?.querySelectorAll("[data-lamp]") ?? [])].map((el) => el.getBoundingClientRect());
    c.globalCompositeOperation = "lighter";
    lamps.forEach((lamp, i) => {
      const { level } = beams.current;
      level[i] = still ? Number(i === to) : (level[i] ?? 0) + (Number(i === to) - (level[i] ?? 0)) * (1 - Math.exp(-delta * 5));
      const on = level[i] ?? 0;
      const [x, y] = [(lamp.left + lamp.width / 2 - box.left) * dpr, (lamp.top + lamp.height * 0.72 - box.top) * dpr];
      const aim = x + (w * 0.52 - x) * on + (still ? 0 : Math.sin(time * 0.45 + i * 1.7) * w * 0.02);
      const tone = rig[i]?.light ?? "#ffffff";
      // Nested cones, narrower and narrower: the edge of the beam is soft.
      for (let k = 0; k < 6; k++) {
        const half = (w * (0.05 + 0.4 * on) * (6 - k)) / 6;
        const fade = c.createLinearGradient(x, y, aim, h);
        const strong = Math.round((0.012 + 0.052 * on) * 255).toString(16).padStart(2, "0");
        fade.addColorStop(0, `${tone}${strong}`);
        fade.addColorStop(0.55, `${tone}${strong}`);
        fade.addColorStop(1, `${tone}00`);
        c.fillStyle = fade;
        c.beginPath();
        c.moveTo(x - 9 * dpr, y);
        c.lineTo(x + 9 * dpr, y);
        c.lineTo(aim + half, h);
        c.lineTo(aim - half, h);
        c.fill();
      }
      if (on < 0.05) return;
      // Dust only shows in the light.
      c.fillStyle = tone;
      for (let k = 0; k < 70; k++) {
        const down = (k * 0.6180339 + time * 0.012 * (1 + (k % 5) * 0.3)) % 1;
        const side = Math.sin(k * 12.9898 + time * 0.07 * (1 + (k % 3)));
        c.globalAlpha = on * Math.sin(down * Math.PI) * (0.12 + 0.3 * ((k * 7) % 10) / 10);
        c.beginPath();
        c.arc(x + (aim - x) * down + side * w * 0.4 * down, y + (h - y) * down, (0.7 + (k % 4) * 0.45) * dpr, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    });
    return true;
  });
  const [cover, count, quote, route, share, band] = [at(0.75, 0.25), at(0.12, 0.5), at(0.37, 0.5), at(0.25, 0.9), at(0.62, 0.9), at(0.88, 0.9)];
  return (
    <div ref={host} data-part="demo" id="demo" className="relative isolate overflow-hidden bg-[repeating-linear-gradient(90deg,#0b2417_0,#174430_34px,#0f2f20_62px,#0b2417_84px)] px-5 pb-16 sm:px-8 xl:px-12">
      <span aria-hidden className="absolute inset-x-0 top-6 h-2.5 bg-[#07180f] shadow-[0_3px_0_#2f5c46]" />
      <div className="relative z-10 mx-auto max-w-(--wide)">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <fieldset className="flex max-sm:w-full max-sm:justify-between sm:gap-4">
            <legend className="sr-only">The spotlight that is on</legend>
            {rig.map(({ name, light }, i) => (
              <label key={name} className="relative flex cursor-pointer flex-col items-center rounded-[10px] pt-3 text-[0.9375rem] text-(--soft) has-[:checked]:font-semibold has-[:checked]:text-(--ink) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ink) sm:w-24">
                <input type="radio" name="estrade-lampe" checked={i === to} onChange={() => cue(i)} className="absolute inset-0 cursor-pointer appearance-none outline-none" />
                <svg data-lamp viewBox="0 0 64 78" aria-hidden className="w-14 origin-[50%_24%] transition-[rotate] duration-700 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none sm:w-16" style={{ rotate: i === to ? `${-26 + i * 5}deg` : "0deg" }}>
                  <path d="M32 0v16M14 34V20h36v14" className="fill-none stroke-[#2f5c46] stroke-5 [stroke-linejoin:round]" />
                  <path d="M20 22h24l6 32H14z" fill="#07180f" />
                  <path d="M20 22h24l1.2 6h-26.4zM18.3 31h27.4l.6 3H17.7z" fill="#2f5c46" />
                  <ellipse cx="32" cy="55" rx="19" ry="7" fill={light} opacity={i === to ? 1 : 0.45} />
                </svg>
                <span className="pb-1">{name}</span>
              </label>
            ))}
          </fieldset>
          {to === 4 ? (
            <Dial className="w-full sm:w-72" label="Your gel" shown={`${hue}°, contrast ${ratio(now.back, now.fore).toFixed(1)}`} value={hue} min={0} max={359} onChange={setHue} />
          ) : (
            <label className="w-full text-[0.9375rem] text-(--soft) sm:w-72">The title of the first slide<input value={title} maxLength={46} onChange={(event) => setTitle(event.currentTarget.value)} className={join(RING, "mt-1.5 block h-11 w-full rounded-(--press) border border-(--soft) bg-(--paper) px-4 text-[1rem] text-(--ink)")} /></label>
          )}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[12rem] lg:grid-cols-4">
          <div className="col-span-2 flex flex-col justify-center pe-4 max-lg:py-4">{children}</div>
          <Slide scheme={cover} className="col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto">
            <svg viewBox="0 0 200 200" aria-hidden className="absolute top-1/2 left-[62%] -z-10 h-[165%] -translate-y-1/2">{[98, 84, 70, 56, 42, 28].map((r, i) => <circle key={r} cx="100" cy="100" r={r} fill={i % 2 ? "var(--back)" : i === 2 ? "var(--other)" : "var(--main)"} />)}<circle cx="100" cy="100" r="13" fill="var(--main)" /></svg>
            <p className="absolute inset-x-[5cqw] bottom-[5cqw] max-w-[62cqw] leading-[0.95] text-balance" style={{ fontSize: `${Math.max(6.2, Math.min(12, 46 / Math.sqrt(title.length + 1)))}cqw` }}>{title || "Untitled, for now"}</p>
            <p className="absolute top-[4.5cqw] left-[5cqw] text-[max(0.8125rem,2.6cqw)] tracking-normal">Tour plan</p>
          </Slide>
          <Slide scheme={count} className="flex flex-col justify-end p-5 max-lg:aspect-square"><p className="text-[27cqw] leading-[0.9]">{said(seats)}</p><p className="mt-2 text-[1rem] leading-tight tracking-normal">seats to fill, in {STOPS.length} towns</p></Slide>
          <Slide scheme={quote} className="flex items-center p-5"><p className="text-[clamp(1rem,10cqw,1.625rem)] leading-[1.08]">“They asked us to play more quietly.<span className="max-lg:hidden"> It was a good sign.</span>”</p></Slide>
          <Slide scheme={route} className="col-span-2 max-lg:aspect-[2/1]">
            <svg viewBox="0 0 640 208" role="img" aria-label={`Seats per town: ${STOPS.map(([city, many]) => `${city} ${many}`).join(", ")}`} className="size-full px-1 tracking-normal">
              {STOPS.map(([city, many], i) => {
                const tall = many * 0.17;
                return <g key={city}><rect x={26 + i * 85} y={170 - tall} width="72" height={tall} rx={Math.min(16, route.corner)} fill={many === 730 ? "var(--main)" : "var(--other)"} /><text x={62 + i * 85} y={160 - tall} textAnchor="middle" fill="currentColor" className="text-[17px]">{many}</text><text x={62 + i * 85} y="194" textAnchor="middle" fill="currentColor" className="text-[16px]" fontWeight="500">{city}</text></g>;
              })}
            </svg>
          </Slide>
          <Slide scheme={share} className="grid aspect-square grid-cols-[1fr_auto] items-center gap-3 p-5 max-lg:grid-cols-1 max-[22.4375rem]:aspect-[3/4] lg:aspect-auto">
            <ul className="grid gap-1.5 text-[clamp(0.875rem,6.4cqw,1.0625rem)] leading-tight tracking-normal">{PARTS.map(({ what, part }) => <li key={what}>{what} <br className="max-lg:hidden" /><b>{Math.round(part)}%</b></li>)}</ul>
            <svg viewBox="0 0 120 120" aria-hidden className="w-[42cqw] max-w-28 -rotate-90 max-lg:hidden">{PARTS.map(({ what, part, from }, i) => <circle key={what} cx="60" cy="60" r="44" pathLength="100" fill="none" strokeWidth="30" stroke={["var(--main)", "var(--other)", "currentColor"][i]} strokeDasharray={`${part} 100`} strokeDashoffset={-from} />)}</svg>
          </Slide>
          <Slide scheme={band} className="flex aspect-square flex-col justify-between p-5 max-[22.4375rem]:aspect-[3/4] lg:aspect-auto">
            <svg viewBox="0 0 200 92" aria-hidden className="w-full"><circle cx="155" cy="46" r="44" fill="var(--other)" /><circle cx="155" cy="46" r="30" fill="var(--main)" />{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={13 + (i % 4) * 27} cy={i < 4 ? 30 : 62} r="11" fill="var(--main)" />)}</svg>
            <p className="text-[clamp(1rem,8cqw,1.25rem)] leading-tight">Eight brass, one bass drum</p>
          </Slide>
        </div>
        <p aria-live="polite" className="sr-only">{now.name}. Text contrast: {ratio(now.back, now.fore).toFixed(1)} to 1.</p>
      </div>
      {/* The front edge of the stage, and its footlights. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-9 items-start justify-around border-t-4 border-[#3d7257] bg-[repeating-linear-gradient(90deg,#0a2115_0_118px,#07180f_118px_121px)]">{Array.from({ length: 22 }, (_, i) => <span key={i} className={join("-mt-2.5 h-2.5 w-7 rounded-t-full transition-colors duration-700", i % 2 === 1 && "max-md:hidden")} style={{ background: now.light, transitionDelay: `${i * 25}ms` }} />)}</div>
    </div>
  );
}

/** The room, seen from the back. A web page pixel is defined by an angle: so we can show the screen at the size it is seen. */
const ARCMIN = 1.278;
function LastRow() {
  const host = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(20);
  const [points, setPoints] = useState(24);
  /** A screen one and a half meters tall, a slide 540 points high, a capital letter seven tenths of the type size. */
  const angle = (tall: number) => (Math.atan(tall / away) * 180 * 60) / Math.PI;
  // Rounded down: the number on screen never contradicts the verdict.
  const letter = Math.floor(angle((0.7 * points * 1.5) / 540));
  const needed = Math.ceil((Math.tan((20 * Math.PI) / 10800) * away * 540) / (0.7 * 1.5));
  useDrawing(host, (c, { width: w, height: h, dpr }) => {
    const tall = (angle(1.5) / ARCMIN) * dpr;
    const wide = (tall * 16) / 9;
    // If the image spills out of the frame, we keep the start of the lines.
    const [x, y] = [Math.max(w / 2, wide / 2 + 14 * dpr), Math.max(h * 0.4, tall / 2 + 10 * dpr)];
    c.fillStyle = "#123524";
    c.fillRect(x - wide / 2 - 3 * dpr, y - tall / 2 - 3 * dpr, wide + 6 * dpr, tall + 6 * dpr);
    c.fillStyle = "#fff2d2";
    c.fillRect(x - wide / 2, y - tall / 2, wide, tall);
    c.fillStyle = "#ff6b3d";
    c.beginPath();
    c.arc(x + wide * 0.3, y + tall * 0.17, tall * 0.29, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#2b1b0e";
    const size = (points / 540) * tall;
    c.font = `600 ${size}px 'Jost Variable', Jost, sans-serif`;
    const lines = ["We reach Bourges on Tuesday.", "Plan for two trucks,", "and earplugs."];
    lines.forEach((text, i) => c.fillText(text, x - wide * 0.43, y - tall * 0.5 + Math.min(tall * 0.3, size * 2) + i * size * 1.35, wide * 0.86));
    // A row every 1.1 meters, smaller as it gets farther away; one seat in ten is empty.
    const rows = Math.floor((away - 2.2) / 1.1);
    const sight = (row: number) => y + tall * 0.32 + (0.62 * 2688 * dpr) / (row * 1.1);
    // Up close, the screen fills the view: the first row of heads still stays at the bottom of the image.
    const lift = Math.max(0, sight(rows) - h + 24 * dpr);
    for (let row = rows; row >= 1; row--) {
      const scale = (2688 * dpr) / (row * 1.1);
      const floor = sight(row) - lift;
      const seat = scale * 0.62;
      const far = Math.min(1, (row - 1) / 14);
      c.fillStyle = row === 1 ? "#123524" : `rgb(${[[92, 238], [35, 138], [55, 163]].map(([near = 0, away = 0]) => Math.round(near + (away - near) * far)).join(" ")})`;
      for (let k = -Math.ceil(w / seat / 2) - 1; k <= Math.ceil(w / seat / 2) + 1; k++) {
        if ((k * 7 + row * 13 + 700) % 10 === 0) continue;
        const px = w / 2 + (k + (row % 2) / 2) * seat + Math.sin(k * 4.1 + row) * seat * 0.07;
        const py = floor + Math.sin(k * 2.7 + row * 1.9) * seat * 0.07;
        c.beginPath();
        c.ellipse(px, py, seat * 0.17, seat * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.roundRect(px - seat * 0.4, py + seat * 0.27, seat * 0.8, seat * 3, seat * 0.3);
        c.fill();
      }
    }
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden pb-0!">
      <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Title>Seen from the last row</Title>
          <Lead className="mt-5">At arm’s length, this image is about the size your screen will be for the person at the back. If you’re squinting, so are they.</Lead>
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2">
          <Dial label="Last row" shown={`${away}\u00a0m`} value={away} min={9} max={36} onChange={setAway} />
          <Dial label="Text size" shown={`${points} points`} value={points} min={10} max={72} onChange={setPoints} />
          <p aria-live="polite" className="min-h-14 leading-snug sm:col-span-2"><b className="font-semibold">{letter} {letter === 1 ? "minute" : "minutes"} of arc.</b> {letter >= 20 ? "Reads without effort, even after lunch." : letter >= 16 ? "Readable, but no fun. ISO 9241 recommends at least 20 minutes." : `Too small: ISO 9241 asks for at least 16. At ${needed} points, everyone would be comfortable.`}</p>
        </div>
      </div>
      <div ref={host} role="img" aria-label={`A screen seen from ${away} meters away, over the heads of the audience`} className="relative mx-[calc(50%_-_50vw)] mt-8 h-[30rem]" />
    </Part>
  );
}

export function EstradePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M12 2l8 15H4z" className="fill-(--tint)" /><path d="M1 17h22v5H1z" className="fill-(--ink)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estrade" mark={mark} links={[["The room", "#demo"], ["Backstage", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Go on stage", "#debut"]} />
      <main>
        <section data-part="hero">
          <Stage>
            <h1 className="text-[clamp(2.75rem,4.9vw,4.375rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em]">Change the light, not the slides</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3"><Go href="#debut">Go on stage</Go><span className="max-w-72 text-[1.0625rem] leading-snug">One spotlight comes on, and the whole presentation changes color.</span></p>
          </Stage>
        </section>
        <Spec
          title="Backstage"
          lead="What the audience doesn’t see, and what lets you sleep the night before."
          items={[
            { title: "One theme, everywhere", text: "Typefaces, colors, corners and drawings come from the same spotlight. Change it, and no slide is left in the dark." },
            { title: "Figures, recounted", text: "Paste in a table. The bars, the total and the percentages follow, even at eleven the night before." },
            { title: "The rehearsal", text: "A stopwatch for every slide, and a little bell when you’ve been setting the scene for too long." },
            { title: "Writing as a group", text: "Everyone holds their part. The whole reads in one go, as if a single person had spoken." },
            { title: "The missing cable", text: "A link opens on the screen in the room. No account, no adapter, no update that picks that moment to start." },
            { title: "After the applause", text: "You see which slide was reopened, and how many times. It’s rarely the one you think." },
          ]}
        />
        <LastRow />
        <ProofStories
          tone="card"
          title="They had stage fright, then they didn’t"
          stories={[
            { who: "Abelin Foundry", before: "Forty slides, eleven typefaces and a logo stretched by every department.", after: "One light for everyone. The committee talked about substance, for the first time." },
            { who: "Riverside Festival", before: "The deck changed colors for every sponsor, by hand, at night.", after: "Nine sponsors, nine versions, one afternoon. Nights are for sleeping again." },
            { who: "Orsolle High School", before: "Students spent their oral exams trying to figure out how to get to the next slide.", after: "The phone is the remote. They search for their words, as one should." },
          ]}
          note="Sample stories: these companies do not exist."
        />
        <PlanTable
          title="Ticket prices"
          heads={[{ name: "Rehearsal", price: "€0" }, { name: "Opening night", price: "€16" }, { name: "Tour", price: "€42" }]}
          rows={[
            { label: "Price terms", cells: ["Forever", "Per month", "Per month, for ten"] },
            { label: "Presentations", cells: ["Five", "Unlimited", "Unlimited"] },
            { label: "Spotlights in your colors", cells: ["One", "Twelve", "One per brand"] },
            { label: "Knowing what was reopened", cells: ["No", "Yes", "Yes, per person"] },
            { label: "Presenting offline", cells: ["Yes", "Yes", "Yes"] },
            { label: "Someone on call for the big day", cells: ["No", "No", "Yes"] },
          ]}
          act="Go on stage"
          note="The audience never pays, and never opens an account."
        />
        <FaqOpen
          tone="card"
          title="Before the curtain goes up"
          items={[
            ["Will my old slides carry over?", "Yes, from an ODP or PDF file. Text and tables stay editable; the twirling animations don’t make the trip, and that’s on purpose."],
            ["What if the network drops mid-show?", "The presentation is already on the computer. You’ll know by looking at the icon, not at the screen."],
            ["Can we enforce the house colors?", "Yes. Set one spotlight, remove the others. The creatives grumble for a week."],
            ["What about the audience on phones?", "They follow the current slide, enlarged, and keep the links. Handy if you’re sitting behind a pillar."],
          ]}
        />
        <EndBand title="The lights go down. You’re on." act={["Go on stage", "#haut"]} second={["Back to the room", "#demo"]} />
      </main>
      <FootLine name="Estrade" mark={mark} links={[["The room", "#demo"], ["Backstage", "#fonctions"], ["Pricing", "#tarifs"]]} note="Demo page. Estrade, the brass band, its tour and the prices are imaginary. The contrasts, the percentages and the minutes of arc are calculated before your eyes; the thresholds are those of ISO 9241." />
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

/** One last sentence, one button. The banner carries the accent. */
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
/** A table row, in equal columns as long as the screen is narrow. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** A table: one row per question you ask yourself before paying. On a phone, the question sits above its answers and the offers stay side by side. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* The roles are stated again: some screen readers forget a table once its layout changes. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Included</span></> : <span className="text-(--soft)">No</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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

/** A number that travels to its target instead of jumping to it. In reduced motion, it is there right away. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // A frame's time can fall just before the start time.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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
