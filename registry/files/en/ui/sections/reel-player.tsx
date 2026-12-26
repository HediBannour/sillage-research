"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ReelChapter {
  id: string;
  title: string;
  /** The client, the year, or what to look at. */
  text?: string;
  /** Duration of the chapter. By default, the player's. */
  seconds?: number;
  /** A muted video, an image or a scene. A CSS animation follows the pause if it ends with `var(--reel)`: `animation: turn 3s linear infinite var(--reel)`. */
  scene: ReactNode;
}

export interface ReelPlayerProps extends Omit<ComponentProps<"section">, "children" | "aria-label" | "onKeyDown"> {
  /** Three to eight chapters. */
  chapters: readonly ReelChapter[];
  /** Name of the showreel, read by a screen reader. */
  label: string;
  /**
   * Duration of a chapter, in seconds.
   * @default 5
   */
  seconds?: number;
  /**
   * Starts by itself when it enters the screen. Never if the person asked for less motion.
   * @default true
   */
  autoPlay?: boolean;
  /** Called each time the chapter changes. */
  onChapter?: (id: string) => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { play: "Play", pause: "Pause", chapters: "Chapters", chapter: (title: string, at: number, count: number) => `${title}, ${at} of ${count}` };

/** A showreel in chapters. You can see the time, jump from one piece of work to another, and one key stops everything. */
export function ReelPlayer({ chapters, label, seconds = 5, autoPlay = true, onChapter, labels, className = "", style, ref, ...rest }: ReelPlayerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  const [chosen, setAt] = useState(0);
  /** The chapter being left: it stays underneath while the next one covers it. */
  const [from, setFrom] = useState<{ index: number; way: number } | null>(null);
  /** What the person asked for. As long as they haven't asked for anything, the player decides. */
  const [asked, setAsked] = useState<boolean | null>(null);
  const [seen, setSeen] = useState(false);
  const wanted = asked ?? (autoPlay && !reduced);
  const playing = wanted && seen;
  const count = chapters.length;
  // The list may get shorter during playback.
  const at = Math.min(chosen, Math.max(0, count - 1));
  const time = (chapters[at]?.seconds ?? seconds) * 1000;
  const clock = useRef<Animation>(null);

  const go = (to: number, way: number) => {
    const next = (to + count) % count;
    if (next === at) return;
    setFrom({ index: at, way });
    setAt(next);
    const id = chapters[next]?.id;
    if (id) onChapter?.(id);
  };
  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });

  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(([e]) => setSeen(e?.isIntersecting ?? false), { threshold: 0.4 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    // The chapter's bar is also the clock: once full, it calls the next one.
    const run = bar.current?.animate({ scale: ["0 1", "1 1"] }, { duration: time, fill: "both", iterations: count > 1 ? 1 : Infinity });
    if (!run) return;
    run.pause();
    run.onfinish = () => latest.current(at + 1, 1);
    clock.current = run;
    return () => run.cancel();
  }, [at, time, count]);
  useEffect(() => {
    const films = layer.current?.querySelectorAll("video") ?? [];
    const turn = () => {
      const run = playing && !document.hidden;
      if (run) clock.current?.play();
      else clock.current?.pause();
      // A browser may refuse a video that has sound: the bar goes on, the image waits.
      for (const film of films) if (run) film.play().catch(() => {}); else film.pause();
    };
    turn();
    document.addEventListener("visibilitychange", turn);
    return () => document.removeEventListener("visibilitychange", turn);
  }, [playing, at, time, count]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    const by = getComputedStyle(event.currentTarget).direction === "rtl" ? -way : way;
    go(at + by, by);
  };
  const shown = from ? [from.index, at] : [at];
  const chapter = chapters[at];
  return (
    <section
      {...rest}
      ref={root}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`[:where(&)]:relative [:where(&)]:w-full [:where(&)]:aspect-video isolate overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-card) text-(--sr-on-veil) @container ${className}`}
      style={{ "--reel": playing ? "running" : "paused", ...style } as CSSProperties}
    >
      {shown.map((index) => {
        const one = chapters[index];
        const top = index === at;
        if (!one) return null;
        return (
          <div
            key={one.id}
            ref={top ? layer : undefined}
            aria-hidden="true"
            onTransitionEnd={(event) => top && event.target === event.currentTarget && setFrom(null)}
            // The next one arrives from the side you are heading to, like a page you pull.
            className={`absolute inset-0 overflow-hidden [clip-path:inset(0)] ${top ? `z-10 ${from && !reduced ? `[transition:clip-path_var(--sr-dur-scene)_var(--sr-ease-move)] ${from.way > 0 ? "starting:[clip-path:inset(0_0_0_100%)]" : "starting:[clip-path:inset(0_100%_0_0)]"}` : ""}` : ""}`}
          >
            <div className={`size-full ${top && from && !reduced ? `[transition:translate_var(--sr-dur-scene)_var(--sr-ease-move)] ${from.way > 0 ? "starting:translate-x-1/5" : "starting:-translate-x-1/5"}` : ""}`}>{one.scene}</div>
          </div>
        );
      })}
      <div className="absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-(--sr-veil) from-45% to-transparent px-4 pt-16 pb-2 @lg:px-6 @lg:pb-3">
        <div className="flex items-end gap-4">
          <button type="button" onClick={() => setAsked(!wanted)} aria-label={wanted ? words.pause : words.play} className="grid size-11 shrink-0 place-items-center rounded-full bg-(--sr-mark) text-(--sr-on-mark) outline-(--sr-on-veil) scheme-dark outline-offset-2 transition-[scale] duration-(--sr-dur-tap) focus-visible:outline-2 active:scale-(--sr-press)">
            <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true"><path d={wanted ? "M4 3h2.8v10H4zM9.2 3H12v10H9.2z" : "M5 2.8v10.400L13 8z"} /></svg>
          </button>
          <div key={chapter?.id} aria-live={wanted ? "off" : "polite"} className="min-w-0 pb-0.5 [transition:opacity_var(--sr-dur-slow)_var(--sr-dur-base),translate_var(--sr-dur-slow)_var(--sr-ease-enter)_var(--sr-dur-base)] starting:translate-y-(--sr-shift-2) starting:opacity-0">
            <p className="text-(length:--sr-text-lg)/[1.4] leading-tight font-medium tracking-tight text-balance @lg:text-(length:--sr-text-xl)/[1.2]">{chapter?.title}</p>
            {chapter?.text && <p className="mt-0.5 text-(length:--sr-text-sm)/[1.45] opacity-80">{chapter.text}</p>}
          </div>
        </div>
        <ol aria-label={words.chapters} className="mt-2 flex gap-1.5">
          {chapters.map((one, i) => (
            // A long chapter has a longer bar: you see the edit before watching it.
            <li key={one.id} style={{ flexGrow: one.seconds ?? seconds }} className="basis-0">
              <button type="button" aria-label={words.chapter(one.title, i + 1, count)} aria-current={i === at ? "true" : undefined} onClick={() => (i === at ? clock.current && (clock.current.currentTime = 0) : go(i, i > at ? 1 : -1))} className="group/bar grid h-6 w-full place-items-center rounded-(--sr-radius-inner) outline-(--sr-on-veil) focus-visible:outline-2">
                <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-(--sr-on-veil)/30 transition-[height] duration-(--sr-dur-quick) group-hover/bar:h-1.5">
                  {i < at && <span className="absolute inset-0 bg-(--sr-on-veil)" />}
                  {i === at && <span ref={bar} className="absolute inset-0 origin-left bg-(--sr-on-veil) rtl:origin-right" />}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
