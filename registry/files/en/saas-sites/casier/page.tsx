"use client";

import "@fontsource-variable/albert-sans/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f3f4fb",
  ink: "#171b3a",
  soft: "#555a78",
  line: "#d6d9ea",
  tint: "#3346d3",
  onTint: "#ffffff",
  display: "'Albert Sans Variable', system-ui, sans-serif",
  text: "'Albert Sans Variable', system-ui, sans-serif",
  round: 8,
  press: 6,
  weight: 800,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
  wide: 82,
};

// --- The cabinet: stacked plywood crates, seen from the front ---------------
const LAYERS = "#d9b67f 0 1px,#f4e2c0 1px 3px";
/** The plies show on every edge, along the grain of the board: four gradients, one per side. */
const PLY = {
  background: [
    ["90deg", "0 0/6px 100%"],
    ["90deg", "100% 0/6px 100%"],
    ["0deg", "0 0/100% 6px"],
    ["0deg", "0 100%/100% 6px"],
  ].map(([turn, place]) => `repeating-linear-gradient(${turn},${LAYERS}) ${place} no-repeat`).join(),
} as CSSProperties;

/** A crate. Its four beveled borders are its walls: the top in shadow, the bottom in the light. */
function Box({ hue, className, inside, children }: { hue: string; className?: string; inside?: string; children: ReactNode }) {
  return (
    <div style={{ ...PLY, "--hue": hue } as CSSProperties} className={join("relative min-w-0 rounded-[3px] p-1.5", className)}>
      <div
        className={join(
          "relative h-full border-[11px] border-t-[color-mix(in_oklab,var(--hue)_66%,#171b3a)] border-r-[color-mix(in_oklab,var(--hue)_84%,#171b3a)] border-b-[color-mix(in_oklab,var(--hue)_72%,#fff)] border-l-[color-mix(in_oklab,var(--hue)_76%,#171b3a)] bg-(--hue)",
          "shadow-[inset_0_30px_26px_-24px_rgb(23_27_58/0.5)]",
          inside,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** A door on its hinges. Closed, what it hides can't be read or touched. */
function Door({ hue, front, label, open, onTurn, flip = false, className, children }: { hue: string; front: string; label: string; open: boolean; onTurn: () => void; flip?: boolean; className?: string; children: ReactNode }) {
  return (
    <Box hue={hue} className={join(open && "z-10", className)} inside="[perspective:1500px]">
      <div inert={!open} className="flex h-full flex-col p-3">{children}</div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Cubby “${label}”`}
        onClick={onTurn}
        style={{ background: `linear-gradient(${flip ? 270 : 90}deg,color-mix(in oklab,${front} 82%,#171b3a),${front} 9%)`, transform: open ? `rotateY(${flip ? 106 : -106}deg)` : undefined }}
        className={join(RING, "absolute -inset-[11px] grid cursor-pointer place-items-center rounded-[2px] transform-3d shadow-[inset_0_0_0_1px_rgb(255_255_255/0.45),0_2px_5px_rgb(23_27_58/0.35)] transition-transform duration-700 ease-[cubic-bezier(0.3,1.15,0.4,1)] motion-reduce:transition-none", flip ? "origin-right" : "origin-left")}
      >
        {/* The label is on the front: with the door open, you don't see its back. */}
        <span className="grid justify-items-center gap-3 px-2 backface-hidden">
          <span className="rounded-[2px] border-[3px] border-[#b98e3c] bg-[#fffdf6] px-2.5 py-1 text-center text-[0.9375rem] leading-tight font-bold text-[#171b3a] shadow-[0_1px_2px_rgb(23_27_58/0.5)]">{label}</span>
          <span aria-hidden className="size-7 rounded-full bg-[#171b3a] shadow-[inset_0_-3px_0_rgb(255_255_255/0.28),0_1px_0_rgb(255_255_255/0.5)]" />
        </span>
      </button>
    </Box>
  );
}

// --- The cards: eight concert nights at the washhouse -----------------------
interface Show {
  name: string;
  /** A day in July 2027, which starts on a Thursday. */
  day: number;
  state: number;
  seats: number;
}
const STATES = ["Pending", "Confirmed", "Sold out"];
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const cell = (day: number) => day + 2;
const named = (day: number) => `${WEEK[cell(day) % 7] ?? ""}, July ${day}`;
const SHOWS: readonly Show[] = [
  { name: "Trio Mirabelle", day: 3, state: 1, seats: 120 },
  { name: "Spring-Loaded Brass", day: 9, state: 0, seats: 180 },
  { name: "Nona and the Naps", day: 16, state: 1, seats: 90 },
  { name: "Washhouse Quartet", day: 18, state: 2, seats: 60 },
  { name: "The Citrus Ball", day: 14, state: 1, seats: 320 },
  { name: "Pocket Organ", day: 23, state: 0, seats: 75 },
  { name: "The Bass Cousins", day: 31, state: 2, seats: 150 },
  { name: "Harp and Tractor", day: 25, state: 0, seats: 110 },
];
/** Each band has its sign and its two colors: you follow it from view to view without reading. `line`: line drawing. */
const SIGNS: readonly { back: string; front: string; path: string; line?: boolean }[] = [
  { back: "#ffd23f", front: "#8a2b06", path: "M23 13a15 15 0 1 0 .01 0zM25 11c1-7 8-9 14-7-2 7-8 9-14 7z" },
  { back: "#ff8a73", front: "#5b0f1e", path: "M12 42c0-7 24-3 24-9s-24-3-24-9 24-3 24-9-24-3-24-9", line: true },
  { back: "#c8b0ff", front: "#35186f", path: "M33 6a19 19 0 1 0 9 26A16 16 0 0 1 33 6z" },
  { back: "#8cc4ff", front: "#10306e", path: "M5 14c6-7 12 7 19 0s13 7 19 0M5 25c6-7 12 7 19 0s13 7 19 0M5 36c6-7 12 7 19 0s13 7 19 0", line: true },
  { back: "#ffadc9", front: "#7b0f3f", path: "M4 16h40a20 20 0 0 1-40 0zM24 16v20M24 16L10 30M24 16l14 14", line: true },
  { back: "#7fdcb0", front: "#0b4732", path: "M5 24h6v18H5zM13 15h6v27h-6zM21 6h6v36h-6zM29 15h6v27h-6zM37 24h6v18h-6z" },
  { back: "#3346d3", front: "#ffe27a", path: "M17 10a14 14 0 1 0 .01 0zM31 10a14 14 0 1 0 .01 0z" },
  { back: "#ffb057", front: "#4f2300", path: "M17 16a14 14 0 1 0 .01 0zm0 8a6 6 0 1 1-.01 0zM38 30a7 7 0 1 0 .01 0zm0 5a2 2 0 1 1-.01 0zM31 26V4h4l10 20z" },
];
function Sign({ of, className }: { of: number; className?: string }) {
  const sign = SIGNS[of];
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={join("[stroke-linecap:round] [stroke-linejoin:round]", sign?.line ? "fill-none stroke-current stroke-[5]" : "fill-current", className)}>
      <path fillRule="evenodd" d={sign?.path} />
    </svg>
  );
}
const painted = (of: number): CSSProperties => ({ background: SIGNS[of]?.back, color: SIGNS[of]?.front });
function Poster({ of, show, className }: { of: number; show: Show; className?: string }) {
  return (
    <span aria-hidden style={painted(of)} className={join("flex flex-col overflow-hidden rounded-[2px] p-1.5 text-start shadow-[0_8px_10px_-6px_rgb(23_27_58/0.7)]", className)}>
      <Sign of={of} className="min-h-0 w-full flex-1" />
      <span className="mt-1 flex items-end gap-1.5 leading-none"><b className="text-[1.625rem] tracking-[-0.05em] tabular-nums">{show.day}</b><span className="text-[0.75rem] leading-[1.05] font-bold max-[85rem]:hidden">{show.name}</span></span>
    </span>
  );
}

// Between 1024 and 1280 px, the grid loses a column: the status can also be read in “Columns”, and the names keep their room.
const ROW = "grid grid-cols-[2.25rem_minmax(0,1fr)_5.75rem] items-center gap-x-1.5 sm:grid-cols-[2.25rem_minmax(0,1fr)_6.5rem_7.25rem_4.25rem] lg:max-xl:grid-cols-[2.25rem_minmax(0,1fr)_6.5rem_4.25rem]";

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");
const FIELD = join(RING, "h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-[4px] bg-transparent px-1 font-[inherit] sm:px-2 text-[1rem] focus-visible:-outline-offset-2 hover:bg-(--card)");
const SHEET = "bg-[#fff] shadow-[0_10px_14px_-8px_rgb(23_27_58/0.55)]";
/** A view's label, stuck to the back of its crate. */
const Tag = ({ children }: { children: ReactNode }) => <h2 className="mb-2.5 w-fit rounded-[2px] bg-[#fff] px-2 py-0.5 text-[0.9375rem] font-bold shadow-[0_1px_2px_rgb(23_27_58/0.4)]">{children}</h2>;

/** The whole hero: a cabinet where four cubbies show the same cards. */
function Cabinet() {
  const host = useRef<HTMLDivElement>(null);
  const [shows, setShows] = useState<readonly Show[]>(SHOWS.slice(0, 7));
  const [at, setAt] = useState(1);
  const [beat, setBeat] = useState(0);
  const [open, setOpen] = useState(false);
  const [told, setTold] = useState(false);
  const pick = (of: number) => {
    setAt(of);
    setTold(false);
  };
  const change = (of: number, part: Partial<Show>) => {
    setShows((all) => all.map((show, i) => (i === of ? { ...show, ...part } : show)));
    setAt(of);
    setBeat((n) => n + 1);
    // A name being typed is not announced letter by letter: only a day and a status are.
    setTold("day" in part || "state" in part);
  };
  const add = () => {
    // The planned day may have been taken in the meantime: the first free one will do.
    setShows((all) => {
      const last = SHOWS[7];
      if (all.length > 7 || !last) return all;
      let { day } = last;
      while (all.some((show) => show.day === day)) day = (day % 31) + 1;
      return [...all, { ...last, day }];
    });
    setAt(7);
    setBeat((n) => n + 1);
    setTold(true);
  };
  useTour(host, [
    [1700, () => change(1, { day: 13 })],
    [1700, () => change(1, { state: 1 })],
    [1700, () => change(5, { day: 21 })],
    [1500, () => setOpen(true)],
    [1500, add],
    [2200, () => setOpen(false)],
  ], 0.25);
  const chairs = useGlide(shows.reduce((sum, { seats }) => sum + seats, 0));
  const chosen = shows[at];
  const holder = (day: number) => shows.findIndex((show) => show.day === day);
  /** The same outline in all four views, restarted on every change: the eye sees where the card went. */
  const ring = (of: number) => of === at && <span key={beat} aria-hidden className="pointer-events-none absolute inset-0 z-10 animate-[casier-ring_600ms_cubic-bezier(0.2,0.9,0.3,1)_both] rounded-[4px] outline-3 outline-(--ink) motion-reduce:animate-none" />;

  return (
    <div ref={host} id="demo" data-part="demo" className="relative mx-auto grid max-w-(--wide) scroll-mt-4 gap-[3px] rounded-[4px] bg-[#8f6b34] p-[3px] shadow-[0_34px_40px_-30px_rgb(23_27_58/0.65)] lg:grid-cols-12">
      <div style={TONES.tint} className="contents">
        <Box hue="var(--paper)" className="text-(--ink) lg:col-span-4" inside="flex flex-col justify-center p-5">
          <h1 className="font-(family-name:--display) text-[clamp(3rem,14vw,4.5rem)] leading-[0.94] font-(--title-weight) tracking-(--title-track) lg:text-[clamp(2.5rem,4.4vw,4.25rem)]">One card,<br /> four views</h1>
          <p className="mt-4 text-[1.0625rem] leading-normal">Put it away once, find it everywhere: grid, posters, month and columns all show the same cards. Fix one, and the other three cubbies know.</p>
          <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><Go href="#debut">Get a cubby</Go><Go kind="bare" href="#modeles">See the templates</Go></p>
        </Box>
      </div>

      <Box hue="#ffd23f" className="lg:col-span-6" inside="p-2.5 sm:p-3">
        <div className={join(SHEET, "p-1.5 sm:p-2.5")}>
          <div className={join(ROW, "h-8 text-[0.9375rem] font-bold")}><h2 className="col-span-2 px-1 sm:px-2">Washhouse nights</h2><span className="px-1 sm:px-2">Night</span><span className="px-2 max-sm:hidden lg:max-xl:hidden">Status</span><span className="px-2 max-sm:hidden">Chairs</span></div>
          {shows.map((show, i) => (
            <div key={i} role="group" aria-label={show.name} onFocus={() => pick(i)} className={join(ROW, "relative border-t border-(--line)")}>
              {ring(i)}
              <button type="button" aria-label={`Follow ${show.name}`} aria-pressed={i === at} onClick={() => pick(i)} className={join(RING, "grid h-11 cursor-pointer place-items-center")}><span style={painted(i)} className="grid size-8 place-items-center rounded-[3px] p-1"><Sign of={i} className="size-full" /></span></button>
              <input aria-label="Band" value={show.name} maxLength={24} onChange={(e) => change(i, { name: e.currentTarget.value })} className={join(FIELD, "cursor-text font-semibold")} />
              <select aria-label={`Night for ${show.name}`} value={show.day} onChange={(e) => change(i, { day: Number(e.currentTarget.value) })} className={FIELD}>
                {Array.from({ length: 31 }, (_, d) => <option key={d} value={d + 1} disabled={holder(d + 1) >= 0 && holder(d + 1) !== i}>{(WEEK[cell(d + 1) % 7] ?? "").slice(0, 3)}, Jul {d + 1}</option>)}
              </select>
              <select aria-label={`Status of ${show.name}`} value={show.state} onChange={(e) => change(i, { state: Number(e.currentTarget.value) })} className={join(FIELD, "max-sm:hidden lg:max-xl:hidden")}>
                {STATES.map((name, s) => <option key={name} value={s}>{name}</option>)}
              </select>
              <input aria-label={`Chairs for ${show.name}`} inputMode="numeric" value={show.seats} onChange={(e) => change(i, { seats: Math.min(999, Number(e.currentTarget.value.replace(/\D/g, ""))) })} className={join(FIELD, "cursor-text text-end tabular-nums max-sm:hidden")} />
            </div>
          ))}
        </div>
      </Box>

      <div className="grid gap-[3px] max-lg:grid-cols-2 lg:col-span-2 lg:grid-rows-[1.35fr_1fr]">
        <Door hue="#ffb057" front="#ff8a73" label="The eighth" flip open={open} onTurn={() => setOpen(!open)} className="min-h-60">
          {SHOWS[7] && <Poster of={7} show={SHOWS[7]} className={join("mx-auto h-28 w-24 bg-[#fff]! transition-opacity duration-300", shows.length > 7 && "opacity-25")} />}
          <Act disabled={shows.length > 7} onClick={add} className="mt-auto px-2! leading-tight disabled:cursor-default disabled:opacity-100">{shows.length > 7 ? "Done" : "File it everywhere"}</Act>
        </Door>
        <Box hue="#8cc4ff" inside="flex flex-col justify-end p-3 leading-tight">
          <p className="text-[2.75rem] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{Math.round(chairs)}</p>
          <p className="mt-1 font-semibold">chairs to set out for {shows.length} nights</p>
        </Box>
      </div>

      <Box hue="#7fdcb0" className="lg:col-span-4" inside="p-3">
        <Tag>Gallery</Tag>
        <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 sm:gap-x-2.5">
          {shows.map((show, i) => (
            <button key={i} type="button" aria-label={`${show.name}, ${named(show.day)}`} aria-pressed={i === at} onClick={() => pick(i)} className={join(RING, "relative h-[7.5rem] cursor-pointer rounded-[2px] transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none")}>
              {ring(i)}
              <Poster of={i} show={show} className="h-full" />
            </button>
          ))}
        </div>
      </Box>

      <Box hue="#ff8a73" className="lg:col-span-4" inside="p-3">
        <Tag>Calendar</Tag>
        <div className={join(SHEET, "p-2")}>
          <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-[0.8125rem] font-semibold text-(--soft)">{WEEK.map((name) => <span key={name}>{name.slice(0, 3)}</span>)}</div>
          <div className="relative grid grid-cols-7">
            {Array.from({ length: 35 }, (_, c) => {
              const day = c - 2;
              if (day < 1 || day > 31) return <span key={c} />;
              const who = holder(day);
              return (
                <button key={c} type="button" onClick={() => (who < 0 ? change(at, { day }) : pick(who))} aria-label={who < 0 ? `${named(day)}, free: put ${chosen?.name ?? ""} here` : `${named(day)}, ${shows[who]?.name ?? ""}`} className={join(RING, "flex h-11 min-w-0 cursor-pointer items-start border-t border-(--line) p-1 text-start text-[0.8125rem] leading-none tabular-nums hover:bg-(--card) focus-visible:-outline-offset-2")}>{day}</button>
              );
            })}
            {shows.map((show, i) => (
              <span key={i} aria-hidden style={{ left: `${((cell(show.day) % 7) * 100) / 7}%`, top: `${Math.floor(cell(show.day) / 7) * 20}%` }} className="pointer-events-none absolute flex h-1/5 w-1/7 items-end justify-end p-[3px] transition-[left,top] duration-700 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none">
                <span style={painted(i)} className="relative grid size-6 place-items-center rounded-[4px] p-0.5 shadow-[0_3px_5px_-2px_rgb(23_27_58/0.6)] sm:max-lg:size-8 sm:max-lg:p-1 xl:size-8 xl:p-1">{ring(i)}<Sign of={i} className="size-full" /></span>
              </span>
            ))}
          </div>
        </div>
      </Box>

      <Box hue="#c8b0ff" className="lg:col-span-4" inside="p-3">
        <Tag>Columns</Tag>
        <div className="relative grid h-64 grid-cols-3 gap-2">
          {STATES.map((name, s) => <p key={name} className="border-t-[6px] border-[#a98ee8] bg-[linear-gradient(180deg,rgb(23_27_58/0.2),transparent_30%)] px-0.5 pt-1.5 text-[0.8125rem] font-bold whitespace-nowrap sm:max-lg:px-1.5 sm:max-lg:text-[0.875rem] xl:px-1.5 xl:text-[0.875rem]">{name} <span className="font-normal max-sm:hidden lg:max-xl:hidden">{shows.filter(({ state }) => state === s).length}</span></p>)}
          {shows.map((show, i) => {
            const same = shows.map(({ state }, k) => (state === show.state ? k : -1)).filter((k) => k >= 0);
            const next = (show.state + 1) % 3;
            return (
              // Too many cards in a column: they overlap like a stack instead of spilling over.
              <button key={i} type="button" onClick={() => change(i, { state: next })} aria-label={`${show.name}, ${STATES[show.state] ?? ""}. Move to ${STATES[next] ?? ""}`} style={{ ...painted(i), left: `calc(${(show.state * 100) / 3}% + ${show.state * 0.17}rem)`, top: `${2.6 + same.indexOf(i) * Math.min(3.35, 10.4 / Math.max(1, same.length - 1))}rem` }} className={join(RING, "absolute flex h-12 w-[calc(33.33%-0.34rem)] cursor-pointer items-center rounded-[3px] px-2 text-start text-[0.875rem] leading-[1.1] font-bold shadow-[0_5px_8px_-4px_rgb(23_27_58/0.7)] transition-[left,top] duration-700 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none")}>
                {ring(i)}
                <span className="line-clamp-2">{show.name}</span>
              </button>
            );
          })}
        </div>
      </Box>
      <p role="status" className="sr-only">{chosen && told && `${chosen.name}: ${named(chosen.day)}, ${(STATES[chosen.state] ?? "").toLowerCase()}, in all four views.`}</p>
    </div>
  );
}

// --- The wall: eight templates behind eight doors ---------------------------
interface Ready {
  name: string;
  text: string;
  hue: string;
  front: string;
  draw: string;
}
const READY: readonly Ready[] = [
  { name: "Bikes on loan", text: "Who has it, since when, and how the brakes are.", hue: "#8cc4ff", front: "#3f8fe0", draw: "M11 25a9 9 0 1 0 .01 0M37 25a9 9 0 1 0 .01 0M11 34l8-17h13l5 17M19 17l7 17H11M26 34l7-20h5M16 14h6" },
  { name: "The wine cellar", text: "Drink before which year, and with which dish.", hue: "#ffadc9", front: "#d8507f", draw: "M20 4h8v11l5 8v21H15V23l5-8zM15 29h18M15 37h18" },
  { name: "Piano on Wednesdays", text: "Time slots, students, theory homework running late.", hue: "#ffd23f", front: "#f0a90c", draw: "M5 10h38v28H5zM14.5 10v28M24 10v28M33.5 10v28M12 10v15M17 10v15M31 10v15M36 10v15" },
  { name: "Lost and found", text: "Eleven umbrellas, one set of dentures, a single claim.", hue: "#7fdcb0", front: "#2fae78", draw: "M4 25a20 20 0 0 1 40 0c-4-4-9-4-13 0-4-4-10-4-14 0-4-4-9-4-13 0zM24 22v17a5 5 0 0 1-10 0M24 5V2" },
  { name: "Neighborhood tools", text: "The drill is at Odile’s. It always is.", hue: "#ffb057", front: "#ef7d1c", draw: "M20 16l5 5-17 20-5-5zM17 13l9-9 6 1 5 5 5-1 3 5-8 8-4-3-3 3z" },
  { name: "Recipes", text: "For how many, and who can’t stand cilantro.", hue: "#ff8a73", front: "#e2513a", draw: "M18 10a14 14 0 1 0 .01 0M18 19a5 5 0 1 0 .01 0M32 24l13-6" },
  { name: "Cat-sitting", text: "Kibble, vet, temperament.", hue: "#c8b0ff", front: "#8f6be0", draw: "M8 6l9 7h14l9-7v22c0 9-7 15-16 15S8 37 8 28zM17 24v3M31 24v3M21 33l3 2 3-2" },
  { name: "Herbarium", text: "Where, what day, and in what kind of rain.", hue: "#bfe08a", front: "#6fa32c", draw: "M10 42C8 20 20 6 42 5c1 22-12 34-30 33M10 42c6-12 13-20 22-26M20 27l-2-10M27 21l9 1" },
];
function Wall() {
  const [open, setOpen] = useState<readonly number[]>([3, 4]);
  return (
    <Part name="extra" id="modeles" tone="card" className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div><Title>Eight cubbies, already tidy</Title><Lead className="mt-4">Behind each door, a template with its columns and its views. Open it, take it, change everything.</Lead></div>
        <Act kind="line" onClick={() => setOpen(open.length ? [] : READY.map((_, i) => i))}>{open.length ? "Close them all" : "Open them all"}</Act>
      </div>
      <div className="mt-12 grid grid-cols-2 gap-[3px] rounded-[4px] bg-[#8f6b34] p-[3px] shadow-[0_34px_40px_-30px_rgb(23_27_58/0.65)] lg:grid-cols-4">
        {READY.map(({ name, text, hue, front, draw }, i) => (
          <Door key={name} hue={hue} front={front} label={name} open={open.includes(i)} flip={i % 2 === 1} onTurn={() => setOpen(open.includes(i) ? open.filter((k) => k !== i) : [...open, i])} className="h-60 lg:h-64">
            <svg viewBox="0 0 48 48" aria-hidden className="mx-auto min-h-0 flex-1 overflow-visible fill-none stroke-(--ink) stroke-[2.5] drop-shadow-[0_5px_3px_rgb(23_27_58/0.3)] [stroke-linecap:round] [stroke-linejoin:round]"><path d={draw} className="fill-[#fff]" /></svg>
            <p className="mt-3 leading-tight font-bold">{name}</p>
            <p className="mt-1 text-[0.9375rem] leading-snug">{text}</p>
          </Door>
        ))}
      </div>
    </Part>
  );
}

const SIGNATURE = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6">
    <path d="M2 2h12v9H2z" fill="#3346d3" /><path d="M16 2h6v9h-6z" fill="#ffd23f" /><path d="M2 13h6v9H2z" fill="#ff8a73" /><path d="M10 13h12v9H10z" fill="#7fdcb0" />
  </svg>
);
const LINKS: readonly Way[] = [["The cabinet", "#demo"], ["Templates", "#modeles"], ["Pricing", "#tarifs"], ["Questions", "#questions"]];

export function CasierPage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="casier" precedence="low">{"@keyframes casier-ring{from{outline-offset:12px;opacity:0}}"}</style>
      {/* The cabinet is wider than the kit's bar expects: without this limit, the tabs touch the edges around 1280 px. */}
      <div className="xl:[--wide:min(82rem,100vw_-_4rem)]"><NavTabs name="Casier" mark={SIGNATURE} links={LINKS} act={["Get a cubby", "#debut"]} /></div>
      <main>
        <section data-part="hero" className="overflow-x-clip px-2 pt-4 pb-14 sm:px-6 lg:px-8"><Cabinet /></section>

        <Columns
          title="A table that doesn’t mind being looked at another way"
          items={[
            { title: "A cell knows what it’s waiting for", text: "A date is a date, a price is a price. Casier won’t take “Tuesday or Thursday” in a cell made for one day." },
            { title: "Cards hold hands", text: "The concert points to the band, the band to its phone number. You fix a number once, not nine times." },
            { title: "A view for every job", text: "The stage crew reads the month, the printer the posters, the treasurer the grid. Nobody retypes a thing." },
            { title: "Lend a door, not the cabinet", text: "The caterer sees the nights and the headcount. As far as they know, nothing else exists." },
            { title: "Yesterday is still there", text: "Who moved what, and when. You bring back yesterday’s card without touching the others." },
            { title: "It all comes back out as CSV", text: "One file per cubby, links included. Leaving takes a minute, and nobody holds you back." },
          ]}
        />

        <Wall />

        <ProofWall
          title="What they put in it"
          note="People and places invented for this page."
          voices={[
            { text: "I was looking for a way to tell the stage crew about the new date. They’d already seen it.", who: "Solveig Andrieu", role: "booker for a small festival" },
            { text: "Our spreadsheet used to be called “schedule_v9_the_good_one.” I don’t miss it.", who: "Bastien Kervella", role: "stage manager" },
            { text: "The students fill in the grid, I look at the gallery. We’re talking about the same plants at last.", who: "Mireille Tran", role: "science teacher" },
            { text: "One cubby per boat, one color per emergency.", who: "Ismaël Fortin", role: "boatyard" },
            { text: "We sorted the little street library in one afternoon. Sorting the actual shelf took three weeks.", who: "Paola Rinaldi", role: "volunteer" },
          ]}
        />

        <PlanLines
          title="The price of a shelf"
          modes={["Monthly", "Yearly"]}
          rows={[
            { name: "One cubby", text: "A thousand cards, all four views, three people. Enough for a season of concerts.", prices: ["€0", "€0"] },
            { name: "The cabinet", text: "As many cubbies as you like, the links between them, a year of history. Per person who edits.", prices: ["€9", "€90"] },
            { name: "The storeroom", text: "Per-field permissions, access log, a nightly backup on your own server. Per person who edits.", prices: ["€21", "€210"] },
          ]}
          act="Get a cubby"
          note="Before tax. Looking is free: only people who edit count. Paid yearly, two months are on us."
        />

        <FaqStack
          tone="card"
          title="Before you move in"
          items={[
            ["What if two people change the same card?", "Each one sees the other in the cell. If they save at the same moment, the last one wins and the other value stays in the history."],
            ["My spreadsheet has twelve thousand rows, will it fit?", "Yes. Casier guesses the type of each column and shows you the cells that don’t match before it puts anything away."],
            ["Can I make up my own views?", "A view is a shape, a sort and a filter. You set them with the mouse, give them a name, and they join the cabinet."],
            ["Does it work offline?", "Reading and editing, yes. Once you’re back, the changes go out in the order you made them."],
          ]}
        />

        <EndCard
          title="Which of your drawers is overflowing?"
          lead="Start with that one. The first cubby is yours, and it stays yours."
          act={["Get a cubby", "#demo"]}
          art={
            <div aria-hidden className="mx-auto mb-10 flex max-w-lg items-end justify-center gap-1.5">
              {SHOWS.map(({ name }, i) => <span key={name} style={{ ...painted(i), height: `${3.4 + ((i * 5) % 4) * 0.8}rem` }} className="grid flex-1 place-items-center rounded-[3px] p-1.5"><Sign of={i} className="w-full" /></span>)}
            </div>
          }
        />
      </main>
      <FootColumns name="Casier" mark={SIGNATURE} line="A cabinet for whatever you keep track of." links={LINKS} note="Demo page. Casier, the washhouse, its bands and its prices are imaginary. The cabinet at the top is real: four views of a single list, and July 2027 does start on a Thursday." />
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

/** Folder tabs: the action's one sticks out. */
function NavTabs({ name, mark, links, act }: NavProps) {
  const tab = "min-h-11 items-center rounded-t-[12px] border border-b-0 border-(--line) bg-(--card) px-4 text-[0.9375rem]";
  return (
    <header data-part="nav" className="relative z-60 border-b border-(--line) pt-4">
      <nav aria-label="Main" className="relative mx-auto flex max-w-[calc(var(--wide)+6rem)] items-end gap-2 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} className="me-auto mb-1.5" />
        {links.map(([label, href]) => <a key={href} href={href} className={join(RING, tab, "hidden transition-[padding] duration-200 hover:pb-2 md:inline-flex")}>{label}</a>)}
        <a href={act[1]} className={join(RING, tab, "hidden border-(--tint) bg-(--tint)! pb-2.5 font-semibold text-(--on-tint) md:inline-flex")}>{act[0]}</a>
        <Drawer links={links} act={act} className="mb-1.5 md:hidden" />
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

/** Text in columns, without a frame or an image: to say few things, well. */
function Columns({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.title}>
            {item.figure && <div className="mb-5">{item.figure}</div>}
            <h3 className="text-[1.25rem] font-semibold">{item.title}</h3>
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Notes of unequal lengths, laid out in columns. */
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
