"use client";

import "@fontsource-variable/syne/index.css";
import "@fontsource-variable/archivo/index.css";
import "@fontsource/commit-mono/index.css";
import { type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Des onglets : le nom à gauche, ce qu'il montre à droite. Les flèches passent de l'un à l'autre. */
function Tabs({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  const [open, setOpen] = useState(0);
  const base = useId();
  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (open + step + items.length) % items.length;
    setOpen(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
  };
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <div className="mt-12 grid gap-8 lg:grid-cols-[22rem_1fr] lg:gap-12">
        <div role="tablist" aria-label={title} className="grid content-start">
          {items.map((item, i) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              id={`${base}-${i}`}
              aria-controls={`${base}-panel`}
              aria-selected={i === open}
              tabIndex={i === open ? 0 : -1}
              onClick={() => setOpen(i)}
              onKeyDown={move}
              className={join(RING, "cursor-pointer border-t py-5 text-start transition-colors duration-150", i === open ? "border-(--ink)" : "border-(--line) text-(--soft) hover:text-(--ink)")}
            >
              <span className="block text-[1.125rem] font-semibold">{item.title}</span>
              <span className={join("grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none", i === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <span className="overflow-hidden"><span className="block pt-2 leading-relaxed text-(--soft)">{item.text}</span></span>
              </span>
            </button>
          ))}
        </div>
        <div key={open} role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${open}`} className="min-w-0 transition-opacity duration-300 starting:opacity-0">{items[open]?.figure}</div>
      </div>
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

/** Vrai tant qu'une part de l'élément est à l'écran. */
function useSeen(host: RefObject<Element | null>, part = 0.35): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: enough(el, part) });
    watch.observe(el);
    return () => watch.disconnect();
  }, [host, part]);
  return seen;
}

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

/** Un registre : qui s'en sert, et pour quoi. La preuve par l'usage plutôt que par le logo. */
function ProofLedger({ title, heads, rows, note, tone }: { title: string; heads: readonly [string, string, string]; rows: readonly (readonly [string, string, string])[]; note: string; tone?: Tone }) {
  return (
    <Part name="proof" tone={tone}>
      <Title>{title}</Title>
      <table className="mt-10 w-full border-collapse text-start text-[1.0625rem]">
        <thead className="max-sm:sr-only">
          <tr>{heads.map((head) => <th key={head} scope="col" className="border-b-2 border-(--ink) pe-6 pb-3 text-start text-[0.9375rem] font-semibold">{head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([who, what, when]) => (
            <tr key={who} className="border-b border-(--line) align-top max-sm:grid max-sm:py-4">
              <th scope="row" className="py-4 pe-6 text-start font-semibold max-sm:py-0"><span className="flex items-center gap-2.5"><Crest name={who} />{who}</span></th>
              <td className="py-4 pe-6 text-(--soft) max-sm:py-1">{what}</td>
              <td className="py-4 text-(--soft) tabular-nums max-sm:py-0">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Sample>{note}</Sample>
    </Part>
  );
}
