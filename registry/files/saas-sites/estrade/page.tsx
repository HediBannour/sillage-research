"use client";

import "@fontsource-variable/jost/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import "@fontsource-variable/unbounded/index.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/* Les barres ont la marge des sections : le nom tombe à l'aplomb des titres, à toute largeur. */

/** La barre la plus connue : le nom, les liens, l'action. Elle reste en haut. */
function NavBar({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="sticky top-0 z-60 border-b border-(--line) bg-(--paper)">
      <nav aria-label="Principale" className="relative mx-auto flex h-16 max-w-[calc(var(--wide)+6rem)] items-center gap-8 px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <div className="hidden flex-1 gap-7 md:flex">{links.map(([label, href]) => <a key={href} href={href} className={LINK}>{label}</a>)}</div>
        <Go href={act[1]} className="ms-auto max-md:hidden">{act[0]}</Go>
        <Drawer links={links} act={act} className="ms-auto md:hidden" />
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
interface PlanBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  note?: string;
}
/** Une ligne de tableau, en colonnes égales tant que l'écran est étroit. */
const LINE = "grid grid-cols-[repeat(var(--offers),minmax(0,1fr))] md:table-row";
const Note = ({ children }: { children?: string }) => children && <p className="mt-8 max-w-[40em] text-[0.9375rem] leading-relaxed text-(--soft)">{children}</p>;

/** Un tableau : une ligne par question que l'on se pose avant de payer. Au téléphone, la question passe au-dessus de ses réponses et les offres restent côte à côte. */
function PlanTable({ title, lead, heads, rows, act, tone, note }: PlanBlock & { heads: readonly { name: string; price: string }[]; rows: readonly { label: string; cells: readonly (string | boolean)[] }[]; act: string }) {
  return (
    <Part name="plans" id="tarifs" tone={tone}>
      <Title>{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      {/* Les rôles sont redits : certains lecteurs d'écran oublient un tableau dont on change la disposition. */}
      <table role="table" aria-label={title} style={{ "--offers": heads.length } as CSSProperties} className="relative mt-10 block w-full border-collapse text-start md:table">
        <thead role="rowgroup" className="block md:table-header-group">
          <tr role="row" className={LINE}>
            <td className="border-b-2 border-(--ink) max-md:hidden" />
            {heads.map(({ name, price }) => (
              <th key={name} role="columnheader" scope="col" className="content-end border-b-2 border-(--ink) pe-3 pb-4 text-start align-bottom md:px-4">
                <span className="block font-semibold max-md:leading-tight max-md:wrap-anywhere max-md:hyphens-auto">{name}</span>
                <span className="mt-1 block font-(family-name:--display) text-[1.375rem] leading-tight font-(--title-weight) tabular-nums md:text-[1.875rem] md:leading-normal md:whitespace-nowrap">{price}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {rows.map(({ label, cells }) => (
            <tr key={label} role="row" className={join(LINE, "border-b border-(--line) max-md:pt-3 max-md:pb-3.5")}>
              <th role="rowheader" scope="row" className="col-span-full text-start font-normal text-(--soft) max-md:pb-1 md:py-3.5 md:pe-4">{label}</th>
              {cells.map((cell, i) => (
                <td key={heads[i]?.name} role="cell" className="pe-3 tabular-nums max-md:leading-snug md:px-4 md:py-3.5">
                  {typeof cell === "string" ? cell : cell ? <><Glyph name="check" className="text-(--tint)" /><span className="sr-only">Compris</span></> : <span className="text-(--soft)">Non</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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

/** Un nombre qui rejoint sa cible, au lieu d'y sauter. En mouvement réduit, il y est tout de suite. */
function useGlide(target: number, ms = 500): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) return;
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function step(now) {
      // L'heure d'une image peut précéder de peu celle du départ.
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      from.current = origin + (target - origin) * (1 - (1 - t) ** 4);
      setValue(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [target, ms, reduced]);
  return reduced ? target : value;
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
