"use client";

import "@fontsource-variable/instrument-sans/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Ce qu'un site règle d'un coup : ses couleurs, ses polices, la forme de ses coins et de ses titres. */
interface Look {
  /** Le fond, et la surface posée dessus. */
  paper: string;
  card: string;
  /** Le texte, le texte second, les filets. */
  ink: string;
  soft: string;
  line: string;
  /** L'accent, et le texte posé dessus. */
  tint: string;
  onTint: string;
  /** Police des titres, puis du texte. */
  display: string;
  text: string;
  dark?: boolean;
  /** Coins des surfaces et des boutons, en pixels. */
  round?: number;
  press?: number;
  /** Titres : graisse, approche en em, interligne, taille la plus grande en rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Largeur du contenu et respiration des sections, en rem. */
  wide?: number;
  air?: number;
}

/** La luminance d'une couleur en #rrggbb, puis le contraste entre deux : la formule de la norme WCAG. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** La part de texte dans la surface d'une section de couleur. */
const SURFACE = 9;
/** `part` % de `a` dans `b`, comme le fait `color-mix(in srgb, …)`. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** Le réglage devient des variables CSS : les briques n'ont aucune couleur à elles. */
function dressed(look: Look): CSSProperties {
  // Dans une section d'encre, un accent trop proche de l'encre se perdrait : la couleur du fond le remplace.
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

/** Une section peut porter d'autres couleurs que la page : la surface, le texte devenu fond, ou l'accent. */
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
/** Les couleurs de la page gardent un second nom : une variable ne peut pas se définir par elle-même. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** Le contour du clavier, partout le même : la couleur du texte. Sans « outline-none » : il éteindrait aussi celui-ci. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // La barre de défilement s'en va, sa place reste prise : rien ne se décale.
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

/** Retient la page derrière une fenêtre : elle ne défile plus tant que l'une d'elles est ouverte. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** Une section. Son nom sert à la fiche, qui y mène, et aux contrôles, qui la cherchent. */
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
/** Le texte sous un titre : une largeur de lecture, la couleur seconde. */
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
/** Un lien qui a l'air d'un bouton. */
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
/** Un pictogramme au trait, de la taille du texte. Toujours décoratif : le mot est à côté. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** Un choix parmi quelques-uns, tous visibles. Des boutons radio : les flèches du clavier passent de l'un à l'autre. */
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

/** Un petit signe tiré d'un nom : deux noms différents n'ont pas le même, et le même nom garde le sien. */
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

/** Un mot, et l'endroit de la page où il mène. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** Le signe devant le nom. */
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

/** Ouvert, un menu tient la page : elle ne défile plus derrière lui, et Tab en fait le tour. Un lien suivi, Échap ou un appui à côté le referment. */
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
    // Une fenêtre élargie remplace le menu par ses liens : caché, il ne doit plus rien retenir.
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

/** Sur téléphone, les liens se rangent derrière un bouton que le navigateur sait ouvrir seul. Couché, l'écran est plus court que la liste : elle défile. */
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

/** Le nom au centre, comme sur une devanture : les liens se partagent les deux côtés. */
function NavSplit({ name, mark, links, act }: NavProps) {
  const half = Math.ceil(links.length / 2);
  const side = (part: readonly Way[]) => part.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>);
  return (
    <header data-part="nav" className="relative z-60">
      <nav aria-label="Principale" className="relative mx-auto grid h-20 max-w-[calc(var(--wide)+6rem)] grid-cols-[1fr_auto] items-center gap-6 px-5 sm:px-8 lg:px-12 md:grid-cols-[1fr_auto_1fr]">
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
const HUGE = "font-(family-name:--display) font-(--title-weight) tracking-(--title-track) text-balance";

/** Une phrase, un lien, beaucoup de blanc. */
function EndQuiet({ title, act, tone }: EndBlock & { act: Way }) {
  return (
    <Part name="end" id="debut" tone={tone} inner="max-w-3xl text-center">
      <Title>{title}</Title>
      <Go kind="bare" href={act[1]} className="mt-7 text-[1.125rem]!">{act[0]}</Go>
    </Part>
  );
}

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Le nom, aussi large que la page. `letter` : la largeur moyenne d'une lettre, en part de son corps ; une police large demande 0,7 ou plus. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** Tout est ouvert : rien à déplier, on lit en diagonale. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Une fiche technique : le nom à gauche, ce qu'il fait à droite. Rien à illustrer, tout à lire. */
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

interface Plan {
  name: string;
  price: string;
  /** Ce qui suit le prix : « par mois », « pour toujours ». */
  per: string;
  text: string;
  points: readonly string[];
  act: string;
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

/** Les offres côte à côte. Celle que l'on conseille est posée sur l'accent. */
function PlanCards({ title, lead, plans, best, tone, note }: PlanBlock & { plans: readonly Plan[]; best?: number }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className={join("mt-12 grid grid-cols-[minmax(0,1fr)] gap-5", plans.length > 2 ? "lg:grid-cols-3" : "md:grid-cols-2")}>
        {plans.map((plan, i) => (
          <li key={plan.name} style={i === best ? TONES.tint : undefined} className={join("flex flex-col rounded-(--round) border p-7", i === best ? "border-transparent" : "border-(--line) bg-(--card)")}>
            <h3 className="text-[1.125rem] font-semibold">{plan.name}</h3>
            <p className="mt-4 flex flex-wrap items-baseline gap-2"><span className="font-(family-name:--display) text-[2.75rem] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums min-[360px]:whitespace-nowrap">{plan.price}</span>{plan.per}</p>
            <p className="mt-4 leading-relaxed text-(--soft)">{plan.text}</p>
            <Points points={plan.points} className="mt-6 mb-8" />
            <Go href="#debut" kind={i === best ? "solid" : "line"} className="mt-auto">{plan.act}</Go>
          </li>
        ))}
      </ul>
      <Note>{note}</Note>
    </Part>
  );
}

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Vrai si le système demande moins de mouvement, ou si l'élément vit sous un
 * conteneur `data-motion="reduce"`. Se met à jour si l'un des deux change.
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
 * canvas-surface : cycle de vie d'un canvas décoratif, en 2D ou en WebGL2.
 *
 * - devicePixelRatio plafonné à 2 ;
 * - résolution baissée, jusqu'à la moitié, si la machine reste sous 24 images par seconde, et rendue si cela n'a rien changé ;
 * - aucune image calculée hors viewport ou onglet masqué ;
 * - rendu à la demande : la scène ne continue que si `draw` renvoie true ;
 * - une image isolée est dessinée deux fois : WebKit montre sinon la précédente ;
 * - cadre redimensionné : redessiné dans la même image, sans clignotement ;
 * - couleurs lues dans les tokens CSS, quel que soit leur format, et relues quand le thème change ;
 * - shader compilé à côté du fil principal, quand le navigateur sait le faire : la page ne se fige pas à l'ouverture ;
 * - contexte WebGL perdu (veille, pilote relancé) : la scène se reconstruit dès qu'il revient ;
 * - `destroy()` rend tout au navigateur, contexte WebGL compris.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Taille du tampon, en pixels physiques. */
  width: number;
  height: number;
  /** Ce que `bleed` ajoute en bas, compris dans `height`. */
  below: number;
  dpr: number;
  /** Secondes de rendu effectif : l'horloge s'arrête quand la scène est en pause. */
  time: number;
  delta: number;
  /** Couleurs demandées dans `colors`, dans le même ordre, composantes de 0 à 1. */
  colors: Rgba[];
}

interface Surface {
  /** Demande une image. Sans effet hors viewport : elle sera calculée au retour. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Densité maximale de la scène. 2 par défaut ; moins pour un shader lourd, dont les formes sont douces. */
  maxDpr?: number;
  /** Densité minimale : un shader n'a pas d'anticrénelage, il s'adoucit en dessinant plus fin que l'écran. 1 par défaut. */
  minDpr?: number;
  /** Images par seconde sous lesquelles la résolution baisse. 24 par défaut. */
  floor?: number;
  /** Variables CSS à lire, quatre au plus, par leur nom. */
  colors?: string[];
  /** Longueur CSS dessinée en plus sous l'hôte. Rien par défaut. */
  bleed?: string;
  /** Renvoie true pour demander l'image suivante. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Sous ce rythme, la machine peine. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Propriétés qui acceptent une couleur sans effet visible sur un canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Convertit "rgb(1 2 3)", "rgba(1, 2, 3, .5)" ou "color(srgb .1 .2 .3)" en composantes 0-1. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // Une couleur plus vive que l'écran ne sait montrer dépasse 0 ou 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** Ce qui change les couleurs sans transition : un thème posé sur la page alors que les transitions sont coupées, ou celui du système. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** Un seul guetteur pour toute la page, quel que soit le nombre de scènes. */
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
 * Le canvas est créé ici, et non par React : un contexte WebGL rendu au navigateur
 * ne peut pas être repris sur le même canvas (double montage de StrictMode).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Fait vivre un canvas déjà créé : taille, pauses et rythme. `mountCanvas2d` et `mountGlSurface` s'en servent, un moteur 3D aussi. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Le mélange d'une couleur avec elle-même la rend en sRGB, même écrite en oklch : le canvas ne sait lire que cela.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // Une transition minuscule transforme tout changement de thème en évènement.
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
  /** Durée au-delà de laquelle une image est lente, durée moyenne des dernières, et celle d'avant la première baisse. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Densité réelle du tampon : celle de l'écran, plafonnée, puis baissée si la machine ne suit pas. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** Une saccade isolée ne compte pas : il faut une lenteur qui dure, plus d'une seconde. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Rien gagné : l'écran va à son propre rythme, ou la lenteur vient d'ailleurs. Autant garder une image nette.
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
    // Après une pause, le delta est plafonné : la scène reprend, elle ne saute pas.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Vu dans WebKit : après un dessin seul, l'écran garde l'image d'avant jusqu'au dessin suivant.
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

  /** L'observateur répond une image trop tard pour la première : on regarde soi-même. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // Le canvas se mesure lui-même : il couvre aussi la marge intérieure de l'hôte, et ce que `bleed` ajoute.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changer la taille d'un canvas l'efface. On redessine tout de suite : attendre l'image suivante le ferait clignoter.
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
  // Quand la barre du navigateur prend sa place, l'hôte raccourcit et `bleed` s'allonge d'autant : le canvas garde sa taille, la scène non.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // En 2D, le navigateur rend le canvas tout seul, mais vide.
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

/** Monte une scène 2D dans `host`, qui doit être positionné. */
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

/** La part à voir pour partir. Plus haut que l'écran, un cadre n'y entre jamais assez : qu'il en couvre la moitié suffit. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** Une attente en millisecondes, puis ce qui se passe. */
type Beat = readonly [number, () => void];
/** Y toucher, même à côté du cadre, c'est prendre la main. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * Une démonstration se joue seule une fois, quand elle arrive à l'écran. Elle s'arrête au premier geste de la personne, dans son
 * cadre ou sur un réglage de la même section, attend hors de l'écran, et ne part pas en mouvement réduit : la scène de départ
 * doit donc se comprendre sans elle. Rend de quoi l'arrêter soi-même, pour un geste qu'elle ne peut pas voir.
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

/** Un dessin dans `host`, qui doit être positionné. `still` : mouvement réduit, une seule image, déjà formée. Renvoyer `false` arrête la boucle. */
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

/** Ce qui se lit sous chaque preuve : ces clients n'existent pas. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
