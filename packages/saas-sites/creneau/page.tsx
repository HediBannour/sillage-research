"use client";

import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndQuiet, FootGiant } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Act, Choice, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#f0f0ef",
  card: "#ffffff",
  ink: "#121211",
  soft: "#5a5a57",
  line: "#d0d0cd",
  tint: "#121211",
  onTint: "#ffffff",
  display: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  text: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
  round: 3,
  press: 3,
  weight: 600,
  track: -0.045,
  lead: 0.98,
  size: 3.75,
  wide: 84,
};

// --- L'heure, chez l'un et chez l'autre ---------------------------------------
interface Town {
  name: string;
  zone: string;
  lat: number;
  lon: number;
}
const TOWNS: readonly Town[] = [
  { name: "Paris", zone: "Europe/Paris", lat: 48.86, lon: 2.35 },
  { name: "Montréal", zone: "America/Toronto", lat: 45.5, lon: -73.57 },
  { name: "Dakar", zone: "Africa/Dakar", lat: 14.69, lon: -17.45 },
  { name: "Tunis", zone: "Africa/Tunis", lat: 36.81, lon: 10.18 },
  { name: "Beyrouth", zone: "Asia/Beirut", lat: 33.89, lon: 35.5 },
  { name: "Katmandou", zone: "Asia/Kathmandu", lat: 27.72, lon: 85.32 },
  { name: "Tokyo", zone: "Asia/Tokyo", lat: 35.68, lon: 139.69 },
  { name: "Nouméa", zone: "Pacific/Noumea", lat: -22.27, lon: 166.45 },
];
const [PARIS, MONTREAL] = [TOWNS[0], TOWNS[1]] as [Town, Town];
const dials = new Map<string, Intl.DateTimeFormat>();
/** Ce qu'indique une horloge accrochée là-bas à cet instant, lu dans les règles du navigateur. */
function clock(zone: string, instant: number) {
  const dial = dials.get(zone) ?? new Intl.DateTimeFormat("fr-FR", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  dials.set(zone, dial);
  const part = Object.fromEntries(dial.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0 } = part;
  return { hour, minute, day, wall: Date.UTC(year, month - 1, day, hour, minute) };
}
/** L'écart d'une ville avec l'heure universelle, en minutes, ce jour-là. */
const drift = (zone: string, instant: number) => Math.round((clock(zone, instant).wall - instant) / 60000);
/** L'instant où l'horloge de cette ville marquera cette heure. */
const instantOf = (zone: string, wall: number) => {
  const guess = wall - drift(zone, wall) * 60000;
  return wall - drift(zone, guess) * 60000;
};
/** Une heure se dit, une durée se compte. */
const spoken = (at: number, minute: number) => `${at}\u00a0h${minute ? `\u00a0${String(minute).padStart(2, "0")}` : ""}`;
const lasting = (hours: number, minutes: number) => `${hours}\u00a0h${minutes ? `\u00a0${String(minutes).padStart(2, "0")}` : ""}`;
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;
const MONDAY = Date.UTC(2027, 2, 15);
const HOURS = [9, 10, 11, 12, 14, 15, 16, 17] as const;
/** Les créneaux libres de la semaine d'exemple, jour par jour. Un zéro est une heure prise, donc murée. */
const WEEK = ["01101001", "10110111", "00100110", "11010101", "10100010"] as const;
const isOpen = (day: number, slot: number) => WEEK[day]?.[slot] === "1";

/** Où est le soleil : hauteur, et direction par rapport au milieu du ciel. Formules de l'almanach astronomique, au dixième de degré. */
function sunAt({ lat, lon }: Town, instant: number) {
  const rad = Math.PI / 180;
  const n = instant / 86400000 - 10957.5;
  const g = (357.528 + 0.9856003 * n) * rad;
  const far = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const tilt = 23.439 * rad;
  const up = Math.asin(Math.sin(tilt) * Math.sin(far));
  const turn = ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * rad - Math.atan2(Math.cos(tilt) * Math.sin(far), Math.cos(far));
  const height = Math.asin(Math.sin(lat * rad) * Math.sin(up) + Math.cos(lat * rad) * Math.cos(up) * Math.cos(turn));
  const way = Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(lat * rad) - Math.tan(up) * Math.cos(lat * rad));
  // On regarde vers l'équateur : au sud du monde, l'est est donc à droite.
  const side = lat < 0 ? -1 : 1;
  return { height: height / rad, x: Math.sin(way) * side, away: Math.cos(way) * side };
}

// --- Le rempart ----------------------------------------------------------------
const STARS = (() => {
  let seed = 9;
  const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 90 }, () => [dice(), dice(), dice()] as const);
})();
const DAY_LONG = 86400000;
const grey = (from: number, to: number, part: number) => `rgb(${[0, 0, -2].map((warm) => Math.round(from + (to - from) * part + warm)).join(" ")})`;

/** Un mur percé, le ciel d'une ville derrière, et l'ombre que son soleil dessine au sol. */
function Rampart({ town, instant, day, picked, onNight }: { town: Town; instant: number; day: number; picked: number; onNight: (night: boolean) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const now = useRef<{ goal: number; late: number; night: number; told?: boolean }>({ goal: instant, late: 0, night: -1 });
  useDrawing(host, (c, { width: w, height: h, time, delta, dpr: u, still }) => {
    const { current: a } = now;
    // Le soleil glisse vers la nouvelle heure par le plus court chemin, sans refaire le tour des jours.
    if (a.goal !== instant) {
      const jump = a.goal + a.late - instant;
      a.late = ((((jump + DAY_LONG / 2) % DAY_LONG) + DAY_LONG) % DAY_LONG) - DAY_LONG / 2;
      a.goal = instant;
    }
    a.late *= still ? 0 : Math.exp(-delta * 3);
    const sun = sunAt(town, instant + a.late);
    const goal = sun.height < -1 ? 1 : 0;
    a.night += a.night < 0 || still ? goal - a.night : (goal - a.night) * (1 - Math.exp(-delta * 7));
    const dark = a.night;
    // Le texte change d’encre quand le ciel passe le milieu, pas avant : il reste lisible en chemin.
    if (dark > 0.5 !== a.told) onNight((a.told = dark > 0.5));
    const low = 1 - Math.max(0, Math.min(1, sun.height / 14));
    const base = h - 158 * u;
    const [face, tooth] = [96 * u, 58 * u];
    const unit = w / HOURS.length;
    const sky = c.createLinearGradient(0, 0, 0, base);
    sky.addColorStop(0, grey(222 - low * 26, 14, dark));
    sky.addColorStop(1, grey(247, 52, dark));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff";
    for (const [x, y, size] of STARS) {
      // Derrière le texte, elles pâlissent : une étoile près d'une lettre passerait pour un point.
      const up = y * (base - face);
      const words = Math.max(0, Math.min(1, (up / u - 20) / 24, (380 - up / u) / 40));
      c.globalAlpha = dark * (0.35 + size * 0.65) * (1 - 0.82 * words);
      c.fillRect(x * w, up, (1 + size * 1.4) * u, (1 + size * 1.4) * u);
    }
    c.globalAlpha = 1 - dark;
    c.beginPath();
    c.arc(w * (0.5 + Math.asin(Math.max(-1, Math.min(1, sun.x))) * 0.33), base - face - (sun.height / 80) * (base - face) - 8 * u, 34 * u, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;

    /** Le contour crénelé, posé où l'on veut : debout, il est le mur ; couché, son ombre. Il continue hors du cadre. */
    const shape = (put: (x: number, z: number) => void) => {
      put(-9 * unit, 0);
      put(-9 * unit, face + tooth);
      for (let k = -9; k < 18; k++) {
        if (k >= 0 && k < 8 ? !isOpen(day, k) : k % 3 === 0) continue;
        const [left, right] = [(k + 0.21) * unit, (k + 0.79) * unit];
        put(left, face + tooth);
        put(left, face);
        put(right, face);
        put(right, face + tooth);
      }
      put(18 * unit, face + tooth);
      put(18 * unit, 0);
    };
    const reach = 1 / Math.tan((Math.max(4, sun.height) * Math.PI) / 180);
    const shade = (x: number, z: number) => c.lineTo(x - sun.x * reach * z, base + Math.max(0.12, sun.away) * reach * z * 0.42);
    const stand = (x: number, z: number) => c.lineTo(x, base - z);
    /** Le fanion du créneau choisi : une hampe, un triangle que le vent tient. Au bord du cadre, il se tourne vers l'intérieur. */
    const flag = (put: (x: number, z: number) => void) => {
      const foot = (picked + 0.5) * unit;
      const side = foot + 66 * u > w ? -u : u;
      const top = face + tooth + 74 * u;
      put(foot - 1.6 * side, face);
      put(foot - 1.6 * side, top);
      for (let i = 0; i <= 12; i++) put(foot + (i / 12) * 62 * side, top - i * 1.35 * u + Math.sin(i * 0.62 - (still ? 0 : time * 3.4)) * i * 0.42 * u);
      for (let i = 12; i >= 0; i--) put(foot + (i / 12) * 62 * side, top - 34 * u + i * 1.45 * u + Math.sin(i * 0.62 - (still ? 0 : time * 3.4)) * i * 0.42 * u);
      put(foot + 1.6 * side, top - 34 * u);
      put(foot + 1.6 * side, face);
    };
    c.fillStyle = grey(252, 26, dark);
    c.fillRect(0, base, w, h - base);
    c.save();
    c.beginPath();
    c.rect(0, base, w, h - base);
    c.clip();
    c.fillStyle = `rgb(24 24 22 / ${0.93 * (1 - dark)})`;
    c.beginPath();
    shape(shade);
    c.fill();
    c.beginPath();
    flag(shade);
    c.fill();
    c.restore();
    // La nuit, quelqu'un tient une lampe derrière le créneau.
    const [left, right] = [(picked + 0.21) * unit, (picked + 0.79) * unit];
    if (dark > 0.01) {
      const spill = c.createLinearGradient(0, base, 0, h);
      spill.addColorStop(0, `rgb(255 255 255 / ${0.5 * dark})`);
      spill.addColorStop(1, `rgb(255 255 255 / ${0.06 * dark})`);
      c.fillStyle = spill;
      c.beginPath();
      c.moveTo(left - unit * 0.1, base + 26 * u);
      c.lineTo(right + unit * 0.1, base + 26 * u);
      c.lineTo(right + unit * 0.95, h);
      c.lineTo(left - unit * 0.95, h);
      c.fill();
      const [x, y] = [(left + right) / 2, base - face - tooth * 0.5];
      const halo = c.createRadialGradient(x, y, 0, x, y, unit * 1.9);
      halo.addColorStop(0, `rgb(255 255 255 / ${0.95 * dark})`);
      halo.addColorStop(0.2, `rgb(255 255 255 / ${0.5 * dark})`);
      halo.addColorStop(0.55, `rgb(255 255 255 / ${0.12 * dark})`);
      halo.addColorStop(1, "rgb(255 255 255 / 0)");
      c.fillStyle = halo;
      c.fillRect(0, 0, w, base);
    }
    c.fillStyle = grey(38, 32, dark);
    c.beginPath();
    shape(stand);
    c.fill();
    // Les pierres : des assises décalées. Une heure prise est bouchée en briques.
    c.lineWidth = u;
    c.strokeStyle = "rgb(255 255 255 / 0.09)";
    c.beginPath();
    for (let row = 0; row < 4; row++) {
      const y = base - row * 24 * u;
      c.moveTo(0, y);
      c.lineTo(w, y);
      for (let x = (row % 2) * 30 * u; x < w; x += 60 * u) {
        c.moveTo(x, y);
        c.lineTo(x, y - 24 * u);
      }
    }
    c.stroke();
    HOURS.forEach((_, k) => {
      const [x, y, wide] = [(k + 0.21) * unit, base - face - tooth, unit * 0.58];
      if (!isOpen(day, k)) {
        c.fillStyle = grey(104, 62, dark);
        c.fillRect(x, y, wide, tooth);
        c.strokeStyle = grey(38, 32, dark);
        c.lineWidth = 1.5 * u;
        c.beginPath();
        for (let row = 0; row <= 5; row++) {
          c.moveTo(x, y + (row / 5) * tooth);
          c.lineTo(x + wide, y + (row / 5) * tooth);
          for (let j = 1; row < 5 && j < 4; j++) {
            const at = x + ((j - (row % 2) / 2) / 3) * wide;
            c.moveTo(at, y + (row / 5) * tooth);
            c.lineTo(at, y + ((row + 1) / 5) * tooth);
          }
        }
        c.stroke();
        return;
      }
      // Le tableau du créneau, du côté que le soleil éclaire.
      c.fillStyle = grey(236, 70, dark);
      c.fillRect(sun.x < 0 ? x + wide - 7 * u : x, y, 7 * u, tooth);
      c.fillRect(x, base - face - 6 * u, wide, 6 * u);
    });
    c.fillStyle = grey(255, 74, dark);
    c.beginPath();
    for (let k = -1; k < 8; k++) {
      const [from, to] = [isOpen(day, k) ? (k + 0.79) * unit : (k + 0.21) * unit, isOpen(day, k + 1) ? (k + 1.21) * unit : (k + 1.79) * unit];
      c.rect(from, base - face - tooth - 6 * u, to - from, 6 * u);
    }
    c.fill();
    c.fillStyle = grey(18, 255, dark);
    c.beginPath();
    flag(stand);
    c.fill();
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

/** Une moitié de l'écran : un ciel, un mur, et les heures de cette ville gravées dessous. */
function Side({ town, label, instants, day, picked, onPick, children }: { town: Town; label: string; instants: readonly number[]; day: number; picked: number; onPick: (slot: number) => void; children: ReactNode }) {
  const [night, setNight] = useState(() => sunAt(town, instants[picked] ?? 0).height < -1);
  return (
    <div style={{ "--ink": night ? "#ffffff" : "#121211", "--soft": night ? "#cfcfcc" : "#4a4a47", "--line": night ? "#7d7d79" : "#a3a39f", "--tint": night ? "#ffffff" : "#121211", "--on-tint": night ? "#121211" : "#ffffff", color: "var(--ink)", backgroundColor: night ? "#1e1e1c" : "#ebebe9" } as CSSProperties} className="relative flex min-h-[46rem] flex-col justify-between overflow-hidden transition-colors duration-150 motion-reduce:transition-none lg:min-h-[51rem]">
      <Rampart town={town} instant={instants[picked] ?? 0} day={day} picked={picked} onNight={setNight} />
      <div className="relative px-5 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-12">{children}</div>
      <div role="group" aria-label={label} className="relative mb-[158px] flex h-[154px]">
        {instants.map((instant, slot) => {
          const { hour, minute } = clock(town.zone, instant);
          const open = isOpen(day, slot);
          return (
            <button key={slot} type="button" disabled={!open} aria-pressed={slot === picked} aria-label={`${spoken(hour, minute)}, ${open ? "libre" : "pris"}`} onClick={() => onPick(slot)} className={join("flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-end pb-5 text-[1rem] leading-none font-semibold text-[#ffffff] tabular-nums focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#ffffff] disabled:cursor-not-allowed disabled:font-normal disabled:text-[#a5a5a1] disabled:line-through sm:text-[1.125rem]")}>
              <span className={join("rounded-[2px] px-1 py-1.5 whitespace-nowrap max-[23rem]:px-0 max-[23rem]:text-[0.875rem] sm:px-1.5", slot === picked && "bg-[#ffffff] text-[#121211]")}>{`${hour}\u00a0h`}</span>
              {minute > 0 && <span className="-mb-3 pt-0.5 text-[0.875rem]">{minute}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Le nom d'une ville dans la phrase, que l'on change comme un mot. La vraie liste est posée dessus, transparente : ainsi le mot garde sa largeur. */
function TownPick({ label, value, onChange }: { label: string; value: Town; onChange: (town: Town) => void }) {
  return (
    <span className="relative inline-block border-b-[0.05em] border-current has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-5 has-[:focus-visible]:outline-current">
      <span aria-hidden>{value.name}</span>
      <svg viewBox="0 0 24 24" aria-hidden className="ms-[0.16em] inline size-[0.46em] fill-none stroke-current stroke-[3.4]"><path d="M4 8l8 8 8-8" /></svg>
      <select aria-label={label} value={value.name} onChange={(event) => onChange(TOWNS.find(({ name }) => name === event.currentTarget.value) ?? PARIS)} className="absolute inset-x-0 -inset-y-[5px] w-full cursor-pointer appearance-none text-[1rem] opacity-0">
        {TOWNS.map(({ name }) => <option key={name} className="bg-[#ffffff] text-[#121211]">{name}</option>)}
      </select>
    </span>
  );
}

function Booking({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState(5);
  const [here, setHere] = useState<Town>(PARIS);
  const [there, setThere] = useState<Town>(TOWNS[6] ?? PARIS);
  const [kept, setKept] = useState(false);
  const instants = useMemo(() => HOURS.map((hour) => instantOf(here.zone, MONDAY + day * DAY_LONG + hour * 3600000)), [here, day]);
  const instant = instants[slot] ?? 0;
  const [mine, theirs] = [clock(here.zone, instant), clock(there.zone, instant)];
  const gap = Math.round((Date.UTC(2027, 2, theirs.day) - Date.UTC(2027, 2, mine.day)) / DAY_LONG);
  const kind = (hour: number) => hour >= 8 && hour < 20;
  /** Le premier créneau de la semaine où personne ne se lève ni ne veille. */
  const better = useMemo(() => {
    for (let d = 0; d < 5; d++) for (let k = 0; k < 8; k++) if (isOpen((day + d) % 5, k) && kind(clock(there.zone, instantOf(here.zone, MONDAY + ((day + d) % 5) * DAY_LONG + (HOURS[k] ?? 9) * 3600000)).hour)) return [(day + d) % 5, k] as const;
    return undefined;
  }, [here, there, day]);
  const go = (nextDay: number, next: number) => {
    setDay(nextDay);
    setSlot(isOpen(nextDay, next) ? next : HOURS.findIndex((_, k) => isOpen(nextDay, k)));
    setKept(false);
  };
  useTour(host, [[2600, () => go(1, 6)], [2800, () => better && go(better[0], better[1])]], 0.3);
  const save = () => {
    const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, "");
    const file = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Creneau//Exemple//FR", "BEGIN:VEVENT", `UID:${instant}@creneau.example`, `DTSTAMP:${stamp(instant)}`, `DTSTART:${stamp(instant)}`, `DTEND:${stamp(instant + 1800000)}`, "SUMMARY:Un rendez-vous pris au rempart", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([file], { type: "text/calendar" })), download: "creneau.ics" });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const date = (dayOfWeek: number) => `${DAYS[((dayOfWeek % 7) + 7) % 7]} ${15 + dayOfWeek} mars`;
  return (
    <div ref={host} data-part="demo" id="demo" className="grid lg:grid-cols-2">
      <Side town={here} label="Vos créneaux" instants={instants} day={day} picked={slot} onPick={(next) => go(day, next)}>
        <div className="lg:ms-auto lg:max-w-[38rem]">
          {children}
          <Choice label="Le jour" className="mt-7" item="tabular-nums [&:not(:has(:checked))]:bg-[rgb(255_255_255/0.6)]" options={DAYS.slice(0, 5).map((name, i) => [String(i), `${name.slice(0, 3)}. ${15 + i}`] as const)} value={String(day)} onChange={(next) => go(Number(next), slot)} />
        </div>
      </Side>
      <Side town={there} label="Les mêmes, chez votre invité" instants={instants} day={day} picked={slot} onPick={(next) => go(day, next)}>
        <div className="lg:max-w-[38rem]">
          <p className="text-[clamp(1.75rem,3.5vw,3.25rem)] leading-[1.2] font-semibold tracking-[-0.045em]">
            <span className="block">À <TownPick label="Votre ville" value={here} onChange={(town) => { setHere(town); setKept(false); }} />, <span className="tabular-nums">{spoken(mine.hour, mine.minute)}</span>.</span>
            <span className="mt-2.5 block">À <TownPick label="La ville de votre invité" value={there} onChange={(town) => { setThere(town); setKept(false); }} />, <span aria-live="polite" className="tabular-nums">{spoken(theirs.hour, theirs.minute)}{gap ? (gap > 0 ? ", le lendemain" : ", la veille") : ""}</span>.</span>
          </p>
          <p aria-live="polite" className="mt-5 min-h-[3.2em] max-w-[34em] text-[1.0625rem] leading-relaxed text-(--soft)">
            {kept ? `C’est noté pour ${date(day)}. Chacun lira sa propre heure, et rien n’est parti d’ici.` : kind(theirs.hour) ? `Tout le monde est debout. Ce sera ${date(day + gap)} pour votre invité.` : !better ? "Cette semaine, aucun trou ne convient des deux côtés." : theirs.hour < 8 && theirs.hour > 4 ? "Il est bien tôt là-bas. On peut trouver mieux." : theirs.hour >= 20 && theirs.hour < 22 ? "La journée est finie là-bas. On peut trouver mieux." : "Là-bas, on dort, ou on devrait. On peut trouver mieux."}
          </p>
          <p className="mt-5 flex flex-wrap gap-3">
            {kept ? <Act onClick={save}>Télécharger l’invitation</Act> : <Act onClick={() => setKept(true)}>Prendre ce créneau</Act>}
            {!kind(theirs.hour) && better && <Act kind="line" onClick={() => go(better[0], better[1])}>Trouver mieux</Act>}
          </p>
        </div>
      </Side>
    </div>
  );
}

// --- L'année vue comme un mur ---------------------------------------------------
const short = (day: number) => new Date(Date.UTC(2027, 0, 1 + day)).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" }).replace(/^1 /, "1er ");
/** Trois cent soixante-cinq jours : la hauteur du mur est l'écart entre deux villes, demandé jour par jour. */
function Year() {
  const [town, setTown] = useState<Town>(MONTREAL);
  const spans = useMemo(() => {
    const list: { from: number; to: number; gap: number }[] = [];
    for (let day = 0; day < 365; day++) {
      const noon = Date.UTC(2027, 0, 1 + day, 12);
      const gap = (drift(town.zone, noon) - drift(PARIS.zone, noon)) / 60;
      const last = list.at(-1);
      if (last?.gap === gap) last.to = day;
      else list.push({ from: day, to: day, gap });
    }
    return list;
  }, [town]);
  const top = Math.max(1, ...spans.map(({ gap }) => Math.abs(gap)));
  const tall = (gap: number) => 34 + (Math.abs(gap) / top) * 176;
  const words = (gap: number) => (gap ? lasting(Math.floor(Math.abs(gap)), Math.round((Math.abs(gap) % 1) * 60)) : "la même heure");
  return (
    <Part name="extra" tone="tint">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
        <Title>Le décalage aussi a ses créneaux</Title>
        <Lead>Tous les pays ne changent pas d’heure le même jour, et certains n’en changent jamais. Voici l’écart avec Paris pendant toute l’année 2027, demandé jour par jour à votre navigateur.</Lead>
      </div>
      <Choice label="La ville" className="mt-9" options={TOWNS.filter((one) => one !== PARIS).map(({ name }) => [name, name] as const)} value={town.name} onChange={(next) => setTown(TOWNS.find(({ name }) => name === next) ?? MONTREAL)} />
      <svg viewBox="0 0 1000 232" preserveAspectRatio="none" role="img" aria-label={`Écart entre Paris et ${town.name} en 2027`} className="mt-10 block h-[clamp(9rem,19vw,16rem)] w-full overflow-visible">
        {spans.map(({ from, to, gap }) => <rect key={`${town.name}${from}`} x={(from / 365) * 1000} width={((to - from + 1) / 365) * 1000 + 0.4} y={232 - tall(gap)} height={tall(gap)} fill="#ffffff" />)}
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${(Math.round((Date.UTC(2027, i + 1, 1) - Date.UTC(2027, 0, 1)) / DAY_LONG) / 365) * 1000} 232v-12`} stroke="#121211" vectorEffect="non-scaling-stroke" strokeWidth="2" />)}
      </svg>
      <p aria-hidden className="mt-2 flex justify-between text-[0.9375rem] text-(--soft)"><span>janvier</span><span>juillet</span><span>décembre</span></p>
      <ul aria-live="polite" className="mt-8 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
        {spans.map(({ from, to, gap }) => <li key={from} className="flex items-baseline justify-between gap-4 border-t border-(--line) py-3"><span>{spans.length === 1 ? "toute l’année" : `du ${short(from)} au ${short(to)}`}</span><b className="font-semibold whitespace-nowrap tabular-nums">{words(gap)}</b></li>)}
      </ul>
    </Part>
  );
}

export function CreneauPage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-current"><path d="M2 5h5v5h3V5h4v5h3V5h5v16H2z" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&>header_a]:whitespace-nowrap">
      <NavSplit name="Créneau" mark={mark} links={[["Le mur", "#demo"], ["Vos règles", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir le mien", "#debut"]} />
      <main>
        <section data-part="hero">
          <Booking>
            <h1 className="text-[clamp(2.75rem,4.4vw,4.125rem)] leading-[0.96] font-semibold tracking-[-0.055em]">Votre semaine est un mur. Voici les créneaux</h1>
            <p className="mt-5 max-w-[32em] text-[1.125rem] leading-relaxed text-(--soft)">Vos invités choisissent parmi les trous, à leur heure et à leur soleil. Le reste de votre agenda ne se voit pas.</p>
          </Booking>
        </section>
        <Year />
        <Spec
          title="Un mur, mais à vos mesures"
          lead="Vous dites une fois comment vous travaillez. Le mur se bâtit tout seul, chaque matin."
          items={[
            { title: "Des trous choisis", text: "Jamais avant 9\u00a0h, jamais trois de suite, un quart d’heure pour marcher entre deux. Le reste est muré." },
            { title: "Plusieurs agendas", text: "Le bureau, la maison, l’association\u00a0: Créneau les lit tous et n’en montre que les vides. Personne ne voit ce qui les bouche." },
            { title: "À plusieurs", text: "Cinq agendas qui ne s’accordent pas, et un seul trou commun. Il le cherche, et vous dit franchement s’il n’existe pas." },
            { title: "Déplacer sans s’excuser", text: "Un lien dans l’invitation. L’autre choisit un nouveau trou, l’ancien se referme, chacun est prévenu à son heure." },
            { title: "Sur votre site", text: "Une ligne à coller, et le mur prend vos couleurs. Le nôtre est gris parce que nous aimons le gris." },
          ]}
        />
        <ProofLedger
          tone="card"
          title="Ils ont percé leur mur"
          heads={["Qui", "Pour quoi", "Par semaine"]}
          rows={[
            ["Ostéopathie des Averses", "Les consultations, avec dix minutes d’aération entre deux", "46 rendez-vous"],
            ["Cours de piano Sylla", "Des élèves à Dakar et à Montréal, jamais avant leur petit déjeuner", "19 cours"],
            ["Agence Tessier", "Les premiers appels, le mardi et le jeudi seulement", "12 appels"],
            ["Mairie de Valombre", "Les permis de construire, sans la file du lundi", "31 dossiers"],
          ]}
          note="Exemples inventés pour cette page, chiffres compris."
        />
        <PlanCards
          title="Par personne, pas par trou"
          plans={[
            { name: "Un mur", price: "0\u00a0€", per: "pour toujours", text: "Vous seul, et tous vos invités.", points: ["Autant de créneaux que vous voulez", "Trois agendas à lire", "Les deux heures, toujours"], act: "Ouvrir le mien" },
            { name: "Une enceinte", price: "8\u00a0€", per: "par mois et par personne", text: "Une équipe qui reçoit ensemble.", points: ["Le trou commun à plusieurs", "La répartition à tour de rôle", "Le paiement à la réservation", "Vos couleurs, votre adresse"], act: "Bâtir une enceinte" },
          ]}
          note="Tarifs d’exemple, hors taxes. Le mur seul reste gratuit&nbsp;: il ne nous coûte presque rien, et il se partage."
        />
        <FaqOpen
          tone="card"
          title="Avant de percer"
          items={[
            ["Et si je change de pays\u00a0?", "Le mur vous suit. Vos heures restent «\u00a09\u00a0h chez moi\u00a0», et les rendez-vous déjà pris gardent leur instant."],
            ["Un rendez-vous hebdomadaire se décale-t-il\u00a0?", "Oui, chez l’un des deux, quand vos pays ne changent pas d’heure le même jour. Créneau prévient les deux la semaine d’avant, et propose de choisir qui bouge."],
            ["Voyez-vous le contenu de mon agenda\u00a0?", "Seulement «\u00a0occupé\u00a0» et «\u00a0libre\u00a0». Les titres ne quittent pas votre agenda, nous ne les demandons même pas."],
            ["Et ceux qui ne viennent pas\u00a0?", "Un rappel la veille, à leur heure. S’ils manquent deux fois, leur trou se bouche, et vous choisissez si vous le rouvrez."],
          ]}
        />
        <EndQuiet title="Il en reste sûrement un mardi" act={["Ouvrir le mien", "#haut"]} />
      </main>
      <FootGiant tone="tint" name="Créneau" letter={0.6} links={[["Le mur", "#demo"], ["Vos règles", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Créneau, ses clients et cet agenda sont imaginaires. Les heures, elles, sont converties par votre navigateur avec les règles officielles de chaque pays, et le soleil est à sa place&nbsp;: hauteur et direction sont calculées pour la ville, le jour et l’heure." />
    </div>
  );
}
