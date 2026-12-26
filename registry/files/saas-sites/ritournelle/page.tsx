"use client";

import "@fontsource-variable/bricolage-grotesque/wdth.css";
import { type ComponentProps, type CSSProperties, type ReactNode, type RefObject, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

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

/** L'achevé d'imprimer d'un livre : tout en un paragraphe. */
function FootColophon({ name, mark, links, note }: FootProps) {
  return (
    <footer data-part="foot" className="px-5 pt-4 pb-14 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-xl text-center leading-relaxed">
        <p className="flex items-center justify-center gap-2.5 font-(family-name:--display) text-[1.25rem] font-(--title-weight)">{mark}{name}</p>
        <p className="mt-3 text-[0.9375rem] text-(--soft)">{note}</p>
        <p className="mt-2 flex flex-wrap justify-center gap-x-6">{links.map(([label, href]) => <a key={href} href={href} className={EXIT}>{label}</a>)}</p>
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

/** Une suite d'étapes, dans l'ordre où elles arrivent. Le numéro a un sens : on ne peut pas les échanger. */
function Steps({ title, lead, items, tone, id = "fonctions" }: FeatureBlock & { items: readonly Feature[] }) {
  return (
    <Part name="features" id={id} tone={tone}>
      <Title className="max-w-[18em]">{title}</Title>
      {lead && <Lead className="mt-5">{lead}</Lead>}
      <ol className="mt-12 grid gap-10 lg:grid-flow-col lg:auto-cols-fr lg:gap-0">
        {items.map((item, i) => (
          <li key={item.title} className="relative ps-14 lg:ps-0 lg:pe-8">
            <span aria-hidden className={join("absolute start-5 top-10 bottom-[-2.5rem] w-px bg-(--line) lg:start-10 lg:end-0 lg:top-5 lg:bottom-auto lg:h-px lg:w-auto", i === items.length - 1 && "hidden")} />
            <span className="absolute start-0 top-0 flex size-10 items-center justify-center rounded-full border border-(--ink) bg-(--paper) font-semibold tabular-nums lg:relative">{i + 1}</span>
            <h3 className="text-[1.25rem] font-semibold lg:mt-5">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-(--soft)">{item.text}</p>
            {item.figure && <div className="mt-5 min-w-0">{item.figure}</div>}
          </li>
        ))}
      </ol>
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

/** Le prix suit l'usage : on règle ce que l'on consomme, la somme change sous les yeux. */
function PlanMeter({ title, lead, dial, price, lines, act, tone, note }: PlanBlock & { dial: { label: string; min: number; max: number; step?: number; from: number; show: (value: number) => string }; price: (value: number) => string; lines: (value: number) => readonly (readonly [string, string])[]; act: string }) {
  const [value, setValue] = useState(dial.from);
  return (
    <Part name="plans" id="tarifs" tone={tone} inner="grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
      <div>
        <Title>{title}</Title>
        {lead && <Lead className="mt-5">{lead}</Lead>}
        <Dial className="mt-10" label={dial.label} shown={dial.show(value)} value={value} min={dial.min} max={dial.max} step={dial.step} onChange={setValue} />
        <Note>{note}</Note>
      </div>
      <div className="rounded-(--round) border border-(--line) bg-(--card) p-7 sm:p-9">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(3rem,7vw,4.75rem)] leading-none font-(--title-weight) tracking-(--title-track) tabular-nums">{price(value)}</p>
        <dl className="mt-8 border-t border-(--line)">
          {lines(value).map(([what, much]) => (
            <div key={what} className="flex justify-between gap-6 border-b border-(--line) py-3"><dt className="text-(--soft)">{what}</dt><dd className="font-semibold tabular-nums">{much}</dd></div>
          ))}
        </dl>
        <Go href="#debut" className="mt-7 w-full">{act}</Go>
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
