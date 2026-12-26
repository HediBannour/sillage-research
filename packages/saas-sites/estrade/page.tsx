"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EndBand, FootLine } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Spec } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Dial, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#123524",
  card: "#1a4330",
  ink: "#fdf3f1",
  soft: "#bcd3c6",
  line: "#2f5c46",
  tint: "#ff9db5",
  onTint: "#123524",
  display: "'Jost Variable', Jost, sans-serif",
  text: "'Jost Variable', Jost, sans-serif",
  dark: true,
  round: 18,
  press: 999,
  weight: 600,
  track: -0.04,
  lead: 1,
  size: 3.75,
};

/** Ce qu'un projecteur apporte : une lumière, et avec elle les couleurs, la police et les coins de toutes les diapos. */
interface Scheme {
  name: string;
  light: string;
  back: string;
  fore: string;
  main: string;
  other: string;
  font: string;
  weight: number;
  corner: number;
  track: number;
}
const RIG: readonly [Scheme, ...Scheme[]] = [
  { name: "Matinée", light: "#ffe2a0", back: "#fff2d2", fore: "#2b1b0e", main: "#ff6b3d", other: "#ffc44a", font: "'Jost Variable', Jost, sans-serif", weight: 600, corner: 20, track: -0.045 },
  { name: "Affiche", light: "#ff9db5", back: "#ff9db5", fore: "#123524", main: "#123524", other: "#fff4ec", font: "'Archivo Variable', Archivo, sans-serif", weight: 900, corner: 3, track: -0.06 },
  { name: "Gala", light: "#efcd7f", back: "#151116", fore: "#f7ead0", main: "#e0b860", other: "#96303e", font: "'Bodoni Moda Variable', 'Bodoni Moda', serif", weight: 500, corner: 0, track: -0.035 },
  { name: "Nocturne", light: "#8fb4ff", back: "#241d6b", fore: "#eef1ff", main: "#79e8f5", other: "#ff7ac0", font: "'Unbounded Variable', Unbounded, sans-serif", weight: 500, corner: 30, track: -0.07 },
];

const hex = (h: number, s: number, l: number) => `#${[0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }).join("")}`;
/** Le contraste de la norme WCAG : le rapport entre deux clartés. */
const glow = (tone: string) => [0.2126, 0.7152, 0.0722].reduce((sum, part, i) => { const v = Number.parseInt(tone.slice(1 + i * 2, 3 + i * 2), 16) / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0.05);
const ratio = (a: string, b: string) => Math.max(glow(a), glow(b)) / Math.min(glow(a), glow(b));
/** Une teinte suffit : le texte s'assombrit jusqu'à se lire confortablement. */
const mine = (hue: number): Scheme => {
  const back = hex(hue, 0.86, 0.76);
  let dark = 0.4;
  while (dark > 0.02 && ratio(back, hex(hue, 0.7, dark)) < 8) dark -= 0.01;
  return { name: "La vôtre", light: hex(hue, 0.95, 0.72), back, fore: hex(hue, 0.7, dark), main: hex((hue + 160) % 360, 0.75, 0.34), other: hex((hue + 40) % 360, 0.95, 0.9), font: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif", weight: 750, corner: 12, track: -0.05 };
};

const STOPS = [["Nantes", 320], ["Angers", 410], ["Tours", 290], ["Bourges", 520], ["Dijon", 640], ["Belfort", 480], ["Colmar", 730]] as const;
const COSTS = [["Le car", 2300], ["Les sandwichs", 1500], ["L’huile à pistons", 380]] as const;
const seats = STOPS.reduce((sum, [, many]) => sum + many, 0);
const total = COSTS.reduce((sum, [, much]) => sum + much, 0);
/** Le camembert : ce que prend chaque part, et où elle commence, sur cent. */
const PARTS = COSTS.map(([what, much], i) => ({ what, part: (much / total) * 100, from: (COSTS.slice(0, i).reduce((sum, [, one]) => sum + one, 0) / total) * 100 }));
const said = (n: number) => n.toLocaleString("fr-FR");

/** Une diapo. Tout ce qui change avec la lumière est porté ici ; ce qu'elle dit ne bouge pas. */
const Slide = ({ scheme: s, className, children }: { scheme: Scheme; className?: string; children: ReactNode }) => (
  <div className={join("@container relative isolate min-w-0 overflow-hidden shadow-[0_24px_40px_-24px_rgb(0_0_0/0.8)]", className)} style={{ "--main": s.main, "--other": s.other, "--back": s.back, background: s.back, color: s.fore, fontFamily: s.font, fontWeight: s.weight, letterSpacing: `${s.track}em`, borderRadius: s.corner } as CSSProperties}>
    {children}
    {/* L'éclair du projecteur qui s'allume. */}
    <span key={s.name} className="pointer-events-none absolute inset-0 bg-[#fff] opacity-0 transition-opacity duration-700 motion-reduce:hidden starting:opacity-80" />
  </div>
);

/** La salle : cinq projecteurs sur une perche, un rideau, et les diapos sur l'estrade. */
function Stage({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const beams = useRef<{ level: number[] }>({ level: [1, 0, 0, 0, 0] });
  const [{ from, to, step }, setCue] = useState({ from: 0, to: 0, step: 0 });
  const [hue, setHue] = useState(168);
  const [title, setTitle] = useState("La fanfare part en tournée");
  const wave = useGlide(step, 1100) - step + 1;
  const rig = [...RIG, mine(hue)];
  const now = rig[to] ?? RIG[0];
  const cue = (next: number) => next !== to && setCue({ from: to, to: next, step: step + 1 });
  /** La lumière gagne les diapos de proche en proche, en partant du projecteur. */
  const at = (x: number, y: number) => (wave > Math.min(0.94, Math.hypot(x - (0.08 + to * 0.13), y * 0.7) * 0.86) ? now : (rig[from] ?? now));
  useTour(host, [[2300, () => cue(1)], [2300, () => cue(2)], [2300, () => cue(3)], [2300, () => cue(4)], [900, () => setHue(48)], [900, () => setHue(330)], [1500, () => cue(0)]], 0.3);
  useDrawing(host, (c, { width: w, height: h, dpr, time, delta, still }) => {
    const box = host.current?.getBoundingClientRect();
    if (!box) return false;
    const lamps = [...(host.current?.querySelectorAll("[data-lamp]") ?? [])].map((el) => el.getBoundingClientRect());
    c.globalCompositeOperation = "lighter";
    lamps.forEach((lamp, i) => {
      const { level } = beams.current;
      level[i] = still ? Number(i === to) : (level[i] ?? 0) + (Number(i === to) - (level[i] ?? 0)) * (1 - Math.exp(-delta * 5));
      const on = level[i] ?? 0;
      const [x, y] = [(lamp.left + lamp.width / 2 - box.left) * dpr, (lamp.top + lamp.height * 0.72 - box.top) * dpr];
      const aim = x + (w * 0.52 - x) * on + (still ? 0 : Math.sin(time * 0.45 + i * 1.7) * w * 0.02);
      const tone = rig[i]?.light ?? "#ffffff";
      // Des cônes emboîtés, de plus en plus étroits : le bord du faisceau est doux.
      for (let k = 0; k < 6; k++) {
        const half = (w * (0.05 + 0.4 * on) * (6 - k)) / 6;
        const fade = c.createLinearGradient(x, y, aim, h);
        const strong = Math.round((0.012 + 0.052 * on) * 255).toString(16).padStart(2, "0");
        fade.addColorStop(0, `${tone}${strong}`);
        fade.addColorStop(0.55, `${tone}${strong}`);
        fade.addColorStop(1, `${tone}00`);
        c.fillStyle = fade;
        c.beginPath();
        c.moveTo(x - 9 * dpr, y);
        c.lineTo(x + 9 * dpr, y);
        c.lineTo(aim + half, h);
        c.lineTo(aim - half, h);
        c.fill();
      }
      if (on < 0.05) return;
      // La poussière ne se voit que dans la lumière.
      c.fillStyle = tone;
      for (let k = 0; k < 70; k++) {
        const down = (k * 0.6180339 + time * 0.012 * (1 + (k % 5) * 0.3)) % 1;
        const side = Math.sin(k * 12.9898 + time * 0.07 * (1 + (k % 3)));
        c.globalAlpha = on * Math.sin(down * Math.PI) * (0.12 + 0.3 * ((k * 7) % 10) / 10);
        c.beginPath();
        c.arc(x + (aim - x) * down + side * w * 0.4 * down, y + (h - y) * down, (0.7 + (k % 4) * 0.45) * dpr, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    });
    return true;
  });
  const [cover, count, quote, route, share, band] = [at(0.75, 0.25), at(0.12, 0.5), at(0.37, 0.5), at(0.25, 0.9), at(0.62, 0.9), at(0.88, 0.9)];
  return (
    <div ref={host} data-part="demo" id="demo" className="relative isolate overflow-hidden bg-[repeating-linear-gradient(90deg,#0b2417_0,#174430_34px,#0f2f20_62px,#0b2417_84px)] px-5 pb-16 sm:px-8 xl:px-12">
      <span aria-hidden className="absolute inset-x-0 top-6 h-2.5 bg-[#07180f] shadow-[0_3px_0_#2f5c46]" />
      <div className="relative z-10 mx-auto max-w-(--wide)">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <fieldset className="flex max-sm:w-full max-sm:justify-between sm:gap-4">
            <legend className="sr-only">Le projecteur allumé</legend>
            {rig.map(({ name, light }, i) => (
              <label key={name} className="relative flex cursor-pointer flex-col items-center rounded-[10px] pt-3 text-[0.9375rem] text-(--soft) has-[:checked]:font-semibold has-[:checked]:text-(--ink) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ink) sm:w-24">
                <input type="radio" name="estrade-lampe" checked={i === to} onChange={() => cue(i)} className="absolute inset-0 cursor-pointer appearance-none outline-none" />
                <svg data-lamp viewBox="0 0 64 78" aria-hidden className="w-14 origin-[50%_24%] transition-[rotate] duration-700 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none sm:w-16" style={{ rotate: i === to ? `${-26 + i * 5}deg` : "0deg" }}>
                  <path d="M32 0v16M14 34V20h36v14" className="fill-none stroke-[#2f5c46] stroke-5 [stroke-linejoin:round]" />
                  <path d="M20 22h24l6 32H14z" fill="#07180f" />
                  <path d="M20 22h24l1.2 6h-26.4zM18.3 31h27.4l.6 3H17.7z" fill="#2f5c46" />
                  <ellipse cx="32" cy="55" rx="19" ry="7" fill={light} opacity={i === to ? 1 : 0.45} />
                </svg>
                <span className="pb-1">{name}</span>
              </label>
            ))}
          </fieldset>
          {to === 4 ? (
            <Dial className="w-full sm:w-72" label="Votre gélatine" shown={`${hue}°, contraste ${ratio(now.back, now.fore).toFixed(1).replace(".", ",")}`} value={hue} min={0} max={359} onChange={setHue} />
          ) : (
            <label className="w-full text-[0.9375rem] text-(--soft) sm:w-72">Le titre de la première diapo<input value={title} maxLength={46} onChange={(event) => setTitle(event.currentTarget.value)} className={join(RING, "mt-1.5 block h-11 w-full rounded-(--press) border border-(--soft) bg-(--paper) px-4 text-[1rem] text-(--ink)")} /></label>
          )}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[12rem] lg:grid-cols-4">
          <div className="col-span-2 flex flex-col justify-center pe-4 max-lg:py-4">{children}</div>
          <Slide scheme={cover} className="col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto">
            <svg viewBox="0 0 200 200" aria-hidden className="absolute top-1/2 left-[62%] -z-10 h-[165%] -translate-y-1/2">{[98, 84, 70, 56, 42, 28].map((r, i) => <circle key={r} cx="100" cy="100" r={r} fill={i % 2 ? "var(--back)" : i === 2 ? "var(--other)" : "var(--main)"} />)}<circle cx="100" cy="100" r="13" fill="var(--main)" /></svg>
            <p className="absolute inset-x-[5cqw] bottom-[5cqw] max-w-[62cqw] leading-[0.95] text-balance" style={{ fontSize: `${Math.max(6.2, Math.min(12, 46 / Math.sqrt(title.length + 1)))}cqw` }}>{title || "Sans titre, pour l’instant"}</p>
            <p className="absolute top-[4.5cqw] left-[5cqw] text-[max(0.8125rem,2.6cqw)] tracking-normal">Dossier de tournée</p>
          </Slide>
          <Slide scheme={count} className="flex flex-col justify-end p-5 max-lg:aspect-square"><p className="text-[27cqw] leading-[0.9]">{said(seats)}</p><p className="mt-2 text-[1rem] leading-tight tracking-normal">places à remplir, en {STOPS.length} villes</p></Slide>
          <Slide scheme={quote} className="flex items-center p-5"><p className="text-[clamp(1rem,10cqw,1.625rem)] leading-[1.08]">«&nbsp;On nous a demandé de jouer moins fort.<span className="max-lg:hidden"> C’était bon signe.</span>&nbsp;»</p></Slide>
          <Slide scheme={route} className="col-span-2 max-lg:aspect-[2/1]">
            <svg viewBox="0 0 640 208" role="img" aria-label={`Places par ville\u00a0: ${STOPS.map(([city, many]) => `${city} ${many}`).join(", ")}`} className="size-full px-1 tracking-normal">
              {STOPS.map(([city, many], i) => {
                const tall = many * 0.17;
                return <g key={city}><rect x={26 + i * 85} y={170 - tall} width="72" height={tall} rx={Math.min(16, route.corner)} fill={many === 730 ? "var(--main)" : "var(--other)"} /><text x={62 + i * 85} y={160 - tall} textAnchor="middle" fill="currentColor" className="text-[17px]">{many}</text><text x={62 + i * 85} y="194" textAnchor="middle" fill="currentColor" className="text-[16px]" fontWeight="500">{city}</text></g>;
              })}
            </svg>
          </Slide>
          <Slide scheme={share} className="grid aspect-square grid-cols-[1fr_auto] items-center gap-3 p-5 max-lg:grid-cols-1 max-[22.4375rem]:aspect-[3/4] lg:aspect-auto">
            <ul className="grid gap-1.5 text-[clamp(0.875rem,6.4cqw,1.0625rem)] leading-tight tracking-normal">{PARTS.map(({ what, part }) => <li key={what}>{what} <br className="max-lg:hidden" /><b>{Math.round(part)}&nbsp;%</b></li>)}</ul>
            <svg viewBox="0 0 120 120" aria-hidden className="w-[42cqw] max-w-28 -rotate-90 max-lg:hidden">{PARTS.map(({ what, part, from }, i) => <circle key={what} cx="60" cy="60" r="44" pathLength="100" fill="none" strokeWidth="30" stroke={["var(--main)", "var(--other)", "currentColor"][i]} strokeDasharray={`${part} 100`} strokeDashoffset={-from} />)}</svg>
          </Slide>
          <Slide scheme={band} className="flex aspect-square flex-col justify-between p-5 max-[22.4375rem]:aspect-[3/4] lg:aspect-auto">
            <svg viewBox="0 0 200 92" aria-hidden className="w-full"><circle cx="155" cy="46" r="44" fill="var(--other)" /><circle cx="155" cy="46" r="30" fill="var(--main)" />{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={13 + (i % 4) * 27} cy={i < 4 ? 30 : 62} r="11" fill="var(--main)" />)}</svg>
            <p className="text-[clamp(1rem,8cqw,1.25rem)] leading-tight">Huit cuivres, une grosse caisse</p>
          </Slide>
        </div>
        <p aria-live="polite" className="sr-only">{now.name}. Contraste du texte&nbsp;: {ratio(now.back, now.fore).toFixed(1).replace(".", ",")} pour 1.</p>
      </div>
      {/* Le nez de l'estrade, et sa rampe. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex h-9 items-start justify-around border-t-4 border-[#3d7257] bg-[repeating-linear-gradient(90deg,#0a2115_0_118px,#07180f_118px_121px)]">{Array.from({ length: 22 }, (_, i) => <span key={i} className={join("-mt-2.5 h-2.5 w-7 rounded-t-full transition-colors duration-700", i % 2 === 1 && "max-md:hidden")} style={{ background: now.light, transitionDelay: `${i * 25}ms` }} />)}</div>
    </div>
  );
}

/** La salle, vue du fond. Un pixel de page web est défini par un angle : on peut donc montrer l'écran à sa taille vue. */
const ARCMIN = 1.278;
function LastRow() {
  const host = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(20);
  const [points, setPoints] = useState(24);
  /** Un écran d'un mètre cinquante, une diapo de 540 points de haut, une capitale aux sept dixièmes du corps. */
  const angle = (tall: number) => (Math.atan(tall / away) * 180 * 60) / Math.PI;
  // Arrondi vers le bas : le nombre affiché ne contredit jamais le verdict.
  const letter = Math.floor(angle((0.7 * points * 1.5) / 540));
  const needed = Math.ceil((Math.tan((20 * Math.PI) / 10800) * away * 540) / (0.7 * 1.5));
  useDrawing(host, (c, { width: w, height: h, dpr }) => {
    const tall = (angle(1.5) / ARCMIN) * dpr;
    const wide = (tall * 16) / 9;
    // Si l'image déborde du cadre, on garde le début des lignes.
    const [x, y] = [Math.max(w / 2, wide / 2 + 14 * dpr), Math.max(h * 0.4, tall / 2 + 10 * dpr)];
    c.fillStyle = "#123524";
    c.fillRect(x - wide / 2 - 3 * dpr, y - tall / 2 - 3 * dpr, wide + 6 * dpr, tall + 6 * dpr);
    c.fillStyle = "#fff2d2";
    c.fillRect(x - wide / 2, y - tall / 2, wide, tall);
    c.fillStyle = "#ff6b3d";
    c.beginPath();
    c.arc(x + wide * 0.3, y + tall * 0.17, tall * 0.29, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#2b1b0e";
    const size = (points / 540) * tall;
    c.font = `600 ${size}px 'Jost Variable', Jost, sans-serif`;
    const lines = ["Nous arrivons mardi à Bourges.", "Prévoir deux camions,", "et des bouchons d’oreilles."];
    lines.forEach((text, i) => c.fillText(text, x - wide * 0.43, y - tall * 0.5 + Math.min(tall * 0.3, size * 2) + i * size * 1.35, wide * 0.86));
    // Un rang tous les 1,1 mètre, plus petit à mesure qu'il est loin ; un siège sur dix est vide.
    const rows = Math.floor((away - 2.2) / 1.1);
    const sight = (row: number) => y + tall * 0.32 + (0.62 * 2688 * dpr) / (row * 1.1);
    // De près, l'écran remplit la vue : le premier rang de têtes reste quand même au bas de l'image.
    const lift = Math.max(0, sight(rows) - h + 24 * dpr);
    for (let row = rows; row >= 1; row--) {
      const scale = (2688 * dpr) / (row * 1.1);
      const floor = sight(row) - lift;
      const seat = scale * 0.62;
      const far = Math.min(1, (row - 1) / 14);
      c.fillStyle = row === 1 ? "#123524" : `rgb(${[[92, 238], [35, 138], [55, 163]].map(([near = 0, away = 0]) => Math.round(near + (away - near) * far)).join(" ")})`;
      for (let k = -Math.ceil(w / seat / 2) - 1; k <= Math.ceil(w / seat / 2) + 1; k++) {
        if ((k * 7 + row * 13 + 700) % 10 === 0) continue;
        const px = w / 2 + (k + (row % 2) / 2) * seat + Math.sin(k * 4.1 + row) * seat * 0.07;
        const py = floor + Math.sin(k * 2.7 + row * 1.9) * seat * 0.07;
        c.beginPath();
        c.ellipse(px, py, seat * 0.17, seat * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.roundRect(px - seat * 0.4, py + seat * 0.27, seat * 0.8, seat * 3, seat * 0.3);
        c.fill();
      }
    }
    return false;
  });
  return (
    <Part name="extra" tone="tint" className="overflow-hidden pb-0!">
      <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Title>Vu du dernier rang</Title>
          <Lead className="mt-5">À bout de bras, cette image a à peu près la taille qu’aura votre écran pour la personne du fond. Si vous plissez les yeux, elle aussi.</Lead>
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2">
          <Dial label="Dernier rang" shown={`${away}\u00a0m`} value={away} min={9} max={36} onChange={setAway} />
          <Dial label="Corps du texte" shown={`${points} points`} value={points} min={10} max={72} onChange={setPoints} />
          <p aria-live="polite" className="min-h-14 leading-snug sm:col-span-2"><b className="font-semibold">{letter} {letter > 1 ? "minutes" : "minute"} d’angle.</b> {letter >= 20 ? "On lit sans effort, même après le déjeuner." : letter >= 16 ? "On lit, sans plaisir. La norme ISO 9241 conseille 20 minutes au moins." : `Trop petit\u00a0: la norme ISO 9241 en demande 16 au moins. Avec ${needed} points, tout le monde serait à l’aise.`}</p>
        </div>
      </div>
      <div ref={host} role="img" aria-label={`Un écran vu à ${away} mètres, par-dessus les têtes du public`} className="relative mx-[calc(50%_-_50vw)] mt-8 h-[30rem]" />
    </Part>
  );
}

export function EstradePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M12 2l8 15H4z" className="fill-(--tint)" /><path d="M1 17h22v5H1z" className="fill-(--ink)" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Estrade" mark={mark} links={[["La salle", "#demo"], ["En coulisses", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Monter sur scène", "#debut"]} />
      <main>
        <section data-part="hero">
          <Stage>
            <h1 className="text-[clamp(2.75rem,4.9vw,4.375rem)] leading-[0.94] font-(--title-weight) tracking-[-0.055em]">Changez la lumière, pas les diapos</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3"><Go href="#debut">Monter sur scène</Go><span className="max-w-72 text-[1.0625rem] leading-snug">Un projecteur s’allume, et toute la présentation change de couleurs.</span></p>
          </Stage>
        </section>
        <Spec
          title="En coulisses"
          lead="Ce que le public ne voit pas, et qui fait que vous dormez la veille."
          items={[
            { title: "Un thème, partout", text: "Polices, couleurs, coins et dessins viennent du même projecteur. On en change, et aucune diapo ne reste dans le noir." },
            { title: "Des chiffres recomptés", text: "Collez un tableau. Les barres, le total et les pourcentages suivent, y compris à 23 heures la veille." },
            { title: "La répétition", text: "Un chronomètre par diapo, et une petite cloche quand vous parlez depuis trop longtemps du contexte." },
            { title: "L’écriture à plusieurs", text: "Chacun tient sa partie. L’ensemble se relit d’une traite, comme si une seule personne avait parlé." },
            { title: "Le câble introuvable", text: "Un lien s’ouvre sur l’écran de la salle. Pas de compte, pas d’adaptateur, pas de mise à jour qui commence." },
            { title: "Après les bravos", text: "On voit quelle diapo a été rouverte, et combien de fois. C’est rarement celle que l’on croit." },
          ]}
        />
        <LastRow />
        <ProofStories
          tone="card"
          title="Ils ont eu le trac, puis non"
          stories={[
            { who: "Fonderie Abelin", before: "Quarante diapos, onze polices, et un logo étiré par chaque service.", after: "Une seule lumière pour tout le monde. Le comité a parlé du fond, pour la première fois." },
            { who: "Festival des Berges", before: "Le dossier changeait de couleurs à chaque mécène, à la main, la nuit.", after: "Neuf mécènes, neuf versions, un après-midi. La nuit sert de nouveau à dormir." },
            { who: "Lycée Orsolle", before: "Les élèves passaient l’oral à chercher comment avancer d’une page.", after: "Le téléphone fait télécommande. Ils cherchent leurs mots, comme il se doit." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons n’existent pas."
        />
        <PlanTable
          title="Le prix des places"
          heads={[{ name: "Répétition", price: "0\u00a0€" }, { name: "Première", price: "16\u00a0€" }, { name: "Tournée", price: "42\u00a0€" }]}
          rows={[
            { label: "Le prix s’entend", cells: ["Pour toujours", "Par mois", "Par mois, à dix"] },
            { label: "Présentations", cells: ["Cinq", "Sans limite", "Sans limite"] },
            { label: "Projecteurs à vos couleurs", cells: ["Un", "Douze", "Un par marque"] },
            { label: "Savoir ce qui a été rouvert", cells: ["Non", "Oui", "Oui, par personne"] },
            { label: "Présenter sans réseau", cells: ["Oui", "Oui", "Oui"] },
            { label: "Quelqu’un au bout du fil le jour J", cells: ["Non", "Non", "Oui"] },
          ]}
          act="Monter sur scène"
          note="Le public ne paie jamais, et n’ouvre jamais de compte."
        />
        <FaqOpen
          tone="card"
          title="Avant le lever de rideau"
          items={[
            ["Mes anciennes diapos passent-elles\u00a0?", "Oui, depuis un fichier ODP ou PDF. Les textes et les tableaux restent modifiables\u00a0; les animations qui tournoient, non, et c’est volontaire."],
            ["Et si le réseau tombe en pleine salle\u00a0?", "La présentation est déjà sur l’ordinateur. Vous le saurez en regardant l’icône, pas l’écran."],
            ["Peut-on imposer les couleurs de la maison\u00a0?", "Oui. On règle un projecteur, on retire les autres. Les créatifs râlent une semaine."],
            ["Que devient le public sur téléphone\u00a0?", "Il suit la diapo en cours, agrandie, et garde les liens. Pratique pour qui est derrière un poteau."],
          ]}
        />
        <EndBand title="Les lumières baissent. C’est à vous." act={["Monter sur scène", "#haut"]} second={["Revoir la salle", "#demo"]} />
      </main>
      <FootLine name="Estrade" mark={mark} links={[["La salle", "#demo"], ["En coulisses", "#fonctions"], ["Tarifs", "#tarifs"]]} note="Page de démonstration. Estrade, la fanfare, sa tournée et les tarifs sont imaginaires. Les contrastes, les pourcentages et les minutes d’angle sont calculés sous vos yeux&nbsp;; les seuils sont ceux de la norme ISO 9241." />
    </div>
  );
}
