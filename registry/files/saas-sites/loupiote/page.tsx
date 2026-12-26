"use client";

import "@fontsource-variable/jost/index.css";
import { type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** Un réglage continu : son nom, sa valeur lisible, et un curseur que le clavier déplace aussi. */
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

/** Le nom, un seul mot, et rien d'autre : tout tient derrière « Menu ». */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Principale" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Fermer</span>
          </summary>
          {/* La marge pousse la liste en bas. « justify-end » en sortirait le début, sans moyen d'y remonter, dès qu'elle dépasse l'écran. */}
          <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-(--paper) px-5 pt-24 pb-10 text-(--ink) sm:px-8 lg:px-12">
            {links.map(([label, href]) => (
              <a key={href} href={href} className={join(RING, "w-fit rounded-(--press) font-(family-name:--display) first:mt-auto text-[clamp(2.25rem,8vw,5.5rem)] leading-[1.08] font-(--title-weight) tracking-(--title-track) underline-offset-8 hover:underline")}>{label}</a>
            ))}
            <Go href={act[1]} className="mt-6 w-fit">{act[0]}</Go>
          </div>
        </Menu>
      </nav>
    </header>
  );
}

interface EndBlock {
  title: string;
  lead?: string;
  tone?: Tone;
}

/** Un cadre centré, qui reprend un dessin du haut de la page. */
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

// --- Pieds de page ----------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** Ce qui n'est pas vrai sur cette page. Toujours dit. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** Une seule ligne. */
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

/** Une question, et sa réponse. */
type Answer = readonly [string, string];
interface FaqBlock {
  title: string;
  lead?: string;
  items: readonly Answer[];
  tone?: Tone;
}

/** On choisit la question, la réponse arrive comme dans une conversation. */
function FaqTalk({ title, items, tone }: FaqBlock) {
  const [open, setOpen] = useState(0);
  return (
    <Part name="faq" id="questions" tone={tone} inner="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <Title>{title}</Title>
        <ul className="mt-8 grid justify-items-start gap-2.5">
          {items.map(([question], i) => (
            <li key={question}>
              <button type="button" aria-pressed={i === open} onClick={() => setOpen(i)} className={join(RING, "min-h-11 cursor-pointer rounded-(--round) border px-4 py-2 text-start transition-colors duration-150", i === open ? "border-(--tint) bg-(--tint) text-(--on-tint)" : "border-(--line) hover:border-(--ink)")}>{question}</button>
            </li>
          ))}
        </ul>
      </div>
      <div aria-live="polite" className="flex min-h-64 flex-col justify-end gap-4 rounded-(--round) border border-(--line) bg-(--card) p-6 text-[1.125rem] leading-relaxed sm:p-8">
        <p className="ms-auto max-w-[85%] rounded-(--round) rounded-ee-[6px] bg-(--tint) px-5 py-3 text-(--on-tint)">{items[open]?.[0]}</p>
        <p key={open} className="me-auto max-w-[92%] transition-[opacity,translate] duration-300 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">{items[open]?.[1]}</p>
      </div>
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
    // Un doigt posé suspend. S'il fait défiler la page, le navigateur le reprend et la suite repart ; s'il touche ou tire, c'est fini.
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
    // Un curseur posé sur un graphique suit la souris qui le survole : elle l'a déjà en main.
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

interface Voice {
  text: string;
  who: string;
  role: string;
}

/** Des billets de longueurs inégales, posés en colonnes. */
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
