"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface TickerQuote {
  text: string;
  name: string;
  /** Rôle et lieu. */
  role: string;
}

export interface QuoteTickerProps extends Omit<ComponentProps<"section">, "aria-label" | "aria-roledescription" | "children" | "onBlur" | "onFocus" | "onPointerEnter" | "onPointerLeave"> {
  /** Les avis, avec le nom et le rôle de qui les a écrits. */
  quotes: readonly TickerQuote[];
  /**
   * Secondes avant la suivante. Les textes longs restent plus longtemps.
   * @default 6
   */
  seconds?: number;
  /** Nom de la zone. */
  label: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  carousel: "carrousel",
  position: (at: number, count: number) => `${at} sur ${count}`,
  previous: "Précédente",
  next: "Suivante",
  pause: "Arrêter le défilement",
  play: "Reprendre le défilement",
};

/** Des témoignages, un à la fois, au rythme de la lecture. Ils s'arrêtent dès que l'on s'y intéresse. */
export function QuoteTicker({ quotes, seconds = 6, label, labels, className = "", ref, ...rest }: QuoteTickerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const bar = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(root);
  const [own, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  /** La barre d'avancement est aussi l'horloge : pleine, elle appelle l'avis suivant. */
  const clock = useRef<Animation>(null);
  const count = quotes.length;
  const at = Math.min(own, Math.max(0, count - 1));
  // Une phrase de trente mots demande plus de temps qu'une de dix.
  const time = Math.max(seconds, (quotes[at]?.text.split(" ").length ?? 0) / 3) * 1000;
  const playing = seen && !held && !stopped && !reduced && count > 1;

  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(([e]) => setSeen(e?.isIntersecting ?? false), { threshold: 0.6 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!bar.current || reduced) return;
    const run = bar.current.animate({ scale: ["0 1", "1 1"] }, { duration: time, fill: "both" });
    run.pause();
    run.onfinish = () => setAt((at + 1) % count);
    clock.current = run;
    return () => run.cancel();
  }, [at, time, count, reduced]);
  useEffect(() => {
    // Un onglet caché ne tourne pas les pages : au retour, on retrouve l'avis que l'on lisait.
    const turn = () => (playing && !document.hidden ? clock.current?.play() : clock.current?.pause());
    turn();
    document.addEventListener("visibilitychange", turn);
    return () => document.removeEventListener("visibilitychange", turn);
  }, [playing, at, time, count, reduced]);

  const go = (to: number) => {
    setAt((to + count) % count);
    setStopped(true);
  };
  const quiet = "grid size-10 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2";
  return (
    <section
      {...rest}
      ref={root}
      aria-label={label}
      aria-roledescription={words.carousel}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`text-(--sr-ink) ${className}`}
    >
      {/* Toutes les citations occupent la même case : la plus longue fixe la hauteur, rien ne saute. */}
      <div className="grid" aria-live={stopped ? "polite" : "off"}>
        {quotes.map((q, i) => (
          <figure key={`${i}${q.name}`} inert={i !== at} className={`col-start-1 row-start-1 flex flex-col justify-between gap-6 ease-(--sr-ease-enter) ${i === at ? "transition-[opacity,translate] delay-100 duration-(--sr-dur-slow)" : "translate-y-(--sr-shift-2) opacity-0 transition-opacity duration-(--sr-dur-quick)"}`}>
            <blockquote className="text-(length:--sr-text-xl)/[1.2] leading-snug font-medium tracking-tight text-balance">{q.text}</blockquote>
            <figcaption className="text-(length:--sr-text-sm)/[1.45]"><bdi className="font-medium">{q.name}</bdi>{" "}<span className="ps-1 text-(--sr-ink-2)"><bdi>{q.role}</bdi></span></figcaption>
          </figure>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-6 flex items-center gap-4">
          <span aria-hidden="true" className="relative h-px flex-1 bg-(--sr-rule-strong)">
            <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-(--sr-mark) rtl:origin-right" />
          </span>
          <bdi className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) tabular-nums">{words.position(at + 1, count)}</bdi>
          <span className="-me-2 flex">
            {!reduced && (
              <button type="button" aria-label={stopped ? words.play : words.pause} onClick={() => setStopped(!stopped)} className={quiet}>
                <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="currentColor" aria-hidden="true"><path d={stopped ? "M5 3.2v9.6L12.6 8z" : "M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z"} /></svg>
              </button>
            )}
            {([[-1, words.previous, "M10 3.5 5.5 8l4.5 4.5"], [1, words.next, "M6 3.5 10.5 8 6 12.5"]] as const).map(([by, name, path]) => (
              <button key={by} type="button" aria-label={name} onClick={() => go(at + by)} className={quiet}>
                <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
              </button>
            ))}
          </span>
        </div>
      )}
    </section>
  );
}
