"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { EndCard, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { RING, dressed, join, type Look } from "../kit/look";
import { NavIndex, type Way } from "../kit/nav";
import { Act, Choice, Dial, Go, Lead, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useTour } from "../kit/play";
import { ProofBand } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#f5f5f4",
  ink: "#131313",
  soft: "#595959",
  line: "#dedede",
  tint: "#d11a1a",
  onTint: "#ffffff",
  display: "'Archivo Variable', Helvetica, Arial, sans-serif",
  text: "'Archivo Variable', Helvetica, Arial, sans-serif",
  round: 4,
  press: 4,
  weight: 760,
  track: -0.04,
  lead: 0.98,
  size: 3.75,
};
const LINKS: readonly Way[] = [["La semaine", "#demo"], ["L’an 2100", "#bissextile"], ["Le mouvement", "#fonctions"], ["Le prix", "#tarifs"]];

// --- Le calendrier ---------------------------------------------------------
const DAY = 86400000;
const WEEK = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Une date est un nombre de jours depuis 1970 : aucun fuseau ne la déplace. */
const parts = (day: number) => {
  const date = new Date(day * DAY);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate(), w: (date.getUTCDay() + 6) % 7 };
};
const leap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
const later = (day: number, months: number) => {
  const { y, m, d } = parts(day);
  const last = new Date(Date.UTC(y, m + months + 1, 0)).getUTCDate();
  return Date.UTC(y, m + months, Math.min(d, last)) / DAY;
};
/** L'âge de la lune, en jours, sur la lunaison moyenne : juste à un jour près, et la page le dit. */
const LUNATION = 29.530588853;
const moonAge = (day: number) => (((day + 0.5 - Date.UTC(2000, 0, 6, 18, 14) / DAY) % LUNATION) + LUNATION) % LUNATION;
const PHASES = ["Nouvelle lune", "Premier croissant", "Premier quartier", "Lune gibbeuse", "Pleine lune", "Lune gibbeuse", "Dernier quartier", "Dernier croissant"];

const each = (ms: number) => (tell: () => void) => {
  const timer = window.setInterval(tell, ms);
  return () => window.clearInterval(timer);
};
const [secondly, slowly] = [each(1000), each(60000)];
const secondsNow = () => {
  const now = new Date();
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
};
const today = () => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
};
/** Ce que montre la page avant d'avoir l'heure : un 29 février, à l'heure des vitrines d'horloger. */
const [SHOWN_DAY, SHOWN_TIME] = [Date.UTC(2028, 1, 29) / DAY, 10 * 3600 + 8 * 60 + 36];

// --- La montre -------------------------------------------------------------
const spot = (cx: number, cy: number, r: number, turn: number) => [cx + Math.sin(turn * 6.28319) * r, cy - Math.cos(turn * 6.28319) * r] as const;
function Counter({ x, y, labels, turn, shown, children }: { x: number; y: number; labels: readonly string[]; turn: number; shown: number; children?: ReactNode }) {
  return (
    <g>
      <circle cx={x} cy={y} r="72" fill="url(#quantieme-creux)" stroke="#c9c9c6" />
      {[18, 26, 34, 42].map((r) => <circle key={r} cx={x} cy={y} r={r} className="fill-none stroke-[#e3e3e0]" />)}
      {labels.map((label, i) => {
        const [tx, ty] = spot(x, y, 58, i / labels.length);
        return label ? <text key={i} x={tx} y={ty + 4} textAnchor="middle" className={join("text-[11.5px]", i === shown ? "fill-[#d11a1a] font-[800]" : "fill-[#3d3d3d] font-[560]")}>{label}</text> : <circle key={i} cx={tx} cy={ty} r="1.4" className="fill-[#8a8a86]" />;
      })}
      {children}
      <path d={`M${x} ${y + 12}V${y - 44}`} style={{ rotate: `${turn * 360}deg`, transformOrigin: `${x}px ${y}px` }} className="stroke-[#131313] stroke-[3] transition-[rotate] duration-[1400ms] ease-[cubic-bezier(0.2,0.9,0.2,1)] [stroke-linecap:round] motion-reduce:transition-none" />
      <circle cx={x} cy={y} r="4.5" className="fill-[#131313]" />
    </g>
  );
}
function Hands() {
  const now = useSyncExternalStore(secondly, secondsNow, () => SHOWN_TIME);
  const hand = (turn: number) => ({ rotate: `${turn * 360}deg`, transformOrigin: "300px 300px" });
  return (
    <g className="[filter:drop-shadow(0_5px_4px_rgb(0_0_0/0.28))]">
      <path d="M294 330l1-172 5-10 5 10 1 172z" style={hand(now / 43200)} className="fill-[#131313]" />
      <path d="M296 340l1.5-262 2.5-10 2.5 10 1.5 262z" style={hand((now % 3600) / 3600)} className="fill-[#131313]" />
      <g style={hand(now / 60)} className="fill-[#d11a1a]"><path d="M298.8 372V62h2.4v310z" /><circle cx="300" cy="352" r="9" /><circle cx="300" cy="300" r="8" /></g>
      <circle cx="300" cy="300" r="3" className="fill-[#fff]" />
    </g>
  );
}
function Watch({ day }: { day: number }) {
  const { y, m, d, w } = parts(day);
  const age = moonAge(day);
  const lit = age / LUNATION;
  // Le bord éclairé : un demi-cercle fixe, et une ellipse qui le rejoint ou s'en écarte.
  const bulge = 34 * Math.cos(lit * 6.28319);
  const side = lit < 0.5 ? 1 : 0;
  return (
    <svg viewBox="0 0 600 600" aria-hidden className="relative size-full">
      <defs>
        <radialGradient id="quantieme-creux" cx="0.5" cy="0.38" r="0.68"><stop offset="0.72" stopColor="#fafaf9" /><stop offset="1" stopColor="#dcdcd8" /></radialGradient>
        <radialGradient id="quantieme-fond" cx="0.42" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#ecebe8" /></radialGradient>
      </defs>
      <circle cx="300" cy="300" r="268" fill="url(#quantieme-fond)" stroke="#a9a9a5" strokeWidth="1.5" />
      {Array.from({ length: 60 }, (_, i) => {
        const [[ax, ay], [bx, by]] = [spot(300, 300, 262, i / 60), spot(300, 300, i % 5 ? 252 : i % 15 ? 214 : 226, i / 60)];
        return <path key={i} d={`M${ax} ${ay}L${bx} ${by}`} className="stroke-[#131313]" strokeWidth={i % 5 ? 1.5 : 9} />;
      })}
      <text x="300" y="102" textAnchor="middle" className="fill-[#131313] text-[15px] font-[700]">Quantième</text>
      {/* L'aiguille des dates fait un tour par mois, celle des mois un tour par an : le compte ne revient jamais en arrière. */}
      <Counter x={300} y={184} labels={MONTHS.map((name) => name[0]?.toUpperCase() ?? "")} turn={y + m / 12} shown={m}>
        {["B", "1", "2", "3"].map((label, i) => {
          const [tx, ty] = spot(300, 184, 28, i / 4);
          const on = i === 0 ? leap(y) : i === y % 4;
          return <text key={label} x={tx} y={ty + 3.5} textAnchor="middle" className={join("text-[10px]", on ? "fill-[#d11a1a] font-[800]" : "fill-[#8a8a86] font-[500]")}>{label}</text>;
        })}
      </Counter>
      <Counter x={184} y={300} labels={WEEK.map((name) => name[0]?.toUpperCase() ?? "")} turn={(day + 3) / 7} shown={w} />
      <Counter x={416} y={300} labels={Array.from({ length: 31 }, (_, i) => (i % 5 === 0 || i === 30 ? String(i + 1) : ""))} turn={y * 12 + m + (d - 1) / 31} shown={d - 1} />
      <g>
        <circle cx="300" cy="416" r="72" fill="url(#quantieme-creux)" stroke="#c9c9c6" />
        <circle cx="300" cy="416" r="52" className="fill-[#1b2140]" />
        {[[268, 392], [332, 396], [322, 446], [276, 444], [300, 374]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="1.3" className="fill-[#ffffff]" />)}
        <circle cx="300" cy="416" r="34" className="fill-[#343b62]" />
        <path d={`M300 382A34 34 0 0 ${side} 300 450A${Math.abs(bulge)} 34 0 0 ${(bulge > 0) === (side === 1) ? 0 : 1} 300 382z`} className="fill-[#f6f1df]" />
      </g>
      <Hands />
    </svg>
  );
}

// --- La semaine ------------------------------------------------------------
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];
/** Ce qui occupe déjà la semaine d'exemple : jour, début, fin, nom. */
const TAKEN: readonly (readonly [number, number, number, string])[] = [[0, 9, 11, "Point du lundi"], [0, 14, 16, "Atelier"], [1, 13, 14, "Dentiste"], [1, 16, 18, "Budget"], [2, 9, 12, "Chantier"], [3, 12, 14, "Repas avec Ines"], [4, 9, 10, "Bilan"], [4, 15, 18, "Train de Brest"]];
const ZONES = [["Europe/Paris", "Paris"], ["America/Toronto", "Montréal"], ["Africa/Dakar", "Dakar"], ["Asia/Tokyo", "Tokyo"]] as const;
type Zone = (typeof ZONES)[number][0];
/** L'instant où il est `hour` à Paris ce jour-là, heure d'été comprise. */
function atParis(day: number, hour: number) {
  const guess = day * DAY + hour * 3600000;
  const there = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(guess).slice(0, 2));
  return guess - ((there - hour + 24) % 24) * 3600000;
}
function seenFrom(zone: Zone, instant: number) {
  const bits = new Intl.DateTimeFormat("fr-FR", { timeZone: zone, weekday: "long", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(instant);
  const pick = (type: string) => bits.find((bit) => bit.type === type)?.value ?? "";
  return { day: `${pick("weekday")} ${pick("day") === "1" ? "1er" : pick("day")}`, hour: Number(pick("hour")) };
}
const STEPS: Record<string, readonly [number, number] | undefined> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const say = (hour: number) => (hour === 12 ? "midi" : hour === 0 ? "minuit" : `${hour}\u00a0h`);

function Planner({ day, now }: { day: number; now: number }) {
  const host = useRef<HTMLDivElement>(null);
  const brush = useRef<boolean | null>(null);
  // Certains navigateurs ne disent pas, au clic, si c’était une souris : on le retient à l’appui.
  const mouse = useRef(false);
  const [free, setFree] = useState<readonly string[]>([]);
  const [spotAt, setSpotAt] = useState<readonly [number, number]>([1, 10]);
  const [zone, setZone] = useState<Zone>("Europe/Paris");
  const [copied, setCopied] = useState("");
  // Personne n'est libre hier : dès mercredi, la semaine en cours laisse la place à la suivante. Un samedi, elle est finie.
  const { w } = parts(day);
  const monday = day - w + (w > 4 || (day === now && w > 1) ? 7 : 0);
  const event = (d: number, h: number) => TAKEN.find(([on, from, to]) => on === d && h >= from && h < to);
  const paint = (d: number, h: number, on: boolean) => {
    if (event(d, h)) return;
    const key = `${d}-${h}`;
    setFree((old) => (on ? [...old.filter((one) => one !== key), key] : old.filter((one) => one !== key)));
  };

  // Les heures voisines se fondent en une seule plage, puis chaque plage se dit à l'heure de l'autre.
  const spans = [0, 1, 2, 3, 4].flatMap((d) => {
    const list: [number, number, number][] = [];
    for (const h of HOURS) {
      if (!free.includes(`${d}-${h}`)) continue;
      const last = list.at(-1);
      if (last && last[2] === h) last[2] = h + 1;
      else list.push([d, h, h + 1]);
    }
    return list;
  });
  const told = spans.map(([d, from, to]) => {
    const [a, b] = [seenFrom(zone, atParis(monday + d, from)), seenFrom(zone, atParis(monday + d, to))];
    return { day: a.day, hours: `de ${say(a.hour)} à ${say(b.hour)}`, early: [a.hour, (b.hour + 23) % 24].some((h) => h < 7 || h >= 22) };
  });
  const place = ZONES.find(([key]) => key === zone)?.[1] ?? "";
  // Deux plages le même jour : le jour ne se dit qu'une fois.
  const list = told.reduce<string[]>((sum, { day: on, hours }, i) => (told[i - 1]?.day === on ? [...sum.slice(0, -1), `${sum.at(-1)} et ${hours}`] : [...sum, `${on} ${hours}`]), []);
  const sentence = list.length === 0 ? "" : `Je suis libre ${list.length > 1 ? `${list.slice(0, -1).join(", ")} ou ${list.at(-1)}` : list[0]}${zone === "Europe/Paris" ? "" : `, heure de ${place}`}. Dites-moi ce qui vous va.`;
  const odd = told.filter(({ early }) => early).length;

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    // Les heures prises n'ont pas de bouton : on passe par-dessus. Hors de la grille, rien ne bouge.
    let [d, h] = spotAt;
    do [d, h] = [d + step[0], h + step[1]];
    while (event(d, h));
    host.current?.querySelector<HTMLElement>(`[data-cell="${d}-${h}"]`)?.focus();
  };
  const slide = (e: PointerEvent) => {
    if (brush.current === null || !e.buttons) return;
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]")?.dataset.cell?.split("-").map(Number);
    if (cell) paint(cell[0] ?? 0, cell[1] ?? 9, brush.current);
  };
  useTour(host, [[1200, () => paint(1, 10, true)], [260, () => paint(1, 11, true)], [900, () => paint(3, 15, true)], [260, () => paint(3, 16, true)], [260, () => paint(3, 17, true)], [1700, () => setZone("America/Toronto")], [2600, () => setZone("Europe/Paris")]], 0.4);

  return (
    <div ref={host} id="demo" data-part="demo" className="relative grid scroll-mt-6 border border-(--ink) bg-(--paper) shadow-[0_50px_80px_-50px_rgb(0_0_0/0.6)] lg:grid-cols-[1fr_25rem]">
      <div role="group" aria-label="Semaine&nbsp;: choisissez vos heures libres. Les flèches déplacent, Espace choisit." onKeyDown={key} onPointerMove={slide} onPointerUp={() => { brush.current = null; }} onPointerLeave={() => { brush.current = null; }} className="grid touch-pan-y grid-cols-[2.75rem_repeat(5,1fr)] sm:grid-cols-[4rem_repeat(5,1fr)]">
        <span className="border-b border-(--ink)" />
        {[0, 1, 2, 3, 4].map((d) => {
          const on = monday + d === now;
          return <p key={d} className="flex flex-wrap items-center gap-x-2 border-s border-b border-(--ink) border-s-(--line) px-2 py-2.5 text-[0.9375rem] leading-tight sm:px-3"><span className="max-sm:sr-only">{WEEK[d]}</span><span aria-hidden className="sm:hidden">{WEEK[d]?.slice(0, 3)}</span><b className={join("min-w-7 text-center text-[1.0625rem] font-[720] tabular-nums", on && "rounded-full bg-(--tint) px-1.5 py-0.5 text-(--on-tint)")}>{parts(monday + d).d}{on && <span className="sr-only">, aujourd’hui</span>}</b></p>;
        })}
        {HOURS.map((h) => (
          <div key={h} className="contents">
            <span className="-translate-y-2.5 pe-2 text-end text-[0.875rem] text-(--soft) tabular-nums sm:pe-3">{h > 9 && `${h}\u00a0h`}</span>
            {[0, 1, 2, 3, 4].map((d) => {
              const busy = event(d, h);
              const chosen = free.includes(`${d}-${h}`);
              const above = chosen && free.includes(`${d}-${h - 1}`);
              if (busy) return <span key={d} className={join("relative h-11 border-s border-(--line) bg-(--card) px-1 pt-2 text-[0.75rem] leading-tight text-(--soft) sm:px-3 sm:text-[0.8125rem]", h === busy[1] && "border-t")}>{h === busy[1] && <span className="relative z-1 block max-sm:[overflow-wrap:anywhere] max-sm:hyphens-auto">{busy[3]}</span>}</span>;
              return (
                <button
                  key={d}
                  type="button"
                  data-cell={`${d}-${h}`}
                  aria-pressed={chosen}
                  aria-label={`${WEEK[d]} ${parts(monday + d).d}, de ${h}\u00a0h à ${h + 1}\u00a0h`}
                  tabIndex={spotAt[0] === d && spotAt[1] === h ? 0 : -1}
                  onFocus={() => setSpotAt([d, h])}
                  onPointerDown={(e) => { mouse.current = e.pointerType === "mouse"; if (mouse.current && !e.button) { brush.current = !chosen; paint(d, h, !chosen); } }}
                  onClick={(e) => { if (e.detail === 0 || !mouse.current) paint(d, h, !chosen); }}
                  className={join("group relative h-11 cursor-pointer border-s border-t border-(--line) focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-(--ink)", h === 9 && "border-t-0")}
                >
                  <span className={join("absolute inset-x-0.5 bottom-0 flex items-start px-1.5 pt-1.5 text-[0.8125rem] font-semibold transition-[background-color,color] duration-150 sm:px-2.5", chosen ? "bg-(--tint) text-(--on-tint)" : "text-transparent group-hover:bg-(--line)", above ? "-top-px" : "top-0.5")}>{chosen && !above && `${h}\u00a0h`}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-5 border-(--ink) p-6 max-lg:border-t sm:p-7 lg:border-s">
        <Choice label="La personne est à" options={ZONES} value={zone} onChange={setZone} item="px-3!" />
        <p aria-live="polite" className="min-h-[8.6em] text-[1.4375rem] leading-[1.32] font-[560] tracking-[-0.015em]">{sentence || <span className="text-(--soft)">Choisissez vos heures dans la semaine. La phrase à envoyer s’écrit ici.</span>}</p>
        <p className="min-h-6 text-[0.9375rem] text-(--soft)">{odd > 0 && `Attention, il fera nuit à ${place}${odd > 1 ? `, ${odd} fois` : ""}.`}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-5">
          <Act disabled={!sentence} onClick={() => navigator.clipboard.writeText(sentence).then(() => setCopied(sentence), () => setCopied(""))} className="disabled:opacity-45">{copied && copied === sentence ? "Copiée" : "Copier la phrase"}</Act>
          <Act kind="bare" onClick={() => setFree([])}>Tout effacer</Act>
        </div>
      </div>
    </div>
  );
}

// --- 2100 ------------------------------------------------------------------
/** Quatre siècles, une case par année. Le calendrier grégorien se répète ensuite, jour pour jour. */
function Centuries() {
  const [year, setYear] = useState(2100);
  const why = year % 4 ? "ne se divise pas par 4" : year % 100 ? "se divise par 4, pas par 100" : year % 400 ? "se divise par 4, mais aussi par 100" : "se divise par 400";
  const trap = year % 100 === 0 && year % 400 !== 0;
  return (
    <section id="bissextile" data-part="extra" className="scroll-mt-0 px-5 py-(--air) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-(--wide)">
        <div className="grid items-end gap-x-14 gap-y-5 lg:grid-cols-[1.3fr_1fr]">
          <Title>Le 1er mars 2100, les belles montres se tromperont</Title>
          <Lead>Leur mécanique ajoute un jour tous les quatre ans. Or 2100, 2200 et 2300 n’y ont pas droit. À quelques chefs-d’œuvre près, il faudra les corriger à la main. Nous, non.</Lead>
        </div>
        <div aria-hidden className="mt-12 grid grid-cols-[repeat(20,1fr)] gap-[3px] md:grid-cols-[repeat(40,1fr)] md:gap-1">
          {Array.from({ length: 400 }, (_, i) => {
            const one = 2000 + i;
            const miss = one % 100 === 0 && one % 400 !== 0;
            return <span key={one} onPointerEnter={() => setYear(one)} className={join("relative aspect-square", leap(one) ? "bg-(--ink)" : miss ? "border-[3px] border-(--tint)" : "bg-(--card)", one === year && "z-10 scale-[1.55] outline-2 outline-offset-2 outline-(--tint)")} />;
          })}
        </div>
        <div className="mt-8 grid items-center gap-x-14 gap-y-4 border-t border-(--ink) pt-6 lg:grid-cols-2">
          <Dial label="Année" shown={String(year)} value={year} min={2000} max={2399} onChange={setYear} />
          <p aria-live="polite" className="text-[clamp(1.25rem,2.2vw,1.625rem)] leading-snug font-[600] tracking-[-0.015em]">{`${year} ${why}\u00a0: ${leap(year) ? "366 jours" : "365 jours"}.`}{trap && " Une montre en comptera un de trop."} <span className="font-[420] text-(--soft)">Sur ces quatre siècles, {Array.from({ length: 400 }, (_, i) => leap(2000 + i)).filter(Boolean).length} années bissextiles.</span></p>
        </div>
      </div>
    </section>
  );
}

/** Une pièce du mouvement, posée à plat sous son explication. */
const Piece = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 440 84" aria-hidden className="mt-4 mb-1 block w-full max-w-[27.5rem] fill-none stroke-(--ink) stroke-[1.6]">{children}</svg>;
const small = "fill-(--ink) stroke-none text-[14px] font-[560]";
const PIECES = {
  phrase: (
    <Piece>
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${20 + i * 44} 34v${i % 3 ? 8 : 16}`} strokeWidth={i % 3 ? 1.6 : 4} />)}
      <path d="M64 24h88M284 24h132" className="stroke-(--tint) stroke-[12]" />
      {[[20, "9\u00a0h"], [152, "midi"], [284, "15\u00a0h"], [416, "18\u00a0h"]].map(([x, word]) => <text key={x} x={x} y="72" textAnchor="middle" className={small}>{word}</text>)}
    </Piece>
  ),
  // Un même instant d'hiver : 15 h à Paris. À Tokyo, il est 23 h, le cadran passe au noir.
  fuseaux: (
    <Piece>
      {[["Montréal", 9], ["Dakar", 14], ["Paris", 15], ["Tokyo", 23]].map(([town, hour], i) => {
        const [x, late] = [52 + i * 112, Number(hour) > 20];
        const [hx, hy] = spot(x, 30, 15, Number(hour) / 12);
        return <g key={town}><circle cx={x} cy="30" r="26" className={late ? "fill-(--ink)" : "fill-(--paper)"} /><path d={`M${x} 30V9M${x} 30L${hx} ${hy}`} className={late ? "stroke-(--paper) stroke-[3]" : "stroke-[3]"} /><circle cx={x} cy="30" r="3" className="fill-(--tint) stroke-none" /><text x={x} y="78" textAnchor="middle" className={small}>{town}</text></g>;
      })}
    </Piece>
  ),
  rendez: (
    <Piece>
      {["10\u00a0h", "11\u00a0h", "15\u00a0h", "16\u00a0h", "17\u00a0h"].map((hour, i) => <g key={hour}><rect x={4 + i * 87} y="18" width="78" height="44" rx="4" className={i === 2 ? "fill-(--tint) stroke-(--tint)" : "fill-(--paper)"} /><text x={43 + i * 87} y="45" textAnchor="middle" className={join("stroke-none text-[15px] font-[640]", i === 2 ? "fill-(--on-tint)" : "fill-(--ink)")}>{hour}</text></g>)}
    </Piece>
  ),
  agendas: (
    <Piece>
      {[["Travail", [[96, 92], [262, 60]]], ["Maison", [[196, 58]]], ["Voile", [[330, 100]]]].map(([name, blocks], row) => (
        <g key={String(name)}><path d={`M88 ${16 + row * 27}h348`} strokeOpacity="0.3" /><text x="0" y={21 + row * 27} className={small}>{String(name)}</text>{(blocks as number[][]).map(([x = 0, wide = 0]) => <rect key={x} x={x} y={7 + row * 27} width={wide} height="18" rx="3" className={["fill-(--ink)", "fill-(--paper)", "fill-(--tint) stroke-(--tint)"][row]} />)}</g>
      ))}
    </Piece>
  ),
  trotteuse: (
    <Piece>
      <rect x="1" y="14" width="250" height="52" rx="26" className="fill-(--paper)" />
      <circle cx="30" cy="40" r="15" strokeOpacity="0.2" strokeWidth="5" />
      <path d="M30 25A15 15 0 0144.3 44.6" className="stroke-(--tint) stroke-[5]" />
      <text x="58" y="45" className="fill-(--ink) stroke-none text-[16px] font-[640]">Budget, dans 18&nbsp;min</text>
    </Piece>
  ),
};

export function QuantiemePage() {
  const now = useSyncExternalStore(slowly, today, () => SHOWN_DAY);
  const [picked, setPicked] = useState<number | null>(null);
  const ready = useSyncExternalStore(slowly, () => true, () => false);
  const day = picked ?? now;
  const { y, m, d, w } = parts(day);
  const age = moonAge(day);
  const iso = new Date(day * DAY).toISOString().slice(0, 10);
  const since = y % 4 === 0 && !leap(y) ? "Année multiple de 4, mais pas bissextile." : leap(y) ? "Année bissextile." : `Année ${y % 4} du cycle de quatre.`;
  const sign = <svg viewBox="0 0 28 28" aria-hidden className="size-7"><circle cx="14" cy="14" r="12" className="fill-none stroke-(--ink) stroke-[2.6]" /><path d="M14 14V6M14 14l5 3" className="stroke-(--ink) stroke-[2.6] [stroke-linecap:round]" /><circle cx="14" cy="14" r="2.5" className="fill-(--tint)" /></svg>;
  const half = "text-[clamp(3.25rem,6.1vw,5.75rem)] leading-[0.9] font-[800] tracking-[-0.055em]";
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      {/* Les précisions sous chaque lien attendent d’avoir la place. */}
      <div className="contents max-[54rem]:[&_nav>div>a]:py-3 max-[54rem]:[&_nav_a>span+span]:hidden"><NavIndex name="Quantième" mark={sign} links={LINKS} notes={["Choisir ses heures", "Et ses pièges", "Ce qu’il y a dedans", "Un seul"]} act={["Essayer", "#debut"]} /></div>
      <main>
        <section data-part="hero" className="relative overflow-hidden px-5 pb-20 sm:px-8 lg:px-12">
          <div className="relative mx-auto grid max-w-(--wide) lg:h-[43rem] lg:grid-cols-[1fr_min(37rem,46vw)_1fr]">
            <h1 className="pt-8 max-lg:relative max-lg:z-10 max-lg:-mx-8 max-lg:bg-(--paper) max-lg:px-8 lg:pointer-events-none lg:absolute lg:inset-0 lg:grid lg:grid-cols-[1fr_min(37rem,46vw)_1fr] lg:pt-14">
              <span className={half}>Vos heures libres,</span> <span className={join(half, "lg:col-start-3 lg:self-end lg:pb-16 lg:ps-4")}>en une phrase</span>
            </h1>
            <div className="relative z-10 self-end pt-6 max-lg:-mx-8 max-lg:bg-(--paper) max-lg:px-8 lg:max-w-[20rem] lg:pb-16">
              <p className="max-w-[24rem] text-[1.125rem] leading-snug">On vous demande quand vous êtes libre. Montrez vos heures, Quantième écrit la réponse. Dans le fuseau de l’autre.</p>
              <p className="mt-6"><Go href="#demo">Choisir mes heures</Go></p>
            </div>
            <div className="relative mx-auto my-10 aspect-square w-full max-w-[min(37rem,86vw)] self-center max-lg:order-first lg:col-start-2 lg:my-0 lg:max-w-[37rem]">
              {/* Le bracelet traverse le haut de la page et passe derrière la semaine ; sur un téléphone, derrière le titre. */}
              <div aria-hidden className="absolute -top-[60%] left-1/2 h-[230%] w-[45%] -translate-x-1/2 bg-[linear-gradient(90deg,#9f1010,#d11a1a_14%,#dc2a26_50%,#d11a1a_86%,#9f1010)] before:absolute before:inset-y-0 before:left-[6%] before:border-s-2 before:border-dashed before:border-[#ffc9c2] after:absolute after:inset-y-0 after:right-[6%] after:border-e-2 after:border-dashed after:border-[#ffc9c2]" />
              <div aria-hidden className="absolute top-[46%] -right-[3.4%] h-[8%] w-[7%] rounded-[5px] bg-[repeating-linear-gradient(0deg,#8d8d8a_0_2px,#f1f1ef_2px_5px)]" />
              <div aria-hidden className="absolute inset-0 rounded-full bg-[conic-gradient(from_215deg,#fbfbfa,#b4b4b1,#f6f6f4,#868683,#ffffff,#a5a5a2,#f7f7f5,#c4c4c1,#fbfbfa)] shadow-[0_40px_60px_-24px_rgb(0_0_0/0.5),inset_0_0_0_1px_#8c8c89]" />
              <div className="absolute inset-[3.4%]"><Watch day={day} /></div>
            </div>
            <div className="relative z-10 pt-9 max-lg:-mx-8 max-lg:bg-(--paper) max-lg:px-8 lg:col-start-3 lg:row-start-1 lg:max-w-[20rem] lg:pt-16 lg:ps-4">
              <p aria-live={ready ? "polite" : "off"} className="text-[1.125rem] leading-snug"><b className="block font-[720]">{`${WEEK[w]?.replace(/^./, (one) => one.toUpperCase())} ${d === 1 ? "1er" : d} ${MONTHS[m]} ${y}`}</b><span className="text-(--soft)">{since} {PHASES[Math.floor((age / LUNATION) * 8 + 0.5) % 8]}, à un jour près.</span></p>
              <label className="mt-4 block text-[0.9375rem]">
                Donnez-lui une date
                <input type="date" value={iso} min="1900-01-01" max="2399-12-31" onChange={(e) => { const next = e.currentTarget.valueAsNumber; if (Number.isFinite(next)) setPicked(next / DAY); }} className={join(RING, "mt-1.5 block h-11 w-full max-w-48 rounded-(--press) border border-(--ink) bg-(--paper) px-3 text-[1rem]")} />
              </label>
              <p className="mt-2.5 flex flex-wrap gap-1.5">
                {([["+ 1 jour", day + 1], ["+ 1 mois", later(day, 1)], ["+ 1 an", later(day, 12)]] as const).map(([label, to]) => <Act key={label} kind="line" onClick={() => setPicked(to)} className="bg-(--paper) px-3!">{label}</Act>)}
              </p>
            </div>
          </div>
          <div className="relative mx-auto mt-6 max-w-(--wide)"><Planner day={day} now={now} /></div>
        </section>
        <ProofBand names={["Notaires Le Goff", "Cabinet Orsay-Lune", "Voilerie Tanguy", "Studio Quinconce", "Clinique des Quatre Saules", "Éditions Minuit moins cinq"]} note="Maisons d’exemple&nbsp;: aucune n’existe, et aucune n’est en retard." />
        <Centuries />
        <Spec
          tone="card"
          title="Le mouvement"
          lead="Peu de pièces, toutes réglées."
          items={[
            { title: "La phrase", text: "Elle suit vos heures pendant que vous changez d’avis, regroupe celles qui se touchent et dit «\u00a0midi\u00a0» plutôt que douze heures.", figure: PIECES.phrase },
            { title: "Les fuseaux", text: "L’heure est donnée chez l’autre, changement d’heure compris. Et vous êtes prévenu quand il y fait nuit.", figure: PIECES.fuseaux },
            { title: "La réservation", text: "Si la personne préfère un lien, le même choix devient une page où elle pose son rendez-vous.", figure: PIECES.rendez },
            { title: "Les agendas", text: "Travail, maison, club de voile\u00a0: tous se lisent ensemble, aucun ne se mélange.", figure: PIECES.agendas },
            { title: "La trotteuse", text: "La réunion suivante, dans la barre du haut, avec les minutes qui restent. Un clic, vous y êtes.", figure: PIECES.trotteuse },
          ]}
        />
        <FaqOpen
          title="À remonter une fois"
          items={[
            ["Pourquoi un quantième perpétuel\u00a0?", "C’est la montre qui connaît la longueur des mois. Les autres croient que février a trente et un jours, et il faut les corriger cinq fois par an."],
            ["Et s’il se trompe de lune\u00a0?", "Il compte des lunaisons de 29 jours, 12 heures et 44 minutes. La vraie avance ou retarde de quelques heures. Pour une marée, demandez au port."],
            ["Mon agenda est-il partagé\u00a0?", "Non. L’autre personne ne voit que les heures que vous avez choisies, écrites dans une phrase. Le dentiste reste entre vous et lui."],
            ["Faut-il que l’autre soit inscrit\u00a0?", "Non. C’est une phrase. Elle se colle dans une lettre, un message ou un pigeon."],
          ]}
        />
        <PlanSingle
          tone="ink"
          title="Un prix, comme une heure"
          price="5&nbsp;€"
          per="par mois, toutes aiguilles comprises"
          points={["Agendas sans limite", "La phrase et la page de réservation", "Tous les fuseaux, et leurs caprices", "Quatorze jours pour essayer"]}
          act="Le mettre à mon poignet"
          note="Sans abonnement&nbsp;: 120&nbsp;€ une fois, pour les gens qui portent des montres."
        />
        <EndCard
          title="Quelqu’un attend que vous disiez quand"
          lead="Trois heures à choisir, une phrase à coller."
          act={["Choisir mes heures", "#demo"]}
          art={<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMid slice" aria-hidden className="absolute inset-0 size-full">{Array.from({ length: 60 }, (_, i) => { const [[ax, ay], [bx, by]] = [spot(400, 180, 390, i / 60), spot(400, 180, i % 5 ? 372 : 346, i / 60)]; return <path key={i} d={`M${ax} ${ay}L${bx} ${by}`} className={i === 8 ? "stroke-(--tint)" : "stroke-(--ink)"} strokeWidth={i % 5 ? 1.5 : 8} />; })}</svg>}
        />
      </main>
      <FootLine name="Quantième" mark={sign} links={LINKS} note="Page de démonstration. Quantième, ses clients et son prix sont imaginaires, l’agenda montré aussi. Le cadran, la semaine, les fuseaux et les années bissextiles sont calculés pour de vrai&nbsp;; la lune l’est sur sa durée moyenne." />
    </div>
  );
}
