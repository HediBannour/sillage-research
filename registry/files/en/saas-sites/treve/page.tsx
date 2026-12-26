"use client";

import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#dceeed",
  card: "#f0f8f7",
  ink: "#0d3336",
  soft: "#3f6265",
  line: "#afd0cf",
  tint: "#0d676d",
  onTint: "#ffffff",
  display: "'Atkinson Hyperlegible Next Variable', Verdana, sans-serif",
  text: "'Atkinson Hyperlegible Next Variable', Verdana, sans-serif",
  round: 14,
  press: 999,
  weight: 600,
  track: -0.04,
  lead: 1.02,
  size: 3.75,
};
const LINKS: readonly Way[] = [["Two weeks", "#demo"], ["Half an hour", "#barrage"], ["What it defends", "#fonctions"], ["Pricing", "#tarifs"]];

// --- The weeks --------------------------------------------------------------
/** A day runs from 9 am to 6 pm, in eighteen half hours. */
const CELLS = 18;
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
interface Meet {
  name: string;
  /** Length and start, in half hours since 9 am. */
  long: number;
  day: number;
  at: number;
  /** A client does not move. */
  fixed?: boolean;
}
/** In the order they arrive: the slider keeps the first ones. */
const MEETS: readonly Meet[] = [
  { name: "Client", long: 2, day: 0, at: 10, fixed: true },
  { name: "Budget", long: 2, day: 1, at: 2 },
  { name: "Client", long: 2, day: 3, at: 1, fixed: true },
  { name: "Team", long: 1, day: 2, at: 3 },
  { name: "Demo", long: 2, day: 2, at: 11 },
  { name: "Sync", long: 1, day: 0, at: 3 },
  { name: "Recap", long: 2, day: 3, at: 12 },
  { name: "Retro", long: 2, day: 4, at: 13 },
  { name: "Sales", long: 1, day: 3, at: 5 },
  { name: "1:1", long: 1, day: 1, at: 11 },
  { name: "Press", long: 1, day: 4, at: 3 },
  { name: "Review", long: 1, day: 0, at: 15 },
  { name: "Product", long: 1, day: 1, at: 15 },
  { name: "Payroll", long: 1, day: 2, at: 16 },
  { name: "Workshop", long: 2, day: 4, at: 9 },
];
type Wish = "mornings" | "afternoons" | "days";
const WISHES = [["mornings", "Mornings"], ["afternoons", "Afternoons"], ["days", "Whole days"]] as const;
interface Run {
  day: number;
  at: number;
  long: number;
}
const LUNCH = [7, 8];
/** The free moments of a week: what is left between two meetings, and lunch if it counts. */
function runs(meets: readonly Meet[], lunch: boolean): Run[] {
  return WEEK.flatMap((_, day) => {
    const taken = new Set(lunch ? LUNCH : []);
    for (const meet of meets) if (meet.day === day) for (let k = 0; k < meet.long; k++) taken.add(meet.at + k);
    const found: Run[] = [];
    for (let at = 0; at < CELLS; at++) {
      if (taken.has(at)) continue;
      const last = found.at(-1);
      if (last && last.at + last.long === at) last.long++;
      else found.push({ day, at, long: 1 });
    }
    return found;
  });
}
/** A moment is worth its length squared: four hours in one go are worth more than eight half hours. The wish weighs on the hours it targets. */
function worth(free: readonly Run[], wish: Wish): number {
  if (wish === "days") return WEEK.reduce((sum, _, day) => sum + free.reduce((all, run) => all + (run.day === day ? run.long : 0), 0) ** 3 / 20, 0) + free.reduce((sum, { long }) => sum + long ** 2 / 10, 0);
  return free.reduce((sum, { at, long }) => {
    let weight = 0;
    for (let k = at; k < at + long; k++) weight += (wish === "mornings" ? k < 7 : k > 8) ? 3 : 1;
    return sum + long * weight;
  }, 0);
}
/** The longest first, each where it does the least harm. Then three more rounds, for the ones that could find better. */
function defend(meets: readonly Meet[], wish: Wish, lunch: boolean): readonly Meet[] {
  const settled = meets.map((meet) => ({ ...meet, set: !!meet.fixed }));
  const order = settled.filter(({ fixed }) => !fixed).sort((a, b) => b.long - a.long);
  for (let turn = 0; turn < 4; turn++) {
    for (const meet of order) {
      meet.set = false;
      const others = settled.filter((one) => one.set);
      const free = runs(others, lunch);
      let best = { score: -1, day: meet.day, at: meet.at };
      for (const { day, at, long } of free) {
        for (let start = at; start + meet.long <= at + long; start++) {
          const score = worth(runs([...others, { ...meet, day, at: start }], lunch), wish);
          if (score > best.score + 0.001) best = { score, day, at: start };
        }
      }
      Object.assign(meet, { day: best.day, at: best.at, set: true });
    }
  }
  return settled;
}
const spell = (halves: number) => (halves === 1 ? "30\u00a0min" : `${halves / 2}\u00a0h`);

// --- The water --------------------------------------------------------------
type Basin = readonly [x: number, y: number, w: number, h: number];
/** A shore: a very rounded rectangle, drawn by a slightly shaky hand. `inset`: the distance to the edge. Each point pulls the curve, which passes through the next midpoint. */
function shore([x, y, w, h]: Basin, inset: number, time = 0): (readonly [number, number, number, number])[] {
  const [a, b] = [Math.max(0, w / 2 - inset), Math.max(0, h / 2 - inset)];
  const dots = Array.from({ length: 60 }, (_, i) => {
    const [c, s] = [Math.cos((i / 60) * 6.28319), Math.sin((i / 60) * 6.28319)];
    const [px, py] = [x + w / 2 + a * Math.sign(c) * Math.abs(c) ** 0.4, y + h / 2 + b * Math.sign(s) * Math.abs(s) ** 0.4];
    const shake = Math.sin(px * 0.13 + y) + Math.sin(py * 0.11 + x * 1.7) + Math.sin((px + py) * 0.06 + time * 0.9 - inset * 0.22) * 0.8;
    return [px + shake * 0.9 * c, py + shake * 1.1 * s] as const;
  });
  return dots.map(([px, py], i) => {
    const [nx, ny] = dots[(i + 1) % 60] ?? [px, py];
    return [px, py, (px + nx) / 2, (py + ny) / 2] as const;
  });
}
const DEEP = [[[176, 219, 217], [122, 190, 190]], [[140, 200, 200], [96, 174, 176]], [[31, 122, 128], [15, 104, 110]], [[15, 104, 110], [9, 78, 84]]];
function lake(pen: CanvasRenderingContext2D, basin: Basin, long: number, full: number, time: number) {
  const [x, y, w, h] = basin;
  const [light, dark] = DEEP[long < 3 ? 0 : long < 5 ? 1 : long < 7 ? 2 : 3] ?? [];
  const start = 2 + (1 - full) * Math.min(w, h) * 0.5;
  const draw = (inset: number) => {
    pen.beginPath();
    const bank = shore(basin, inset, time);
    const [, , sx = 0, sy = 0] = bank.at(-1) ?? [];
    pen.moveTo(sx, sy);
    for (const bend of bank) pen.quadraticCurveTo(...bend);
    pen.closePath();
  };
  const depth = pen.createLinearGradient(x, y, x, y + h);
  depth.addColorStop(0, `rgb(${light?.join(" ")})`);
  depth.addColorStop(1, `rgb(${dark?.join(" ")})`);
  draw(start);
  pen.fillStyle = depth;
  pen.fill();
  pen.strokeStyle = "#0d3336";
  pen.lineWidth = 1.3;
  pen.stroke();
  // The water lines of old maps: tight along the shore, sparser and sparser offshore. The longer the time, the more there are.
  for (let k = 1; k <= long * 0.9 + 1; k++) {
    const inset = start + 2.6 * k + 0.55 * k * k;
    if (inset > Math.min(w, h) / 2 - 3) break;
    draw(inset);
    pen.strokeStyle = long < 3 ? `rgb(13 51 54 / ${0.42 - k * 0.05})` : `rgb(236 250 249 / ${Math.max(0.12, 0.62 - k * 0.07)})`;
    pen.lineWidth = 1;
    pen.stroke();
  }
}

function Weeks() {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const plots = useRef<(HTMLDivElement | null)[]>([]);
  const basins = useRef(new Map<string, { side: number; run: Run; full: number }>());
  const [many, setMany] = useState(12);
  const [wish, setWish] = useState<Wish>("afternoons");
  const [lunch, setLunch] = useState(true);
  const before = MEETS.slice(0, many);
  const after = defend(before, wish, lunch);
  const sides = [before, after].map((meets) => ({ meets, free: runs(meets, lunch) }));
  const total = sides[0]?.free.reduce((sum, { long }) => sum + long, 0) ?? 0;

  useDrawing(canvas, (pen, { dpr, time, delta, still }) => {
    const frame = canvas.current?.getBoundingClientRect();
    if (!frame) return false;
    pen.save();
    pen.scale(dpr, dpr);
    const wanted = new Set<string>();
    sides.forEach(({ free }, side) => free.forEach((run) => {
      const key = `${side} ${run.day} ${run.at} ${run.long}`;
      wanted.add(key);
      if (!basins.current.has(key)) basins.current.set(key, { side, run, full: still || time < 0.2 ? 1 : 0 });
    }));
    // A puddle drains, a lake fills: water does not slide.
    for (const [key, basin] of basins.current) {
      const on = wanted.has(key);
      basin.full = still ? Number(on) : Math.min(1, Math.max(0, basin.full + (on ? delta * 1.7 : -delta * 4)));
      if (!on && basin.full <= 0) {
        basins.current.delete(key);
        continue;
      }
      const box = plots.current[basin.side]?.getBoundingClientRect();
      if (!box || basin.full <= 0) continue;
      const { day, at, long } = basin.run;
      const [column, cell] = [box.width / 5, box.height / CELLS];
      const spot: Basin = [box.left - frame.left + day * column + 2, box.top - frame.top + at * cell + 1, column - 4, long * cell - 2];
      const eased = 1 - (1 - basin.full) ** 3;
      lake(pen, spot, long, eased, time);
      if (long < 2 || eased < 0.9) continue;
      const [mx, my] = [spot[0] + spot[2] / 2, spot[1] + spot[3] / 2];
      pen.fillStyle = long < 5 ? "#0d3336" : "#ffffff";
      pen.font = `600 ${Math.min(19, column * 0.2)}px 'Atkinson Hyperlegible Next Variable', sans-serif`;
      pen.textAlign = "center";
      pen.fillText(spell(long), mx, my + 6);
      if (long < 7) continue;
      // From three and a half hours up, there is enough water for a boat.
      const sway = Math.sin(time * 1.1 + day) * 0.09;
      pen.save();
      pen.translate(mx + Math.sin(time * 0.35 + day * 2) * column * 0.12, my - 20);
      pen.rotate(sway);
      pen.beginPath();
      pen.moveTo(-11, 0);
      pen.quadraticCurveTo(0, 9, 12, 0);
      pen.closePath();
      pen.moveTo(0.5, -3);
      pen.lineTo(0.5, -25);
      pen.quadraticCurveTo(12, -14, 11, -3);
      pen.closePath();
      pen.moveTo(-2, -3);
      pen.lineTo(-2, -20);
      pen.lineTo(-9, -3);
      pen.closePath();
      pen.fill();
      pen.restore();
    }
    pen.restore();
    return true;
  });
  useTour(host, [[2400, () => setWish("mornings")], [2800, () => setWish("days")], [2800, () => setMany(15)], [2400, () => setWish("afternoons")]], 0.4);

  return (
    <div ref={host} id="demo" data-part="demo" className="scroll-mt-6">
      <div className="relative grid gap-x-10 gap-y-12 lg:grid-cols-2 lg:gap-x-16">
        <div ref={canvas} aria-hidden className="absolute inset-0" />
        {sides.map(({ meets, free }, side) => {
          const best = Math.max(...free.map(({ long }) => long));
          return (
            <div key={side} className="relative min-w-0">
              <p className="flex items-baseline justify-between gap-4 text-[1.125rem]"><b className="font-semibold">{side ? "The same one, defended" : "The week as it came"}</b><span className="text-(--soft)">{free.length} {side ? (free.length > 1 ? "lakes" : "lake") : "puddles"}</span></p>
              <div aria-hidden className="mt-3 grid grid-cols-5 text-center text-[1rem] text-(--soft)">{WEEK.map((name) => <span key={name}>{name}</span>)}</div>
              <div ref={(el) => { plots.current[side] = el; }} role="img" aria-label={`${side ? "Defended week" : "Week as it came"}: ${meets.length} meetings, ${free.length} free moments, the longest ${spell(best)}.`} className="relative mt-2 h-[25rem] rounded-[10px]">
                {lunch && WEEK.map((name, day) => <span key={name} style={{ left: `${day * 20}%`, top: `${(7 / CELLS) * 100}%`, height: `${(2 / CELLS) * 100}%` }} className="absolute grid w-1/5 place-items-center text-[0.875rem] text-(--soft)">{day === 2 && "lunch"}</span>)}
                {meets.map(({ name, long, day, at, fixed }, i) => (
                  <span key={i} style={{ left: `calc(${day * 20}% + 2px)`, top: `calc(${(at / CELLS) * 100}% + 1px)`, height: `calc(${(long / CELLS) * 100}% - 2px)` }} className={join("absolute flex w-[calc(20%-4px)] items-center overflow-hidden rounded-[6px] border-[1.5px] px-1.5 text-[0.875rem] leading-none font-semibold transition-[left,top] duration-700 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none max-sm:px-0.5 max-sm:text-[0.75rem] sm:px-2.5", fixed ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--ink) bg-(--card)")}>{name}</span>
                ))}
              </div>
              <p className="mt-5 flex items-baseline gap-3 border-t-2 border-(--ink) pt-4"><b className="text-[clamp(2.25rem,4.6vw,3.75rem)] leading-none font-[600] tracking-[-0.045em] tabular-nums">{spell(best)}</b><span className="max-w-[12em] text-[1.0625rem] leading-tight text-(--soft)">{side ? "all to yourself, at best" : "at best, before somebody knocks"}</span></p>
            </div>
          );
        })}
      </div>
      <div className="mt-12 grid items-center gap-x-14 gap-y-5 rounded-(--round) bg-(--card) p-6 sm:p-7 lg:grid-cols-[auto_1fr_15rem]">
        <Choice label="What Trêve defends first" options={WISHES} value={wish} onChange={setWish} />
        <Dial label="Meetings accepted" shown={String(many)} value={many} min={3} max={MEETS.length} onChange={setMany} />
        <Flip label="Lunch at a table" on={lunch} onChange={setLunch} />
        <p aria-live="polite" className="text-[1.0625rem] text-(--soft) lg:col-span-3">The same number of meetings, the same {spell(total)} of water on each side. Only the light blocks have moved. The dark ones are clients.</p>
      </div>
    </div>
  );
}

/** An afternoon, a half-hour meeting and the time it takes to get back to work. The math fits in one subtraction. */
function Dam() {
  const [at, setAt] = useState(4);
  const [warm, setWarm] = useState(20);
  const pieces = [at * 30, (7 - at) * 30];
  const real = pieces.map((piece) => Math.max(0, piece - warm));
  const useful = real.reduce((sum, piece) => sum + piece, 0);
  const cost = 240 - warm - useful;
  const clock = (halves: number) => `${2 + Math.floor(halves / 2)}${halves % 2 ? ":30" : ""}\u00a0pm`;
  const time = (minutes: number) => {
    const [h, m] = [Math.floor(minutes / 60), minutes % 60];
    return h ? `${h}\u00a0h${m ? `\u00a0${m}\u00a0min` : ""}` : `${m}\u00a0min`;
  };
  const water = (piece: number, i: number) => (
    <span key={i} style={{ width: `${(piece / 240) * 100}%` }} className="relative flex h-full overflow-hidden transition-[width] duration-500 motion-reduce:transition-none">
      <span style={{ width: `${piece ? Math.min(100, (warm / piece) * 100) : 0}%` }} className="h-full shrink-0 bg-[repeating-linear-gradient(115deg,var(--ink)_0_1.5px,transparent_1.5px_8px)] transition-[width] duration-500 motion-reduce:transition-none" />
      <span className="flex h-full min-w-0 flex-1 items-center justify-center rounded-[10px] border-[1.5px] border-(--ink) bg-(--tint) text-[1.25rem] font-semibold whitespace-nowrap text-(--on-tint) shadow-[inset_0_0_0_5px_var(--tint),inset_0_0_0_6px_rgb(255_255_255/0.5),inset_0_0_0_13px_var(--tint),inset_0_0_0_14px_rgb(255_255_255/0.3)]">{(real[i] ?? 0) >= 50 && time(real[i] ?? 0)}</span>
    </span>
  );
  return (
    <section id="barrage" data-part="extra" className="scroll-mt-0 bg-(--card) px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <Title className="max-w-[15em]">Half an hour does not cost half an hour</Title>
        <Lead className="mt-5">Put it wherever you like in the afternoon. It never takes up more room. It just cuts more or less badly.</Lead>
        <div aria-hidden className="mt-12 flex h-32 gap-1 sm:h-40">
          {water(pieces[0] ?? 0, 0)}
          <span className="grid h-full w-[12.5%] shrink-0 place-items-center rounded-[6px] border-[1.5px] border-(--ink) bg-(--paper) text-[1rem] font-semibold max-sm:text-[0.75rem]">Sync</span>
          {water(pieces[1] ?? 0, 1)}
        </div>
        <div aria-hidden className="mt-2 flex justify-between text-[1rem] text-(--soft)">{[0, 2, 4, 6, 8].map((halves) => <span key={halves}>{clock(halves)}</span>)}</div>
        <div className="mt-8 grid items-start gap-x-14 gap-y-6 lg:grid-cols-[1fr_1fr_1.2fr]">
          <Dial label="The sync starts at" shown={clock(at)} value={at} min={0} max={7} onChange={setAt} />
          <Dial label="To get back into it, you need" shown={`${warm}\u00a0min`} value={warm} min={0} max={45} step={5} onChange={setWarm} />
          <p aria-live="polite" className="text-[clamp(1.25rem,2.1vw,1.5rem)] leading-snug font-semibold tracking-[-0.015em]">That half hour costs you {time(cost)}. <span className="font-normal text-(--soft)">That leaves {time(useful)} of real work{real.every(Boolean) ? ", in two pieces" : ", in one piece"}.</span></p>
        </div>
      </div>
    </section>
  );
}

/** A lake from an old map, for the quiet pages: shores one inside the other, all the way to the middle. */
const Mere = ({ basin, className }: { basin: Basin; className?: string }) => (
  <g className={className}>
    {Array.from({ length: 24 }, (_, k) => 3 * k + 0.75 * k * k).filter((inset) => inset < Math.min(basin[2], basin[3]) / 2 - 8).map((inset, k) => {
      const bank = shore(basin, inset);
      return <path key={k} strokeOpacity={k ? Math.max(0.2, 0.75 - k * 0.08) : 1} d={`M${bank.at(-1)?.slice(2).map((v) => v.toFixed(1)).join(" ")}Q${bank.map((bend) => bend.map((v) => v.toFixed(1)).join(" ")).join(" ")}z`} />;
    })}
  </g>
);
const Scene = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 520 320" aria-hidden className="w-full rounded-(--round) border-[1.5px] border-(--ink) bg-(--card) fill-none stroke-(--ink) stroke-[1.5]">{children}</svg>;
const plaque = "stroke-none text-[17px] font-semibold";

export function TrevePage() {
  const sign = <svg viewBox="0 0 30 30" aria-hidden className="size-7.5 fill-none stroke-(--tint) stroke-[2.6]"><circle cx="15" cy="15" r="13" /><path d="M7 15c3-4 5-4 8 0s5 4 8 0M10 21c2-2.5 3-2.5 5 0s3 2.5 5 0M10 9.5c2-2.5 3-2.5 5 0s3 2.5 5 0" className="[stroke-linecap:round]" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* Three links: with four, a tablet would cut the button in two. */}
      <NavSplit name="Trêve" mark={sign} links={LINKS.filter(([, to]) => to !== "#fonctions")} act={["Call a truce", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-6 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="mb-12 grid items-end gap-x-16 gap-y-6 lg:grid-cols-2">
              <h1 className="text-[clamp(3.25rem,6.5vw,5.85rem)] leading-[0.94] font-[620] tracking-[-0.055em]"><span className="whitespace-nowrap">Give peace</span> an <span className="whitespace-nowrap">afternoon</span></h1>
              <div>
                <p className="max-w-[28em] text-[1.1875rem] leading-relaxed">The free time in a week has not disappeared. It is in puddles, between two meetings. Trêve moves what can be moved, and the puddles make a lake.</p>
                <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Call a truce</Go><Go kind="bare" href="#barrage" className="decoration-(--soft)!">What half an hour costs</Go></p>
              </div>
            </div>
            <Weeks />
          </div>
        </section>
        <Dam />
        <ProofStories
          tone="tint"
          title="Ceasefire"
          stories={[
            { who: "Chestnut Agency", before: "Fourteen people, a daily sync and the real work after dinner.", after: "The sync is on Monday and Thursday. Wednesday belongs to the people who draw." },
            { who: "Val-Joyeux Clerk’s Office", before: "Meetings scheduled by people who never come to them.", after: "Trêve answers for them: yes, but on Tuesday, right after the other three." },
            { who: "Loïs Embarek, composer", before: "Free hours, never two in a row.", after: "A quartet in six weeks. The second violin runs a little long." },
          ]}
          note="Made-up examples: neither the agency, nor the clerk’s office, nor the quartet exists."
        />
        <Rows
          title="What Trêve defends"
          items={[
            { title: "Nobody cuts across a lake", text: "Your focus time shows up as busy in other people’s calendars. If there is really nothing else left, Trêve asks you before opening a breach.", figure: <Scene><Mere basin={[70, 40, 380, 240]} className="fill-(--tint)/20" /><rect x="176" y="136" width="168" height="48" rx="24" className="fill-(--ink) stroke-none" /><text x="260" y="166" textAnchor="middle" className={join(plaque, "fill-(--paper)")}>Not before 4:30&nbsp;pm</text></Scene> },
            { title: "Meetings close ranks", text: "When three internal syncs can follow one another, they do. Nobody remembers a sync set at 3:15\u00a0pm.", figure: <Scene>{["Sync", "Review", "Team"].map((name, i) => <g key={name}><rect x="54" y={52 + i * 74} width="150" height="64" rx="8" className="fill-(--paper)" /><text x="74" y={90 + i * 74} className={join(plaque, "fill-(--ink)")}>{name}</text></g>)}<Mere basin={[228, 46, 244, 226]} className="fill-(--tint)/20" /></Scene> },
            { title: "The trip, the break and the coffee", text: "An appointment out of the office has two shores: getting there and getting back. Trêve draws them in. Your coworker in Lyon never does.", figure: <Scene><path d="M30 214c70-70 120 40 200-20s120-120 260-80" className="[stroke-dasharray:3_9] [stroke-linecap:round]" /><Mere basin={[40, 40, 150, 110]} className="fill-(--tint)/20" /><rect x="214" y="166" width="118" height="62" rx="8" className="fill-(--ink)" /><text x="273" y="203" textAnchor="middle" className={join(plaque, "fill-(--paper)")}>Client</text><Mere basin={[350, 176, 134, 110]} className="fill-(--tint)/20" /></Scene> },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Terms of the truce"
          items={[
            ["What will my coworkers see?", "They see “busy,” as they would for any appointment. If you are asleep, that is nobody’s business but yours."],
            ["What if my boss insists?", "That is allowed. Trêve first offers three other slots, and notes how many times they were turned down. You choose whether to show it."],
            ["How does it choose?", "A moment is worth its length squared, and counts triple in the hours you prefer. It tries every spot and keeps the best one. For whole days, it counts by the day. The top of the page does exactly the same thing."],
            ["Why the name?", "Trêve is French for truce. The best known is the confectioners’ truce: at the end of 1874, French deputies agreed not to quarrel during the holidays. The pastry chefs made the most of it, and the phrase stuck."],
          ]}
        />
        <PlanLines
          title="The price of calm"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "Solo", text: "One defended week, one wish at a time.", prices: ["€0", "€0"] },
            { name: "Sheltered", text: "All your calendars, travel time, the habits that come back and as many weeks as you like.", prices: ["€8 per month", "€6 per month"] },
            { name: "Team", text: "Meetings look for a time that hurts nobody. With a vote when there is none.", prices: ["€11 per person", "€9 per person"] },
          ]}
          act="Call a truce"
          note="On the yearly plan, the bill comes all at once, between Christmas and New Year’s Day."
        />
        <EndBand
          tone="ink"
          title="There is water left in your week"
          lead="The first lake is free. The boat is included."
          act={["Look at my week", "#demo"]}
          art={<svg viewBox="0 0 560 420" aria-hidden className="pointer-events-none absolute -right-10 -bottom-40 w-[36rem] fill-none stroke-(--ink) stroke-[1.4] max-lg:hidden"><Mere basin={[10, 10, 540, 400]} /></svg>}
        />
      </main>
      <FootLine name="Trêve" mark={sign} links={LINKS} note="Demo page. Trêve, its customers and its prices are imaginary, and so are the two weeks. The sorting is calculated for real, at every setting, by a small algorithm that fits in the page." />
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

/** The name in the center, as on a shopfront: the links share the two sides. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Main" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
        <div className="hidden gap-7 md:flex">{side(links.slice(0, half))}</div>
        <Brand name={name} mark={mark} className="text-[1.5rem]" />
        <div className="hidden items-center justify-end gap-7 md:flex">
          {side(links.slice(half))}
          <Go kind="line" href={act[1]}>{act[0]}</Go>
        </div>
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
