"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { INKED, percentIn } from "@/lib/sillage/plot";

export interface CallTurn {
  /** Who is speaking. */
  by: "agent" | "caller";
  /** Start and end, in seconds from the beginning of the call. */
  start: number;
  end: number;
  text: string;
  /** Start of each word, in seconds, if the transcript gives them. Otherwise, they are spread according to their length. */
  words?: readonly number[];
}
export interface CallEvent {
  at: number;
  /** What the agent did: “Calendar checked”. */
  label: string;
}

export interface CallPlayerProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Address of the recording. */
  src?: string;
  /** Length of the call, in seconds. */
  duration: number;
  /** The turns to speak, in order. */
  turns: readonly CallTurn[];
  /** What the agent did during the call: a tool, a transfer. */
  events?: readonly CallEvent[];
  /** Name of the call. */
  label: string;
  /** The two voices: the agent, then the person. */
  names?: readonly [agent: string, caller: string];
  /**
   * Beyond this silence before answering, in seconds, the wait shows on the track.
   * @default 2
   */
  slow?: number;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  play: "Play",
  pause: "Pause",
  track: "Seek through the call",
  speed: (rate: string) => `Speed ${rate}`,
  skip: "Skip silences",
  waited: (seconds: string) => `${seconds} s wait`,
  from: (time: string) => `Play from ${time}`,
  transcript: "Transcript",
  failed: "The recording will not load. You can still read the transcript.",
  now: "Back to the current line",
};
const RATES = [1, 1.25, 1.5, 2];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export interface Wait {
  from: number;
  to: number;
}
/** The agent's answers that kept people waiting more than `slow` seconds. */
export function waitsOf(turns: readonly CallTurn[], slow: number): Wait[] {
  return turns.flatMap((turn, i) => {
    const before = turns[i - 1];
    return turn.by === "agent" && before?.by === "caller" && turn.start - before.end >= slow ? [{ from: before.end, to: turn.start }] : [];
  });
}
/** The weight of a word in the sentence: its length, and a breath. */
const size = (list: readonly string[]) => list.reduce((sum, w) => sum + w.length + 2, 0);
/** When this word was said. */
export function timeOf(turn: CallTurn, word: number): number {
  if (turn.words) return turn.words[word] ?? turn.start;
  const parts = turn.text.split(" ");
  return turn.start + (size(parts.slice(0, word)) / Math.max(1, size(parts))) * (turn.end - turn.start);
}
/** The word being said at this moment. -1 before the first. */
export const wordAt = (turn: CallTurn, at: number): number => turn.text.split(" ").findLastIndex((_, i) => timeOf(turn, i) <= at);

const QUIET = "flex min-h-9 items-center rounded-(--sr-radius-control) px-2.5 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11";

/** A call, heard and read at the same time. One track per voice: you see who speaks, who interrupts, and where the agent kept people waiting. */
export function CallPlayer({ src, duration, turns, events = [], label, names = ["Agent", "Client"], slow = 2, locale = "en-US", labels, className = "", style, ref, ...rest }: CallPlayerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const audio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /** The place asked for before the recording is ready. */
  const wanted = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [skip, setSkip] = useState(false);
  const [broken, setBroken] = useState(false);
  const [follow, setFollow] = useState(true);
  const [now, setNow] = useState(0);
  const [spot, setSpot] = useState({ turn: -1, word: -1 });
  const place = (s: number) => `${(Math.max(0, Math.min(duration, s)) / (duration || 1)) * 100}%`;
  const percent = percentIn(locale);
  const seconds = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const waits = waitsOf(turns, slow);
  const spoken = (by: CallTurn["by"]) => turns.filter((t) => t.by === by).reduce((sum, t) => sum + t.end - t.start, 0);
  const all = spoken("agent") + spoken("caller") || 1;

  /** Updates what is visible. The line follows every frame; the words, only when one of them changes. */
  const show = (at: number) => {
    root.current?.style.setProperty("--at", place(at));
    setNow(Math.floor(at));
    const turn = turns.findLastIndex((t) => t.start <= at + 0.05);
    const word = turns[turn] ? wordAt(turns[turn], at) : -1;
    setSpot((was) => (was.turn === turn && was.word === word ? was : { turn, word }));
  };
  const seek = (to: number) => {
    const at = Math.max(0, Math.min(duration, to));
    const el = audio.current;
    if (el && el.readyState > 0) el.currentTime = at;
    else wanted.current = at;
    show(at);
  };
  /** A place chosen in the text: we go there, and playback is followed again. */
  const listen = (at: number) => {
    setFollow(true);
    seek(at);
  };
  const here = () => wanted.current ?? audio.current?.currentTime ?? 0;
  const toggle = () => {
    const el = audio.current;
    if (!el || broken) return;
    if (!el.paused) return el.pause();
    if (el.ended) seek(0);
    setFollow(true);
    el.play().catch(() => setPlaying(false));
  };

  const latest = useRef({ show, skip, turns });
  useEffect(() => {
    latest.current = { show, skip, turns };
  });
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const step = () => {
      const el = audio.current;
      if (!el) return;
      const { show: draw, skip: jump, turns: said } = latest.current;
      const at = el.currentTime;
      if (jump) {
        const next = said.find((t) => t.end > at);
        // A short breath stays before the sentence: without it, it seems cut off.
        if (next && next.start - at > 0.7) el.currentTime = next.start - 0.25;
      }
      draw(at);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate, src]);

  // The transcript follows the voice, unless you have gone back up to read.
  useEffect(() => {
    const el = list.current;
    const row = el?.children[spot.turn];
    if (!el || !follow || !(row instanceof HTMLElement)) return;
    el.scrollTo({ top: row.offsetTop - el.clientHeight / 3, behavior: "smooth" });
  }, [spot.turn, follow]);

  const scrub = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - box.left) / box.width) * duration);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      return toggle();
    }
    const at = here();
    const next = turns.find((t) => t.start > at + 0.1)?.start ?? duration;
    const before = turns.findLast((t) => t.start < at - 1)?.start ?? 0;
    const to = { ArrowRight: at + 5, ArrowUp: at + 5, ArrowLeft: at - 5, ArrowDown: at - 5, PageUp: next, PageDown: before, Home: 0, End: duration }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    seek(to);
  };
  const current = turns[spot.turn];
  const nameOf = (by: CallTurn["by"]) => names[by === "agent" ? 0 : 1];

  return (
    <section {...rest} ref={root} aria-label={label} className={`@container [:where(&)]:min-w-0 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} style={{ ["--at" as string]: "0%", ...style }}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => src && setBroken(true)}
        onLoadedMetadata={(e) => {
          setBroken(false);
          e.currentTarget.playbackRate = rate;
          if (wanted.current !== null) e.currentTarget.currentTime = wanted.current;
          wanted.current = null;
        }}
      />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button type="button" disabled={broken || !src} aria-label={playing ? words.pause : words.play} onClick={toggle} className="grid size-11 shrink-0 place-items-center rounded-full bg-(--sr-mark) text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-mark-hover) focus-visible:outline-2 disabled:bg-(--sr-lift) disabled:text-(--sr-ink-3)">
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true"><path d={playing ? "M4 2.5h3v11H4zM9 2.5h3v11H9z" : "M4.5 2.3v11.4L13.5 8z"} /></svg>
        </button>
        <p className="ps-1 tabular-nums"><bdi><span className="font-medium">{clock(now)}</span> <span className="text-(--sr-ink-2)">/ {clock(duration)}</span></bdi></p>
        <span className="ms-auto flex items-center">
          <button type="button" aria-pressed={skip} onClick={() => setSkip(!skip)} className={`${QUIET} aria-pressed:bg-(--sr-lift) aria-pressed:text-(--sr-ink) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]`}>{words.skip}</button>
          <button type="button" aria-label={words.speed(`${seconds.format(rate)}×`)} onClick={() => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1)} className={`${QUIET} min-w-14 justify-center tabular-nums`}>
            <bdi>{new Intl.NumberFormat(locale).format(rate)}×</bdi>
          </button>
        </span>
      </div>
      {broken && <p role="alert" className="mt-2 text-(--sr-bad)">{words.failed}</p>}

      <div className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4">
        <div aria-hidden="true" className="grid gap-1.5 text-(length:--sr-text-xs)/[1.4]">
          {(["agent", "caller"] as const).map((by) => (
            <p key={by} className="flex h-7 items-center justify-between gap-3">
              <span className="max-w-24 truncate font-medium">{nameOf(by)}</span>
              <bdi className="text-(--sr-ink-2) tabular-nums">{percent(spoken(by) / all)}</bdi>
            </p>
          ))}
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label={words.track}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={now}
          aria-valuetext={[clock(now), ...(current ? [nameOf(current.by), current.text] : [])].join(", ")}
          dir="ltr"
          onKeyDown={keys}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && scrub(e)}
          className="relative grid cursor-pointer touch-pan-y gap-1.5 rounded-(--sr-radius-inner) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2"
        >
          {(["agent", "caller"] as const).map((by) => (
            <div key={by} className="relative h-7 rounded-(--sr-radius-inner) bg-(--sr-card)">
              {turns.map((turn, i) => turn.by === by && (
                <span key={i} className={`absolute inset-y-0 rounded-(--sr-radius-inner) ${INKED} ${by === "agent" ? "bg-(--sr-ink)" : "bg-(--sr-ink-3)"} ${spot.turn >= i ? "" : "opacity-45"}`} style={{ insetInlineStart: place(turn.start), width: `max(2px, calc(${place(turn.end - turn.start)} - 1px))` }} />
              ))}
              {by === "agent" && waits.map((w) => (
                <span key={w.from} title={words.waited(seconds.format(w.to - w.from))} className={`absolute inset-y-0 text-(--sr-warn) ${INKED}`} style={{ insetInlineStart: place(w.from), width: place(w.to - w.from), backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 5px)" }} />
              ))}
            </div>
          ))}
          {events.map((event) => <span key={event.at} title={event.label} className={`absolute top-1/2 size-2 -translate-1/2 rotate-45 border border-(--sr-paper) bg-(--sr-ink) ${INKED}`} style={{ insetInlineStart: place(event.at) }} />)}
          <span aria-hidden="true" className={`pointer-events-none absolute -inset-y-1 left-(--at) w-0.5 -translate-x-1/2 rounded-full bg-(--sr-mark) ring-2 ring-(--sr-paper) ${INKED}`} />
        </div>
      </div>

      <div className="relative mt-4 border-t border-(--sr-rule)">
        <ol ref={list} aria-label={words.transcript} onWheel={() => setFollow(false)} onTouchMove={() => setFollow(false)} onKeyDown={() => setFollow(false)} className="relative max-h-56 overflow-y-auto overscroll-contain py-2">
          {turns.map((turn, i) => {
            const wait = waits.find((w) => w.to === turn.start);
            const done = events.filter((e) => e.at >= (turns[i - 1]?.start ?? -1) && e.at < turn.start);
            return (
              <li key={i} aria-current={spot.turn === i || undefined} className="grid grid-cols-[auto_1fr] gap-x-3 py-1.5">
                {(done.length > 0 || wait) && (
                  <p className="col-start-2 flex flex-wrap gap-x-4 pb-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
                    {done.map((e) => <span key={e.at}><span aria-hidden="true" className={`me-1.5 inline-block size-1.5 rotate-45 bg-(--sr-ink-2) align-middle ${INKED}`} />{e.label}</span>)}
                    {wait && <bdi className="text-(--sr-warn)">{words.waited(seconds.format(wait.to - wait.from))}</bdi>}
                  </p>
                )}
                <button type="button" aria-label={words.from(clock(turn.start))} onClick={() => listen(turn.start)} className="col-start-1 -my-1.5 min-h-8 self-start rounded-(--sr-radius-control) px-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:-my-3 pointer-coarse:min-h-11"><bdi>{clock(turn.start)}</bdi></button>
                <p dir="auto" className="min-w-0">
                  <bdi className="font-medium">{nameOf(turn.by)}</bdi>{"\u2002"}
                  {turn.text.split(" ").map((word, w) => (
                    // A click on a word listens from there. With the keyboard, the time of the sentence leads to it.
                    <span key={w} onClick={() => listen(timeOf(turn, w))} className={`cursor-pointer transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) ${i < spot.turn || (i === spot.turn && w <= spot.word) ? "text-(--sr-ink)" : "text-(--sr-ink-3)"}`}>{w > 0 && " "}{word}</span>
                  ))}
                </p>
              </li>
            );
          })}
        </ol>
        {!follow && playing && (
          <button type="button" onClick={() => setFollow(true)} className="absolute bottom-2 left-1/2 min-h-9 -translate-x-1/2 rounded-full border border-(--sr-rule-strong) bg-(--sr-surface) px-4 font-medium whitespace-nowrap shadow-(--sr-float) outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-11">{words.now}</button>
        )}
      </div>
    </section>
  );
}
