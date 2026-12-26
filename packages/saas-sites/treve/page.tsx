"use client";

import { useRef, useState, type ReactNode } from "react";
import { EndBand, FootLine } from "../kit/end";
import { FaqSplit } from "../kit/faq";
import { Rows } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavSplit, type Way } from "../kit/nav";
import { Choice, Dial, Flip, Go, Lead, Title } from "../kit/parts";
import { PlanLines } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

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
