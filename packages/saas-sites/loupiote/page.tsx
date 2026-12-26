"use client";

import { useMemo, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { EndCard, FootLine } from "../kit/end";
import { FaqTalk } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Lead, Part, Title } from "../kit/parts";
import { PlanCards } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofWall } from "../kit/proof";

const LOOK: Look = {
  paper: "#0c2a33",
  card: "#13363f",
  ink: "#eef5ef",
  soft: "#a9c6c8",
  line: "#2c545e",
  tint: "#ffd257",
  onTint: "#2b1d00",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  dark: true,
  round: 22,
  press: 999,
  weight: 500,
  track: -0.035,
  lead: 1.04,
  size: 3.5,
};

// --- Soixante-dix jours d'exemple : une ligne par fait, tirée au sort toujours de la même façon. ---
const DAYS = 70;
const ACTS = [["0", "Réservations"], ["1", "Paiements"], ["2", "Annulations"]] as const;
const CUTS = {
  city: { name: "Par ville", parts: ["Nantes", "Lyon", "Lille"] },
  screen: { name: "Par appareil", parts: ["Téléphone", "Ordinateur", "Comptoir"] },
  plan: { name: "Par formule", parts: ["À la séance", "Carnet", "Abonnement"] },
} as const;
type Cut = keyof typeof CUTS;
const SPANS = [["3", "3 jours"], ["7", "7 jours"], ["14", "14 jours"], ["28", "28 jours"]] as const;
/** Une couleur par part. Elle ne change ni avec le total, ni avec le rang. */
const HUES = ["#cf8f12", "#3fae9f", "#e2705e"] as const;
interface Fact extends Record<Cut, number> {
  day: number;
  act: number;
}
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(11);
const pick = (...parts: number[]) => {
  let at = roll();
  const found = parts.findIndex((part) => (at -= part) < 0);
  return found < 0 ? parts.length - 1 : found;
};
const FACTS: Fact[] = Array.from({ length: DAYS }, (_, day) => {
  const calm = [0.92, 1, 1.24, 1.42, 0.62, 0.8, 0.86][day % 7] ?? 1;
  return Array.from({ length: Math.round((92 + day * 0.7) * calm * (0.93 + roll() * 0.14)) }, (): Fact[] => {
    const screen = pick(0.58, 0.27, 0.15);
    // Ce qu'il y a à trouver : du 10 au 12 novembre, le téléphone ne répond presque plus.
    if (screen === 0 && day >= 40 && day <= 42 && roll() < 0.93) return [];
    const one = { screen, city: pick(0.44, 0.33, 0.23), plan: pick(0.52, 0.3, 0.18) };
    return [{ day, act: 0, ...one }, ...(roll() < 0.82 ? [{ day, act: 1, ...one }] : []), ...(roll() < 0.13 ? [{ day: Math.min(DAYS - 1, day + Math.floor(roll() * 4)), act: 2, ...one }] : [])];
  });
}).flat(2);
/** Pour un évènement et une découpe : chaque jour, et ses trois parts. */
const stack = (act: number, cut: Cut) => {
  const days = Array.from({ length: DAYS }, () => [0, 0, 0]);
  for (const fact of FACTS) {
    const parts = days[fact.day];
    if (parts && fact.act === act) parts[fact[cut]] = (parts[fact[cut]] ?? 0) + 1;
  }
  return days;
};
const total = (parts: readonly number[]) => parts.reduce((sum, part) => sum + part, 0);
const roof = (most: number) => [20, 40, 60, 80, 100, 120, 160, 200, 240, 300].find((n) => n >= most) ?? 400;
const date = (day: number, month = true) => new Date(Date.UTC(2026, 9, 1 + day)).toLocaleDateString("fr-FR", { day: "numeric", month: month ? "long" : undefined, timeZone: "UTC" }).replace(/^1(?!\d)/, "1er");
const stretch = (from: number, to: number) => `du ${date(from, new Date(Date.UTC(2026, 9, 1 + from)).getUTCMonth() !== new Date(Date.UTC(2026, 9, 1 + to)).getUTCMonth())} au ${date(to)}`;

interface LampProps {
  plot: RefObject<HTMLDivElement | null>;
  days: number[][];
  top: number;
  from: number;
  span: number;
  on: boolean;
}
/** La suspension. Elle pend du haut de la page, court le long du graphique et se balance avant de se poser ; sa lumière couvre exactement les jours choisis. */
function Lamp({ plot, days, top, from, span, on }: LampProps) {
  const host = useRef<HTMLDivElement>(null);
  const body = useRef({ x: -1, v: 0, a: 0, w: 0, wide: 0, low: 0, power: 1, lit: days.map(() => 0), high: days.map(() => [0, 0, 0]) });
  useDrawing(host, (c, { width, height, dpr, time, delta, still }) => {
    const box = host.current?.getBoundingClientRect();
    const area = plot.current?.getBoundingClientRect();
    if (!box || !area) return true;
    c.scale(dpr, dpr);
    const [w, h] = [width / dpr, height / dpr];
    const [left, floor, room] = [area.left - box.left, area.bottom - box.top, area.height];
    const pitch = area.width / DAYS;
    const goal = { x: left + (from + span / 2) * pitch, wide: (span * pitch) / 2, low: floor - room + 74 - span * 1.1 };
    const s = body.current;
    const fresh = s.x < 0 || still;
    if (fresh) Object.assign(s, { x: goal.x, v: 0, a: 0, w: 0, wide: goal.wide, low: goal.low, power: on ? 1 : 0 });
    // Un ressort tire le chariot, un pendule suit : la lampe arrive avec un peu d'élan.
    const push = (goal.x - s.x) * 17 - s.v * 7.6;
    s.v += push * delta;
    s.x += s.v * delta;
    s.w += (-24 * Math.sin(s.a) - (push / s.low) * 0.42 - s.w * 2.1) * delta;
    s.a = Math.max(-0.5, Math.min(0.5, s.a + s.w * delta));
    const ease = 1 - Math.exp(-delta * 7);
    s.wide += (goal.wide - s.wide) * ease;
    s.low += (goal.low - s.low) * ease;
    s.power += ((on ? 1 : 0) - s.power) * ease;
    const spot = (x: number, y: number) => [s.x + Math.cos(s.a) * x + Math.sin(s.a) * y, Math.cos(s.a) * y - Math.sin(s.a) * x] as const;
    const beam = s.x + Math.tan(s.a) * floor;

    // Le mur, à peine réchauffé autour de l'ampoule.
    const [bx, by] = spot(0, s.low);
    const wall = c.createRadialGradient(bx, by, 10, bx, by, 460);
    wall.addColorStop(0, `rgb(255 205 110 / ${0.2 * s.power})`);
    wall.addColorStop(1, "rgb(255 205 110 / 0)");
    c.fillStyle = wall;
    c.fillRect(0, 0, w, floor);
    c.fillStyle = "#1c444f";
    for (const part of [0.5, 1]) c.fillRect(left, Math.round(floor - part * room * 0.62), area.width, 1);
    // Le plateau de la table.
    const wood = c.createLinearGradient(0, floor, 0, floor + 20);
    wood.addColorStop(0, "#2a5c67");
    wood.addColorStop(0.16, "#1f4a55");
    wood.addColorStop(1, "#173d47");
    c.fillStyle = wood;
    c.fillRect(0, floor, w, h - floor);
    // Le cône, en quatre épaisseurs : le bord d'une ombre n'est jamais net.
    for (let i = 0; i < 4; i++) {
      const grow = 1 + i * 0.035;
      const light = c.createLinearGradient(0, by, 0, floor);
      light.addColorStop(0, `rgb(255 214 120 / ${0.2 * s.power})`);
      light.addColorStop(1, `rgb(255 214 120 / ${0.045 * s.power})`);
      c.fillStyle = light;
      c.beginPath();
      c.moveTo(...spot(-50 * grow, s.low));
      c.lineTo(...spot(50 * grow, s.low));
      c.lineTo(beam + s.wide * grow + i * 3, floor);
      c.lineTo(beam - s.wide * grow - i * 3, floor);
      c.fill();
    }
    c.save();
    c.translate(beam, floor + 9);
    c.scale(s.wide + 16, 10);
    const pool = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    pool.addColorStop(0, `rgb(255 222 140 / ${0.85 * s.power})`);
    pool.addColorStop(0.8, `rgb(255 205 110 / ${0.42 * s.power})`);
    pool.addColorStop(1, "rgb(255 205 110 / 0)");
    c.fillStyle = pool;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
    // Une pile par jour. Hors de la lumière, il n'en reste que la silhouette.
    const thick = Math.max(2, pitch * 0.68);
    days.forEach((parts, day) => {
      const x = left + (day + 0.5) * pitch;
      const near = Math.min(1, Math.max(0, (s.wide - Math.abs(x - beam)) / pitch + 0.5)) * s.power + (1 - s.power) * 0.8;
      const lit = (s.lit[day] = fresh ? near : (s.lit[day] ?? 0) + (near - (s.lit[day] ?? 0)) * (1 - Math.exp(-delta * 16)));
      const tall = (s.high[day] ??= [0, 0, 0]);
      let y = floor;
      parts.forEach((part, k) => {
        const want = (part / top) * room * 0.62;
        tall[k] = fresh ? want : (tall[k] ?? 0) + (want - (tall[k] ?? 0)) * (1 - Math.exp(-delta * 9));
        const size = tall[k] ?? 0;
        y -= size;
        c.fillStyle = "#22505c";
        c.fillRect(x - thick / 2, y, thick, size + 0.5);
        c.globalAlpha = lit;
        c.fillStyle = HUES[k] ?? HUES[0];
        c.fillRect(x - thick / 2, y + (k < 2 ? 1.5 : 0), thick, Math.max(0, size - (k < 2 ? 1.5 : 0)));
        c.globalAlpha = 1;
      });
      if (lit > 0.02 && s.power > 0.1) {
        // L'ombre de chaque pile s'allonge en s'éloignant de l'ampoule.
        const lean = (x - bx) * 0.07;
        c.fillStyle = `rgb(20 34 30 / ${0.42 * lit * s.power})`;
        c.beginPath();
        c.moveTo(x - thick / 2, floor);
        c.lineTo(x + thick / 2, floor);
        c.lineTo(x + thick / 2 + lean, floor + 13);
        c.lineTo(x - thick / 2 + lean, floor + 13);
        c.fill();
      }
    });
    // La poussière ne se voit que dans le faisceau.
    for (let i = 0; i < 46; i++) {
      const y = by + 14 + ((i * 97.3 + time * (4 + (i % 5) * 1.7)) % (floor - by - 20));
      const part = (y - by) / (floor - by);
      const reach = 50 + (s.wide - 50) * part;
      const x = bx + (beam - bx) * part + Math.sin(i * 12.9 + time * 0.22) * reach * 0.94;
      c.fillStyle = `rgb(255 240 200 / ${(0.2 + 0.35 * Math.abs(Math.sin(time * 0.6 + i))) * s.power})`;
      c.beginPath();
      c.arc(x, y, 0.7 + (i % 3) * 0.45, 0, Math.PI * 2);
      c.fill();
    }
    // Le fil, la douille, l'abat-jour émaillé.
    c.save();
    c.translate(s.x, 0);
    c.rotate(-s.a);
    c.translate(0, s.low);
    c.fillStyle = "#050f13";
    c.fillRect(-1.2, -s.low, 2.4, s.low - 50);
    c.fillStyle = "#d9a93a";
    c.fillRect(-7, -62, 14, 15);
    const enamel = c.createLinearGradient(-62, 0, 62, 0);
    for (const [at, color] of [[0, "#0a4a4a"], [0.3, "#2f9d92"], [0.42, "#7fd6c8"], [0.55, "#23867f"], [1, "#083c40"]] as const) enamel.addColorStop(at, color);
    c.fillStyle = enamel;
    c.beginPath();
    c.moveTo(-13, -48);
    c.bezierCurveTo(-17, -26, -56, -30, -62, 0);
    c.lineTo(62, 0);
    c.bezierCurveTo(56, -30, 17, -26, 13, -48);
    c.fill();
    c.fillStyle = s.power > 0.5 ? "#fff0b8" : "#17434a";
    c.beginPath();
    c.ellipse(0, 0, 62, 7.5, 0, 0, Math.PI * 2);
    c.fill();
    const bulb = c.createRadialGradient(0, 4, 2, 0, 4, 74);
    bulb.addColorStop(0, `rgb(255 252 232 / ${s.power})`);
    bulb.addColorStop(0.2, `rgb(255 232 160 / ${0.65 * s.power})`);
    bulb.addColorStop(1, "rgb(255 214 120 / 0)");
    c.fillStyle = bulb;
    c.fillRect(-80, -70, 160, 150);
    c.restore();
    return true;
  });
  return <div ref={host} aria-hidden className="absolute inset-0 -z-10" />;
}

function Table() {
  const host = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const [act, setAct] = useState<(typeof ACTS)[number][0]>("0");
  const [cut, setCut] = useState<Cut>("city");
  const [span, setSpan] = useState<(typeof SPANS)[number][0]>("14");
  const [middle, setMiddle] = useState(58);
  const [on, setOn] = useState(true);
  const days = useMemo(() => stack(Number(act), cut), [act, cut]);
  const top = roof(Math.max(...days.map(total)));
  const long = on ? Number(span) : DAYS;
  const from = on ? Math.min(DAYS - long, Math.max(0, middle - Math.floor(long / 2))) : 0;
  // On compare aux mêmes jours de la semaine, sinon un dimanche répond d'un mardi.
  const back = Math.ceil(long / 7) * 7;
  const sum = (at: number, width = long) => days.slice(at, at + width).reduce((all, day) => all.map((part, k) => part + (day[k] ?? 0)), [0, 0, 0]);
  const now = sum(from);
  const before = from >= back ? sum(from - back) : null;
  const shift = before ? Math.round((total(now) / total(before) - 1) * 100) : 0;
  const moved = before && now.map((part, k) => Math.abs(part / Math.max(1, before[k] ?? 1) - 1)).reduce((best, part, k, all) => (part > (all[best] ?? 0) ? k : best), 0);
  const most = Math.max(...now, ...(before ?? []));
  const what = ACTS[Number(act)]?.[1].toLowerCase() ?? "";
  const parts = CUTS[cut].parts;
  useTour(host, [
    [1800, () => setMiddle(41)],
    [1700, () => setSpan("3")],
    [2300, () => setCut("screen")],
  ], 0.3);
  const point = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === "mouse") setMiddle(Math.min(DAYS - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * DAYS))));
  };
  return (
    <div ref={host} data-part="demo" id="demo">
      <Lamp plot={plot} days={days} top={top} from={from} span={long} on={on} />
      <div className="mx-auto max-w-(--wide) px-5 sm:px-8 xl:px-0">
        <div ref={plot} className="relative ms-9 h-[22rem] sm:h-[25rem]">
          {[0.5, 1].map((part) => <span key={part} aria-hidden style={{ bottom: `${part * 62}%` }} className="absolute -start-9 translate-y-1/2 text-[0.875rem] text-(--soft) tabular-nums">{top * part}</span>)}
          <input type="range" min={0} max={DAYS - 1} value={middle} disabled={!on} onChange={(event) => setMiddle(event.currentTarget.valueAsNumber)} onPointerMove={point} aria-label="Placer la lampe" aria-valuetext={`${stretch(from, from + long - 1)}, ${total(now)} ${what}`} className="peer absolute inset-0 z-10 size-full cursor-ew-resize opacity-0 disabled:cursor-default" />
          <span aria-hidden style={{ left: `${((from + long / 2) / DAYS) * 100}%` }} className="absolute top-full mt-1 hidden h-1 w-10 -translate-x-1/2 rounded-full bg-(--ink) peer-focus-visible:block" />
          <p aria-hidden className="absolute inset-x-0 top-full mt-7 text-[0.875rem] text-(--soft)">
            {[[0, "1er oct."], [31, "1er nov."], [61, "1er déc."]].map(([day, text]) => <span key={text} style={{ left: `${(Number(day) / DAYS) * 100}%` }} className="absolute whitespace-nowrap">{text}</span>)}
            <span style={{ left: `${(41.5 / DAYS) * 100}%` }} className="absolute -translate-x-1/2 whitespace-nowrap text-(--ink) before:absolute before:-top-3.5 before:left-1/2 before:h-3 before:w-px before:bg-current">11 nov., férié</span>
          </p>
          <table className="sr-only">
            <caption>{ACTS[Number(act)]?.[1]} par semaine, {CUTS[cut].name.toLowerCase()}</caption>
            <thead><tr><th scope="col">Semaine</th>{parts.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>{Array.from({ length: DAYS / 7 }, (_, week) => <tr key={week}><th scope="row">{stretch(week * 7, week * 7 + 6)}</th>{sum(week * 7, 7).map((many, k) => <td key={k}>{many}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
      <div className="relative mt-5 border-t border-(--line) bg-(--card) px-5 pt-12 pb-10 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-(--wide) gap-x-16 gap-y-9 lg:grid-cols-[1fr_1.15fr]">
          <div className="grid content-start gap-4">
            <Choice label="Évènement" options={ACTS} value={act} onChange={setAct} />
            <Choice label="Découpe" options={(Object.keys(CUTS) as Cut[]).map((key) => [key, CUTS[key].name] as const)} value={cut} onChange={setCut} />
            <Choice label="Jours éclairés" options={SPANS} value={span} onChange={(value) => { setSpan(value); setOn(true); }} />
            <Act kind="bare" onClick={() => setOn(!on)} className="justify-self-start">{on ? "Éteindre, et tout voir" : "Rallumer la lampe"}</Act>
          </div>
          <div>
            <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[1.125rem]">
              <span className="text-[3.25rem] leading-none font-medium tracking-[-0.03em]">{total(now).toLocaleString("fr-FR")}</span>
              <span>{what}, {stretch(from, from + long - 1)}<span className="block text-[0.9375rem] text-(--soft)">{!before ? "Pas assez de jours avant pour comparer." : shift === 0 ? "Autant que les mêmes jours juste avant." : `${Math.abs(shift)}\u00a0% de ${shift > 0 ? "plus" : "moins"} que les mêmes jours, ${back === 7 ? "une semaine" : back === 14 ? "deux semaines" : "quatre semaines"} plus tôt.`}</span></span>
            </p>
            <ul className="mt-6 grid gap-3.5">
              {parts.map((name, k) => (
                <li key={name} className="grid grid-cols-[7.5rem_1fr_3.25rem] items-center gap-4">
                  <span className="flex items-center gap-2.5"><span aria-hidden className="size-3 rounded-[3px]" style={{ background: HUES[k] }} />{name}</span>
                  <span aria-hidden className="relative h-3"><span className="absolute inset-y-0 start-0 rounded-e-[4px] transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${((now[k] ?? 0) / most) * 100}%`, background: HUES[k] }} />{before && <span className="absolute -inset-y-1.5 w-0.5 bg-(--ink) transition-[left] duration-500 motion-reduce:transition-none" style={{ left: `${((before[k] ?? 0) / most) * 100}%` }} />}</span>
                  <span className="text-end font-medium tabular-nums">{now[k]?.toLocaleString("fr-FR")}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 min-h-12 text-[1.0625rem] leading-snug">{before && moved !== null && <><b className="font-semibold">{parts[moved]}</b> change le plus&nbsp;: {now[moved]?.toLocaleString("fr-FR")} au lieu de {before[moved]?.toLocaleString("fr-FR")}. <span className="text-(--soft)">Le trait blanc marque le nombre d’avant.</span></>}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const UNSEEN = ["La recherche qui ne trouve rien", "Le retour en arrière, au moment de payer", "L’appel au comptoir, après un refus"];
/** L'effet réverbère : la lumière tombe là où elle est, les clés sont ailleurs. */
function Lamppost() {
  const [at, setAt] = useState({ x: 66, y: 36 });
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt({ x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 });
  };
  return (
    <Part name="extra" tone="card" inner="grid items-center gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
      <div>
        <Title>On cherche ses clés sous le réverbère, parce que c’est là qu’il fait clair</Title>
        <Lead className="mt-6">La vieille blague est devenue le nom d’un vrai travers&nbsp;: l’effet réverbère. On améliore ce que l’on mesure, et l’on oublie le reste.</Lead>
        <Lead className="mt-4">Loupiote tient donc une seconde liste, celle des gestes que personne ne compte encore. Promenez votre lumière à droite, ils y sont.</Lead>
        <Dial className="mt-8" label="Promener la lumière" shown={at.x < 45 ? "près du réverbère" : at.x < 75 ? "plus loin" : "tout au fond"} value={Math.round(at.x)} min={20} max={96} onChange={(x) => setAt({ x, y: 30 + (x - 20) * 0.72 })} />
      </div>
      <div onPointerMove={move} className="relative h-[26rem] touch-pan-y overflow-hidden rounded-(--round) bg-[#0a2730]" style={{ "--x": `${at.x}%`, "--y": `${at.y}%` } as CSSProperties}>
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-[#123742]" />
        <div className="absolute inset-y-0 end-0 flex w-[58%] flex-col items-end justify-center gap-6 pe-6 pb-14 text-end text-[1.125rem] leading-snug sm:pe-10 sm:text-[1.25rem]">
          <ul className="grid gap-6">{UNSEEN.map((one, i) => <li key={one} style={{ paddingInlineEnd: `${[18, 4, 11][i]}%` }}>{one}</li>)}</ul>
          <svg viewBox="0 0 90 36" aria-hidden className="absolute end-[12%] bottom-5 w-20 fill-none stroke-[#ffd257] stroke-4 [stroke-linecap:round] [stroke-linejoin:round]"><circle cx="16" cy="18" r="11" /><path d="M27 18h54v10M66 18v8M34 24c8 8 20 6 26 2" /></svg>
        </div>
        {/* La nuit, percée de deux trous : le réverbère, et votre lumière. */}
        <div aria-hidden className="absolute inset-0 bg-[#061a21] motion-reduce:opacity-40 [--r:6rem] [mask-composite:intersect] [mask-image:radial-gradient(circle_11rem_at_var(--x)_var(--y),#0000_40%,#000_100%),radial-gradient(ellipse_var(--r)_calc(var(--r)*1.37)_at_var(--r)_calc(100%_-_var(--r)*0.75),#0000_35%,#000_100%)] sm:[--r:9.5rem]" />
        <svg viewBox="0 0 320 416" aria-hidden className="absolute bottom-0 start-0 h-[62%] w-auto max-w-none sm:h-full">
          <path d="M152 78L72 366h164z" fill="#ffd257" opacity=".2" />
          <ellipse cx="154" cy="366" rx="96" ry="15" fill="#ffdf8a" opacity=".75" />
          <path d="M40 372V96c0-34 24-46 58-46h26" fill="none" stroke="#3d7480" strokeWidth="9" strokeLinecap="round" /><path d="M24 376h32" stroke="#3d7480" strokeWidth="14" strokeLinecap="round" />
          <path d="M124 40h56l14 38h-84z" fill="#3d7480" /><path d="M118 78h68l-8 12h-52z" fill="#fff3c4" />
          {/* L'homme à quatre pattes, son chapeau, et rien sous sa main. */}
          <g fill="none" stroke="#0a2028" strokeLinecap="round" strokeLinejoin="round"><path d="M204 330l4 30 26 1" strokeWidth="13" /><path d="M236 361l5-9" strokeWidth="8" /><path d="M146 326l-6 36M144 326l-26 16-8 20" strokeWidth="10" /></g>
          <path d="M134 328c-2-13 7-21 20-25 20-6 44-4 55 9 8 10 7 25 3 37-11 4-22 2-28-6-6-8-16-10-26-9-10 1-19 0-24-6z" fill="#0a2028" /><path d="M150 305.5c20-6 45-4 56 8M104 363h12M133 363h12" fill="none" stroke="#dcb27a" strokeWidth="3" strokeLinecap="round" />
          <path d="M134 312c-8-7-22-3-24 8-1 4-5 7-4 9 2 2 4 1 5 3 1 6 9 9 16 5 7-4 11-12 7-25z" fill="#c98f63" /><path d="M132 334c-9 8-22 6-22-4 6 3 14 1 17-6z" fill="#0a2028" />
          <g transform="rotate(-24 122 308)"><path d="M100 311h45" stroke="#0a2028" strokeWidth="6" strokeLinecap="round" /><path d="M108 310c-1-20 28-20 29 0z" fill="#0a2028" /><path d="M108.5 305h28" stroke="#ffd257" strokeWidth="3.5" /></g>
        </svg>
      </div>
    </Part>
  );
}

export function LoupiotePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M12 1v7" className="stroke-(--ink)" strokeWidth="1.6" /><path d="M9.5 8h5c.6 4 6 4 6.5 8H3c.5-4 5.9-4 6.5-8z" className="fill-(--tint)" /><path d="M8.5 18a3.5 3.5 0 007 0z" className="fill-(--ink)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavCorner name="Loupiote" mark={mark} links={[["La lampe", "#demo"], ["Le reste du bureau", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Allumer la mienne", "#debut"]} />
      <main>
        <section data-part="hero" className="relative isolate overflow-hidden pt-24 sm:pt-26">
          <div className="mx-auto grid max-w-(--wide) items-end gap-x-14 gap-y-5 px-5 sm:px-8 lg:grid-cols-[auto_1fr] xl:px-0">
            <h1 className="text-[clamp(3.5rem,7.8vw,7.25rem)] leading-[0.92] font-(--title-weight) tracking-[-0.055em]">Approchez la lampe</h1>
            <p className="max-w-[26em] pb-2 text-[1.125rem] leading-relaxed text-(--soft)">Loupiote compte ce qui se passe dans votre produit. Promenez la lumière sur les jours&nbsp;: elle n’éclaire que ceux que vous examinez, et ne compte que ceux-là.</p>
          </div>
          <Table />
        </section>
        <Lamppost />
        <Spec
          title="Le reste du bureau"
          lead="Ce que l’on fait une fois la réponse trouvée, et ce qui évite de la chercher deux fois."
          items={[
            { title: "L’adresse garde tout", text: "L’évènement, la découpe et la place de la lampe sont dans l’adresse de la page. Un collègue l’ouvre et voit la même chose que vous." },
            { title: "À jours comparables", text: "Trois jours se comparent aux mêmes jours, une semaine plus tôt. Un dimanche ne répond jamais d’un mardi." },
            { title: "Des noms lisibles", text: "«\u00a0resa_v2_finale\u00a0» s’affiche «\u00a0Réservation\u00a0». L’ancien nom reste en marge, pour les développeurs." },
            { title: "Les dates marquées", text: "Une mise en ligne, un jour férié, une grève\u00a0: vous l’épinglez une fois, la marque se voit sur chaque courbe." },
            { title: "À chacun ses lignes", text: "Le comptoir voit les réservations, la comptabilité voit les montants. Personne n’ouvre par mégarde le tiroir du voisin." },
          ]}
        />
        <ProofWall
          title="Ce qu’ils ont trouvé en déplaçant la lampe"
          voices={[
            { text: "Tout le monde accusait le jour férié. En trois gestes, on a vu que seul le téléphone manquait. Le correctif est parti avant midi.", who: "Anouk Ferrer", role: "directrice de salle à Nantes" },
            { text: "Je n’ouvre plus de tableur le lundi. Je pose la lampe sur la semaine passée, et je lis.", who: "Baptiste Oyono", role: "gérant du Mur du Canal" },
            { text: "Elle nous a surtout montré ce que nous ne comptions pas. La liste était longue.", who: "Ilse Van Damme", role: "produit chez Relais Vertical" },
            { text: "On pose une question en réunion, quelqu’un pousse la lampe, et la discussion change de ton.", who: "Rachid Belkacem", role: "coopérative Les Prises" },
          ]}
          note="Témoignages d’exemple&nbsp;: ces personnes et ces lieux sont imaginaires."
        />
        <PlanCards
          tone="card"
          title="Trois puissances"
          best={1}
          plans={[
            { name: "Veilleuse", price: "0\u00a0€", per: "pour toujours", text: "Un produit qui démarre, et une personne qui veut savoir.", points: ["500\u00a0000 faits par mois", "Six mois d’historique", "Trois collègues"], act: "Allumer la veilleuse" },
            { name: "Lampe", price: "45\u00a0€", per: "par mois", text: "Une équipe qui se pose une question par jour.", points: ["10 millions de faits par mois", "Historique complet", "Collègues sans limite", "Les dates marquées"], act: "Essayer un mois" },
            { name: "Lustre", price: "320\u00a0€", per: "par mois", text: "Plusieurs équipes, qui ne regardent pas les mêmes lignes.", points: ["100 millions de faits par mois", "Des droits par équipe", "Vos données chez vous"], act: "Accrocher le lustre" },
          ]}
          note="Regarder ne compte pas&nbsp;: seuls les faits reçus entrent dans le prix."
        />
        <FaqTalk
          title="Avant d’éteindre la lumière"
          items={[
            ["Faut-il connaître le SQL\u00a0?", "Non. On choisit un évènement, une découpe, une durée. Si vous le connaissez, la requête exacte est toujours visible, et vous pouvez l’emporter."],
            ["D’où viennent les faits\u00a0?", "De votre serveur ou de votre page, par une ligne de code chacun. Vous pouvez aussi verser un fichier pour essayer sur le passé."],
            ["Et si deux chiffres se contredisent\u00a0?", "Ils ne le peuvent pas ici\u00a0: chaque nombre est recompté sur les mêmes lignes au moment où vous le demandez."],
            ["Où sont gardées nos données\u00a0?", "Dans l’Union européenne, chiffrées, effacées sur demande en moins de sept jours."],
          ]}
        />
        <EndCard
          title="Il y a sûrement un jour qui vous intrigue"
          lead="Versez trois mois de faits, posez la lampe dessus. C’est gratuit, et l’on y voit tout de suite plus clair."
          act={["Allumer la mienne", "#haut"]}
          art={<svg viewBox="0 0 520 300" aria-hidden className="absolute start-1/2 top-0 h-[19rem] w-auto max-w-none -translate-x-1/2 sm:h-[28rem]"><defs><linearGradient id="loupiote-halo" x2="0" y2="1"><stop stopColor="#ffd257" stopOpacity=".26" /><stop offset="1" stopColor="#ffd257" stopOpacity="0" /></linearGradient></defs><path d="M222 40h76L450 300H70z" fill="url(#loupiote-halo)" /><path d="M260 0v10" stroke="#050f13" strokeWidth="2" /><path d="M252 8h16c2 14 30 11 34 32h-84c4-21 32-18 34-32z" fill="#23867f" /><ellipse cx="260" cy="40" rx="42" ry="4.5" fill="#fff0b8" /></svg>}
        />
      </main>
      <FootLine name="Loupiote" mark={mark} links={[["La lampe", "#demo"], ["Le reste du bureau", "#fonctions"], ["Tarifs", "#tarifs"]]} note={`Page de démonstration. Loupiote, ses clients et ses tarifs sont imaginaires. Les ${FACTS.length.toLocaleString("fr-FR")} faits de la table sont tirés au sort, toujours de la même façon, et chaque nombre est recompté sur eux. L’effet réverbère, lui, existe, et le 11 novembre 2026 est bien un mercredi.`} />
    </div>
  );
}
