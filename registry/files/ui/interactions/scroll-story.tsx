"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface StoryStep {
  id: string;
  title: string;
  text: string;
}

export interface ScrollStoryProps extends Omit<ComponentProps<"section">, "children"> {
  /** Deux à six moments, dans l'ordre. */
  steps: readonly StoryStep[];
  /**
   * La scène, dessinée pour un avancement de 0 à 1 et un moment donné.
   * Elle ne reçoit que des nombres : le même défilement donne toujours la même image.
   */
  scene: (progress: number, step: number) => ReactNode;
  /**
   * Longueur de défilement par moment, en hauteurs de fenêtre.
   * @default 0.9
   */
  length?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { steps: "Moments" };

/** Une scène qui reste en place pendant que l'on défile : le doigt avance dans l'histoire, et peut revenir. */
export function ScrollStory({ steps, scene, length = 0.9, labels, className = "", ref, style, ...rest }: ScrollStoryProps) {
  const words = { ...LABELS, ...labels };
  const track = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const port = scrollPort(el);
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const top = port ? port.getBoundingClientRect().top : 0;
      const view = port ? port.clientHeight : window.innerHeight;
      const share = (top - box.top) / Math.max(1, box.height - view);
      setProgress(Math.round(Math.max(0, Math.min(1, share)) * 1000) / 1000);
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    const observer = new ResizeObserver(ask);
    observer.observe(el);
    // En capture, on entend la page comme n'importe quel cadre.
    window.addEventListener("scroll", ask, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", ask, { capture: true });
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const step = Math.min(steps.length - 1, Math.floor(progress * steps.length));
  // En mouvement réduit, la scène ne suit plus le doigt : elle montre le milieu de chaque moment.
  const shown = reduced ? (step + 0.5) / steps.length : progress;
  const go = (i: number) => track.current?.querySelectorAll("[data-mark]")[i]?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
  // Le chemin se compte en `svh` : quand la barre du navigateur se replie, la scène grandit, et la suite de la page ne bouge pas.
  return (
    <section {...rest} ref={track} className={`[:where(&)]:relative ${className}`} style={{ height: `calc(${steps.length * length + 1} * var(--story-view, 100svh))`, ...style }}>
      {steps.map((s, i) => (
        <span key={s.id} data-mark aria-hidden="true" className="absolute h-px w-px" style={{ top: `${((i + 0.02) / steps.length) * 100 * ((steps.length * length) / (steps.length * length + 1))}%` }} />
      ))}
      <div className="sticky top-0 grid overflow-hidden" style={{ height: "var(--story-view, 100dvh)" }}>
        <div aria-hidden="true" className="absolute inset-0">{scene(shown, step)}</div>
        <ol className="relative grid self-end p-6 sm:p-8">
          {steps.map((s, i) => (
            <li key={s.id} aria-current={i === step ? "step" : undefined} className={`col-start-1 row-start-1 max-w-sm self-end transition-[opacity,translate] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${i === step ? "" : `opacity-0 ${i < step ? "-translate-y-(--sr-shift-3)" : "translate-y-(--sr-shift-3)"}`}`}>
              <h3 className="text-(length:--sr-text-xl)/[1.2] font-medium tracking-tight text-balance">{s.title}</h3>
              <p className="mt-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{s.text}</p>
            </li>
          ))}
        </ol>
        <nav aria-label={words.steps} className="absolute end-4 top-1/2 grid -translate-y-1/2">
          {steps.map((s, i) => (
            <button key={s.id} type="button" aria-label={s.title} aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className="group grid h-8 w-6 place-items-center outline-(--sr-mark) focus-visible:outline-2">
              <span className="h-5 w-0.5 overflow-hidden rounded-full bg-(--sr-rule-strong) group-hover:bg-(--sr-edge)">
                <span className="block h-full origin-top bg-(--sr-mark) forced-colors:bg-[CanvasText]" style={{ transform: `scaleY(${Math.max(0, Math.min(1, progress * steps.length - i))})` }} />
              </span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
