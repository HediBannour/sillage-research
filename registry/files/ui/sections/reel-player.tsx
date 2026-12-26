"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ReelChapter {
  id: string;
  title: string;
  /** Le client, l'année, ou ce qu'il faut regarder. */
  text?: string;
  /** Durée du chapitre. Par défaut, celle du lecteur. */
  seconds?: number;
  /** Une vidéo muette, une image ou une scène. Une animation CSS suit la pause si elle finit par `var(--reel)` : `animation: tourne 3s linear infinite var(--reel)`. */
  scene: ReactNode;
}

export interface ReelPlayerProps extends Omit<ComponentProps<"section">, "children" | "aria-label" | "onKeyDown"> {
  /** Trois à huit chapitres. */
  chapters: readonly ReelChapter[];
  /** Nom du showreel, lu par un lecteur d'écran. */
  label: string;
  /**
   * Durée d'un chapitre, en secondes.
   * @default 5
   */
  seconds?: number;
  /**
   * Part seul quand il entre à l'écran. Jamais si la personne a demandé moins de mouvement.
   * @default true
   */
  autoPlay?: boolean;
  /** Appelé à chaque changement de chapitre. */
  onChapter?: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  play: "Lire",
  pause: "Mettre en pause",
  chapters: "Chapitres",
  chapter: (title: string, at: number, count: number) => `${title}, ${at} sur ${count}`,
};

/** Un showreel en chapitres. Le temps se voit, on saute d'un travail à l'autre, et une touche arrête tout. */
export function ReelPlayer({ chapters, label, seconds = 5, autoPlay = true, onChapter, labels, className = "", style, ref, ...rest }: ReelPlayerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  const [chosen, setAt] = useState(0);
  /** Le chapitre que l'on quitte : il reste dessous le temps que le suivant le couvre. */
  const [from, setFrom] = useState<{ index: number; way: number } | null>(null);
  /** Ce que la personne a demandé. Tant qu'elle n'a rien demandé, le lecteur décide. */
  const [asked, setAsked] = useState<boolean | null>(null);
  const [seen, setSeen] = useState(false);
  const wanted = asked ?? (autoPlay && !reduced);
  const playing = wanted && seen;
  const count = chapters.length;
  // La liste peut raccourcir pendant la lecture.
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
    // La barre du chapitre est aussi l'horloge : pleine, elle appelle le suivant.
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
      // Un navigateur peut refuser une vidéo qui a du son : la barre continue, l'image attend.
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
            // Le suivant arrive du côté où l'on va, comme une page que l'on tire.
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
            // Un chapitre long a une barre plus longue : on voit le montage avant de le regarder.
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
