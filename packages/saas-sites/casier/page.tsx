"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndCard, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Columns } from "../kit/features";
import { RING, TONES, dressed, join, type Look } from "../kit/look";
import { NavTabs, type Way } from "../kit/nav";
import { Act, Go, Lead, Part, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useGlide, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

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

// --- Le meuble : des caisses de contreplaqué empilées, vues de face ---------
const LAYERS = "#d9b67f 0 1px,#f4e2c0 1px 3px";
/** Les plis se voient sur chaque chant, dans le sens de la planche : quatre dégradés, un par côté. */
const PLY = {
  background: [
    ["90deg", "0 0/6px 100%"],
    ["90deg", "100% 0/6px 100%"],
    ["0deg", "0 0/100% 6px"],
    ["0deg", "0 100%/100% 6px"],
  ].map(([turn, place]) => `repeating-linear-gradient(${turn},${LAYERS}) ${place} no-repeat`).join(),
} as CSSProperties;

/** Une caisse. Ses quatre bordures biseautées sont ses parois : le dessus dans l'ombre, le bas éclairé. */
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

/** Une porte sur ses gonds. Fermée, ce qu'elle cache ne se lit ni ne se touche. */
function Door({ hue, front, label, open, onTurn, flip = false, className, children }: { hue: string; front: string; label: string; open: boolean; onTurn: () => void; flip?: boolean; className?: string; children: ReactNode }) {
  return (
    <Box hue={hue} className={join(open && "z-10", className)} inside="[perspective:1500px]">
      <div inert={!open} className="flex h-full flex-col p-3">{children}</div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Casier «\u00a0${label}\u00a0»`}
        onClick={onTurn}
        style={{ background: `linear-gradient(${flip ? 270 : 90}deg,color-mix(in oklab,${front} 82%,#171b3a),${front} 9%)`, transform: open ? `rotateY(${flip ? 106 : -106}deg)` : undefined }}
        className={join(RING, "absolute -inset-[11px] grid cursor-pointer place-items-center rounded-[2px] transform-3d shadow-[inset_0_0_0_1px_rgb(255_255_255/0.45),0_2px_5px_rgb(23_27_58/0.35)] transition-transform duration-700 ease-[cubic-bezier(0.3,1.15,0.4,1)] motion-reduce:transition-none", flip ? "origin-right" : "origin-left")}
      >
        {/* L'étiquette est sur l'avant : porte ouverte, on n'en voit pas l'envers. */}
        <span className="grid justify-items-center gap-3 px-2 backface-hidden">
          <span className="rounded-[2px] border-[3px] border-[#b98e3c] bg-[#fffdf6] px-2.5 py-1 text-center text-[0.9375rem] leading-tight font-bold text-[#171b3a] shadow-[0_1px_2px_rgb(23_27_58/0.5)]">{label}</span>
          <span aria-hidden className="size-7 rounded-full bg-[#171b3a] shadow-[inset_0_-3px_0_rgb(255_255_255/0.28),0_1px_0_rgb(255_255_255/0.5)]" />
        </span>
      </button>
    </Box>
  );
}

// --- Les fiches : huit soirs de concert au lavoir ---------------------------
interface Show {
  name: string;
  /** Un jour de juillet 2027, qui commence un jeudi. */
  day: number;
  state: number;
  seats: number;
}
const STATES = ["À confirmer", "Confirmé", "Complet"];
const WEEK = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const cell = (day: number) => day + 2;
const named = (day: number) => `${WEEK[cell(day) % 7] ?? ""} ${day}`;
const SHOWS: readonly Show[] = [
  { name: "Trio Mirabelle", day: 3, state: 1, seats: 120 },
  { name: "Fanfare à ressorts", day: 9, state: 0, seats: 180 },
  { name: "Nona et les Siestes", day: 16, state: 1, seats: 90 },
  { name: "Quatuor du lavoir", day: 18, state: 2, seats: 60 },
  { name: "Bal des agrumes", day: 14, state: 1, seats: 320 },
  { name: "Orgue de poche", day: 23, state: 0, seats: 75 },
  { name: "Les Cousins graves", day: 31, state: 2, seats: 150 },
  { name: "Harpe et tracteur", day: 25, state: 0, seats: 110 },
];
/** Chaque groupe a son signe et ses deux couleurs : on le suit d'une vue à l'autre sans lire. `line` : au trait. */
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

// Entre 1024 et 1280 px, la grille perd une colonne : l’état se lit aussi dans « Colonnes », et les noms gardent leur place.
const ROW = "grid grid-cols-[2.25rem_minmax(0,1fr)_5.75rem] items-center gap-x-1.5 sm:grid-cols-[2.25rem_minmax(0,1fr)_6.5rem_7.25rem_4.25rem] lg:max-xl:grid-cols-[2.25rem_minmax(0,1fr)_6.5rem_4.25rem]";
const FIELD = join(RING, "h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-[4px] bg-transparent px-1 font-[inherit] sm:px-2 text-[1rem] focus-visible:-outline-offset-2 hover:bg-(--card)");
const SHEET = "bg-[#fff] shadow-[0_10px_14px_-8px_rgb(23_27_58/0.55)]";
/** L'étiquette d'une vue, collée au fond de sa caisse. */
const Tag = ({ children }: { children: ReactNode }) => <h2 className="mb-2.5 w-fit rounded-[2px] bg-[#fff] px-2 py-0.5 text-[0.9375rem] font-bold shadow-[0_1px_2px_rgb(23_27_58/0.4)]">{children}</h2>;

/** Le hero, tout entier : un meuble dont quatre casiers montrent les mêmes fiches. */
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
    // Un nom que l'on tape ne s'annonce pas lettre par lettre : seuls un jour et un état le sont.
    setTold("day" in part || "state" in part);
  };
  const add = () => {
    // Le jour prévu peut avoir été pris entre-temps : le premier libre fera l'affaire.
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
  /** Le même contour dans les quatre vues, relancé à chaque changement : l'œil voit où la fiche est allée. */
  const ring = (of: number) => of === at && <span key={beat} aria-hidden className="pointer-events-none absolute inset-0 z-10 animate-[casier-ring_600ms_cubic-bezier(0.2,0.9,0.3,1)_both] rounded-[4px] outline-3 outline-(--ink) motion-reduce:animate-none" />;

  return (
    <div ref={host} id="demo" data-part="demo" className="relative mx-auto grid max-w-(--wide) scroll-mt-4 gap-[3px] rounded-[4px] bg-[#8f6b34] p-[3px] shadow-[0_34px_40px_-30px_rgb(23_27_58/0.65)] lg:grid-cols-12">
      <div style={TONES.tint} className="contents">
        <Box hue="var(--paper)" className="text-(--ink) lg:col-span-4" inside="flex flex-col justify-center p-5">
          <h1 className="font-(family-name:--display) text-[clamp(3rem,14vw,4.5rem)] leading-[0.94] font-(--title-weight) tracking-(--title-track) lg:text-[clamp(2.5rem,4.4vw,4.25rem)]">Une fiche,<br /> quatre vues</h1>
          <p className="mt-4 text-[1.0625rem] leading-normal">Rangez une fois, retrouvez partout&nbsp;: grille, affiches, mois et colonnes montrent les mêmes fiches. Corrigez-en une, les trois autres casiers le savent.</p>
          <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2"><Go href="#debut">Prendre un casier</Go><Go kind="bare" href="#modeles">Voir les modèles</Go></p>
        </Box>
      </div>

      <Box hue="#ffd23f" className="lg:col-span-6" inside="p-2.5 sm:p-3">
        <div className={join(SHEET, "p-1.5 sm:p-2.5")}>
          <div className={join(ROW, "h-8 text-[0.9375rem] font-bold")}><h2 className="col-span-2 px-1 sm:px-2">Les soirs du lavoir</h2><span className="px-1 sm:px-2">Soir</span><span className="px-2 max-sm:hidden lg:max-xl:hidden">Où en est-on</span><span className="px-2 max-sm:hidden">Chaises</span></div>
          {shows.map((show, i) => (
            <div key={i} role="group" aria-label={show.name} onFocus={() => pick(i)} className={join(ROW, "relative border-t border-(--line)")}>
              {ring(i)}
              <button type="button" aria-label={`Suivre ${show.name}`} aria-pressed={i === at} onClick={() => pick(i)} className={join(RING, "grid h-11 cursor-pointer place-items-center")}><span style={painted(i)} className="grid size-8 place-items-center rounded-[3px] p-1"><Sign of={i} className="size-full" /></span></button>
              <input aria-label="Groupe" value={show.name} maxLength={24} onChange={(e) => change(i, { name: e.currentTarget.value })} className={join(FIELD, "cursor-text font-semibold")} />
              <select aria-label={`Soir de ${show.name}`} value={show.day} onChange={(e) => change(i, { day: Number(e.currentTarget.value) })} className={FIELD}>
                {Array.from({ length: 31 }, (_, d) => <option key={d} value={d + 1} disabled={holder(d + 1) >= 0 && holder(d + 1) !== i}>{(WEEK[cell(d + 1) % 7] ?? "").slice(0, 3)}. {d + 1} juil.</option>)}
              </select>
              <select aria-label={`État de ${show.name}`} value={show.state} onChange={(e) => change(i, { state: Number(e.currentTarget.value) })} className={join(FIELD, "max-sm:hidden lg:max-xl:hidden")}>
                {STATES.map((name, s) => <option key={name} value={s}>{name}</option>)}
              </select>
              <input aria-label={`Chaises pour ${show.name}`} inputMode="numeric" value={show.seats} onChange={(e) => change(i, { seats: Math.min(999, Number(e.currentTarget.value.replace(/\D/g, ""))) })} className={join(FIELD, "cursor-text text-end tabular-nums max-sm:hidden")} />
            </div>
          ))}
        </div>
      </Box>

      <div className="grid gap-[3px] max-lg:grid-cols-2 lg:col-span-2 lg:grid-rows-[1.35fr_1fr]">
        <Door hue="#ffb057" front="#ff8a73" label="Le huitième" flip open={open} onTurn={() => setOpen(!open)} className="min-h-60">
          {SHOWS[7] && <Poster of={7} show={SHOWS[7]} className={join("mx-auto h-28 w-24 bg-[#fff]! transition-opacity duration-300", shows.length > 7 && "opacity-25")} />}
          <Act disabled={shows.length > 7} onClick={add} className="mt-auto px-2! leading-tight disabled:cursor-default disabled:opacity-100">{shows.length > 7 ? "C’est fait" : "Ranger partout"}</Act>
        </Door>
        <Box hue="#8cc4ff" inside="flex flex-col justify-end p-3 leading-tight">
          <p className="text-[2.75rem] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{Math.round(chairs)}</p>
          <p className="mt-1 font-semibold">chaises à sortir pour {shows.length} soirs</p>
        </Box>
      </div>

      <Box hue="#7fdcb0" className="lg:col-span-4" inside="p-3">
        <Tag>Galerie</Tag>
        <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 sm:gap-x-2.5">
          {shows.map((show, i) => (
            <button key={i} type="button" aria-label={`${show.name}, le ${named(show.day)} juillet`} aria-pressed={i === at} onClick={() => pick(i)} className={join(RING, "relative h-[7.5rem] cursor-pointer rounded-[2px] transition-[translate] duration-200 hover:-translate-y-1 motion-reduce:transition-none")}>
              {ring(i)}
              <Poster of={i} show={show} className="h-full" />
            </button>
          ))}
        </div>
      </Box>

      <Box hue="#ff8a73" className="lg:col-span-4" inside="p-3">
        <Tag>Agenda</Tag>
        <div className={join(SHEET, "p-2")}>
          <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-[0.8125rem] font-semibold text-(--soft)">{WEEK.map((name) => <span key={name}>{name.slice(0, 3)}</span>)}</div>
          <div className="relative grid grid-cols-7">
            {Array.from({ length: 35 }, (_, c) => {
              const day = c - 2;
              if (day < 1 || day > 31) return <span key={c} />;
              const who = holder(day);
              return (
                <button key={c} type="button" onClick={() => (who < 0 ? change(at, { day }) : pick(who))} aria-label={who < 0 ? `${named(day)}, libre\u00a0: y mettre ${chosen?.name ?? ""}` : `${named(day)}, ${shows[who]?.name ?? ""}`} className={join(RING, "flex h-11 min-w-0 cursor-pointer items-start border-t border-(--line) p-1 text-start text-[0.8125rem] leading-none tabular-nums hover:bg-(--card) focus-visible:-outline-offset-2")}>{day}</button>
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
        <Tag>Colonnes</Tag>
        <div className="relative grid h-64 grid-cols-3 gap-2">
          {STATES.map((name, s) => <p key={name} className="border-t-[6px] border-[#a98ee8] bg-[linear-gradient(180deg,rgb(23_27_58/0.2),transparent_30%)] px-0.5 pt-1.5 text-[0.8125rem] font-bold whitespace-nowrap sm:max-lg:px-1.5 sm:max-lg:text-[0.875rem] xl:px-1.5 xl:text-[0.875rem]">{name} <span className="font-normal max-sm:hidden lg:max-xl:hidden">{shows.filter(({ state }) => state === s).length}</span></p>)}
          {shows.map((show, i) => {
            const same = shows.map(({ state }, k) => (state === show.state ? k : -1)).filter((k) => k >= 0);
            const next = (show.state + 1) % 3;
            return (
              // Trop de fiches dans une colonne : elles se chevauchent comme une pile, au lieu de déborder.
              <button key={i} type="button" onClick={() => change(i, { state: next })} aria-label={`${show.name}, ${STATES[show.state] ?? ""}. Passer à ${STATES[next] ?? ""}`} style={{ ...painted(i), left: `calc(${(show.state * 100) / 3}% + ${show.state * 0.17}rem)`, top: `${2.6 + same.indexOf(i) * Math.min(3.35, 10.4 / Math.max(1, same.length - 1))}rem` }} className={join(RING, "absolute flex h-12 w-[calc(33.33%-0.34rem)] cursor-pointer items-center rounded-[3px] px-2 text-start text-[0.875rem] leading-[1.1] font-bold shadow-[0_5px_8px_-4px_rgb(23_27_58/0.7)] transition-[left,top] duration-700 ease-[cubic-bezier(0.3,1.2,0.4,1)] motion-reduce:transition-none")}>
                {ring(i)}
                <span className="line-clamp-2">{show.name}</span>
              </button>
            );
          })}
        </div>
      </Box>
      <p role="status" className="sr-only">{chosen && told && `${chosen.name}\u00a0: ${named(chosen.day)} juillet, ${(STATES[chosen.state] ?? "").toLowerCase()}, dans les quatre vues.`}</p>
    </div>
  );
}

// --- Le mur : huit modèles derrière huit portes -----------------------------
interface Ready {
  name: string;
  text: string;
  hue: string;
  front: string;
  draw: string;
}
const READY: readonly Ready[] = [
  { name: "Vélos prêtés", text: "Qui l’a, depuis quand, et l’état des freins.", hue: "#8cc4ff", front: "#3f8fe0", draw: "M11 25a9 9 0 1 0 .01 0M37 25a9 9 0 1 0 .01 0M11 34l8-17h13l5 17M19 17l7 17H11M26 34l7-20h5M16 14h6" },
  { name: "La cave", text: "À boire avant quelle année, et avec quel plat.", hue: "#ffadc9", front: "#d8507f", draw: "M20 4h8v11l5 8v21H15V23l5-8zM15 29h18M15 37h18" },
  { name: "Piano, le mercredi", text: "Les créneaux, les élèves, le solfège en retard.", hue: "#ffd23f", front: "#f0a90c", draw: "M5 10h38v28H5zM14.5 10v28M24 10v28M33.5 10v28M12 10v15M17 10v15M31 10v15M36 10v15" },
  { name: "Objets trouvés", text: "Onze parapluies, un dentier, une seule réclamation.", hue: "#7fdcb0", front: "#2fae78", draw: "M4 25a20 20 0 0 1 40 0c-4-4-9-4-13 0-4-4-10-4-14 0-4-4-9-4-13 0zM24 22v17a5 5 0 0 1-10 0M24 5V2" },
  { name: "Outils du quartier", text: "La perceuse est chez Odile. Elle y est toujours.", hue: "#ffb057", front: "#ef7d1c", draw: "M20 16l5 5-17 20-5-5zM17 13l9-9 6 1 5 5 5-1 3 5-8 8-4-3-3 3z" },
  { name: "Recettes", text: "Pour combien, et qui n’aime pas la coriandre.", hue: "#ff8a73", front: "#e2513a", draw: "M18 10a14 14 0 1 0 .01 0M18 19a5 5 0 1 0 .01 0M32 24l13-6" },
  { name: "Chats à garder", text: "Croquettes, vétérinaire, caractère.", hue: "#c8b0ff", front: "#8f6be0", draw: "M8 6l9 7h14l9-7v22c0 9-7 15-16 15S8 37 8 28zM17 24v3M31 24v3M21 33l3 2 3-2" },
  { name: "Herbier", text: "Où, quel jour, et sous quelle pluie.", hue: "#bfe08a", front: "#6fa32c", draw: "M10 42C8 20 20 6 42 5c1 22-12 34-30 33M10 42c6-12 13-20 22-26M20 27l-2-10M27 21l9 1" },
];
function Wall() {
  const [open, setOpen] = useState<readonly number[]>([3, 4]);
  return (
    <Part name="extra" id="modeles" tone="card" className="overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div><Title>Huit casiers déjà rangés</Title><Lead className="mt-4">Derrière chaque porte, un modèle avec ses colonnes et ses vues. Ouvrez, prenez, changez tout.</Lead></div>
        <Act kind="line" onClick={() => setOpen(open.length ? [] : READY.map((_, i) => i))}>{open.length ? "Tout refermer" : "Tout ouvrir"}</Act>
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
const LINKS: readonly Way[] = [["Le meuble", "#demo"], ["Modèles", "#modeles"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]];

export function CasierPage() {
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <style href="casier" precedence="low">{"@keyframes casier-ring{from{outline-offset:12px;opacity:0}}"}</style>
      {/* Le meuble est plus large que la barre du kit ne le prévoit : sans cette borne, les onglets touchent les bords vers 1280 px. */}
      <div className="xl:[--wide:min(82rem,100vw_-_4rem)]"><NavTabs name="Casier" mark={SIGNATURE} links={LINKS} act={["Prendre un casier", "#debut"]} /></div>
      <main>
        <section data-part="hero" className="overflow-x-clip px-2 pt-4 pb-14 sm:px-6 lg:px-8"><Cabinet /></section>

        <Columns
          title="Un tableau qui accepte qu’on le regarde autrement"
          items={[
            { title: "Une case sait ce qu’elle attend", text: "Une date est une date, un prix est un prix. Casier refuse «\u00a0mardi ou jeudi\u00a0» dans une case faite pour un jour." },
            { title: "Les fiches se tiennent par la main", text: "Le concert renvoie au groupe, le groupe à son téléphone. On corrige un numéro une fois, pas neuf." },
            { title: "Une vue par métier", text: "La régie lit le mois, l’imprimeur les affiches, la trésorière la grille. Personne ne recopie rien." },
            { title: "On prête une porte, pas le meuble", text: "Le traiteur voit les soirs et le nombre de couverts. Le reste n’existe pas pour lui." },
            { title: "Hier se retrouve", text: "Qui a déplacé quoi, et quand. On remet la fiche d’hier sans toucher aux autres." },
            { title: "Tout ressort en CSV", text: "Un fichier par casier, les liens compris. Partir prend une minute, et on ne vous retient pas." },
          ]}
        />

        <Wall />

        <ProofWall
          title="Ce qu’ils y ont mis"
          note="Personnes et lieux inventés pour cette page."
          voices={[
            { text: "J’ai cherché comment prévenir la régie du changement de date. Elle l’avait déjà vu.", who: "Solveig Andrieu", role: "programmatrice d’un petit festival" },
            { text: "Avant, le classeur s’appelait «\u00a0planning_v9_le_bon\u00a0». Je n’ai pas de nostalgie.", who: "Bastien Kervella", role: "régisseur" },
            { text: "Les élèves remplissent la grille, moi je regarde la galerie. Nous parlons des mêmes plantes, enfin.", who: "Mireille Tran", role: "professeure de sciences" },
            { text: "Un casier par bateau, une couleur par urgence.", who: "Ismaël Fortin", role: "chantier naval" },
            { text: "On a rangé la bibliothèque de rue en un après-midi. Il a fallu trois semaines pour ranger la vraie étagère.", who: "Paola Rinaldi", role: "bénévole" },
          ]}
        />

        <PlanLines
          title="Le prix d’une étagère"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Un casier", text: "Mille fiches, les quatre vues, trois personnes. Assez pour une saison de concerts.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "Le meuble", text: "Autant de casiers que voulu, les liens entre eux, un an d’historique. Par personne qui modifie.", prices: ["9\u00a0€", "90\u00a0€"] },
            { name: "La remise", text: "Droits par champ, journal des accès, sauvegarde chez vous chaque nuit. Par personne qui modifie.", prices: ["21\u00a0€", "210\u00a0€"] },
          ]}
          act="Prendre un casier"
          note="Hors taxes. Regarder ne coûte rien&nbsp;: seules les personnes qui modifient se comptent. À l’année, deux mois sont offerts."
        />

        <FaqStack
          tone="card"
          title="Avant d’emménager"
          items={[
            ["Et si deux personnes changent la même fiche\u00a0?", "Chacune voit l’autre dans la case. Si elles valident en même temps, la dernière gagne et l’autre valeur reste dans l’historique."],
            ["Mon tableur a douze mille lignes, il passe\u00a0?", "Oui. Casier devine le type de chaque colonne et vous montre les cases qui ne collent pas avant de ranger quoi que ce soit."],
            ["Peut-on inventer ses propres vues\u00a0?", "Une vue, c’est une forme, un tri et un filtre. On les règle à la souris, on leur donne un nom, elles rejoignent le meuble."],
            ["Ça marche sans réseau\u00a0?", "Lire et corriger, oui. Au retour, les changements partent dans l’ordre où vous les avez faits."],
          ]}
        />

        <EndCard
          title="Quel tiroir déborde, chez vous&nbsp;?"
          lead="Commencez par celui-là. Le premier casier est à vous, et il le reste."
          act={["Prendre un casier", "#demo"]}
          art={
            <div aria-hidden className="mx-auto mb-10 flex max-w-lg items-end justify-center gap-1.5">
              {SHOWS.map(({ name }, i) => <span key={name} style={{ ...painted(i), height: `${3.4 + ((i * 5) % 4) * 0.8}rem` }} className="grid flex-1 place-items-center rounded-[3px] p-1.5"><Sign of={i} className="w-full" /></span>)}
            </div>
          }
        />
      </main>
      <FootColumns name="Casier" mark={SIGNATURE} line="Un meuble pour ce que vous suivez." links={LINKS} note="Page de démonstration. Casier, le lavoir, ses groupes et ses tarifs sont imaginaires. Le meuble du haut est vrai&nbsp;: quatre vues d’une seule liste, et juillet 2027 commence bien un jeudi." />
    </div>
  );
}
