"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EndPoster, FootColophon } from "../kit/end";
import { FaqStack } from "../kit/faq";
import { Steps } from "../kit/features";
import { dressed, join, RING, type Look } from "../kit/look";
import { NavCorner } from "../kit/nav";
import { Act, Choice, Dial, Flip, Glyph, Go, Lead, Part, Title } from "../kit/parts";
import { PlanMeter } from "../kit/plans";
import { useDrawing, useTour } from "../kit/play";
import { ProofStories } from "../kit/proof";

const LOOK: Look = {
  paper: "#ffffff",
  card: "#fdf2f2",
  ink: "#2b0d12",
  soft: "#74515a",
  line: "#f2d6d8",
  tint: "#cf2f3c",
  onTint: "#ffffff",
  display: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  text: "'Bricolage Grotesque Variable', 'Bricolage Grotesque', sans-serif",
  round: 26,
  press: 999,
  weight: 700,
  track: -0.045,
  lead: 0.98,
  size: 4,
  wide: 84,
};

// --- L'air, et la personne qui l'écoute ----------------------------------------
/** Un tour dure trente jours. Au bout de trois, on n'insiste plus. */
const TURN = 30;
const TURNS = 3;
/** Dix messages, et la corde que chacun pince. Quand l'attente s'allonge, on n'en joue que les premiers. */
const TUNE = [
  ["Bonjour", 1], ["Par où commencer", 3], ["Le raccourci que tout le monde rate", 2], ["L’histoire de Rosa", 4], ["Une question, une seule", 1],
  ["Ce qui a changé ce mois-ci", 2], ["Un café\u00a0?", 0], ["Deux minutes pour finir", 3], ["On vous garde la place", 2], ["Dernière note", 0],
] as const;
/** Sol, la, si, ré, mi : cinq notes qui vont toujours ensemble. */
const PITCH = [392, 440, 493.88, 587.33, 659.26] as const;
type Goal = "join" | "reply" | "visit";
const GOALS: Record<Goal, { rule: string; did: string }> = {
  join: { rule: "elle s’inscrit", did: "s’est inscrite" },
  reply: { rule: "elle répond", did: "a répondu" },
  visit: { rule: "elle revient", did: "est revenue" },
};
type Ear = "nour" | "salome" | "odile";
/** Combien de messages elle ouvre, combien il lui en faut, et combien de jours elle laisse passer avant d'agir. */
const EARS: Record<Ear, { name: string; habit: string; every: number; slow: number; needs: Record<Goal, number> }> = {
  nour: { name: "Nour", habit: "Nour lit tout", every: 1, slow: 1, needs: { visit: 1, reply: 2, join: 3 } },
  salome: { name: "Salomé", habit: "Salomé en ouvre un sur deux", every: 2, slow: 3, needs: { visit: 2, reply: 4, join: 3 } },
  odile: { name: "Odile", habit: "Odile hésite longtemps", every: 1, slow: 5, needs: { visit: 4, reply: 9, join: 7 } },
};
/** On joue l'air jusqu'au jour où elle agit. `end` : ce jour-là, ou la fin du troisième tour. */
function sing(wait: number, ear: Ear, goal: Goal) {
  const { every, slow, needs } = EARS[ear];
  const notes = Math.min(TUNE.length, Math.ceil(TURN / wait));
  const days = Array.from({ length: notes * TURNS }, (_, i) => Math.floor(i / notes) * TURN + (i % notes) * wait);
  const click = days[needs[goal] * every - 1];
  const end = click === undefined ? TURN * TURNS : click + slow;
  const done = end < TURN * TURNS;
  return { notes, end: done ? end : TURN * TURNS, done, sent: done ? days.filter((day) => day <= end).length : days.length, all: days.length };
}

interface Heard {
  day: number;
  note: number;
  over: boolean;
}
/** La portée en anneau : cinq cordes, une tête de lecture, des notes qui les pincent. */
function Ring({ wait, end, done, run, onHear, onPluck }: { wait: number; end: number; done: boolean; run: string; onHear: (heard: Heard) => void; onPluck: (string: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const play = useRef({ run: "", day: -1, over: false, rest: 0, hits: [] as { string: number; angle: number; age: number }[] });
  useDrawing(host, (c, { width: w, height: h, delta, dpr, still }) => {
    const { current: p } = play;
    const notes = Math.min(TUNE.length, Math.ceil(TURN / wait));
    const turnOf = (day: number) => -Math.PI / 2 + (day / TURN) * Math.PI * 2;
    if (p.run !== run) {
      Object.assign(p, { run, day: still ? end : -2, over: false, rest: 0, hits: [] });
      if (!still) onHear({ day: 0, note: -1, over: false });
    }
    if (!p.over) {
      const from = p.day;
      p.day = Math.min(end, p.day + (still ? 0 : delta * 3.1));
      for (let i = 0; i < notes * TURNS; i++) {
        const day = Math.floor(i / notes) * TURN + (i % notes) * wait;
        if (day <= from || day > p.day || still) continue;
        const [, string] = TUNE[i % notes] ?? TUNE[0];
        p.hits.push({ string, angle: turnOf(day), age: 0 });
        onPluck(string);
        onHear({ day, note: i % notes, over: false });
      }
      if (p.day >= end) {
        p.over = true;
        // Le dernier accord : toutes les cordes, à l'endroit où l'air s'arrête.
        if (done && !still) for (const string of [0, 2, 4]) { p.hits.push({ string, angle: turnOf(end), age: 0 }); onPluck(string); }
        onHear({ day: end, note: -1, over: true });
      }
    } else p.rest = Math.min(1, p.rest + (still ? 1 : delta * 1.6));
    p.hits = p.hits.filter((hit) => (hit.age += delta) < 2.4);

    const u = Math.min(w, h) / 832;
    const tight = w / dpr < 520;
    const [low, step, big] = tight ? [262, 27, 1.55] : [276, 20, 1];
    const radius = (string: number) => (low + string * step) * u;
    c.translate(w / 2, h / 2);
    const at = turnOf(Math.max(0, p.day));
    // La traînée : ce qui vient d'être joué reste un peu en l'air.
    if (!still) {
      c.lineWidth = (step * 4 + 30) * u;
      for (let i = 0; i < 40; i++) {
        c.strokeStyle = `rgb(207 47 60 / ${0.2 * (1 - i / 40) ** 2 * (1 - p.rest)})`;
        c.beginPath();
        c.arc(0, 0, radius(2), at - ((i + 1) / 40) * 1.1, at - (i / 40) * 1.1 + 0.004);
        c.stroke();
      }
    }
    c.strokeStyle = "#2b0d12";
    for (let string = 0; string < 5; string++) {
      const hits = p.hits.filter((hit) => hit.string === string);
      c.lineWidth = (tight ? 2.6 : 1.8) * u;
      c.beginPath();
      if (!hits.length) c.arc(0, 0, radius(string), 0, Math.PI * 2);
      else {
        for (let i = 0; i <= 420; i++) {
          const angle = (i / 420) * Math.PI * 2;
          let r = radius(string);
          for (const hit of hits) {
            const far = Math.abs(((angle - hit.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            r += 11 * u * Math.exp(-hit.age * 2.6 - far * 1.5) * Math.cos(far * 13) * Math.cos(hit.age * 58);
          }
          c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
        }
      }
      c.stroke();
    }
    /** Une barre qui traverse la portée. */
    const bar = (angle: number, thick: number, paint: string, from = radius(0), to = radius(4)) => {
      c.beginPath();
      c.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      c.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      c.lineWidth = thick * u;
      c.strokeStyle = paint;
      c.stroke();
    };
    // La barre de reprise, en haut : c'est ici que l'air recommence.
    bar(-Math.PI / 2 - 0.05, 8 * big, "#2b0d12");
    bar(-Math.PI / 2 - 0.085, 2 * big, "#2b0d12");
    c.fillStyle = "#2b0d12";
    for (const string of [1.5, 2.5]) {
      c.beginPath();
      c.arc(Math.cos(-Math.PI / 2 - 0.125) * radius(string), Math.sin(-Math.PI / 2 - 0.125) * radius(string), 4.2 * u * big, 0, Math.PI * 2);
      c.fill();
    }
    const [turn, now] = [Math.floor(Math.max(0, p.day - 0.001) / TURN), Math.max(0, p.day)];
    for (let k = 0; k < notes; k++) {
      const day = turn * TURN + k * wait;
      const [, string] = TUNE[k] ?? TUNE[0];
      const played = day <= now && p.day >= 0;
      const mute = !played && p.over;
      const age = p.hits.find((hit) => hit.string === string && Math.abs(hit.angle - turnOf(day)) < 0.001)?.age ?? 9;
      const swell = (1 + 0.55 * Math.exp(-age * 5)) * big;
      c.save();
      c.rotate(turnOf(day) + Math.PI / 2);
      c.translate(0, -radius(string));
      const paint = mute ? "#dcb4b9" : played ? "#cf2f3c" : "#2b0d12";
      c.strokeStyle = paint;
      c.fillStyle = mute ? "#ffffff" : paint;
      c.lineWidth = 3 * u * big;
      const tall = -(radius(4) - radius(string)) - 46 * u * (big > 1 ? 1.1 : 1);
      c.beginPath();
      c.moveTo(12 * u * swell, -3 * u);
      c.lineTo(12 * u * swell, tall);
      // Un crochet : c'est une croche, elle ne traîne pas.
      c.quadraticCurveTo(15 * u * big, tall + 20 * u * big, 28 * u * big, tall + 26 * u * big);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 13.5 * u * swell, 9.8 * u * swell, -0.36, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    if (p.over) {
      bar(at + 0.03, 2 * big, "#cf2f3c");
      bar(at + 0.065, 9 * big, "#cf2f3c");
    } else {
      const [from, to] = [radius(0) - 14 * u, radius(4) + 22 * u];
      bar(at, 3.5 * big, "#cf2f3c", from, to);
      c.fillStyle = "#cf2f3c";
      c.beginPath();
      c.arc(Math.cos(at) * to, Math.sin(at) * to, 8 * u * big, 0, Math.PI * 2);
      c.fill();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    return !p.over || p.hits.length > 0 || p.rest < 1;
  });
  return <div ref={host} aria-hidden className="absolute inset-0" />;
}

const FIGURES = ["Aucun", "Un seul", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"] as const;
const digits = (many: number) => FIGURES[many] ?? String(many);

function Loop({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const studio = useRef<AudioContext | null>(null);
  const [wait, setWait] = useState(4);
  const [ear, setEar] = useState<Ear>("nour");
  const [goal, setGoal] = useState<Goal>("join");
  const [again, setAgain] = useState(0);
  const [loud, setLoud] = useState(false);
  const { end, done, sent, all } = useMemo(() => sing(wait, ear, goal), [wait, ear, goal]);
  const [heard, setHeard] = useState<Heard>({ day: 0, note: 0, over: false });
  useEffect(() => () => void studio.current?.close(), []);
  /** Une corde pincée : trois sinus qui s'éteignent à des vitesses différentes. Muet tant que personne n'a demandé le son. */
  const pluck = (string: number) => {
    const { current: audio } = studio;
    if (!audio || audio.state !== "running") return;
    const start = audio.currentTime;
    for (const [times, level, long] of [[1, 0.2, 1.7], [2, 0.07, 0.9], [3.01, 0.03, 0.45]] as const) {
      const [tone, gain] = [audio.createOscillator(), audio.createGain()];
      tone.frequency.value = (PITCH[string] ?? 440) * times;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + long);
    }
  };
  const listen = () => {
    if (loud) void studio.current?.suspend();
    else {
      studio.current ??= new AudioContext();
      void studio.current.resume();
      setAgain(again + 1);
    }
    setLoud(!loud);
  };
  useTour(host, [[7200, () => setEar("salome")], [12500, () => setWait(3)]], 0.3);
  const title = TUNE[heard.note]?.[0];
  const spared = all - sent;
  return (
    <div ref={host} data-part="demo" id="demo" className="mx-auto grid max-w-(--wide) items-center gap-x-6 gap-y-12 md:max-xl:grid-cols-2 xl:grid-cols-[15rem_1fr_15rem]">
      <div className="relative mx-auto w-full max-w-[52rem] text-center md:max-xl:col-span-2 xl:order-2">
        {children}
        <div className="relative flex aspect-square items-center justify-center">
          <Ring wait={wait} end={end} done={done} run={`${wait}${ear}${goal}${again}`} onHear={setHeard} onPluck={pluck} />
          <p className="relative flex size-[59%] flex-col items-center justify-center rounded-full bg-(--tint) text-(--on-tint) md:pt-[33%]">
            <b className="text-[clamp(1.125rem,1.6vw,1.375rem)] leading-tight tabular-nums">{heard.over ? (done ? "Fin" : "Silence") : `Jour ${(heard.day % TURN) + 1}${heard.day >= TURN ? `, tour ${Math.floor(heard.day / TURN) + 1}` : ""}`}</b>
            <span className="min-h-[2.6em] max-w-[13em] pt-1 leading-tight max-md:px-3">{heard.over ? (done ? `${EARS[ear].name} ${GOALS[goal].did}` : "Trois tours, on n’insiste plus") : (title ?? "Un peu de silence")}</span>
          </p>
        </div>
      </div>
      <div className="xl:order-1">
        <h2 className="font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">Entre deux notes</h2>
        <Dial className="mt-3" label="On attend" shown={`${wait} jours`} value={wait} min={3} max={14} onChange={setWait} />
        <h2 className="mt-8 font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">L’air s’arrête quand</h2>
        <Choice label="L’air s’arrête quand" className="mt-4 flex-col!" item="justify-start! w-full" options={[["join", GOALS.join.rule], ["reply", GOALS.reply.rule], ["visit", GOALS.visit.rule]]} value={goal} onChange={setGoal} />
      </div>
      <div className="xl:order-3">
        <h2 className="font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">Qui écoute&nbsp;?</h2>
        <Choice label="Qui écoute" className="mt-4 flex-col!" item="justify-start! w-full text-start" options={[["nour", EARS.nour.habit], ["salome", EARS.salome.habit], ["odile", EARS.odile.habit]]} value={ear} onChange={setEar} />
        <p aria-live="polite" className="mt-6 min-h-[6.5em] leading-snug">
          {heard.over ? (done ? <><b>{EARS[ear].name} {GOALS[goal].did} au jour {end + 1}.</b> {digits(sent)} message{sent > 1 ? "s" : ""} {sent > 1 ? "ont" : "a"} suffi. {spared > 1 ? `Les ${spared} suivants ne partiront pas.` : "Il était temps."}</> : <><b>Rien en trois mois.</b> {sent} messages sont partis. Ritournelle s’arrête d’elle-même, et vous conseille d’appeler.</>) : <span className="text-(--soft)">L’air joue. S’il ne servait à rien, il compterait {all} messages en trois mois.</span>}
        </p>
        <p className="flex flex-wrap gap-2 motion-reduce:hidden">
          <Act kind="line" onClick={() => setAgain(again + 1)} className="px-3.5!"><Glyph name="play" />Rejouer</Act>
          <Act kind={loud ? "solid" : "line"} aria-pressed={loud} onClick={listen} className="px-3.5! whitespace-nowrap">Avec le son</Act>
        </p>
      </div>
    </div>
  );
}

// --- L'orchestre ----------------------------------------------------------------
/** Trois voix écrivent à la même personne. Dans l'ordre où elles passent quand elles se gênent. */
const VOICES = [
  { name: "Reçus", days: [3, 14, 23], line: 0 },
  { name: "Accueil", days: [0, 3, 7, 14, 21], line: 2 },
  { name: "Nouveautés", days: [7, 14, 22, 28], line: 4 },
] as const;
function Orchestra() {
  const [tuned, setTuned] = useState(false);
  const [gap, setGap] = useState(2);
  const score = useMemo(() => {
    const taken: number[] = [];
    return VOICES.flatMap(({ days, line }, voice) => days.map((day) => {
      let at: number = day;
      while (taken.some((one) => Math.abs(one - at) < gap)) at++;
      taken.push(at);
      return { voice, line, day, at };
    }));
  }, [gap]);
  const shown = score.map((note) => ({ ...note, x: tuned ? note.at : note.day }));
  const clash = shown.filter((note, i) => shown.some((other, j) => i !== j && Math.abs(other.x - note.x) < gap));
  const late = score.reduce((worst, note) => (note.at - note.day > worst.at - worst.day ? note : worst), score[0] ?? { voice: 0, line: 0, day: 0, at: 0 });
  const across = (day: number) => 118 + day * 24.4;
  return (
    <Part name="extra" tone="ink">
      <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
        <Title>Quand tout le monde joue en même temps</Title>
        <Lead>L’accueil, les nouveautés et les reçus s’ignorent. La personne, elle, reçoit tout le même matin. Ritournelle tient la baguette&nbsp;: une seule note à la fois.</Lead>
      </div>
      <div tabIndex={0} role="group" aria-label="Quand tout le monde joue en même temps" className={join(RING, "mt-12 overflow-x-auto [scrollbar-width:thin]")}>
        <svg viewBox="0 0 1000 216" role="img" aria-label={`Trois séries de messages sur un mois, ${clash.length} message${clash.length > 1 ? "s" : ""} trop proche${clash.length > 1 ? "s" : ""}`} className="block w-full min-w-[46rem]">
          {[...new Set(clash.map(({ x }) => x))].map((x) => <rect key={x} x={across(x) - 12} y="18" width="24" height="164" rx="12" fill="#cf2f3c" />)}
          {[0, 1, 2, 3, 4].map((line) => <path key={line} d={`M106 ${52 + line * 24}H1000`} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" />)}
          {VOICES.map(({ name, line }) => <text key={name} x="0" y={58 + line * 24} fontSize="16" fill="#ffffff">{name}</text>)}
          {shown.map(({ voice, line, day, x }) => (
            <g key={`${voice}-${day}`} style={{ transform: `translate(${across(x)}px, ${52 + line * 24}px)` }} className="transition-transform duration-700 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none">
              <path d="M8 -2V-40" stroke="#ffffff" strokeWidth="2.5" />
              {voice === 0 ? <path d="M-9 -8H9V8H-9z" fill="#ffffff" /> : <ellipse rx="10.5" ry="7.6" transform="rotate(-20)" fill={voice === 1 ? "#ffffff" : "#2b0d12"} stroke="#ffffff" strokeWidth="2.5" />}
            </g>
          ))}
          {[1, 10, 20, 30].map((day) => <text key={day} x={across(day - 1)} y="208" textAnchor="middle" fontSize="15" fill="#ffffff" fillOpacity="0.8">jour {day}</text>)}
        </svg>
      </div>
      <div className="mt-8 grid items-center gap-x-16 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.375rem,2.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.03em]">{clash.length ? `${digits(clash.length)} messages sur ${digits(score.length).toLowerCase()} se marchent dessus.` : tuned ? `Plus aucun choc. Le plus patient attend ${late.at - late.day} jour${late.at - late.day > 1 ? "s" : ""}, et c’est ${["un reçu", "un mot d’accueil", "une nouveauté"][late.voice]}.` : "À cet écart-là, personne ne se gêne."}</p>
        <div className="grid gap-3">
          <Flip label="Laisser Ritournelle accorder" on={tuned} onChange={setTuned} />
          <Dial label="Jamais deux messages à moins de" shown={gap > 1 ? `${gap} jours` : "1 jour"} value={gap} min={1} max={3} onChange={setGap} />
        </div>
      </div>
    </Part>
  );
}

/** Une petite portée droite, pour les étapes : les notes données, et une barre au bout si l'air s'arrête. */
const Stave = ({ notes, stop }: { notes: readonly number[]; stop?: boolean }) => (
  <svg viewBox="0 0 220 84" aria-hidden className="block w-full max-w-[17rem]">
    {[0, 1, 2, 3, 4].map((line) => <path key={line} d={`M0 ${22 + line * 12}H220`} stroke="var(--ink)" strokeWidth="1.2" />)}
    {notes.map((line, i) => <g key={i} transform={`translate(${24 + i * 42} ${70 - line * 12})`}><path d="M7 -1V-34" stroke="var(--tint)" strokeWidth="2.2" /><ellipse rx="8" ry="5.8" transform="rotate(-20)" fill="var(--tint)" /></g>)}
    {stop && <path d="M206 22V70M214 22V70" stroke="var(--ink)" strokeWidth="5" />}
  </svg>
);
const money = (value: number) => `${value.toLocaleString("fr-FR")}\u00a0€`;

export function RitournellePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="4.5" fill="#cf2f3c" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance">
      <NavCorner name="Ritournelle" mark={mark} links={[["L’air", "#demo"], ["Comment on l’écrit", "#fonctions"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} act={["Écrire un air", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-22 pb-(--air) sm:px-8 lg:px-12 xl:pt-10">
          <Loop>
            <h1 className="z-10 text-[3rem] leading-[0.94] font-bold tracking-[-0.055em] max-md:mb-8 md:absolute md:top-[30%] md:left-1/2 md:w-[8.6em] md:-translate-x-1/2 md:text-[clamp(2.5rem,3.9vw,3.625rem)] md:text-(--on-tint)">Un petit air qui revient, et sait s’arrêter</h1>
          </Loop>
          <p className="mx-auto mt-14 max-w-[34em] text-center text-[1.25rem] leading-relaxed">Ritournelle envoie les messages de votre logiciel, dans l’ordre et au bon moment. Dès que la personne a fait ce que vous espériez, elle se tait.</p>
          <p className="mt-6 text-center"><Go href="#debut" className="min-h-13! px-7! text-[1.0625rem]!">Écrire un air</Go></p>
        </section>
        <Orchestra />
        <Steps
          title="Quatre mesures, et c’est joué"
          items={[
            { title: "Écrivez l’air", text: "Un message par note, avec vos mots. Pas de blocs à empiler\u00a0: une page blanche, une image si vous y tenez.", figure: <Stave notes={[1]} /> },
            { title: "Posez les silences", text: "Deux jours, une semaine, «\u00a0pas le dimanche\u00a0». Le silence est réglé avant le message, pas après.", figure: <Stave notes={[1, 3]} /> },
            { title: "Dites ce que vous espérez", text: "Une inscription, une réponse, un retour. C’est la seule question obligatoire, et elle arrête tout.", figure: <Stave notes={[1, 3, 2]} stop /> },
            { title: "Écoutez", text: "Pas un taux d’ouverture\u00a0: la note après laquelle les gens agissent. Souvent la troisième. Coupez le reste.", figure: <Stave notes={[1, 3, 2, 4]} stop /> },
          ]}
        />
        <ProofStories
          tone="card"
          title="Des airs plus courts qu’avant"
          stories={[
            { who: "Partage de potager", before: "Onze messages de bienvenue, écrits en trois ans par quatre personnes, que plus personne n’osait relire.", after: "Il en reste quatre. Le cinquième ne partait qu’à des gens déjà inscrits depuis la veille." },
            { who: "Studio Quatre Mains", before: "Un rappel chaque lundi, à tout le monde, y compris à ceux qui avaient payé le dimanche.", after: "Le rappel s’arrête au paiement. La boîte aux réclamations aussi." },
            { who: "Bibliothèque Azur", before: "Trois services, trois listes, et un abonné qui recevait la même invitation sous trois signatures.", after: "Une note à la fois. Les invitations attendent que les retours de livres soient passés." },
          ]}
          note="Histoires d’exemple&nbsp;: ces maisons et leurs messages sont inventés."
        />
        <PlanMeter
          title="On paie l’auditoire, pas les notes"
          lead="Autant de messages que vous voulez. Une personne pour qui l’air s’est arrêté ne compte plus le mois suivant."
          dial={{ label: "Personnes qui écoutent, ce mois-ci", min: 0, max: 20000, step: 500, from: 4000, show: (value) => value.toLocaleString("fr-FR") }}
          price={(value) => money(Math.max(0, value - 1000) * 0.006)}
          lines={(value) => [["Les mille premières", "0\u00a0€"], [value > 1000 ? `${(value - 1000).toLocaleString("fr-FR")} autres, à 6\u00a0€ le millier` : "Au-delà, 6\u00a0€ le millier", money(Math.max(0, value - 1000) * 0.006)], ["Messages envoyés", "0\u00a0€"]]}
          act="Écrire un air"
          note="Tarifs d’exemple, par mois et hors taxes."
        />
        <FaqStack
          tone="card"
          title="Entre deux couplets"
          items={[
            ["Comment savez-vous que la personne a agi\u00a0?", "Votre logiciel nous le dit, par une ligne de code ou depuis vos outils habituels. Dans la seconde, la note suivante est retirée."],
            ["Et si elle se désinscrit\u00a0?", "Tous les airs s’arrêtent, d’un clic, sans page «\u00a0êtes-vous sûr\u00a0?\u00a0». Les reçus continuent\u00a0: ce ne sont pas des messages de vente."],
            ["Mes messages arrivent-ils vraiment\u00a0?", "Nous signons chaque envoi à votre nom et nous montons doucement le volume les premières semaines. Une liste achetée, en revanche, nous la refusons."],
            ["Puis-je garder mes anciens textes\u00a0?", "Collez-les. Nous vous dirons lesquels n’ont jamais fait agir personne. Cela pique un peu, puis cela soulage."],
          ]}
        />
        <EndPoster title={"Le plus\u00a0beau, c’est le silence d’après"} act={["Écrire un air", "#haut"]} />
      </main>
      <FootColophon name="Ritournelle" mark={mark} links={[["L’air", "#demo"], ["Tarifs", "#tarifs"], ["Questions", "#questions"]]} note="Page de démonstration. Ritournelle, Nour, Salomé, Odile et leurs habitudes sont imaginaires. L’air s’arrête pourtant pour de vrai&nbsp;: le jour, les messages envoyés et ceux qui ne partiront pas sont comptés d’après vos réglages. Les cinq notes sont sol, la, si, ré et mi." />
    </div>
  );
}
