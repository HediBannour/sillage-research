"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../ui/hooks/use-reduced-motion";
import { EndBand, FootColumns } from "../kit/end";
import { FaqOpen } from "../kit/faq";
import { Tabs } from "../kit/features";
import { dressed, join, type Look } from "../kit/look";
import { NavBar } from "../kit/nav";
import { Act, Dial, Flip, Go, Lead, Part, Title } from "../kit/parts";
import { PlanTable } from "../kit/plans";
import { useDrawing, useGlide, useSeen, useTour } from "../kit/play";
import { ProofLedger } from "../kit/proof";

const LOOK: Look = {
  paper: "#4a2e17",
  card: "#5e3d20",
  ink: "#fff1dc",
  soft: "#e6c9a3",
  line: "#7d5630",
  tint: "#ffd08a",
  onTint: "#2a1708",
  display: "'Syne Variable', Syne, sans-serif",
  text: "'Archivo Variable', Archivo, sans-serif",
  dark: true,
  round: 10,
  press: 8,
  weight: 700,
  track: -0.035,
  lead: 1.02,
  size: 3.5,
};
const dice = (n: number) => {
  const s = Math.sin(n * 91.7 + 4.2) * 43758.5;
  return s - Math.floor(s);
};

/** Ce qu'Assia raconte, en boucle. Un paquet dure 20 ms, une lettre en prend trois. */
const STORY = "Mon grand-père accordait des pianos. Il disait qu’un silence, ça s’accorde aussi. Le mardi, il venait juste écouter. ";
const OPEN: Record<string, readonly [number, number]> = { a: [750, 1300], à: [750, 1300], â: [750, 1300], e: [410, 1420], é: [390, 2100], è: [540, 1850], i: [280, 2250], o: [470, 880], u: [300, 1800], y: [280, 2200] };
interface Crumb {
  letter: string;
  loud: number;
  low: number;
  high: number;
}
const TALK: readonly Crumb[] = [...STORY].flatMap((letter, at) => {
  const vowel = OPEN[letter.toLowerCase()];
  const loud = vowel ? 0.5 + dice(at) * 0.5 : /\p{L}/u.test(letter) ? 0.14 + dice(at) * 0.24 : 0.03;
  const [low, high] = vowel ?? [320, 1500];
  return Array.from({ length: letter === "." ? 26 : letter === "," ? 12 : 3 }, (_, k) => ({ letter: k === 1 ? letter : "", loud: k > 2 ? 0.02 : loud * (0.82 + 0.18 * Math.sin(k * 1.6)), low, high }));
});
const PACE = 50;
/** Entre deux mauvais passages, le réseau respire : les pertes viennent par paquets, comme en vrai. */
const luck = (i: number) => {
  const [slow, part] = [Math.floor(i / 9), (i % 9) / 9];
  return (dice(slow) * (1 - part) + dice(slow + 1) * part) * 0.62 + dice(i + 900) * 0.38;
};
const lossOf = (force: number) => (force >= 90 ? 0 : ((90 - force) / 90) ** 1.3 * 0.9);
/** Une voix gardée : 48 000 mesures par seconde, 24 bits chacune, soit 144 ko par seconde. */
const KEPT = (48000 * 24) / 8 / 1e6;
const ups = (force: number) => (4 * (force / 100) ** 2) / 8;
const LOG = 1024;
interface Line {
  t: number;
  /** L'heure de la dernière avance, en millisecondes. */
  clock: number;
  sent: number;
  wait: number;
  gone: Uint8Array;
  grain: Uint8Array;
}
/** Dix secondes sont déjà passées quand la page s'ouvre : la première image a une histoire. */
const begin = (force: number, wait = 0.6): Line => ({ t: 11, clock: performance.now(), sent: 550, wait, gone: Uint8Array.from({ length: LOG }, (_, i) => (i <= 550 && luck(i) < lossOf(force) ? 1 : 0)), grain: new Uint8Array(LOG).fill(force) });

const TEETH = `M41 41${"l13 7l-13 7".repeat(13)}ZM41 41${"l7 13l7 -13".repeat(15)}ZM259 41${"l-13 7l13 7".repeat(6)}Z`;
/** Une cabine, coupée en deux comme par un architecte : planche, laine de roche, planche, mousse, et quelqu'un dedans. */
const Booth = ({ at, flip, coat, sleeve, skin, hair }: { at: number; flip?: boolean; coat: string; sleeve: string; skin: string; hair: string }) => (
  <g transform={flip ? `translate(${at + 300} 130) scale(-1 1)` : `translate(${at} 130)`}>
    <path d="M291 152L420 70V390L291 214Z" fill="url(#cabine-dehors)" />
    <path d="M150 0V-30M138 -30H162" stroke="#c98d52" strokeWidth="6" strokeLinecap="round" />
    {[14, 98, 180, 264].map((x) => <rect key={x} x={x} y="386" width="22" height="9" rx="3" fill="#1d0f05" />)}
    <rect width="300" height="388" rx="7" fill="#cf9558" />
    <rect x="9" y="9" width="282" height="370" fill="#83592f" />
    <rect x="9" y="9" width="282" height="370" fill="url(#cabine-laine)" />
    <rect x="33" y="33" width="234" height="326" fill="#e4b073" />
    <rect x="41" y="41" width="218" height="310" fill="#3a210e" />
    <rect x="41" y="41" width="218" height="310" fill="url(#cabine-lueur)" />
    <path d={TEETH} fill="#2a1708" />
    <path d="M41 351H259V359H41Z" fill="#cf9558" />
    <path d="M259 152H300V214H259Z" fill="#ffe3b5" />
    <path d="M266 152V214M293 152V214" stroke="#5e3d20" strokeWidth="4" />
    <path d="M150 41V74" stroke="#1d0f05" strokeWidth="3" />
    <path d="M128 98H172L240 351H60Z" fill="url(#cabine-cone)" />
    <path d="M122 98C124 78 176 78 178 98Z" fill="#fff1dc" />
    <ellipse cx="150" cy="99" rx="14" ry="6" fill="#ffe9bd" />
    <path d="M100 300V351M80 351H120" stroke="#1d0f05" strokeWidth="6" strokeLinecap="round" />
    <rect x="66" y="291" width="68" height="10" rx="5" fill="#e4b073" />
    <path d="M100 280L158 284L152 340" fill="none" stroke="#33251f" strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M142 351C142 340 172 338 176 351Z" fill="#fff1dc" />
    <path d="M71 291C66 244 78 210 104 205C132 206 139 238 133 291Z" fill={coat} />
    <g style={{ translate: "0 calc(var(--loud, 0) * -3px)" }}>
      <path d="M101 180H122V212C115 219 107 218 101 210Z" fill={skin} />
      <path d="M90 158C90 136 104 124 122 125C138 126 146 138 146 152L154 167C155 171 152 173 148 173L147 187C146 194 138 197 127 196C104 196 90 182 90 158Z" fill={skin} />
      <path d={hair} fill="#2a1708" />
      <circle cx="138" cy="157" r="2.8" fill="#2a1708" />
      <ellipse cx="146" cy="182" rx="6" ry="7" fill="#5a1414" style={{ scale: "1 calc(0.16 + var(--loud, 0))", transformOrigin: "146px 182px" }} />
      <path d="M108 122C92 124 86 142 100 160" fill="none" stroke="#fff1dc" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="108" cy="166" rx="12" ry="17" fill="#ffd08a" />
      <ellipse cx="106" cy="166" rx="7" ry="11" fill="#2a1708" />
    </g>
    <path d="M150 262H252V270H244V351H236V270H150Z" fill="#e4b073" />
    <path d="M102 228C104 258 126 268 172 256" fill="none" stroke={sleeve} strokeWidth="19" strokeLinecap="round" />
    <circle cx="179" cy="254" r="9" fill={skin} />
    <path d="M206 262V240H242V262Z" fill="#1d0f05" />
    <circle cx="215" cy="250" r="3.4" fill="#ff6a45" />
    <path d="M232 240L240 196L206 178" fill="none" stroke="#1d0f05" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
    <rect x="182" y="163" width="26" height="22" rx="10" fill="#f0dcc0" />
    <path d="M190 164V184M197 164V184" stroke="#a97a49" strokeWidth="2" />
    <path d="M173 160C169 168 169 178 173 187" fill="none" stroke="#1d0f05" strokeWidth="3" />
    <path d="M158 174Q163 182 158 190M165 168Q173 182 165 196" fill="none" stroke="#ffd08a" strokeWidth="3" strokeLinecap="round" style={{ opacity: "var(--loud, 0)" }} />
    {/* La prise descend à la cave, sur sa bobine. Ce fil-là ne passe par aucun réseau. */}
    <path d="M224 262V440H176" fill="none" stroke="#ffd08a" strokeWidth="3.5" />
    <g transform="translate(150 440)">
      <circle r="37" fill="#1d0f05" />
      <g className="animate-[cabine-tourne_5s_linear_infinite] motion-reduce:animate-none">
        <circle r="27" fill="none" stroke="#ffd08a" strokeWidth="13" />
        <path d="M0 -20V-34M17 10L29 17M-17 10L-29 17" stroke="#b98440" strokeWidth="2.5" />
        <circle r="12" fill="#cf9558" /><path d="M0 -7V7M-6 -3.5L6 3.5M-6 3.5L6 -3.5" stroke="#1d0f05" strokeWidth="2.5" />
      </g>
    </g>
  </g>
);

/** Un marmonnement qui suit les lettres : une scie, deux filtres. `gate` : ce que le réseau laisse passer. */
function murmur() {
  const sound = new AudioContext();
  const [cord, low, high, mouth, gate] = [sound.createOscillator(), sound.createBiquadFilter(), sound.createBiquadFilter(), sound.createGain(), sound.createGain()];
  cord.type = "sawtooth";
  cord.frequency.value = 178;
  for (const tube of [low, high]) {
    tube.type = "bandpass";
    tube.Q.value = 5;
    cord.connect(tube).connect(mouth);
  }
  mouth.gain.value = 0;
  mouth.connect(gate).connect(sound.destination);
  cord.start();
  return {
    say({ loud, low: f1, high: f2 }: Crumb, open: number, t: number) {
      const now = sound.currentTime;
      mouth.gain.setTargetAtTime(loud * 0.7, now, 0.018);
      low.frequency.setTargetAtTime(f1, now, 0.02);
      high.frequency.setTargetAtTime(f2, now, 0.02);
      cord.frequency.setTargetAtTime(178 + Math.sin(t * 1.9) * 16 + loud * 22, now, 0.05);
      gate.gain.setTargetAtTime(open, now, 0.002);
    },
    wake: (up: boolean) => void (up ? sound.resume() : sound.suspend()),
    stop: () => void sound.close(),
  };
}

function Studio() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const waves = useRef<HTMLDivElement>(null);
  const [lost, late] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const line = useRef<Line | null>(null);
  const voice = useRef<ReturnType<typeof murmur> | null>(null);
  const [force, setForce] = useState(58);
  const [heard, setHeard] = useState<"" | "call" | "kept">("");
  const seen = useSeen(host, 0.15);
  const on = heard !== "" && seen;
  const calm = useReducedMotion(host);
  // Hors de l'écran, la voix se tait sans se fermer : rouverte sans un clic, elle resterait muette dans Safari.
  useEffect(() => voice.current?.wake(on), [on]);
  useEffect(() => () => {
    voice.current?.stop();
    voice.current = null;
  }, []);
  // En mouvement réduit, aucune image ne se suit : la voix avance à son propre battement.
  useEffect(() => {
    if (!on || !calm) return;
    const from = performance.now();
    const beat = window.setInterval(() => {
      const i = Math.floor(((performance.now() - from) * PACE) / 1000);
      const crumb = TALK[i % TALK.length];
      if (crumb) voice.current?.say(crumb, heard === "call" && luck(i) < lossOf(force) ? 0 : 1, i / PACE);
    }, 20);
    return () => window.clearInterval(beat);
  }, [on, calm, heard, force]);
  /** Le temps avance tant que l'un des deux dessins est à l'écran : au téléphone, on ne voit pas toujours la scène et les pistes ensemble. */
  const advance = (still: boolean) => {
    if (still) line.current = begin(force, Math.max(0, (KEPT - ups(force)) * 11));
    const [now, clock] = [(line.current ??= begin(force)), performance.now()];
    if (!still) now.t += Math.min((clock - now.clock) / 1000, 0.1);
    now.clock = clock;
    for (; now.sent < now.t * PACE; now.sent++) {
      now.gone[now.sent % LOG] = luck(now.sent) < lossOf(force) ? 1 : 0;
      now.grain[now.sent % LOG] = force;
      now.wait = Math.max(0, now.wait + (KEPT - ups(force)) / PACE);
    }
    const last = now.sent - 1;
    const crumb = TALK[last % TALK.length];
    scene.current?.parentElement?.style.setProperty("--loud", String(crumb?.loud ?? 0));
    if (crumb && on && !still) voice.current?.say(crumb, heard === "call" && now.gone[last % LOG] ? 0 : 1, now.t);
    return now;
  };
  /** Le fil entre les deux toits. Chaque perle est un paquet, grosse comme la voix ; un paquet perdu tombe. */
  useDrawing(scene, (c, { width, height, still }) => {
    const [now, k] = [advance(still), width / 900];
    c.setTransform(k, 0, 0, height / 620, 0, 0);
    const wire = (u: number) => [180 + u * 540, 98 + 4 * 118 * u * (1 - u)] as const;
    c.beginPath();
    for (let u = 0; u <= 1.001; u += 0.04) c.lineTo(...wire(u));
    c.lineWidth = 2;
    c.strokeStyle = "#a97a49";
    c.stroke();
    for (let i = now.sent - 1; i > now.sent - 220 && i > 0; i--) {
      const [age, size] = [now.t - i / PACE, 1.4 + (TALK[i % TALK.length]?.loud ?? 0) * 6.4];
      const [drop, fell] = [0.29 + dice(i) * 0.43, now.gone[i % LOG] === 1];
      const u = age / 2.3;
      const free = age - drop * 2.3;
      if (!fell || free < 0) {
        if (u > 1) continue;
        c.fillStyle = "#fff1dc";
        c.beginPath();
        c.arc(...wire(u), size, 0, 7);
        c.fill();
      } else if (free < 1.9) {
        const [x, y] = wire(drop);
        const fall = Math.min(512, y + 620 * free * free);
        c.globalAlpha = Math.min(1, (1.9 - free) * 1.6);
        c.fillStyle = "#ff8a5c";
        c.beginPath();
        c.arc(x + Math.min(free, 0.8) * (70 + dice(i + 5) * 50), fall, size, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      }
    }
    return true;
  });
  /** La même voix, deux fois : ce qui a traversé, et ce qui a été gardé. Une lettre dont les paquets manquent ne s'entend pas. */
  useDrawing(waves, (c, { width, height, dpr, still }) => {
    const now = advance(still);
    c.clearRect(0, 0, width, height);
    const [step, row] = [4 * dpr, height / 2];
    const many = Math.ceil(width / step) + 4;
    let gone = 0;
    c.font = `${19 * dpr}px 'Commit Mono', monospace`;
    c.textAlign = "center";
    for (let i = now.sent - 1; i > now.sent - many && i > 0; i--) {
      const [x, crumb] = [width - (now.t * PACE - i) * step, TALK[i % TALK.length]];
      if (!crumb) continue;
      const missing = now.gone[i % LOG] === 1;
      const steps = 2 + ((now.grain[i % LOG] ?? 100) / 100) ** 2 * 22;
      gone += missing ? 1 : 0;
      const tall = row * 0.62;
      const rough = (Math.ceil(crumb.loud * steps) / steps) * tall;
      c.fillStyle = missing ? "#ff8a5c" : "#fff1dc";
      c.fillRect(x, row * 0.64 - (missing ? dpr : rough / 2), step * 0.62, missing ? 2 * dpr : Math.max(rough, 2 * dpr));
      c.fillStyle = "#ffd08a";
      c.fillRect(x, row * 1.64 - (crumb.loud * tall) / 2, step * 0.62, Math.max(crumb.loud * tall, 2 * dpr));
      if (crumb.letter.trim()) {
        c.fillText(crumb.letter, x, row * 1.2);
        const [before, after] = [now.gone[(i - 1) % LOG], now.gone[(i + 1) % LOG]];
        c.fillStyle = "#fff1dc";
        if (!missing && !(before && after)) c.fillText(crumb.letter, x, row * 0.2);
      }
    }
    if (lost.current) lost.current.textContent = `${Math.round((gone / many) * 100)}\u00a0%`;
    if (late.current) late.current.textContent = now.wait < 0.05 ? "tout est rangé" : `${now.wait.toFixed(1).replace(".", ",")}\u00a0Mo en attente`;
    return true;
  });
  const slide = (by: number, times: number) => Array.from({ length: times }, () => [70, () => setForce((v) => Math.max(0, Math.min(100, v + by)))] as const);
  useTour(host, [[1500, () => setForce(60)], ...slide(-4, 13), [4200, () => setForce(10)], ...slide(6, 15)], 0.3);
  const listen = (what: "call" | "kept") => {
    voice.current ??= murmur();
    voice.current.wake(heard !== what);
    setHeard(heard === what ? "" : what);
  };
  return (
    <section data-part="hero" className="overflow-hidden px-5 pt-8 pb-12 sm:px-8 lg:px-12 lg:pt-4">
      <style href="cabine" precedence="low">{"@keyframes cabine-tourne{to{rotate:360deg}}"}</style>
      <div ref={host} className="mx-auto grid max-w-[90rem] items-center gap-x-10 lg:grid-cols-[1fr_1.55fr]">
        <div>
          <h1 className="font-(family-name:--display) text-[clamp(2.75rem,5.1vw,5rem)] leading-[0.98] font-(--title-weight) tracking-[-0.04em]">Le réseau lâche, la prise tient</h1>
          <Lead className="mt-6 max-w-[30em]!">Cabine enregistre chaque voix chez la personne qui parle, pas à travers l’appel. La conversation peut hoqueter. Les pistes arrivent entières.</Lead>
          <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><Go href="#debut">Ouvrir une cabine</Go><Go kind="bare" href="#tarifs">Voir les tarifs</Go></p>
        </div>
        <div aria-hidden className="relative -mx-5 max-lg:mt-8 sm:mx-0">
          <svg viewBox="0 0 900 620" className="block w-full">
            <defs>
              <pattern id="cabine-laine" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 6C3 -3 7 -3 8 6S13 15 16 6" fill="none" stroke="#e9c48f" strokeOpacity="0.6" strokeWidth="1.6" /></pattern>
              <radialGradient id="cabine-lueur" cx="0.5" cy="0.2" r="0.9"><stop stopColor="#e39a4a" /><stop offset="0.55" stopColor="#9a5b26" /><stop offset="1" stopColor="#57310f" /></radialGradient>
              <linearGradient id="cabine-cone" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ffe9bd" stopOpacity="0.7" /><stop offset="1" stopColor="#ffe9bd" stopOpacity="0.06" /></linearGradient>
              <linearGradient id="cabine-dehors" x1="0" x2="1"><stop stopColor="#ffd08a" stopOpacity="0.4" /><stop offset="1" stopColor="#ffd08a" stopOpacity="0" /></linearGradient>
            </defs>
            <path d="M300 525C350 440 392 452 428 478C458 430 512 424 600 525Z" fill="#60401f" />
            <path d="M318 525C380 486 420 498 452 508C492 474 536 488 586 525Z" fill="#714c28" />
            <path d="M404 502V488L414 479L424 488V502ZM496 494V482L505 474L514 482V494Z" fill="#2a1708" />
            <path d="M411 491H417V497H411ZM502 485H508V491H502Z" fill="#ffd08a" />
            <rect y="525" width="900" height="95" fill="#38220f" />
            <path d="M0 525H900" stroke="#cf9558" strokeWidth="4" />
            <Booth at={30} coat="#2f8f84" sleeve="#26766d" skin="#b9794a" hair="M88 160C80 134 96 112 122 114C140 114 150 126 147 138C134 134 126 142 122 152C116 150 108 156 110 176C104 186 98 206 84 210C76 196 90 178 88 160Z" />
            <Booth at={570} flip coat="#c2502f" sleeve="#a43f22" skin="#f0c095" hair="M89 158C86 132 104 116 124 118C142 118 150 130 146 142C132 134 122 138 114 146L108 160ZM128 197C118 197 112 190 112 184C124 190 138 188 147 184C148 200 138 208 128 197Z" />
          </svg>
          <div ref={scene} className="absolute inset-0" />
          <span className="absolute start-[6%] top-[3%] text-[0.9375rem] font-semibold sm:top-[13%]">Assia, à Brest</span>
          <span className="absolute end-[6%] top-[3%] text-[0.9375rem] font-semibold sm:top-[13%]">Nils, à Gap</span>
        </div>
        <div data-part="demo" id="demo" className="mt-6 grid items-center gap-x-10 gap-y-6 rounded-(--round) bg-[#2a1708] p-5 sm:p-7 lg:col-span-2 lg:mt-2 lg:grid-cols-[17rem_1fr]">
          <div>
            <Dial label="Force du réseau" shown={`${force}\u00a0%`} value={force} min={0} max={100} onChange={setForce} />
            <div className="mt-2 flex flex-wrap gap-2">
              <Act kind="line" onClick={() => listen("call")} className={join("grow", heard === "call" && "bg-(--ink) text-(--on-tint)")}>{heard === "call" ? "Arrêter" : "Écouter l’appel"}</Act>
              <Act kind="line" onClick={() => listen("kept")} className={join("grow", heard === "kept" && "bg-(--tint) text-(--on-tint)")}>{heard === "kept" ? "Arrêter" : "Écouter la piste"}</Act>
            </div>
          </div>
          <div className="grid min-w-0 gap-x-6 sm:grid-cols-[1fr_11rem]">
            <div ref={waves} aria-hidden className="relative row-span-2 h-56 min-w-0 overflow-hidden mask-[linear-gradient(90deg,transparent,#000_12%)]" />
            <p className="leading-snug max-sm:mt-4 sm:self-center"><b className="font-semibold">Ce que Nils entend</b><br /><span className="text-(--soft)">Paquets perdus&nbsp;: <span ref={lost} className="tabular-nums">0&nbsp;%</span></span></p>
            <p className="leading-snug max-sm:mt-3 sm:self-center"><b className="font-semibold text-(--tint)">Ce qu’Assia garde</b><br /><span className="text-(--soft)">Rien ne manque, <span ref={late} className="tabular-nums">tout est rangé</span></span></p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Ce qui boit le son : mètres carrés, part absorbée à 1 000 hertz, et ce que la surface cachée absorbait déjà. */
const STUFF = [["Un tapis épais", 8, 0.6, 0.06], ["Des rideaux lourds", 6, 0.7, 0.04], ["Un canapé en tissu", 4, 0.7, 0], ["Une couette au mur", 4, 0.6, 0.04]] as const;
/** La formule de Sabine : le volume, divisé par tout ce qui absorbe. Le parquet, le plafond, les murs, et vous. */
const echoOf = (on: readonly boolean[]) => (0.161 * 30) / STUFF.reduce((sum, [, area, takes, hid], i) => sum + (on[i] ? area * (takes - hid) : 0), 12 * 0.06 + 12 * 0.04 + 35 * 0.04 + 0.45);
function Home() {
  const [on, setOn] = useState<readonly boolean[]>([false, false, true, false]);
  const [clap, setClap] = useState(0);
  const sound = useRef<AudioContext | null>(null);
  const echo = echoOf(on);
  const shown = useGlide(echo, 600);
  useEffect(() => () => void sound.current?.close(), []);
  /** Un claquement, puis du souffle qui s'éteint de 60 décibels en `echo` secondes : c'est la définition de la réverbération. */
  const hit = () => {
    const ear = (sound.current ??= new AudioContext());
    const [buffer, play, warm] = [ear.createBuffer(1, Math.ceil(ear.sampleRate * (echo + 0.05)), ear.sampleRate), ear.createBufferSource(), ear.createBiquadFilter()];
    const data = buffer.getChannelData(0);
    for (let n = 0; n < data.length; n++) {
      const t = n / ear.sampleRate;
      data[n] = (dice(n) * 2 - 1) * (0.8 * Math.exp(-t * 420) + 0.22 * 10 ** ((-3 * t) / echo));
    }
    warm.type = "lowpass";
    warm.frequency.value = 4200;
    play.buffer = buffer;
    play.connect(warm).connect(ear.destination);
    play.start();
    setClap((n) => n + 1);
  };
  const show = (i: number) => ({ className: "transition-[opacity,translate] duration-300 motion-reduce:transition-none", style: { opacity: on[i] ? 1 : 0, translate: on[i] ? "0 0" : "0 -14px" } });
  return (
    <Part name="extra" tone="tint">
      <style href="cabine-echo" precedence="low">{"@keyframes cabine-onde{from{r:10px;opacity:1}to{r:520px;opacity:0}}@keyframes cabine-barre{from{scale:1 0}}"}</style>
      <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
        <div>
          <Title>La meilleure cabine est chez vous</Title>
          <Lead className="mt-5">Avant le micro, il y a la pièce. Meublez celle-ci&nbsp;: l’écho se calcule par la formule de Sabine, la même que pour une salle de concert.</Lead>
          <div className="mt-7 border-t border-(--line)">
            {STUFF.map(([name], i) => <div key={name} className="border-b border-(--line) py-1"><Flip label={name} on={on[i] ?? false} onChange={(v) => setOn(on.map((was, j) => (j === i ? v : was)))} /></div>)}
          </div>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
            <p role="status" className="leading-tight"><span aria-hidden className="font-(family-name:--display) text-[3.5rem] leading-none font-(--title-weight) tracking-[-0.04em] tabular-nums">{shown.toFixed(2).replace(".", ",")}&nbsp;s</span><span className="sr-only">{echo.toFixed(2).replace(".", ",")}&nbsp;s.</span><br />{echo > 1 ? "Un hall de gare" : echo > 0.5 ? "On vous comprend mieux" : echo > 0.32 ? "Presque un studio" : "Vous pouvez enregistrer"}</p>
            <Act onClick={hit}>Frapper dans ses mains</Act>
          </div>
        </div>
        <div aria-hidden>
          <svg viewBox="0 0 760 520" className="block w-full">
            <rect width="760" height="430" fill="#fff1dc" />
            <rect y="430" width="760" height="22" fill="#a4672f" />
            <path d="M120 430V452M250 430V452M400 430V452M540 430V452M660 430V452" stroke="#5e3d20" strokeWidth="2.5" />
            <path d="M80 90H270V300H80ZM175 90V300M80 190H270" fill="#a9d3d6" stroke="#5e3d20" strokeWidth="9" />
            <g {...show(3)}><path d="M470 60H720V250H470Z" fill="#c2502f" /><path d="M470 123H720M470 187H720M553 60V250M637 60V250" stroke="#ffd9a6" strokeWidth="4" strokeDasharray="9 7" /><path d="M490 60V44M700 60V44" stroke="#2a1708" strokeWidth="6" strokeLinecap="round" /></g>
            <g {...show(1)}><path d="M40 66H310" stroke="#2a1708" strokeWidth="8" strokeLinecap="round" />{[0, 1].map((side) => <g key={side} transform={side ? "translate(350 0) scale(-1 1)" : undefined}><path d="M50 70H132C122 190 134 310 128 424H46C54 300 44 190 50 70Z" fill="#2f8f84" /><path d="M72 74C68 190 78 310 70 422M94 74C100 190 90 310 98 422M114 74C108 190 118 310 112 422" stroke="#1d5f57" strokeWidth="5" fill="none" /></g>)}</g>
            <g {...show(2)}><path d="M470 300C470 280 490 276 500 276H690C704 276 718 284 718 300V350H470Z" fill="#8c5a2b" /><path d="M448 336C448 318 480 318 484 336V374H704V336C708 318 740 318 740 336V416H448Z" fill="#a86d36" /><path d="M594 280V372" stroke="#6e4319" strokeWidth="4" /><path d="M464 416V430M724 416V430" stroke="#2a1708" strokeWidth="10" /></g>
            <g {...show(0)}><path d="M210 430H640L664 452H186Z" fill="#c2502f" /><path d="M250 431L236 451M330 431L322 451M410 431L408 451M490 431L494 451M570 431L582 451" stroke="#ffd9a6" strokeWidth="7" /></g>
            <path d="M352 424L362 318L402 318L412 424" fill="none" stroke="#33251f" strokeWidth="26" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M344 336C338 262 352 218 382 218C414 218 426 262 420 336Z" fill="#5a2a5c" />
            <path d="M352 244C330 262 344 274 372 262M412 244C434 262 420 274 394 262" fill="none" stroke="#472049" strokeWidth="18" strokeLinecap="round" />
            <path d="M374 252L390 270M390 252L374 270" stroke="#b9794a" strokeWidth="13" strokeLinecap="round" />
            <circle cx="382" cy="178" r="33" fill="#b9794a" /><path d="M348 178C344 140 366 130 384 132C408 132 420 152 415 176C402 170 394 158 390 152C382 168 364 172 348 178Z" fill="#2a1708" />
            <path d="M371 184V188M393 184V188M374 198Q382 205 390 198" stroke="#2a1708" strokeWidth="4" strokeLinecap="round" fill="none" />
            {clap > 0 && <g key={clap}>{Array.from({ length: 6 }, (_, i) => <circle key={i} cx="382" cy="262" r="10" fill="none" stroke="#c2502f" strokeWidth={9 * 10 ** ((-3 * i * 0.13) / echo) + 0.4} className="animate-[cabine-onde_700ms_ease-out_both] motion-reduce:hidden" style={{ animationDelay: `${i * 130}ms` }} />)}</g>}
            <g key={`barres-${clap}`} fill="#2a1708">{Array.from({ length: 64 }, (_, i) => <rect key={i} x={i * 12} y="464" width="7" height={Math.max(1.5, 56 * 10 ** ((-1.1 * i * 0.026) / echo))} style={{ animationDelay: `${i * 26}ms`, transformOrigin: "0 464px" }} className={clap ? "animate-[cabine-barre_120ms_ease-out_both] motion-reduce:animate-none" : undefined} />)}</g>
          </svg>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-(--soft)">Pièce de 4&nbsp;m sur 3, haute de 2,50&nbsp;m. En bas, le claquement qui s’éteint. Coefficients usuels à 1&nbsp;000 hertz, arrondis.</p>
        </div>
      </div>
    </Part>
  );
}

const Lane = ({ name, seed, tone, shift = 0, gap }: { name: string; seed: number; tone: string; shift?: number; gap?: readonly [number, number] }) => (
  <div className="flex items-center gap-4 border-b border-(--line) py-4 last:border-0">
    <span className="w-16 shrink-0 text-[0.9375rem]">{name}</span>
    <svg viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden className="h-14 min-w-0 flex-1" fill={tone}>{Array.from({ length: 80 }, (_, i) => { const quiet = gap && i >= gap[0] && i < gap[1]; const tall = quiet ? 2 : 5 + 40 * dice(seed + i) * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.21 + seed))); return <rect key={i} x={i * 5 + shift} y={24 - tall / 2} width="3" height={tall} />; })}</svg>
  </div>
);
const Panel = ({ children }: { children: ReactNode }) => <div className="rounded-(--round) border border-(--line) bg-(--card) p-6 sm:p-9">{children}</div>;
/** Une heure de WAV, en mégaoctets : mesures par seconde, trois octets chacune, 3 600 secondes. */
const hour = (hertz: number) => `${((hertz * 3 * 3600) / 1e6).toFixed(1).replace(".", ",")}\u00a0Mo`;

export function CabinePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><path d="M3 3h18v18H3z" fill="#cf9558" /><path d="M6.5 6.5h11v11h-11z" fill="#2a1708" /><path d="M9 21c0-6 .5-9 3-9s3 3 3 9" fill="#ffd08a" /><circle cx="12" cy="10" r="2.5" fill="#ffd08a" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh text-balance">
      <NavBar name="Cabine" mark={mark} links={[["L’appel et la piste", "#demo"], ["Le studio", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Ouvrir une cabine", "#debut"]} />
      <main>
        <Studio />
        <ProofLedger
          title="Loin des yeux, près du micro"
          heads={["L’émission", "Ce qu’elle enregistre", "À combien"]}
          rows={[
            ["Radio Passerelle", "Un gardien de phare et une bergère, chaque lundi, qui ne se sont jamais vus.", "2 cabines"],
            ["Le Quart d’heure de Suzon", "Une grand-mère lit des contes à onze petits-enfants dispersés.", "12 cabines"],
            ["Chœur des Absents", "Une chorale répète pupitre par pupitre, puis chacun rend sa voix.", "31 cabines"],
            ["Studio Belle-Humeur", "Des livres audio, lus dans des placards à manteaux.", "4 cabines"],
          ]}
          note="Émissions d’exemple&nbsp;: aucune n’existe. Les placards, si."
        />
        <Home />
        <Tabs
          title="Ce qu’un studio fait sans le dire"
          items={[
            { title: "Une piste par personne", text: "Chacun sa bande, du premier mot au dernier. Une toux chez l’un ne gâche pas la phrase de l’autre.", figure: <Panel><Lane name="Assia" seed={3} tone="#ffd08a" gap={[30, 46]} /><Lane name="Nils" seed={41} tone="#ff8a5c" gap={[4, 28]} /><Lane name="Oumar" seed={77} tone="#8fd6c8" gap={[44, 72]} /></Panel> },
            { title: "Les pistes remises à l’heure", text: "Deux ordinateurs ne comptent jamais tout à fait pareil. Vingt millionièmes d’écart font 72 millisecondes en une heure\u00a0: assez pour s’entendre deux fois.", figure: <Panel><Lane name="Avant" seed={3} tone="#ffd08a" /><Lane name="" seed={3} tone="#ff8a5c" shift={9} /><Lane name="Après" seed={3} tone="#ffd08a" /><Lane name="" seed={3} tone="#ff8a5c" /></Panel> },
            { title: "L’invité entre sans compte", text: "Un lien, un prénom, un essai de micro. Le voyant s’allume quand vous enregistrez, et il le voit aussi.", figure: <Panel><p className="font-(family-name:--display) text-[2rem] leading-tight font-(--title-weight)">Assia vous attend en cabine.</p><p className="mt-3 text-(--soft)">Mettez un casque, fermez la fenêtre. Votre voix sera gardée sur votre machine, puis envoyée quand elle pourra.</p><p className="mt-8 flex items-center gap-3 font-semibold"><span className="size-4 rounded-full bg-[#ff6a45]" />Le voyant rouge veut dire&nbsp;: on enregistre.</p></Panel> },
            { title: "Des fichiers sans surprise", text: "Du WAV, sans perte, une heure par voix. Vous les ouvrez dans le logiciel que vous avez déjà.", figure: <Panel><table className="w-full text-start"><tbody>{[["assia.wav", 48000], ["nils.wav", 48000], ["musique.wav", 96000]].map(([file, hertz]) => <tr key={file} className="border-b border-(--line) last:border-0"><th scope="row" className="py-4 text-start font-semibold">{file}</th><td className="py-4 text-(--soft)">{Number(hertz) / 1000}&nbsp;kHz, 24 bits</td><td className="py-4 text-end tabular-nums">{hour(Number(hertz))}</td></tr>)}</tbody></table></Panel> },
          ]}
        />
        <PlanTable
          tone="card"
          title="On loue la cabine, pas la voix"
          lead="Vos enregistrements sont à vous, dans toutes les formules, et ils partent quand vous partez."
          heads={[{ name: "Essai", price: "0\u00a0€" }, { name: "Émission", price: "15\u00a0€" }, { name: "Maison", price: "48\u00a0€" }]}
          rows={[
            { label: "Heures gardées par mois", cells: ["2", "20", "Sans limite"] },
            { label: "Cabines dans une même prise", cells: ["2", "8", "40"] },
            { label: "Pistes sans perte, 48\u00a0kHz", cells: [true, true, true] },
            { label: "Recalage des horloges", cells: [true, true, true] },
            { label: "Image gardée sur place aussi", cells: [false, true, true] },
            { label: "Quelqu’un répond le dimanche", cells: [false, false, true] },
          ]}
          act="Commencer par l’essai"
          note="Prix par mois, pour toute l’équipe. Vos invités n’ont rien à payer."
        />
        <FaqOpen
          title="Avant d’allumer le voyant"
          items={[
            ["Et si l’ordinateur de l’invité s’éteint\u00a0?", "La prise s’écrit sur son disque toutes les deux secondes. Au retour, elle repart de là, et vous voyez l’endroit de la coupure."],
            ["Mon invité doit-il laisser la page ouverte\u00a0?", "Jusqu’à ce que sa jauge soit pleine. Avec un bon réseau, c’est déjà fait quand vous vous dites au revoir."],
            ["Faut-il un vrai micro\u00a0?", "Un micro à cinquante euros dans une chambre meublée bat un micro de studio dans une salle de bains."],
            ["Qui peut entendre les prises\u00a0?", "Vous, et les personnes à qui vous donnez la clé. Personne chez nous, sauf si vous le demandez pour un dépannage."],
          ]}
        />
        <EndBand title="Fermez la porte, on enregistre" lead="Deux heures par mois pour essayer, sans carte bancaire." act={["Ouvrir une cabine", "#haut"]} second={["Revoir l’appel qui lâche", "#demo"]} />
      </main>
      <FootColumns name="Cabine" mark={mark} line="Chacun chez soi, le son au complet." links={[["L’appel et la piste", "#demo"], ["Le studio", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Cabine, ses émissions, Assia, Nils et les tarifs sont imaginaires. Les paquets perdus, l’envoi en attente et l’écho de la pièce sont calculés dans la page&nbsp;; les voix sont des oscillateurs, et aucun micro n’est utilisé." />
    </div>
  );
}
