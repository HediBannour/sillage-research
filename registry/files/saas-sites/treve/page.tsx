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
const LINKS: readonly Way[] = [["Deux semaines", "#demo"], ["Une demi-heure", "#barrage"], ["Ce qu’elle défend", "#fonctions"], ["Tarifs", "#tarifs"]];

// --- Les semaines ----------------------------------------------------------
/** Une journée va de 9 h à 18 h, en dix-huit demi-heures. */
const CELLS = 18;
const WEEK = ["lun.", "mar.", "mer.", "jeu.", "ven."];
interface Meet {
  name: string;
  /** Durée et départ, en demi-heures depuis 9 h. */
  long: number;
  day: number;
  at: number;
  /** Un client ne se déplace pas. */
  fixed?: boolean;
}
/** Dans l'ordre où elles arrivent : le curseur en garde les premières. */
const MEETS: readonly Meet[] = [
  { name: "Client", long: 2, day: 0, at: 10, fixed: true },
  { name: "Budget", long: 2, day: 1, at: 2 },
  { name: "Client", long: 2, day: 3, at: 1, fixed: true },
  { name: "Équipe", long: 1, day: 2, at: 3 },
  { name: "Démo", long: 2, day: 2, at: 11 },
  { name: "Point", long: 1, day: 0, at: 3 },
  { name: "Bilan", long: 2, day: 3, at: 12 },
  { name: "Rétro", long: 2, day: 4, at: 13 },
  { name: "Ventes", long: 1, day: 3, at: 5 },
  { name: "Un à un", long: 1, day: 1, at: 11 },
  { name: "Presse", long: 1, day: 4, at: 3 },
  { name: "Revue", long: 1, day: 0, at: 15 },
  { name: "Produit", long: 1, day: 1, at: 15 },
  { name: "Paie", long: 1, day: 2, at: 16 },
  { name: "Atelier", long: 2, day: 4, at: 9 },
];
type Wish = "mornings" | "afternoons" | "days";
const WISHES = [["mornings", "Des matinées"], ["afternoons", "Des après-midi"], ["days", "Des jours entiers"]] as const;
interface Run {
  day: number;
  at: number;
  long: number;
}
const LUNCH = [7, 8];
/** Les moments libres d'une semaine : ce qui reste entre deux réunions, et le déjeuner s'il compte. */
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
/** Un moment vaut sa longueur au carré : quatre heures d'un coup valent mieux que huit demi-heures. Le souhait pèse sur les heures qu'il vise. */
function worth(free: readonly Run[], wish: Wish): number {
  if (wish === "days") return WEEK.reduce((sum, _, day) => sum + free.reduce((all, run) => all + (run.day === day ? run.long : 0), 0) ** 3 / 20, 0) + free.reduce((sum, { long }) => sum + long ** 2 / 10, 0);
  return free.reduce((sum, { at, long }) => {
    let weight = 0;
    for (let k = at; k < at + long; k++) weight += (wish === "mornings" ? k < 7 : k > 8) ? 3 : 1;
    return sum + long * weight;
  }, 0);
}
/** Les plus longues d'abord, chacune là où elle abîme le moins. Puis trois tours, pour celles qui trouveraient mieux. */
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
const spell = (halves: number) => (halves === 1 ? "30\u00a0min" : `${Math.floor(halves / 2)}\u00a0h${halves % 2 ? "\u00a030" : ""}`);

// --- L'eau -----------------------------------------------------------------
type Basin = readonly [x: number, y: number, w: number, h: number];
/** Une rive : un rectangle très arrondi, dessiné d'une main qui tremble un peu. `inset` : la distance au bord. Chaque point tire la courbe, qui passe par le milieu suivant. */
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
  // Les lignes d'eau des vieilles cartes : serrées au bord, de plus en plus rares au large. Plus le temps est long, plus il y en a.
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
    // Une flaque se vide, un lac se remplit : on ne fait pas glisser de l'eau.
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
      // À partir de trois heures et demie, il y a assez d'eau pour un bateau.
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
              <p className="flex items-baseline justify-between gap-4 text-[1.125rem]"><b className="font-semibold">{side ? "La même, défendue" : "La semaine reçue"}</b><span className="text-(--soft)">{free.length} {side ? (free.length > 1 ? "plans d’eau" : "plan d’eau") : "flaques"}</span></p>
              <div aria-hidden className="mt-3 grid grid-cols-5 text-center text-[1rem] text-(--soft)">{WEEK.map((name) => <span key={name}>{name}</span>)}</div>
              <div ref={(el) => { plots.current[side] = el; }} role="img" aria-label={`${side ? "Semaine défendue" : "Semaine reçue"}\u00a0: ${meets.length} réunions, ${free.length} moments libres, le plus long de ${spell(best)}.`} className="relative mt-2 h-[25rem] rounded-[10px]">
                {lunch && WEEK.map((name, day) => <span key={name} style={{ left: `${day * 20}%`, top: `${(7 / CELLS) * 100}%`, height: `${(2 / CELLS) * 100}%` }} className="absolute grid w-1/5 place-items-center text-[0.875rem] text-(--soft)">{day === 2 && "déjeuner"}</span>)}
                {meets.map(({ name, long, day, at, fixed }, i) => (
                  <span key={i} style={{ left: `calc(${day * 20}% + 2px)`, top: `calc(${(at / CELLS) * 100}% + 1px)`, height: `calc(${(long / CELLS) * 100}% - 2px)` }} className={join("absolute flex w-[calc(20%-4px)] items-center overflow-hidden rounded-[6px] border-[1.5px] px-1.5 text-[0.875rem] leading-none font-semibold transition-[left,top] duration-700 ease-[cubic-bezier(0.3,0.9,0.2,1)] motion-reduce:transition-none max-sm:px-0.5 max-sm:text-[0.75rem] sm:px-2.5", fixed ? "border-(--ink) bg-(--ink) text-(--paper)" : "border-(--ink) bg-(--card)")}>{name}</span>
                ))}
              </div>
              <p className="mt-5 flex items-baseline gap-3 border-t-2 border-(--ink) pt-4"><b className="text-[clamp(2.25rem,4.6vw,3.75rem)] leading-none font-[600] tracking-[-0.045em] tabular-nums">{spell(best)}</b><span className="max-w-[12em] text-[1.0625rem] leading-tight text-(--soft)">{side ? "sans personne, au mieux" : "au mieux, avant qu’on frappe"}</span></p>
            </div>
          );
        })}
      </div>
      <div className="mt-12 grid items-center gap-x-14 gap-y-5 rounded-(--round) bg-(--card) p-6 sm:p-7 lg:grid-cols-[auto_1fr_15rem]">
        <Choice label="Ce que Trêve défend en premier" options={WISHES} value={wish} onChange={setWish} />
        <Dial label="Réunions acceptées" shown={String(many)} value={many} min={3} max={MEETS.length} onChange={setMany} />
        <Flip label="Déjeuner à table" on={lunch} onChange={setLunch} />
        <p aria-live="polite" className="text-[1.0625rem] text-(--soft) lg:col-span-3">Le même nombre de réunions, les mêmes {spell(total)} d’eau de chaque côté. Seuls les blocs clairs ont bougé. Les foncés sont des clients.</p>
      </div>
    </div>
  );
}

/** Un après-midi, une réunion d'une demi-heure, et le temps qu'il faut pour s'y remettre. Le calcul tient en une soustraction. */
function Dam() {
  const [at, setAt] = useState(4);
  const [warm, setWarm] = useState(20);
  const pieces = [at * 30, (7 - at) * 30];
  const real = pieces.map((piece) => Math.max(0, piece - warm));
  const useful = real.reduce((sum, piece) => sum + piece, 0);
  const cost = 240 - warm - useful;
  const clock = (halves: number) => `${14 + Math.floor(halves / 2)}\u00a0h${halves % 2 ? "\u00a030" : ""}`;
  const time = (minutes: number) => {
    const [h, m] = [Math.floor(minutes / 60), minutes % 60];
    return h ? `${h}\u00a0h${m ? `\u00a0${String(m).padStart(2, "0")}` : ""}` : `${m}\u00a0min`;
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
        <Title className="max-w-[15em]">Une demi-heure ne coûte pas une demi-heure</Title>
        <Lead className="mt-5">Posez-la où vous voulez dans l’après-midi. Elle ne prend jamais plus de place. Elle coupe plus ou moins mal.</Lead>
        <div aria-hidden className="mt-12 flex h-32 gap-1 sm:h-40">
          {water(pieces[0] ?? 0, 0)}
          <span className="grid h-full w-[12.5%] shrink-0 place-items-center rounded-[6px] border-[1.5px] border-(--ink) bg-(--paper) text-[1rem] font-semibold max-sm:text-[0.75rem]">Point</span>
          {water(pieces[1] ?? 0, 1)}
        </div>
        <div aria-hidden className="mt-2 flex justify-between text-[1rem] text-(--soft)">{[0, 2, 4, 6, 8].map((halves) => <span key={halves}>{clock(halves)}</span>)}</div>
        <div className="mt-8 grid items-start gap-x-14 gap-y-6 lg:grid-cols-[1fr_1fr_1.2fr]">
          <Dial label="Le point commence à" shown={clock(at)} value={at} min={0} max={7} onChange={setAt} />
          <Dial label="Pour vous y remettre, il vous faut" shown={`${warm}\u00a0min`} value={warm} min={0} max={45} step={5} onChange={setWarm} />
          <p aria-live="polite" className="text-[clamp(1.25rem,2.1vw,1.5rem)] leading-snug font-semibold tracking-[-0.015em]">Cette demi-heure vous coûte {time(cost)}. <span className="font-normal text-(--soft)">Il reste {time(useful)} de vrai travail{real.every(Boolean) ? ", en deux fois" : ", d’un seul tenant"}.</span></p>
        </div>
      </div>
    </section>
  );
}

/** Un lac de vieille carte, pour les pages calmes : des rives l'une dans l'autre, jusqu'au milieu. */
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
      {/* Trois liens : à quatre, une tablette couperait le bouton en deux. */}
      <NavSplit name="Trêve" mark={sign} links={LINKS.filter(([, to]) => to !== "#fonctions")} act={["Demander une trêve", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-6 pb-(--air) sm:px-8 lg:px-12">
          <div className="mx-auto max-w-(--wide)">
            <div className="mb-12 grid items-end gap-x-16 gap-y-6 lg:grid-cols-2">
              <h1 className="text-[clamp(3.25rem,6.5vw,5.85rem)] leading-[0.94] font-[620] tracking-[-0.055em]"><span className="whitespace-nowrap">Rendez-vous</span> vos <span className="whitespace-nowrap">après-midi</span></h1>
              <div>
                <p className="max-w-[28em] text-[1.1875rem] leading-relaxed">Le temps libre d’une semaine n’a pas disparu. Il est en flaques, entre deux réunions. Trêve déplace ce qui peut l’être, et les flaques font un lac.</p>
                <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Demander une trêve</Go><Go kind="bare" href="#barrage" className="decoration-(--soft)!">Ce que coûte une demi-heure</Go></p>
              </div>
            </div>
            <Weeks />
          </div>
        </section>
        <Dam />
        <ProofStories
          tone="tint"
          title="Cessez-le-feu"
          stories={[
            { who: "Agence Marronnier", before: "Quatorze personnes, un point quotidien, et le vrai travail après le dîner.", after: "Le point est lundi et jeudi. Le mercredi appartient à celles qui dessinent." },
            { who: "Greffe de Val-Joyeux", before: "Des réunions placées par ceux qui n’y viennent pas.", after: "Trêve répond à leur place\u00a0: oui, mais mardi, à la suite des trois autres." },
            { who: "Loïs Embarek, compositrice", before: "Des heures libres, jamais deux de suite.", after: "Un quatuor en six semaines. Le deuxième violon est un peu long." },
          ]}
          note="Exemples inventés&nbsp;: ni l’agence, ni le greffe, ni le quatuor n’existent."
        />
        <Rows
          title="Ce que Trêve défend"
          items={[
            { title: "Un lac ne se traverse pas", text: "Votre temps de fond apparaît occupé dans l’agenda des autres. S’il ne reste vraiment rien d’autre, Trêve vous demande avant d’ouvrir une brèche.", figure: <Scene><Mere basin={[70, 40, 380, 240]} className="fill-(--tint)/20" /><rect x="176" y="136" width="168" height="48" rx="24" className="fill-(--ink) stroke-none" /><text x="260" y="166" textAnchor="middle" className={join(plaque, "fill-(--paper)")}>Pas avant 16&nbsp;h&nbsp;30</text></Scene> },
            { title: "Les réunions se serrent", text: "Quand trois points internes peuvent se suivre, ils se suivent. Personne ne se souvient d’un point placé à 15\u00a0h\u00a015.", figure: <Scene>{["Point", "Revue", "Équipe"].map((name, i) => <g key={name}><rect x="54" y={52 + i * 74} width="150" height="64" rx="8" className="fill-(--paper)" /><text x="74" y={90 + i * 74} className={join(plaque, "fill-(--ink)")}>{name}</text></g>)}<Mere basin={[228, 46, 244, 226]} className="fill-(--tint)/20" /></Scene> },
            { title: "Le trajet, la pause et le café", text: "Un rendez-vous dehors a deux rives\u00a0: y aller, en revenir. Trêve les dessine. Votre collègue de Lyon ne le fait jamais.", figure: <Scene><path d="M30 214c70-70 120 40 200-20s120-120 260-80" className="[stroke-dasharray:3_9] [stroke-linecap:round]" /><Mere basin={[40, 40, 150, 110]} className="fill-(--tint)/20" /><rect x="214" y="166" width="118" height="62" rx="8" className="fill-(--ink)" /><text x="273" y="203" textAnchor="middle" className={join(plaque, "fill-(--paper)")}>Client</text><Mere basin={[350, 176, 134, 110]} className="fill-(--tint)/20" /></Scene> },
          ]}
        />
        <FaqSplit
          tone="card"
          title="Conditions de la trêve"
          items={[
            ["Que verront mes collègues\u00a0?", "Ils voient «\u00a0occupé\u00a0», comme pour un rendez-vous. Si vous dormez, cela ne regarde que vous."],
            ["Et si mon chef insiste\u00a0?", "Il peut. Trêve lui propose d’abord trois autres moments, et note combien de fois il a dit non. Vous choisissez de le montrer ou pas."],
            ["Comment choisit-elle\u00a0?", "Un moment vaut sa longueur au carré, et compte triple aux heures que vous préférez. Elle essaie toutes les places et garde la meilleure. Pour des jours entiers, elle compte à la journée. Le haut de la page ne fait pas autre chose."],
            ["Pourquoi ce nom\u00a0?", "La plus célèbre est celle des confiseurs\u00a0: fin 1874, les députés s’accordèrent pour ne pas se disputer pendant les fêtes. Les pâtissiers en profitèrent, l’expression est restée."],
          ]}
        />
        <PlanLines
          title="Le prix du calme"
          modes={["Au mois", "À l’année"]}
          rows={[
            { name: "Seul", text: "Une semaine défendue, un seul souhait à la fois.", prices: ["0\u00a0€", "0\u00a0€"] },
            { name: "À l’abri", text: "Tous vos agendas, les trajets, les habitudes qui reviennent, et autant de semaines que voulu.", prices: ["8\u00a0€ par mois", "6\u00a0€ par mois"] },
            { name: "En équipe", text: "Les réunions se cherchent un moment qui n’abîme personne. Avec un vote quand il n’y en a pas.", prices: ["11\u00a0€ par personne", "9\u00a0€ par personne"] },
          ]}
          act="Demander une trêve"
          note="À l’année, la facture arrive en une fois, entre Noël et le jour de l’An."
        />
        <EndBand
          tone="ink"
          title="Il reste de l’eau dans votre semaine"
          lead="Le premier lac est gratuit. Le bateau est fourni."
          act={["Regarder ma semaine", "#demo"]}
          art={<svg viewBox="0 0 560 420" aria-hidden className="pointer-events-none absolute -right-10 -bottom-40 w-[36rem] fill-none stroke-(--ink) stroke-[1.4] max-lg:hidden"><Mere basin={[10, 10, 540, 400]} /></svg>}
        />
      </main>
      <FootLine name="Trêve" mark={sign} links={LINKS} note="Page de démonstration. Trêve, ses clients et ses tarifs sont imaginaires, les deux semaines aussi. Le rangement est calculé pour de vrai, à chaque réglage, par un petit algorithme qui tient dans la page." />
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

/** Oui ou non. Toute la ligne répond. */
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

/** Une dernière phrase, un bouton. Le bandeau porte l'accent. */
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

const Fold = ({ item: [question, answer], className }: { item: Answer; className?: string }) => (
  <details className={join("group", className)}>
    <summary className={join(RING, "flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-[4px] py-4 text-[1.125rem] font-semibold [&::-webkit-details-marker]:hidden")}>
      {question}
      <Glyph name="plus" className="transition-[rotate] duration-200 group-open:rotate-45" />
    </summary>
    <p className="max-w-[42em] pb-6 leading-relaxed text-(--soft)">{answer}</p>
  </details>
);

/** Le titre à gauche, les questions à droite, repliées. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** De grandes rangées, l'image d'un côté puis de l'autre. */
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

/** Au mois ou à l'année : deux façons de payer la même chose, en lignes. */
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

/** Trois histoires, l'une à côté de l'autre : un nom, ce qui coinçait, ce qui a changé. */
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
