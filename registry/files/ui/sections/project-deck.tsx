"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface DeckProject {
  id: string;
  title: string;
  /** Une phrase. */
  text?: string;
  /** L'image, en haut de la carte. */
  scene: ReactNode;
}

export interface ProjectDeckProps extends Omit<ComponentProps<"section">, "children" | "aria-label" | "aria-roledescription" | "onKeyDown" | "onChange"> {
  /** Trois à huit cartes. */
  projects: readonly DeckProject[];
  /** Nom du paquet, lu par un lecteur d'écran. */
  label: string;
  /**
   * Cartes que l'on devine sous la première.
   * @default 3
   */
  depth?: number;
  /** Appelé quand une carte arrive sur le dessus. */
  onChange?: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  carousel: "paquet de cartes",
  previous: "Carte précédente",
  next: "Carte suivante",
  position: (at: number, count: number) => `${at} sur ${count}`,
};
/** Un paquet posé à la main n'est jamais droit. */
const LEAN = [0, 2.2, -1.8, 1.2, -2.4, 1.6, -1.1, 2.6];

/** Un paquet de cartes. On écarte la première d'un geste, elle repasse dessous, et la suivante attendait. */
export function ProjectDeck({ projects, label, depth = 3, onChange, labels, className = "", ref, ...rest }: ProjectDeckProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  const count = projects.length;
  const [chosen, setTop] = useState(0);
  // La liste peut raccourcir entre deux gestes.
  const top = Math.min(chosen, Math.max(0, count - 1));
  /** La carte sortie sur le côté, avant de changer de rang. */
  const [out, setOut] = useState<{ index: number; side: number } | null>(null);
  const timer = useRef(0);
  const grip = useRef<{ x: number; y: number; axis: "x" | "y" | null; at: number; time: number; speed: number } | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** `by` : 1 écarte la première, -1 ramène la dernière. `side` : le côté par où elle passe. */
  const turn = (by: 1 | -1, side: number) => {
    if (out || count < 2) return;
    const next = (top + by + count) % count;
    const land = () => {
      setTop(next);
      setOut(null);
      const id = projects[next]?.id;
      if (id) onChange?.(id);
    };
    if (reduced) return land();
    setOut({ index: by > 0 ? top : next, side });
    timer.current = window.setTimeout(land, 230);
  };

  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || out) return;
    grip.current = { x: event.clientX, y: event.clientY, axis: null, at: 0, time: event.timeStamp, speed: 0 };
  };
  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const g = grip.current;
    if (!g) return;
    if (event.buttons === 0) return drop(event.currentTarget);
    const [dx, dy] = [event.clientX - g.x, event.clientY - g.y];
    if (!g.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (g.axis === "x") {
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.held = "true";
      }
    }
    if (g.axis === "y") return;
    // Une main qui s'arrête perd son élan.
    const gap = Math.max(1, event.timeStamp - g.time);
    g.speed = (gap > 80 ? 0 : g.speed * 0.4) + ((dx - g.at) / gap) * 600;
    g.at = dx;
    g.time = event.timeStamp;
    event.currentTarget.style.setProperty("--x", `${dx.toFixed(1)}px`);
    event.currentTarget.style.setProperty("--turn", `${(dx * 0.035).toFixed(2)}deg`);
  };
  /** `lifted` : l'instant où le doigt s'est levé de lui-même. Un geste repris par le système n'écarte rien. */
  const drop = (card: HTMLDivElement, lifted?: number) => {
    const g = grip.current;
    grip.current = null;
    delete card.dataset.held;
    card.style.removeProperty("--x");
    card.style.removeProperty("--turn");
    // Un petit geste vif vaut un grand geste lent.
    if (g?.axis !== "x" || lifted === undefined) return;
    const aim = g.at + (lifted - g.time > 80 ? 0 : g.speed * 0.15);
    if (Math.abs(aim) > card.offsetWidth * 0.32) turn(1, Math.sign(aim));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    turn(rtl === way > 0 ? -1 : 1, -way);
  };
  const button = "grid size-11 place-items-center rounded-(--sr-radius-control) border border-(--sr-rule-strong) text-(--sr-ink) outline-(--sr-mark) outline-offset-2 hover:border-(--sr-edge) hover:bg-(--sr-lift) focus-visible:outline-2";
  return (
    <section {...rest} ref={root} aria-label={label} aria-roledescription={words.carousel} onKeyDown={onKeyDown} className={`[:where(&)]:w-80 [:where(&)]:max-w-full text-(--sr-ink) ${className}`}>
      <div className="grid" style={{ paddingTop: `${depth * 14}px` }}>
        {projects.map((project, i) => {
          const rank = (i - top + count) % count;
          const aside = out?.index === i;
          const under = Math.min(rank, depth + 1);
          return (
            <div
              key={project.id}
              inert={rank !== 0}
              {...(rank === 0 && { onPointerDown: grab, onPointerMove: pull, onPointerUp: (e: PointerEvent<HTMLDivElement>) => drop(e.currentTarget, e.timeStamp), onPointerCancel: (e: PointerEvent<HTMLDivElement>) => drop(e.currentTarget) })}
              className={`relative col-start-1 row-start-1 flex touch-pan-y flex-col overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-surface) select-none origin-top [transition:translate_var(--sr-dur-slow)_var(--sr-ease-enter),rotate_var(--sr-dur-slow)_var(--sr-ease-enter),scale_var(--sr-dur-slow)_var(--sr-ease-enter),opacity_var(--sr-dur-base)] data-held:cursor-grabbing data-held:transition-none ${rank === 0 ? "cursor-grab shadow-(--sr-float)" : ""}`}
              style={
                {
                  zIndex: aside && rank !== 0 ? count + 1 : count - rank,
                  translate: aside ? `${out.side * 112}% 0` : `var(--x, 0px) ${under * -14}px`,
                  rotate: aside ? `${out.side * 9}deg` : `calc(${LEAN[i % LEAN.length]}deg * ${rank === 0 ? 0 : 1} + var(--turn, 0deg))`,
                  scale: aside ? 1 : 1 - under * 0.045,
                  opacity: rank > depth && !aside ? 0 : 1,
                } as CSSProperties
              }
            >
              <div aria-hidden="true" className="pointer-events-none aspect-4/3 w-full overflow-hidden bg-(--sr-card)">{project.scene}</div>
              <div className="flex-1 p-5">
                <h3 className="text-(length:--sr-text-lg)/[1.4] font-medium tracking-tight">{project.title}</h3>
                {project.text && <p className="mt-1.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{project.text}</p>}
              </div>
              {/* Une carte se fonce en passant dessous : le paquet a une épaisseur. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-(--sr-paper) transition-opacity duration-(--sr-dur-slow)" style={{ opacity: aside ? 0 : under * 0.18 }} />
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex items-center gap-2">
        <bdi aria-live="polite" className="me-auto text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) tabular-nums">{words.position(top + 1, count)}</bdi>
        {([[-1, words.previous, "M10 3.5 5.5 8l4.5 4.5"], [1, words.next, "M6 3.5 10.5 8 6 12.5"]] as const).map(([by, name, path]) => (
          <button key={by} type="button" aria-label={name} onClick={() => turn(by, by > 0 ? -1 : 1)} className={button}>
            <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
          </button>
        ))}
      </div>
    </section>
  );
}
