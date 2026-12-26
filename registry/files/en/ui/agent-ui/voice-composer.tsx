"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { whileSeen } from "@/lib/sillage/frames";
import { composing } from "@/lib/sillage/keys";
import { INKED } from "@/lib/sillage/plot";
import { approach, breath, createCalm, openEar, type Ear } from "@/lib/sillage/voice";

export interface VoiceMessage {
  text: string;
  /** The recording, when no transcription is plugged in. */
  audio?: Blob;
}

export interface VoiceComposerProps extends Omit<ComponentProps<"form">, "children" | "onKeyDown" | "onSubmit"> {
  /** Return a promise: if sending fails, the text and the recording come back. */
  onSend: (message: VoiceMessage) => unknown;
  /** Turns the recording into text. Without it, the voice leaves as an audio message to listen to. */
  transcribe?: (audio: Blob) => Promise<string>;
  /** Sentence said by a simulated voice, without opening the microphone: for a demo. The interface says so. */
  simulate?: string;
  /**
   * Starts the simulated voice as soon as it is displayed. No effect on a real microphone.
   * @default false
   */
  autoSimulate?: boolean;
  placeholder?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Message",
  placeholder: "Type or talk",
  speak: "Talk",
  send: "Send",
  cancel: "Discard",
  finish: "Finish",
  listening: "The microphone is on",
  simulated: "Simulated voice",
  writing: "Transcribing…",
  refused: "The browser blocked the microphone. You can type instead.",
  missing: "No microphone found. You can type instead.",
  unsent: "The message was not sent. It is back in the field.",
  keep: "Keep the recording",
  failed: "Transcription failed. The recording is attached.",
  play: "Listen again",
  pause: "Pause",
  remove: "Remove the recording",
};
type Phase = "idle" | "asking" | "listening" | "writing";
interface Take {
  stream: MediaStream;
  ear: Ear;
  recorder: MediaRecorder | null;
  chunks: Blob[];
}
interface Clip {
  blob: Blob;
  url: string;
  seconds: number;
  peaks: number[];
}
/** Words per second of a calm voice. */
const PACE = 2.8;
/** The strip moves on by one 5 px bar every 90 ms, at constant speed: it is what says that time is passing. */
const STEP = 5;
const EVERY = 0.09;
/** Height of a bar in silence: a dot. */
const DOT = 0.07;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const add = (before: string, said: string) => [before.trim(), said.trim()].filter(Boolean).join(" ");
/** Volume of a voice that does not exist: words, stresses, breaths. */
const pretend = (t: number) => Math.max(0, Math.sin(t * 2.1 + Math.sin(t * 0.7) * 2) * 0.62 + 0.38) * (0.6 + 0.4 * Math.abs(Math.sin(t * 5.2 + Math.sin(t * 1.7))));

/** Speak instead of writing, in the same field. The voice can be seen, the text can be read again before it leaves. */
export function VoiceComposer({ onSend, transcribe, simulate, autoSimulate = false, placeholder, labels, className = "", ref, ...rest }: VoiceComposerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLFormElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLFormElement, []);
  const strip = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const take = useRef<Take | null>(null);
  const keep = useRef(() => {});
  const peaks = useRef<number[]>([]);
  const alive = useRef(true);
  /** Voice take in progress. An answer that arrives afterwards no longer counts. */
  const round = useRef(0);
  const reduced = useReducedMotion(root);
  const [phase, setPhase] = useState<Phase>(simulate && autoSimulate ? "listening" : "idle");
  const [text, setText] = useState("");
  /** Seconds elapsed and words already said: the page is only drawn again when one of the two changes. */
  const [elapsed, setElapsed] = useState(0);
  const [spoken, setSpoken] = useState(0);
  const spent = useRef(0);
  const [trouble, setTrouble] = useState<"refused" | "missing" | "failed" | "unsent" | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const script = (simulate ?? "").split(" ").filter(Boolean);
  const count = script.length;
  const said = script.slice(0, spoken).join(" ");

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      release(take.current);
    };
  }, []);
  useEffect(() => {
    if (clip) return () => URL.revokeObjectURL(clip.url);
  }, [clip]);

  useEffect(() => {
    const belt = strip.current;
    const lamp = light.current;
    if (phase !== "listening" || !belt?.parentElement) return;
    const started = performance.now();
    const passed = () => (performance.now() - started) / 1000;
    const history: number[] = [];
    peaks.current = history;
    const bars: HTMLElement[] = [];
    const heard = new Float32Array(1);
    const calm = createCalm(1);
    let width = 0;
    let glow = 0;
    let shape = 0;
    // In reduced motion nothing scrolls: four bars a second are written from left to right.
    let every = reduced ? 0.25 : EVERY;
    let next = 0;
    let told = "";

    /** Places bar `at`. Frame after frame, only `transform` changes; `tint` gives it its color, when it is born and when it freezes. */
    const put = (at: number, tint: boolean) => {
      const bar = bars[((at % bars.length) + bars.length) % bars.length];
      const v = history[at] ?? 0;
      if (!bar) return;
      bar.style.transform = `translateX(${at * STEP}px) scaleY(${Math.max(DOT, v).toFixed(3)})`;
      if (tint) bar.style.backgroundColor = `color-mix(in oklab, var(--sr-ember) ${Math.round(Math.min(1, v * 1.4) * 100)}%, var(--sr-ink-3))`;
    };
    const rewrite = () => {
      bars.forEach((bar) => (bar.style.transform = "scaleY(0)"));
      // Before the first word, dots: the strip does not arrive empty.
      const from = history.length - bars.length;
      for (let at = reduced ? Math.max(0, from) : from; at < history.length; at++) put(at, true);
    };
    const room = new ResizeObserver(([entry]) => {
      width = entry?.contentRect.width ?? 0;
      const before = bars.length;
      while (bars.length < width / STEP + 2) bars.push(belt.appendChild(Object.assign(document.createElement("i"), { className: "absolute inset-y-0 left-0 w-[2.5px] rounded-full" })));
      if (bars.length !== before) rewrite();
    });
    room.observe(belt.parentElement);

    const stop = whileSeen(belt.parentElement, (delta, time) => {
      if (take.current) take.current.ear.read(heard, delta);
      else heard[0] = passed() * PACE < count ? pretend(passed()) : 0;
      const voice = calm(heard, delta)[0] ?? 0;
      // A frozen bar no longer shakes: the strip can follow the voice more closely, and words become recognizable.
      const loud = heard[0] ?? 0;
      shape = reduced ? voice : approach(shape, loud, delta, loud > shape ? 0.05 : 0.12);
      // The light is slower still than the bars. In silence it breathes: the microphone is open.
      const goal = 0.1 + 0.06 * breath(time) + 0.8 * voice;
      glow = approach(glow, goal, delta, goal > glow ? 0.25 : 0.6);
      if (lamp) lamp.style.opacity = glow.toFixed(3);
      while (time >= next) {
        const places = Math.floor(width / STEP);
        if (reduced && places > 3 && history.length >= places) {
          // There is no room left: two bars become one, and the stronger one is kept.
          for (let i = 0; i < history.length; i++) history[i] = Math.max(history[i * 2] ?? 0, history[i * 2 + 1] ?? 0);
          history.length = Math.ceil(history.length / 2);
          every *= 2;
          rewrite();
        }
        put(history.length - 1, true);
        history.push(shape);
        put(history.length - 1, true);
        next += every;
      }
      if (reduced) return;
      // The bar that comes in follows the voice under the fading edge, then freezes: the strip itself glides without a jolt.
      history[history.length - 1] = shape;
      put(history.length - 1, false);
      belt.style.transform = `translateX(${(width - (time / EVERY) * STEP).toFixed(2)}px)`;
    });
    const timer = setInterval(() => {
      spent.current = passed();
      const now = [Math.floor(spent.current), Math.min(count, Math.ceil(spent.current * PACE))] as const;
      if (told === (told = now.join())) return;
      setElapsed(now[0]);
      setSpoken(now[1]);
    }, 100);
    return () => {
      clearInterval(timer);
      stop();
      room.disconnect();
      belt.replaceChildren();
      belt.style.transform = "";
      if (lamp) lamp.style.opacity = "";
    };
  }, [phase, reduced, count]);

  const listen = async () => {
    setTrouble(null);
    setElapsed(0);
    setSpoken(0);
    if (simulate) return setPhase("listening");
    setPhase("asking");
    try {
      const opened = await openMic();
      if (!alive.current) return release(opened);
      take.current = opened;
      setPhase("listening");
    } catch (error) {
      setTrouble(error instanceof DOMException && error.name === "NotFoundError" ? "missing" : "refused");
      setPhase("idle");
    }
  };
  const close = () => {
    release(take.current);
    take.current = null;
    setPhase("idle");
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));
  };
  const finish = async () => {
    if (simulate) {
      setText(add(text, said));
      return close();
    }
    // A double press on “Finish” does not turn the voice into text twice.
    const current = take.current;
    if (!current) return;
    take.current = null;
    const seconds = spent.current;
    const blob = await stopRecording(current);
    release(current);
    if (!alive.current) return;
    const mine = ++round.current;
    const attach = () => setClip({ blob, url: URL.createObjectURL(blob), seconds, peaks: thin(peaks.current, 40) });
    if (!transcribe) {
      if (blob.size) attach();
      return close();
    }
    setPhase("writing");
    // A transcription that does not answer blocks no one: the recording is kept with one gesture.
    keep.current = () => {
      round.current++;
      attach();
      close();
    };
    try {
      const heard = await transcribe(blob);
      if (mine !== round.current || !alive.current) return;
      setText((before) => add(before, heard));
    } catch {
      if (mine !== round.current || !alive.current) return;
      setTrouble("failed");
      attach();
    }
    close();
  };
  const ready = text.trim() !== "" || clip !== null;
  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!ready || phase !== "idle") return;
    const [typed, joined] = [text, clip];
    setText("");
    setClip(null);
    setTrouble(null);
    field.current?.focus({ preventScroll: true });
    try {
      await onSend({ text: typed.trim(), ...(joined && { audio: joined.blob }) });
    } catch {
      if (!alive.current) return;
      setTrouble("unsent");
      setText((now) => add(typed, now));
      if (joined) setClip({ ...joined, url: URL.createObjectURL(joined.blob) });
    }
  };
  const keys = (event: KeyboardEvent) => {
    if (phase !== "listening" || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  const face = "grid size-10 shrink-0 place-items-center rounded-full outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 disabled:opacity-35";
  const busy = phase === "listening";
  return (
    <form {...rest} ref={root} onSubmit={(e) => void send(e)} onKeyDown={keys} className={`[:where(&)]:relative overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) text-(--sr-ink) ${className}`}>
      {/* The light follows the voice, and fades out when listening stops. */}
      <div ref={light} aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[radial-gradient(60%_100%_at_50%_112%,color-mix(in_oklab,var(--sr-ember)_55%,transparent),transparent)] opacity-0 ${busy ? "will-change-[opacity]" : "transition-opacity duration-(--sr-dur-slow) ease-(--sr-ease-exit)"}`} />
      <div className="relative p-4 pb-0">
        {busy ? (
          <p className="min-h-18 text-(length:--sr-text-base)/[1.55]">
            {add(text, simulate ? said : "") || <bdi className="text-(--sr-ink-3)">{`${words.listening}…`}</bdi>}
          </p>
        ) : (
          <textarea
            ref={field}
            aria-label={words.field}
            placeholder={phase === "writing" ? words.writing : (placeholder ?? words.placeholder)}
            value={text}
            disabled={phase === "writing"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !composing(e)) void send(e);
            }}
            className="block max-h-60 min-h-18 w-full resize-none field-sizing-content bg-transparent text-(length:--sr-text-base)/[1.55] outline-none placeholder:text-(--sr-ink-3)"
          />
        )}
        {clip && <Clipping clip={clip} words={words} onRemove={() => {
          setClip(null);
          field.current?.focus({ preventScroll: true });
        }} />}
      </div>
      <div className="relative flex h-16 items-center gap-3 px-3">
        {busy ? (
          <>
            <button type="button" aria-label={words.cancel} onClick={close} className={`${face} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`}>
              <Icon path="M4 4l8 8M12 4l-8 8" />
            </button>
            {/* Time runs from left to right in every language, as on an audio player. */}
            <div dir="ltr" aria-hidden="true" className={`relative h-9 min-w-0 flex-1 overflow-hidden ${reduced ? "" : "mask-[linear-gradient(to_right,transparent,#000_30%,#000_calc(100%-14px),transparent)]"}`}>
              <div ref={strip} className="absolute inset-y-0 left-0 w-0 will-change-transform" />
            </div>
            <span className="shrink-0 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) tabular-nums">
              {simulate && <span className="pe-2 max-sm:sr-only">{words.simulated}</span>}
              <bdi>{clock(elapsed)}</bdi>
            </span>
            <button type="button" autoFocus={!autoSimulate} aria-label={words.finish} onClick={() => void finish()} className={`${face} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>
              <Icon path="M3 8.5l3.5 3.5L13 4.5" />
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={phase !== "idle"} onClick={() => void listen()} className="inline-flex h-10 items-center gap-2 rounded-full pe-4 ps-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-50">
              <Icon path="M8 1.8a2.1 2.1 0 0 1 2.1 2.1v3.7a2.1 2.1 0 0 1-4.2 0V3.9A2.1 2.1 0 0 1 8 1.8ZM3.6 7.4a4.4 4.4 0 0 0 8.8 0M8 11.8v2.4" />
              {phase === "writing" ? words.writing : words.speak}
            </button>
            {phase === "writing" && (
              <button type="button" autoFocus onClick={() => keep.current()} className="min-h-10 rounded-full px-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) underline decoration-(--sr-rule-strong) underline-offset-4 outline-(--sr-mark) hover:text-(--sr-ink) focus-visible:outline-2">
                {words.keep}
              </button>
            )}
            {trouble && <p className="min-w-0 flex-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-warn)">{words[trouble]}</p>}
            <button type="submit" aria-label={words.send} disabled={!ready || phase !== "idle"} className={`${face} ms-auto bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>
              <Icon path="M8 13V3.2M3.8 7.2 8 3l4.2 4.2" />
            </button>
          </>
        )}
      </div>
      <span role="status" className="sr-only">{busy ? (simulate ? words.simulated : words.listening) : phase === "writing" ? words.writing : trouble ? words[trouble] : ""}</span>
    </form>
  );
}

/** The attached recording: its shape, its duration, and a way to listen to it again before sending it. */
function Clipping({ clip, words, onRemove }: { clip: Clip; words: typeof LABELS; onRemove: () => void }) {
  const sound = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const small = "grid size-8 shrink-0 place-items-center rounded-full outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2";
  return (
    <div className="mt-2 flex items-center gap-3 rounded-(--sr-radius-control) border border-(--sr-rule) p-1.5">
      <audio ref={sound} src={clip.url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" aria-label={playing ? words.pause : words.play} onClick={() => void (playing ? sound.current?.pause() : sound.current?.play())} className={small}>
        <Icon path={playing ? "M5.5 3.5v9M10.5 3.5v9" : "M5 3.2v9.6L12.5 8Z"} />
      </button>
      <span aria-hidden="true" className="flex h-6 min-w-0 flex-1 items-center gap-0.5">
        {clip.peaks.map((v, i) => <span key={i} className={`w-0.5 rounded-full bg-(--sr-ink-2) ${INKED}`} style={{ height: `${Math.max(8, v * 100)}%` }} />)}
      </span>
      <span className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) tabular-nums"><bdi>{clock(clip.seconds)}</bdi></span>
      <button type="button" aria-label={words.remove} onClick={onRemove} className={`${small} text-(--sr-ink-2) hover:text-(--sr-ink)`}>
        <Icon path="M4.5 4.5l7 7M11.5 4.5l-7 7" />
      </button>
    </div>
  );
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

async function openMic(): Promise<Take> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = typeof MediaRecorder === "undefined" ? null : new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder?.addEventListener("dataavailable", (e) => chunks.push(e.data));
  recorder?.start();
  return { stream, ear: openEar(stream), recorder, chunks };
}
const stopRecording = ({ recorder, chunks }: Take) =>
  new Promise<Blob>((done) => {
    if (!recorder || recorder.state === "inactive") return done(new Blob(chunks));
    recorder.addEventListener("stop", () => done(new Blob(chunks, { type: recorder.mimeType })), { once: true });
    recorder.stop();
  });
/** Gives the microphone back: the browser's indicator goes off. */
function release(take: Take | null) {
  take?.stream.getTracks().forEach((track) => track.stop());
  take?.ear.stop();
}
/** Brings a long list of levels down to `count` bars, keeping the loudest of each slice. */
const thin = (levels: readonly number[], count: number) =>
  Array.from({ length: Math.min(count, levels.length) }, (_, i) => Math.max(...levels.slice(Math.floor((i * levels.length) / Math.min(count, levels.length)), Math.floor(((i + 1) * levels.length) / Math.min(count, levels.length)))));
