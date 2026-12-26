"use client";

import { useRef, useState, type ReactNode } from "react";
import { EndPoster, FootColumns } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Bento } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavSplit } from "../kit/nav";
import { Dial, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanSingle } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#fff1e6",
  card: "#fffaf5",
  ink: "#1f2d1b",
  soft: "#59634f",
  line: "#eed6c2",
  tint: "#2a7331",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 24,
  press: 14,
  weight: 700,
  track: -0.045,
  lead: 1,
  size: 3.75,
  wide: 78,
};

type Ink = CanvasRenderingContext2D;
type Dot = readonly [number, number];
/** Un hasard qui rend toujours la même plante. */
function dice(seed: number) {
  let n = seed;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
/** Le verre : le bas à zéro, le bord à 350 au-dessus, l'eau à 262. */
const wall = (y: number) => 86 + (-y / 350) * 20;
const WATER = -262;
/** Les racines. Chacune cherche son chemin vers le bas, évite la paroi et se couche au fond. */
const ROOTS = (() => {
  const roll = dice(29);
  const all: { points: Dot[]; from: number; wide: number }[] = [];
  const wander = (x: number, y: number, angle: number, steps: number, from: number, wide: number, deep: number) => {
    const points: Dot[] = [[x, y]];
    let [px, py, turn] = [x, y, angle];
    for (let i = 0; i < steps; i++) {
      turn += (roll() - 0.5) * 0.62 + (Math.PI / 2 - turn) * 0.035;
      if (Math.abs(px) > wall(py) - 22) turn += px > 0 ? 0.42 : -0.42;
      px = Math.max(12 - wall(py), Math.min(wall(py) - 12, px + Math.cos(turn) * 7));
      // Le fond est rond : chaque racine s’y couche à sa profondeur.
      py = Math.min(deep * Math.sqrt(1 - Math.min(1, px / wall(-20)) ** 2) - 22 - roll() * 2, py + Math.sin(turn) * 7);
      points.push([px, py]);
      if (wide > 2 && i > 3 && roll() < 0.24) wander(px, py, turn + (roll() < 0.5 ? -1 : 1) * (0.6 + roll() * 0.5), 4 + Math.floor(roll() * 9), from + ((1 - from) * i) / steps, 1.3, deep + roll() * 4 - 2);
    }
    all.push({ points, from, wide });
  };
  for (let i = 0; i < 11; i++) wander(-9 + (i % 3) * 3, -128 - (i % 5) * 13, Math.PI * (0.12 + (i / 10) * 0.76), 20 + Math.floor(roll() * 22), (i % 5) * 0.09, 3.6, ((i * 7) % 11) * 2 - 11);
  return all;
})();

const smooth = (from: number, to: number, at: number) => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const blend = (a: string, b: string, part: number) => `color-mix(in oklab, ${a}, ${b} ${Math.round(part * 100)}%)`;
/** La tige, du talon à la pointe. Elle s'allonge avec la croissance. */
function stem(t: number, tall: number): Dot {
  const [a, b, c, d] = [[-6, -118], [-20, -250], [26, -330], [22 + tall * 34, -450 - tall * 78]] as const;
  const u = 1 - t;
  const mix = (i: 0 | 1) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  return [mix(0), mix(1)];
}
/** Une feuille en cœur : deux moitiés, l'une à la lumière. `open` la déplie, `ill` la jaunit et la fait tomber. */
function leaf(c: Ink, [x, y]: Dot, turn: number, long: number, open: number, ill: number, shade = false) {
  if (open < 0.02) return;
  const [l, w] = [long * (0.5 + 0.5 * open), long * 0.86 * open];
  const side = Math.cos(turn) < 0 ? -1 : 1;
  c.save();
  c.translate(x, y);
  c.rotate(turn + side * ill * 0.95);
  const stalk = long * 0.42;
  c.lineWidth = 4;
  c.strokeStyle = shade ? c.fillStyle : blend("#6a9a45", "#a98b3a", ill);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(stalk * 0.6, -side * long * 0.1, stalk, 0);
  c.stroke();
  c.translate(stalk, 0);
  const half = (sign: number) => {
    c.beginPath();
    c.moveTo(l * 0.02, 0);
    c.bezierCurveTo(-l * 0.2, sign * w * 0.24, 0, sign * w * 0.6, l * 0.34, sign * w * 0.5);
    c.bezierCurveTo(l * 0.62, sign * w * 0.42, l * 0.84, sign * w * 0.12, l, 0);
    c.closePath();
    c.fill();
  };
  if (shade) {
    half(1);
    half(-1);
  } else {
    const [lit, dark] = [blend(blend("#c0e07a", "#58a64c", open), "#e3c55c", ill), blend(blend("#9ccb58", "#2f7d38", open), "#b98c33", ill)];
    c.fillStyle = side > 0 ? lit : dark;
    half(-1);
    c.fillStyle = side > 0 ? dark : lit;
    half(1);
    c.strokeStyle = blend("#d5efb0", "#f5e3a8", ill);
    c.lineWidth = Math.max(0.8, long * 0.014);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(l * 0.95, 0);
    for (let i = 1; i < 6; i++) for (const sign of [-1, 1]) {
      c.moveTo(l * (i * 0.15 - 0.02), 0);
      c.quadraticCurveTo(l * (i * 0.15 + 0.08), sign * w * 0.16, l * (i * 0.15 + 0.16), sign * w * (0.42 - i * 0.065));
    }
    c.globalAlpha = 0.6;
    c.stroke();
  }
  c.restore();
}
/** Où s'attachent les feuilles, dans quel sens, leur taille, et à quel moment elles s'ouvrent. */
const LEAVES = [[0.6, 3.55, 92, -1, 0], [0.74, -0.42, 112, -1, 0], [0.86, 3.9, 98, 0.28, 0.5], [0.95, -0.72, 96, 0.52, 0.76], [1, 4.75, 74, 0.74, 1]] as const;

/** Une bouture dans son verre, posée à l'origine. `grown` va de 0 à 1, `ill` aussi. */
function plant(c: Ink, grown: number, ill: number, time: number) {
  const tall = smooth(0.2, 1, grown);
  const sway = (i: number) => Math.sin(time * 0.8 + i * 1.7) * 0.022;
  const foliage = (shade: boolean) => LEAVES.forEach(([t, turn, long, from, to], i) => leaf(c, stem(t, tall), turn + sway(i), long, from < 0 ? 1 : smooth(from, to, grown), ill * (0.55 + (i % 3) * 0.22), shade));
  // L'ombre du feuillage, décalée sur le mur.
  c.save();
  c.translate(46, 26);
  c.fillStyle = "#f6dcc6";
  foliage(true);
  c.restore();
  // Le verre, vu par derrière.
  const rim = (y: number, from = 0, to = Math.PI * 2, back = false) => c.ellipse(0, y, wall(y), wall(y) * 0.16, 0, from, to, back);
  c.fillStyle = "rgb(255 255 255 / 0.36)";
  c.beginPath();
  c.moveTo(-wall(-350), -350);
  c.lineTo(-wall(-8), -8);
  rim(-8, Math.PI, 0, true);
  c.lineTo(wall(-350), -350);
  rim(-350, 0, Math.PI, true);
  c.fill();
  // L'eau, puis ce qu'elle contient. Le regard y dévie : tige plus large, un peu de côté.
  c.save();
  c.beginPath();
  c.moveTo(-wall(WATER) + 6, WATER);
  c.lineTo(-wall(-20) + 6, -20);
  c.ellipse(0, -20, wall(-20) - 6, 12, 0, Math.PI, 0, true);
  c.lineTo(wall(WATER) - 6, WATER);
  c.ellipse(0, WATER, wall(WATER) - 6, 15, 0, 0, Math.PI, true);
  c.closePath();
  const deep = c.createLinearGradient(-90, WATER, 90, 0);
  deep.addColorStop(0, blend("#d3efe4", "#d9cda0", ill));
  deep.addColorStop(1, blend("#8fcfbd", "#a48f55", ill));
  c.fillStyle = deep;
  c.globalAlpha = 0.72;
  c.fill();
  c.globalAlpha = 1;
  c.clip();
  c.lineCap = "round";
  c.lineJoin = "round";
  const reach = smooth(0, 0.72, grown) * (1 - ill * 0.35);
  const strand = (points: Dot[], end: number, wide: number, dye: string, slip: number) => {
    c.strokeStyle = dye;
    const parts = wide > 2 ? 3 : 1;
    for (let part = 0; part < parts; part++) {
      const [a, b] = [Math.floor((end * part) / parts), Math.ceil((end * (part + 1)) / parts)];
      if (b <= a) continue;
      c.lineWidth = wide * (1 - part * 0.27);
      c.beginPath();
      points.slice(a, b + 1).forEach(([x, y], i) => (i ? c.lineTo(x + slip, y + slip) : c.moveTo(x + slip, y + slip)));
      c.stroke();
    }
  };
  for (const [dye, slip] of [[blend("#5d9c86", "#6f5a2c", ill), 1.6], [blend("#fffdf3", "#b58a4a", ill), 0]] as const)
    for (const { points, from, wide } of ROOTS) strand(points, Math.max(0, (reach - from) / (1 - from)) * (points.length - 1), wide, dye, slip);
  const trunk = (from: number, to: number, wide: number, dye: string, slip = 0) => {
    c.strokeStyle = dye;
    c.lineWidth = wide;
    c.beginPath();
    for (let i = 0; i <= 24; i++) c.lineTo(stem(from + ((to - from) * i) / 24, tall)[0] + slip, stem(from + ((to - from) * i) / 24, tall)[1]);
    c.stroke();
  };
  trunk(0, 0.42, 13, blend("#5f9150", "#8c7436", ill), 6);
  trunk(0, 0.42, 4, blend("#9cc47c", "#c2a55e", ill), 3);
  c.restore();
  // La surface, puis tout ce qui dépasse.
  c.beginPath();
  c.ellipse(0, WATER, wall(WATER) - 6, 15, 0, 0, Math.PI * 2);
  c.fillStyle = "rgb(255 255 255 / 0.5)";
  c.fill();
  c.strokeStyle = "rgb(255 255 255 / 0.95)";
  c.lineWidth = 1.5;
  c.stroke();
  c.lineCap = "round";
  trunk(0.385, 1, 10, blend("#578a3c", "#927a35", ill));
  trunk(0.385, 1, 3, blend("#94c066", "#c7ac5c", ill), -2);
  foliage(false);
  // Le verre, vu par devant : ses bords, deux reflets, et son fond épais.
  c.strokeStyle = "rgb(62 104 92 / 0.42)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-wall(-350), -350);
  c.lineTo(-wall(-8), -8);
  rim(-8, Math.PI, 0, true);
  c.moveTo(wall(-8), -8);
  c.lineTo(wall(-350), -350);
  c.stroke();
  c.beginPath();
  rim(-350);
  c.stroke();
  c.beginPath();
  c.ellipse(0, -20, wall(-20) - 6, 12, 0, 0, Math.PI);
  c.stroke();
  for (const [x, wide, alpha] of [[-0.8, 9, 0.75], [-0.66, 3.5, 0.6], [0.82, 5, 0.5]] as const) {
    c.strokeStyle = `rgb(255 255 255 / ${alpha})`;
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(x * wall(-326), -322);
    c.lineTo(x * wall(-60), -50);
    c.stroke();
  }
}

/** Inès ouvre un message par semaine : `beat` dit combien de fois on dépasse ce rythme. */
const BEAT = 7;
const vigour = (every: number) => (BEAT / every) * Math.exp(1 - BEAT / every);
const rotted = (every: number, weeks: number) => Math.min(1, Math.max(0, ((BEAT / every - 2) * weeks) / 14));
const STAGES = [["Elle lit", "Des racines", 0.15], ["Elle essaie", "Une feuille", 0.4], ["Elle achète", "Une autre", 0.7], ["Elle en parle", "Une bouture à son tour", 0.97]] as const;
const fr = (n: number, digits = 1) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

/** La fenêtre, le verre et la tablette. Le titre est posé contre le même mur. */
function Sill({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shown = useRef({ grown: 0, ill: 0 });
  const [every, setEvery] = useState(7);
  const [weeks, setWeeks] = useState(6);
  const force = vigour(every);
  const grown = Math.min(1, (force * weeks) / 12);
  const ill = rotted(every, weeks);
  useDrawing(stage, (c, { width: w, height: h, time, delta, still }) => {
    const ease = still ? 1 : 1 - Math.exp(-delta * 1.7);
    shown.current.grown += (grown - shown.current.grown) * ease;
    shown.current.ill += (ill - shown.current.ill) * ease;
    const k = Math.min(w / 560, h / 690);
    c.setTransform(k, 0, 0, k, w / 2 - 34 * k, h - 46 * k);
    // Le soleil par la fenêtre : quatre carreaux couchés sur le mur.
    c.fillStyle = "rgb(255 255 255 / 0.62)";
    for (const [x, y] of [[-218, -560], [-46, -596], [-218, -330], [-46, -366]] as const) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 158, y - 33);
      c.lineTo(x + 158, y + 182);
      c.lineTo(x, y + 215);
      c.fill();
    }
    // Sur la tablette, l'ombre du verre et la lumière qui l'a traversé.
    const cast = (x: number, size: number) => {
      c.fillStyle = "rgb(122 72 30 / 0.2)";
      c.beginPath();
      c.ellipse(x + 40 * size, 4, 132 * size, 15 * size, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgb(255 255 240 / 0.75)";
      c.beginPath();
      c.ellipse(x + 96 * size, 7, 40 * size, 6 * size, 0.04, 0, Math.PI * 2);
      c.fill();
    };
    cast(0, 1);
    plant(c, shown.current.grown, shown.current.ill, time);
    const gift = smooth(0.93, 1, shown.current.grown) * (1 - shown.current.ill);
    if (gift > 0.02) {
      cast(212, 0.38 * gift);
      c.translate(212, 6);
      c.scale(0.4 * gift, 0.4 * gift);
      plant(c, 0.2 * gift, 0, time + 3);
    }
    return true;
  });
  useTour(host, [
    [2200, () => setWeeks(12)],
    [3400, () => setEvery(2)],
    [3600, () => setEvery(7)],
  ], 0.3);
  // La semaine où la pourriture passe six dixièmes : au-delà, plus aucune étape ne se coche.
  const dead = BEAT / every > 2 ? 8.4 / (BEAT / every - 2) : Infinity;
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) lg:grid-cols-[1.05fr_1fr]">
      {children}
      <div ref={stage} role="img" aria-label={`Une bouture dans un verre d’eau. ${ill > 0.5 ? "Elle pourrit." : grown > 0.95 ? "Elle a donné une autre bouture." : grown > 0.4 ? "Elle a des racines et une feuille neuve." : "Ses racines commencent."}`} className="relative z-10 h-[27rem] max-lg:-mb-10 sm:h-[32rem] lg:col-start-2 lg:row-start-1 lg:-mt-14 lg:-mb-12 lg:h-[43rem]" />
      <div className="relative -mx-5 bg-[#f8d9bf] px-5 pt-14 pb-10 shadow-[inset_0_6px_0_#fdebdb,inset_0_9px_0_#eec4a0] sm:-mx-8 sm:px-8 lg:col-span-2 lg:-mx-[calc(50vw-50%)] lg:px-[calc(50vw-50%)] lg:pt-16 [--line:#dfb18a] [--soft:#574c39]">
        <div className="grid gap-x-14 gap-y-3 lg:grid-cols-[1fr_1fr_1.15fr]">
          <Dial label="Vous écrivez à Inès" shown={every === 1 ? "chaque jour" : `tous les ${every} jours`} value={every} min={1} max={30} onChange={setEvery} />
          <Dial label="Depuis" shown={weeks === 0 ? "aujourd’hui" : weeks === 1 ? "une semaine" : `${weeks} semaines`} value={weeks} min={0} max={16} onChange={setWeeks} />
          <p aria-live="polite" className="text-[0.9375rem] leading-relaxed">
            Elle ouvre un message par semaine&nbsp;: vous êtes à {every === BEAT ? "" : `${fr(BEAT / every)} fois `}son rythme. <span className="whitespace-nowrap">Vigueur = {fr(BEAT / every, 2)} × e<sup>1 − {fr(BEAT / every, 2)}</sup> = <b className="font-semibold">{fr(force, 2)}</b></span>. {ill > 0.4 ? <b className="font-semibold">Trop d’eau&nbsp;: elle se désabonne.</b> : force > 0.9 ? "On ne fait pas mieux que 1." : every > BEAT ? "Elle pousse, mais elle vous oublie." : "Un peu trop, un peu trop vite."}
          </p>
        </div>
        <ol className="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 lg:grid-cols-4">
          {STAGES.map(([what, sign, need]) => {
            const when = Math.ceil((need * 12) / force);
            const on = grown >= need && ill < 0.6;
            return (
              <li key={what} className={join("border-t-2 pt-3 transition-colors duration-300 motion-reduce:transition-none", on ? "border-(--tint)" : "border-(--line)")}>
                <p className="flex items-center gap-2 text-[1.125rem] font-semibold">{on && <Glyph name="check" className="text-(--tint)" />}{what}</p>
                <p className="text-(--soft)">{sign}, {when < dead ? `semaine ${when}` : "jamais à ce rythme"}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const Sprig = ({ up, className }: { up: boolean; className?: string }) => (
  <svg viewBox="0 0 60 84" aria-hidden className={join("h-21 w-15", !up && "lg:-scale-y-100", className)}>
    <path d="M30 84C30 70 28 64 28 56" fill="none" stroke="#6a9a45" strokeWidth="4" />
    <path d="M28 58C6 56 2 34 10 20 16 9 24 4 30 1z" fill="#58a64c" />
    <path d="M28 58C52 56 56 32 48 19 42 9 36 4 30 1z" fill="#2f7d38" />
    <path d="M29 56L30 8M29 46l-14-9M29 46l15-10M29 34l-13-9M29 34l14-10" fill="none" stroke="#d5efb0" strokeOpacity="0.65" strokeWidth="1.4" />
  </svg>
);
/** Une année d'Inès sur une seule tige. Trois équipes y ont posé une feuille, aucune n'a la sienne. */
const YEAR = [
  ["Mars", "Lit un article sur les terrasses au nord", "Lettre"],
  ["Avril", "S’abonne, et répond au premier message", "Lettre"],
  ["Mai", "Passe à la boutique, repart les mains vides", "Boutique"],
  ["Juin", "Achète deux jardinières et du terreau", "Boutique"],
  ["Août", "Demande pourquoi ses feuilles jaunissent", "Aide"],
  ["Octobre", "Revient avec sa voisine", "Boutique"],
] as const;
const Vine = () => (
  <Part name="extra" tone="card" className="overflow-hidden">
    <Title className="max-w-[15em]">Une seule tige pour toute la maison</Title>
    <Lead className="mt-5">La lettre, la boutique et l’aide écrivent au même endroit. Quand Inès appelle, on sait déjà pour les jardinières.</Lead>
    <div className="relative mt-12">
      <svg viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden className="absolute top-1/2 h-15 w-[calc(100%+50vw)] -translate-y-1/2 fill-none max-lg:hidden"><path d="M0 34C160 6 260 52 420 30S700 8 820 32s240 18 380-6" stroke="#6a9a45" strokeWidth="6" vectorEffect="non-scaling-stroke" /></svg>
      <span aria-hidden className="absolute inset-y-2 start-7 w-1.5 rounded-full bg-[#6a9a45] lg:hidden" />
      <ol className="relative grid gap-y-6 lg:grid-cols-6 lg:gap-x-5">
        {YEAR.map(([month, what, who], i) => (
          <li key={month} className={join("grid grid-cols-[4.5rem_1fr] items-center gap-x-4 lg:flex lg:h-[29rem] lg:flex-col lg:items-start", i % 2 ? "lg:justify-start lg:pt-[14.5rem]" : "lg:justify-end lg:pb-[14.5rem]")}>
            <Sprig up={i % 2 === 0} className={i % 2 ? "" : "lg:order-2"} />
            <p className="leading-snug lg:py-3"><b className="block text-[1.25rem] font-semibold">{month}</b>{what}<span className="mt-1 block text-(--soft)">{who}</span></p>
          </li>
        ))}
      </ol>
    </div>
  </Part>
);

/** Combien de fois Inès a ouvert, jour par jour. Le plus haut décide de l'envoi suivant. */
const OPENS = [["lun.", 1], ["mar.", 2], ["mer.", 1], ["jeu.", 6], ["ven.", 2], ["sam.", 3], ["dim.", 4]] as const;
const top = OPENS.reduce((best, day) => (day[1] > best[1] ? day : best));
const Week = () => (
  <div className="flex h-40 items-end gap-1 min-[23rem]:gap-2 sm:gap-4">
    {OPENS.map(([day, times]) => <div key={day} className="flex flex-1 flex-col items-center gap-2 text-[0.8125rem] min-[23rem]:text-[0.9375rem]"><span className="tabular-nums">{times}</span><span className={join("w-full rounded-t-[999px]", day === top[0] ? "bg-(--tint)" : "bg-(--line)")} style={{ height: `${times * 15}px` }} /><span className={day === top[0] ? "font-semibold" : "text-(--soft)"}>{day}</span></div>)}
  </div>
);
function Leave() {
  const [on, setOn] = useState(true);
  return <div className="rounded-(--press) border border-(--line) bg-(--paper) px-4 py-2"><Flip label="La lettre du jeudi" on={on} onChange={setOn} /><p aria-live="polite" className="pb-2 text-[0.9375rem] text-(--soft)">{on ? "Vous la recevez. Un geste pour arrêter." : "C’est fini. Pas de «\u00a0êtes-vous sûre\u00a0?\u00a0»."}</p></div>;
}
const Held = () => (
  <ul className="grid gap-2 text-[0.9375rem]">
    <li className="rounded-(--press) border border-(--line) bg-(--paper) px-4 py-3"><b className="font-semibold">La boutique</b>, 9&nbsp;h. Envoyé.</li>
    <li className="rounded-(--press) border border-dashed border-(--soft) px-4 py-3 text-(--soft)"><b className="font-semibold">La lettre</b>, 11&nbsp;h. Attend jeudi.</li>
  </ul>
);
const Quote = () => <p className="rounded-(--press) bg-(--tint) p-5 text-[1.125rem] leading-snug text-(--on-tint)">Inès, vos feuilles jaunissent&nbsp;? C’est souvent trop d’eau. Attendez que la terre soit sèche sur deux doigts, puis écrivez-nous.</p>;

export function BouturePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M12 22V11" stroke="#6a9a45" strokeWidth="2.5" strokeLinecap="round" /><path d="M12 13C5 13 2 9 2 3c7 0 10 4 10 10z" fill="#58a64c" /><path d="M12 11c0-5 3-8 10-8 0 6-4 8-10 8z" fill="#2a7331" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance [&>header_a]:whitespace-nowrap">
      <NavSplit name="Bouture" mark={mark} links={[["Le verre", "#demo"], ["Les soins", "#fonctions"], ["Tarif", "#tarifs"], ["Questions", "#questions"]]} act={["Mettre en eau", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-6 sm:px-8 lg:px-12">
          <Sill>
            <div className="self-center lg:pb-10">
              <h1 className="text-[clamp(3.25rem,8vw,7rem)] leading-[0.88] font-(--title-weight) tracking-[-0.06em]">Laissez-leur le temps de prendre</h1>
              <Lead className="mt-7">Bouture écrit à vos contacts au rythme où ils lisent, les accompagne jusqu’à l’achat, et répond encore après. Une relation prend racine ou pourrit&nbsp;: tout dépend de ce que l’on verse.</Lead>
              <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Mettre en eau</Go><Go kind="bare" href="#fonctions">Voir les soins</Go></p>
            </div>
          </Sill>
        </section>
        <Vine />
        <Bento
          title="Arroser moins, regarder plus"
          spans={["md:col-span-4", "md:col-span-2", "md:col-span-2", "md:col-span-4"]}
          items={[
            { title: "Le jeudi, parce qu’elle ouvre le jeudi", text: "Bouture regarde quand chacun ouvre, et n’écrit qu’à ce moment-là. Dix-neuf messages d’Inès ont suffi pour le savoir.", figure: <Week /> },
            { title: "Jamais deux arrosoirs", text: "Deux équipes veulent écrire le même jour\u00a0: la seconde attend.", figure: <Held /> },
            { title: "Partir sans se justifier", text: "Un contact qui veut arrêter arrête. Essayez.", figure: <Leave /> },
            { title: "Après l’achat, ça pousse encore", text: "Les questions arrivent dans la même fiche. La personne qui répond voit ce qui a été acheté, et quand.", figure: <Quote /> },
          ]}
        />
        <ProofStories
          tone="ink"
          title="Trois maisons qui ont reposé l’arrosoir"
          stories={[
            { who: "Jardinerie Caumont", before: "Une offre par jour, cinq mille adresses, et de moins en moins de monde au bout.", after: "Un message par semaine, le conseil avant le prix. Les désabonnements se comptent sur les doigts." },
            { who: "Poterie Lunel", before: "Les questions arrivaient à l’atelier, les commandes à la boutique. Personne ne faisait le lien.", after: "Une seule fiche par personne. La potière sait quel plat a fêlé avant de décrocher." },
            { who: "Le Potager d’Aster", before: "On écrivait à tout le monde le lundi matin, comme tout le monde.", after: "Chacun son jour. Le mardi, on jardine." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons sont imaginaires."
        />
        <PlanSingle
          title="Un seul prix, un seul arrosoir"
          price="24&nbsp;€"
          per="par mois, pour deux mille contacts"
          lead="Le prix suit le nombre de personnes, jamais le nombre de messages. Nous ne gagnons rien à ce que vous écriviez trop."
          points={["La lettre, la boutique et l’aide", "Toute l’équipe, sans compter les sièges", "Six euros par millier de contacts en plus", "Vos fiches repartent avec vous"]}
          act="Mettre en eau"
        />
        <FaqStack
          tone="card"
          title="Les mains dans la terre"
          items={[
            ["Est-ce une formule scientifique\u00a0?", "Non, c’est un modèle, et il est écrit sous le verre. Il dit une chose simple\u00a0: au bon rythme on gagne, un peu en dessous on perd peu, très au-dessus on perd tout."],
            ["Comment connaissez-vous le rythme d’une personne\u00a0?", "Par ce qu’elle ouvre, chez vous et seulement chez vous. Sans rien savoir d’elle, Bouture commence à un message par semaine."],
            ["Et si j’ai une promotion à annoncer\u00a0?", "Annoncez-la. Les personnes déjà bien arrosées la recevront dans leur prochain message, les autres tout de suite."],
            ["Mes contacts viennent d’un autre outil.", "Ils se rempotent en un fichier. On reprend aussi les dates, sinon tout le monde aurait l’air d’être arrivé le même jour."],
          ]}
        />
        <EndPoster title="Une tige, un verre d’eau" act={["Mettre en eau", "#haut"]} art={<Sprig up className="absolute end-0 bottom-0 h-[70%]! w-auto! rotate-12 max-md:hidden" />} />
      </main>
      <FootColumns name="Bouture" mark={mark} line="Une lettre, une boutique, une aide. La même plante." links={[["Le verre", "#demo"], ["Les soins", "#fonctions"], ["Tarif", "#tarifs"]]} note="Page de démonstration. Bouture, Inès, ses clients et son prix sont imaginaires. La plante suit la formule affichée, qui est un modèle inventé pour cette page, pas une loi de la botanique ni du commerce." />
    </div>
  );
}
