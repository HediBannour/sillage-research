"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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
const kitBlend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** Le texte second d'une section de couleur : aussi doux que possible, mais lisible jusque sur ses surfaces. Certaines paires n'en laissent presque pas la place. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => kitBlend(ink, part, paper)).find((shade) => contrast(shade, kitBlend(ink, SURFACE, paper)) >= 4.5) ?? ink;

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

/** Le titre prend toute la largeur : la page finit plus fort qu'elle n'a commencé. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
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

/** Le nom, les liens, la note : trois colonnes. */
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

/** Une colonne étroite, au milieu : la page se resserre avant la fin. */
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
  /** Ce qui le montre : un vrai morceau du produit, dessiné par le site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** Des cases de tailles inégales. `spans` : la place de chacune sur six colonnes. */
function Bento({ title, lead, items, spans, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[]; spans: readonly string[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ul className="mt-12 grid gap-4 md:grid-cols-6">
        {items.map((item, i) => (
          <li key={item.title} className={join("flex min-w-0 flex-col overflow-hidden rounded-(--round) border border-(--line) bg-(--card)", spans[i])}>
            <div className="p-6 sm:p-7">
              <h3 className="text-[1.25rem] leading-snug font-semibold">{item.title}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-(--soft)">{item.text}</p>
            </div>
            {item.figure && <div className="mt-auto min-w-0 px-6 pb-6 sm:px-7 sm:pb-7">{item.figure}</div>}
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
const Points = ({ points, className }: { points: readonly string[]; className?: string }) => (
  <ul className={join("grid content-start gap-2.5", className)}>
    {points.map((point) => <li key={point} className="flex gap-2.5 leading-snug"><Glyph name="check" className="mt-px text-(--tint)" />{point}</li>)}
  </ul>
);
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un seul prix, dit en grand. Rien à comparer. */
function PlanSingle({ price, per, lead, points, act, tone, note, title }: PlanBlock & { price: string; per: string; points: readonly string[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-end gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
      <div>
        <h2 className="text-[1.25rem] font-semibold">{title}</h2>
        <p className="mt-4 font-(family-name:--display) text-[clamp(4.5rem,17vw,12rem)] leading-[0.86] font-(--title-weight) tracking-(--title-track) tabular-nums">{price}</p>
        <p className="mt-5 text-[1.25rem]">{per}</p>
      </div>
      <div>
        {lead && <Lead>{lead}</Lead>}
        <Points points={points} className="mt-6" />
        <Go href="#debut" className="mt-8">{act}</Go>
        <Note>{note}</Note>
      </div>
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
