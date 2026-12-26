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

// --- The tune, and the person listening to it ----------------------------------
/** A round lasts thirty days. After three, we stop trying. */
const TURN = 30;
const TURNS = 3;
/** Ten messages, and the string each one plucks. When the wait gets longer, only the first ones are played. */
const TUNE = [
  ["Hello", 1], ["Where to start", 3], ["The shortcut everyone misses", 2], ["Rosa’s story", 4], ["One question, just one", 1],
  ["What changed this month", 2], ["Coffee?", 0], ["Two minutes to finish up", 3], ["We’re saving your seat", 2], ["Last note", 0],
] as const;
/** G, A, B, D, E: five notes that always go together. */
const PITCH = [392, 440, 493.88, 587.33, 659.26] as const;
type Goal = "join" | "reply" | "visit";
const GOALS: Record<Goal, { rule: string; did: string }> = {
  join: { rule: "she signs up", did: "signed up" },
  reply: { rule: "she replies", did: "replied" },
  visit: { rule: "she comes back", did: "came back" },
};
type Ear = "nour" | "salome" | "odile";
/** How many messages she opens, how many it takes and how many days she lets go by before acting. */
const EARS: Record<Ear, { name: string; habit: string; every: number; slow: number; needs: Record<Goal, number> }> = {
  nour: { name: "Nour", habit: "Nour reads everything", every: 1, slow: 1, needs: { visit: 1, reply: 2, join: 3 } },
  salome: { name: "Salomé", habit: "Salomé opens every other one", every: 2, slow: 3, needs: { visit: 2, reply: 4, join: 3 } },
  odile: { name: "Odile", habit: "Odile takes her time", every: 1, slow: 5, needs: { visit: 4, reply: 9, join: 7 } },
};
/** We play the tune until the day she acts. `end`: that day, or the end of the third round. */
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
/** The staff as a ring: five strings, a playhead, notes that pluck them. */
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
        // The final chord: every string, at the spot where the tune stops.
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
    // The trail: what has just been played hangs in the air for a moment.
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
    /** A bar across the staff. */
    const bar = (angle: number, thick: number, paint: string, from = radius(0), to = radius(4)) => {
      c.beginPath();
      c.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      c.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      c.lineWidth = thick * u;
      c.strokeStyle = paint;
      c.stroke();
    };
    // The repeat bar, at the top: this is where the tune starts over.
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
      // A flag: it's an eighth note, it doesn't hang around.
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

const FIGURES = ["None", "Just one", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"] as const;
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
  /** A plucked string: three sines fading at different speeds. Silent until someone asks for sound. */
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
            <b className="text-[clamp(1.125rem,1.6vw,1.375rem)] leading-tight tabular-nums">{heard.over ? (done ? "The end" : "Silence") : `Day ${(heard.day % TURN) + 1}${heard.day >= TURN ? `, round ${Math.floor(heard.day / TURN) + 1}` : ""}`}</b>
            <span className="min-h-[2.6em] max-w-[13em] pt-1 leading-tight max-md:px-3">{heard.over ? (done ? `${EARS[ear].name} ${GOALS[goal].did}` : "Three rounds, that’s enough") : (title ?? "A little silence")}</span>
          </p>
        </div>
      </div>
      <div className="xl:order-1">
        <h2 className="font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">Between two notes</h2>
        <Dial className="mt-3" label="We wait" shown={`${wait} days`} value={wait} min={3} max={14} onChange={setWait} />
        <h2 className="mt-8 font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">The tune stops when</h2>
        <Choice label="The tune stops when" className="mt-4 flex-col!" item="justify-start! w-full" options={[["join", GOALS.join.rule], ["reply", GOALS.reply.rule], ["visit", GOALS.visit.rule]]} value={goal} onChange={setGoal} />
      </div>
      <div className="xl:order-3">
        <h2 className="font-(family-name:--display) text-[1.5rem] leading-tight font-bold tracking-[-0.03em]">Who’s listening?</h2>
        <Choice label="Who’s listening" className="mt-4 flex-col!" item="justify-start! w-full text-start" options={[["nour", EARS.nour.habit], ["salome", EARS.salome.habit], ["odile", EARS.odile.habit]]} value={ear} onChange={setEar} />
        <p aria-live="polite" className="mt-6 min-h-[6.5em] leading-snug">
          {heard.over ? (done ? <><b>{EARS[ear].name} {GOALS[goal].did} on day {end + 1}.</b> {digits(sent)} message{sent > 1 ? "s" : ""} {sent > 1 ? "were" : "was"} enough. {spared > 1 ? `The next ${spared} won’t go out.` : "Just in time."}</> : <><b>Nothing in three months.</b> {sent} messages went out. Ritournelle stops on its own, and suggests you pick up the phone.</>) : <span className="text-(--soft)">The tune is playing. If it did no good, it would add up to {all} messages in three months.</span>}
        </p>
        <p className="flex flex-wrap gap-2 motion-reduce:hidden">
          <Act kind="line" onClick={() => setAgain(again + 1)} className="px-3.5!"><Glyph name="play" />Play again</Act>
          <Act kind={loud ? "solid" : "line"} aria-pressed={loud} onClick={listen} className="px-3.5! whitespace-nowrap">With sound</Act>
        </p>
      </div>
    </div>
  );
}

// --- The orchestra --------------------------------------------------------------
/** Three voices write to the same person. In the order they go through when they get in each other's way. */
const VOICES = [
  { name: "Receipts", days: [3, 14, 23], line: 0 },
  { name: "Welcome", days: [0, 3, 7, 14, 21], line: 2 },
  { name: "News", days: [7, 14, 22, 28], line: 4 },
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
        <Title>When everyone plays at once</Title>
        <Lead>Welcome notes, news and receipts ignore each other. The person gets it all on the same morning. Ritournelle holds the baton: one note at a time.</Lead>
      </div>
      <div tabIndex={0} role="group" aria-label="When everyone plays at once" className={join(RING, "mt-12 overflow-x-auto [scrollbar-width:thin]")}>
        <svg viewBox="0 0 1000 216" role="img" aria-label={`Three series of messages over a month, ${clash.length} message${clash.length === 1 ? "" : "s"} too close together`} className="block w-full min-w-[46rem]">
          {[...new Set(clash.map(({ x }) => x))].map((x) => <rect key={x} x={across(x) - 12} y="18" width="24" height="164" rx="12" fill="#cf2f3c" />)}
          {[0, 1, 2, 3, 4].map((line) => <path key={line} d={`M106 ${52 + line * 24}H1000`} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.5" />)}
          {VOICES.map(({ name, line }) => <text key={name} x="0" y={58 + line * 24} fontSize="16" fill="#ffffff">{name}</text>)}
          {shown.map(({ voice, line, day, x }) => (
            <g key={`${voice}-${day}`} style={{ transform: `translate(${across(x)}px, ${52 + line * 24}px)` }} className="transition-transform duration-700 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none">
              <path d="M8 -2V-40" stroke="#ffffff" strokeWidth="2.5" />
              {voice === 0 ? <path d="M-9 -8H9V8H-9z" fill="#ffffff" /> : <ellipse rx="10.5" ry="7.6" transform="rotate(-20)" fill={voice === 1 ? "#ffffff" : "#2b0d12"} stroke="#ffffff" strokeWidth="2.5" />}
            </g>
          ))}
          {[1, 10, 20, 30].map((day) => <text key={day} x={across(day - 1)} y="208" textAnchor="middle" fontSize="15" fill="#ffffff" fillOpacity="0.8">day {day}</text>)}
        </svg>
      </div>
      <div className="mt-8 grid items-center gap-x-16 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
        <p aria-live="polite" className="font-(family-name:--display) text-[clamp(1.375rem,2.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.03em]">{clash.length ? `${digits(clash.length)} messages out of ${digits(score.length).toLowerCase()} step on each other.` : tuned ? `Not a single clash left. The most patient one waits ${late.at - late.day} day${late.at - late.day > 1 ? "s" : ""}, and it’s ${["a receipt", "a welcome note", "a news item"][late.voice]}.` : "At that distance, nobody gets in anyone’s way."}</p>
        <div className="grid gap-3">
          <Flip label="Let Ritournelle tune it" on={tuned} onChange={setTuned} />
          <Dial label="Never two messages closer than" shown={gap > 1 ? `${gap} days` : "1 day"} value={gap} min={1} max={3} onChange={setGap} />
        </div>
      </div>
    </Part>
  );
}

/** A small straight staff, for the steps: the given notes, and a bar at the end if the tune stops. */
const Stave = ({ notes, stop }: { notes: readonly number[]; stop?: boolean }) => (
  <svg viewBox="0 0 220 84" aria-hidden className="block w-full max-w-[17rem]">
    {[0, 1, 2, 3, 4].map((line) => <path key={line} d={`M0 ${22 + line * 12}H220`} stroke="var(--ink)" strokeWidth="1.2" />)}
    {notes.map((line, i) => <g key={i} transform={`translate(${24 + i * 42} ${70 - line * 12})`}><path d="M7 -1V-34" stroke="var(--tint)" strokeWidth="2.2" /><ellipse rx="8" ry="5.8" transform="rotate(-20)" fill="var(--tint)" /></g>)}
    {stop && <path d="M206 22V70M214 22V70" stroke="var(--ink)" strokeWidth="5" />}
  </svg>
);
const money = (value: number) => `€${value.toLocaleString("en-US")}`;

export function RitournellePage() {
  const mark = <svg viewBox="0 0 24 24" aria-hidden className="size-7"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="12" cy="12" r="4.5" fill="#cf2f3c" /></svg>;
  return (
    <div id="haut" style={dressed(LOOK)} className="min-h-svh overflow-x-clip text-balance">
      <NavCorner name="Ritournelle" mark={mark} links={[["The tune", "#demo"], ["How it’s written", "#fonctions"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} act={["Write a tune", "#debut"]} />
      <main>
        <section data-part="hero" className="px-5 pt-22 pb-(--air) sm:px-8 lg:px-12 xl:pt-10">
          <Loop>
            <h1 className="z-10 text-[3rem] leading-[0.94] font-bold tracking-[-0.055em] max-md:mb-8 md:absolute md:top-[30%] md:left-1/2 md:w-[8.6em] md:-translate-x-1/2 md:text-[clamp(2.5rem,3.9vw,3.625rem)] md:text-(--on-tint)">A tune that returns, and knows when to stop</h1>
          </Loop>
          <p className="mx-auto mt-14 max-w-[34em] text-center text-[1.25rem] leading-relaxed">Ritournelle sends your software’s messages, in order and at the right moment. As soon as the person has done what you were hoping for, it goes quiet.</p>
          <p className="mt-6 text-center"><Go href="#debut" className="min-h-13! px-7! text-[1.0625rem]!">Write a tune</Go></p>
        </section>
        <Orchestra />
        <Steps
          title="Four bars, and it’s done"
          items={[
            { title: "Write the tune", text: "One message per note, in your own words. No blocks to stack: a blank page, an image if you insist.", figure: <Stave notes={[1]} /> },
            { title: "Set the silences", text: "Two days, a week, “not on Sundays”. The silence is set before the message, not after.", figure: <Stave notes={[1, 3]} /> },
            { title: "Say what you’re hoping for", text: "A sign-up, a reply, a return visit. It’s the only required question, and it stops everything.", figure: <Stave notes={[1, 3, 2]} stop /> },
            { title: "Listen", text: "Not an open rate: the note after which people act. Often the third. Cut the rest.", figure: <Stave notes={[1, 3, 2, 4]} stop /> },
          ]}
        />
        <ProofStories
          tone="card"
          title="Tunes shorter than they used to be"
          stories={[
            { who: "Garden Share", before: "Eleven welcome messages, written over three years by four people, that nobody dared to reread anymore.", after: "Four are left. The fifth only went to people who had already signed up the day before." },
            { who: "Four Hands Studio", before: "A reminder every Monday, to everyone, including the people who had paid on Sunday.", after: "The reminder stops at payment. So does the complaints inbox." },
            { who: "Azur Library", before: "Three departments, three lists and one member who kept getting the same invitation under three signatures.", after: "One note at a time. Invitations wait until the book returns have gone through." },
          ]}
          note="Sample stories: these companies and their messages are made up."
        />
        <PlanMeter
          title="You pay for the audience, not the notes"
          lead="As many messages as you like. A person whose tune has stopped no longer counts the following month."
          dial={{ label: "People listening, this month", min: 0, max: 20000, step: 500, from: 4000, show: (value) => value.toLocaleString("en-US") }}
          price={(value) => money(Math.max(0, value - 1000) * 0.006)}
          lines={(value) => [["The first thousand", "€0"], [value > 1000 ? `${(value - 1000).toLocaleString("en-US")} more, at €6 per thousand` : "Beyond that, €6 per thousand", money(Math.max(0, value - 1000) * 0.006)], ["Messages sent", "€0"]]}
          act="Write a tune"
          note="Sample pricing, per month and before tax."
        />
        <FaqStack
          tone="card"
          title="Between two verses"
          items={[
            ["How do you know the person has acted?", "Your software tells us, through a line of code or from your usual tools. Within the second, the next note is withdrawn."],
            ["What if they unsubscribe?", "Every tune stops, in one click, with no “are you sure?” page. Receipts keep coming: they aren’t sales messages."],
            ["Do my messages really get there?", "We sign every send in your name, and we turn the volume up gently over the first few weeks. A purchased list, on the other hand, we turn down."],
            ["Can I keep my old messages?", "Paste them in. We’ll tell you which ones never got anyone to act. It stings a little, then it’s a relief."],
          ]}
        />
        <EndPoster title={"The best part is the silence that follows"} act={["Write a tune", "#haut"]} />
      </main>
      <FootColophon name="Ritournelle" mark={mark} links={[["The tune", "#demo"], ["Pricing", "#tarifs"], ["Questions", "#questions"]]} note="Demo page. Ritournelle, Nour, Salomé, Odile and their habits are imaginary. The tune really does stop, though: the day, the messages sent and the ones that won’t go out are counted from your settings. The five notes are G, A, B, D and E." />
    </div>
  );
}

/** What a site sets in one place: its colors, its typefaces, the shape of its corners and its titles. */
interface Look {
  /** The background, and the surface laid on it. */
  paper: string;
  card: string;
  /** The text, the secondary text, the hairlines. */
  ink: string;
  soft: string;
  line: string;
  /** The accent, and the text laid on it. */
  tint: string;
  onTint: string;
  /** Typeface of the titles, then of the text. */
  display: string;
  text: string;
  dark?: boolean;
  /** Corners of surfaces and buttons, in pixels. */
  round?: number;
  press?: number;
  /** Titles: weight, letter-spacing in em, line height, largest size in rem. */
  weight?: number;
  track?: number;
  lead?: number;
  size?: number;
  /** Content width and breathing room of the sections, in rem. */
  wide?: number;
  air?: number;
}

/** The luminance of an #rrggbb color, then the contrast between two: the formula of the WCAG standard. */
const lit = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lit(a), lit(b)) + 0.05) / (Math.min(lit(a), lit(b)) + 0.05);
/** How much of the text color goes into the surface of a colored section. */
const SURFACE = 9;
/** `part` % of `a` into `b`, the way `color-mix(in srgb, …)` does it. */
const blend = (a: string, part: number, b: string) =>
  `#${[1, 3, 5].map((at) => Math.round((Number.parseInt(a.slice(at, at + 2), 16) * part + Number.parseInt(b.slice(at, at + 2), 16) * (100 - part)) / 100).toString(16).padStart(2, "0")).join("")}`;
/** The second text of a colored section: as soft as possible, yet readable even on its surfaces. Some pairs leave it almost no room. */
const softest = (ink: string, paper: string) => [80, 86, 92].map((part) => blend(ink, part, paper)).find((shade) => contrast(shade, blend(ink, SURFACE, paper)) >= 4.5) ?? ink;

/** The settings become CSS variables: the bricks have no color of their own. */
function dressed(look: Look): CSSProperties {
  // In an ink section, an accent too close to the ink would get lost: the background color replaces it.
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

/** A section can wear other colors than the page: the surface, the text turned background, or the accent. */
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
/** The page's colors keep a second name: a variable cannot be defined by itself. */
const SOURCES = { "--page-paper": "var(--paper)", "--page-ink": "var(--ink)", "--page-card": "var(--card)", "--page-tint": "var(--tint)", "--page-on-tint": "var(--on-tint)" } as CSSProperties;
const TONES: Record<Tone, CSSProperties | undefined> = {
  paper: undefined,
  card: { background: "var(--card)" },
  ink: { ...swap("--page-ink", "--page-paper", "--page-ink-soft", "--page-lamp", "--page-on-lamp"), background: "var(--paper)", color: "var(--ink)" },
  tint: { ...swap("--page-tint", "--page-on-tint", "--page-tint-soft", "--page-on-tint", "--page-tint"), background: "var(--paper)", color: "var(--ink)" },
};

/** The keyboard outline, the same everywhere: the text color. Without “outline-none”: it would turn this one off too. */
const RING = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--ink)";
const join = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

let holds = 0;
let before = { overflow: "", gutter: "" };

function hold() {
  holds++;
  if (holds > 1) return;
  const { style, clientWidth } = document.documentElement;
  before = { overflow: style.overflow, gutter: style.scrollbarGutter };
  // The scrollbar goes away, its place stays taken: nothing shifts.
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

/** Holds the page behind a dialog: it no longer scrolls as long as one of them is open. */
function usePageHold(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    hold();
    return release;
  }, [active]);
}

/** A section. Its name serves the sheet, which links to it, and the checks, which look for it. */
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
/** The text under a title: a reading width, the secondary color. */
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
/** A link that looks like a button. */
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
/** A line icon, the size of the text. Always decorative: the word is next to it. */
function Glyph({ name, className }: { name: keyof typeof DRAWN; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={join("size-[1.25em] shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]", className)}>
      <path d={DRAWN[name]} />
    </svg>
  );
}

/** A continuous setting: its name, its readable value, and a slider the keyboard moves too. */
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

/** Yes or no. The whole row responds. */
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

/** One choice among a few, all visible. Radio buttons: the arrow keys move from one to the next. */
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

/** A small sign drawn from a name: two different names do not share one, and the same name keeps its own. */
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

/** A word, and the place on the page it leads to. */
type Way = readonly [string, string];
interface NavProps {
  name: string;
  /** The sign before the name. */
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

/** While open, a menu holds the page: it no longer scrolls behind it, and Tab goes around it. Following a link, pressing Escape or tapping outside closes it. */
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
    // A wider window swaps the menu for its links: once hidden, it must not hold anything back.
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

/** The name, a single word, and nothing else: everything fits behind “Menu”. */
function NavCorner({ name, mark, links, act }: NavProps) {
  return (
    <header data-part="nav" className="absolute inset-x-0 top-0 z-60">
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-[calc(var(--wide)+6rem)] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand name={name} mark={mark} />
        <Menu>
          <summary className={join(RING, "relative z-20 flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-end rounded-(--press) text-[0.9375rem] font-semibold underline decoration-2 underline-offset-6 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Menu</span>
            <span className="hidden group-open:inline">Close</span>
          </summary>
          {/* The margin pushes the list to the bottom. “justify-end” would push its beginning out of view, with no way to scroll back to it, as soon as it is taller than the screen. */}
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

/** The title takes the full width: the page ends louder than it began. */
function EndPoster({ title, act, tone, art }: EndBlock & { act: Way; art?: ReactNode }) {
  return (
    <Part name="end" id="debut" tone={tone} className="relative overflow-hidden" inner="relative">
      <h2 className={join(HUGE, "text-[clamp(3rem,12.5vw,11rem)] leading-[0.92]")}>{title}</h2>
      <Go href={act[1]} className="mt-10 min-h-14! px-8! text-[1.125rem]!">{act[0]}</Go>
      {art}
    </Part>
  );
}

// --- Footers ----------------------------------------------------------------
interface FootProps {
  name: string;
  mark?: ReactNode;
  links: readonly Way[];
  /** What is not true on this page. Always said. */
  note: string;
}
const EXIT = join(RING, "inline-flex min-h-11 items-center rounded-(--press) underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-current");

/** The colophon of a book: everything in one paragraph. */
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

/** A question, and its answer. */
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

/** A narrow column in the middle: the page tightens before the end. */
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
  /** What shows it: a real piece of the product, drawn by the site. */
  figure?: ReactNode;
}
interface FeatureBlock {
  title: string;
  lead?: string;
  tone?: Tone;
  id?: string;
}

/** A sequence of steps, in the order they happen. The number means something: they cannot be swapped. */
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

/** The price follows usage: you set what you consume, the total changes before your eyes. */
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
 * True if the system asks for less motion, or if the element lives under a
 * `data-motion="reduce"` container. Updates if either one changes.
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
 * canvas-surface: the life cycle of a decorative canvas, in 2D or in WebGL2.
 *
 * - devicePixelRatio capped at 2;
 * - resolution lowered, down to half, if the machine stays under 24 frames per second, and restored if that changed nothing;
 * - no frame computed outside the viewport or in a hidden tab;
 * - drawn on demand: the scene only goes on if `draw` returns true;
 * - a lone picture is drawn twice: WebKit would otherwise show the previous one;
 * - resized frame: redrawn within the same frame, without flicker;
 * - colors read from the CSS tokens, whatever their format, and read again when the theme changes;
 * - shader compiled off the main thread, when the browser can do it: the page does not freeze on opening;
 * - WebGL context lost (sleep, driver restarted): the scene rebuilds itself as soon as it comes back;
 * - `destroy()` gives everything back to the browser, WebGL context included.
 */

type Rgba = [number, number, number, number];

interface Frame {
  /** Size of the buffer, in physical pixels. */
  width: number;
  height: number;
  /** What `bleed` adds at the bottom, included in `height`. */
  below: number;
  dpr: number;
  /** Seconds of actual rendering: the clock stops when the scene is paused. */
  time: number;
  delta: number;
  /** Colors requested in `colors`, in the same order, components from 0 to 1. */
  colors: Rgba[];
}

interface Surface {
  /** Requests a frame. No effect outside the viewport: it will be computed on return. */
  invalidate: () => void;
  destroy: () => void;
}

interface LoopOptions {
  /** Maximum density of the scene. 2 by default; less for a heavy shader whose shapes are soft. */
  maxDpr?: number;
  /** Lowest density: a shader has no antialiasing, it gets smoother by drawing finer than the screen. 1 by default. */
  minDpr?: number;
  /** Frames per second below which the resolution drops. 24 by default. */
  floor?: number;
  /** CSS variables to read, four at most, by name. */
  colors?: string[];
  /** CSS length drawn in addition below the host. None by default. */
  bleed?: string;
  /** Returns true to request the next frame. */
  draw: (frame: Frame) => boolean;
}

const MAX_DPR = 2;
/** Below this pace, the machine struggles. */
const FLOOR = 24;
const SLOW_COUNT = 24;
const MIN_QUALITY = 0.5;
/** Properties that accept a color without any visible effect on a canvas. */
const COLOR_SLOTS = ["color", "outline-color", "text-decoration-color", "column-rule-color"] as const;

/** Converts "rgb(1 2 3)", "rgba(1, 2, 3, .5)" or "color(srgb .1 .2 .3)" into 0-1 components. */
function parseColor(value: string): Rgba {
  const numbers = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  const scale = value.startsWith("color(") ? 1 : 255;
  // A color more vivid than the screen can show goes beyond 0 or 1.
  const part = (i: number) => Math.max(0, Math.min(1, (numbers[i] ?? 0) / scale));
  return [part(0), part(1), part(2), numbers[3] ?? 1];
}

/** What changes colors without a transition: a theme set on the page while transitions are off, or the system's. */
const readers = new Set<() => void>();
let unwatch: (() => void) | undefined;

/** A single watcher for the whole page, however many scenes there are. */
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
 * The canvas is created here, and not by React: a WebGL context given back to the browser
 * cannot be taken again on the same canvas (StrictMode mounts twice).
 */
function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  return canvas;
}

/** Keeps a canvas already created alive: size, pauses and pace. `mountCanvas2d` and `mountGlSurface` use it, and so can a 3D engine. */
function startLoop(host: HTMLElement, canvas: HTMLCanvasElement, options: LoopOptions): Surface {
  const tokens = (options.colors ?? []).slice(0, COLOR_SLOTS.length);
  const slots = COLOR_SLOTS.slice(0, tokens.length);
  // Mixing a color with itself returns it in sRGB, even when written in oklch: that is all the canvas can read.
  tokens.forEach((token, i) => canvas.style.setProperty(slots[i] ?? "", `color-mix(in srgb, var(${token}), var(${token}))`));
  // A tiny transition turns any theme change into an event.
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
  /** Duration beyond which a frame is slow, average duration of the latest ones, and the one before the first drop. */
  let limit = 1000 / (options.floor ?? FLOOR);
  let pace = 0;
  let before = 0;

  /** Actual density of the buffer: that of the screen, capped, then lowered if the machine cannot keep up. */
  const density = () => Math.min(Math.max(window.devicePixelRatio || 1, options.minDpr ?? 1), options.maxDpr ?? MAX_DPR, MAX_DPR) * quality;
  const fit = () => {
    const width = Math.round(size.width * density());
    const height = Math.round(size.height * density());
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  /** An isolated stutter does not count: it takes a slowness that lasts, more than a second. */
  const spare = (interval: number) => {
    pace += (interval - pace) * 0.1;
    slow = interval > limit ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_COUNT) return;
    slow = 0;
    if (quality > MIN_QUALITY) {
      before ||= pace;
      quality = Math.max(MIN_QUALITY, quality - 0.25);
    } else {
      // Nothing gained: the screen runs at its own pace, or the slowness comes from elsewhere. Better to keep a sharp picture.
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
    // After a pause, the delta is capped: the scene resumes, it does not jump.
    const delta = last === 0 ? 1 / 60 : Math.max(0, Math.min((now - last) / 1000, 0.05));
    const alone = last === 0 && !repeat;
    if (last !== 0) spare(now - last);
    last = now;
    time += delta;
    wanted = options.draw({ width: canvas.width, height: canvas.height, below: Math.round(below * density()), dpr: density(), time, delta, colors });
    // Seen in WebKit: after a lone drawing, the screen keeps the previous picture until the next one.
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

  /** The observer answers one frame too late for the first one: look for ourselves. */
  const onScreen = () => {
    const box = host.getBoundingClientRect();
    return box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };
  const resize = new ResizeObserver((entries) => {
    // The canvas measures itself: it also covers the host's padding, and what `bleed` adds.
    const own = entries.find((entry) => entry.target === canvas)?.contentRect;
    if (own) size = { width: own.width, height: own.height };
    const sunk = below;
    below = options.bleed ? canvas.offsetHeight - host.clientHeight : 0;
    if (!fit() && below === sunk) return;
    if (!known) visible = onScreen();
    // Changing the size of a canvas erases it. Draw again right away: waiting for the next frame would make it flicker.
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
  // When the browser bar takes its place, the host gets shorter and `bleed` grows by the same amount: the canvas keeps its size, the scene does not.
  if (options.bleed) resize.observe(host);
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("transitionend", onTheme);
  // In 2D, the browser gives the canvas back on its own, but empty.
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

/** Mounts a 2D scene in `host`, which must be positioned. */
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

/** The part to see before starting. Taller than the screen, a frame never fits enough of itself: covering half of it is enough. */
const enough = (el: Element, part: number) => Math.min(part, (window.innerHeight * 0.5) / Math.max(1, el.getBoundingClientRect().height));

/** A wait in milliseconds, then what happens. */
type Beat = readonly [number, () => void];
/** Touching one, even next to the frame, means taking over. */
const CONTROLS = ":is(button,input,select,textarea,label,summary)";
/**
 * A demo plays by itself once, when it reaches the screen. It stops at the person's first gesture, inside its
 * frame or on a control of the same section, waits while off screen, and does not start in reduced motion: the opening scene
 * must therefore make sense without it. Returns a way to stop it yourself, for a gesture it cannot see.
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
    // A finger on the screen pauses it. If it scrolls the page, the browser takes it back and the rest goes on; if it taps or drags, that is the end.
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
    // A slider laid over a chart follows the mouse that hovers over it: the mouse is already holding it.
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

/** A drawing in `host`, which must be positioned. `still`: reduced motion, a single frame, already formed. Returning `false` stops the loop. */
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

/** What is read under each proof: these customers do not exist. */
function Sample({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-[0.9375rem] text-(--soft)">{children}</p>;
}

/** Three stories, side by side: a name, what was stuck, what changed. */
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
