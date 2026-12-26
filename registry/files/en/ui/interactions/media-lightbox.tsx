"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { openDialog } from "@/lib/sillage/open-dialog";
import { spring } from "@/lib/sillage/spring";

export interface LightboxPhoto {
  id: string;
  src: string;
  /** What the image shows. Read, and displayed as a caption. */
  alt: string;
}

export interface MediaLightboxProps extends Omit<ComponentProps<"ul">, "children"> {
  /** The images, in the order of the gallery. */
  photos: readonly LightboxPhoto[];
  /**
   * Columns of the grid.
   * @default 3
   */
  columns?: number;
  /** Stays in the positioned parent instead of covering the screen. */
  contained?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  open: (alt: string) => `Enlarge: ${alt}`,
  close: "Close",
  next: "Next",
  previous: "Previous",
  position: (at: number, count: number) => `${at} of ${count}`,
};

/** A gallery whose every thumbnail grows in place. You go from one image to the next with a finger, and close by pulling down. */
export function MediaLightbox({ photos, columns = 3, contained = false, labels, className = "", ref, style, ...rest }: MediaLightboxProps) {
  const words = { ...LABELS, ...labels };
  const grid = useRef<HTMLUListElement>(null);
  useImperativeHandle(ref, () => grid.current as HTMLUListElement, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(grid);
  const [index, setIndex] = useState<number | null>(null);
  /** Image aimed at by the slide in progress: three quick presses move forward by three images. */
  const [goal, setGoal] = useState<number | null>(null);
  const move = useRef({ x: 0, y: 0 });
  const grip = useRef<{ x: number; y: number; axis: "x" | "y" | null; page: number; time: number; speed: number; last: number } | null>(null);
  const stop = useRef(() => {});
  const shown = index === null ? null : photos[index];

  const thumbOf = (i: number) => grid.current?.children[i]?.querySelector<HTMLElement>("img");
  const paint = useCallback((x: number, y: number) => {
    move.current = { x, y };
    const el = strip.current;
    if (!el) return;
    const far = Math.min(1, Math.abs(y) / 420);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 - far * 0.22).toFixed(3)})`;
    if (veil.current) veil.current.style.opacity = String(1 - far * 0.85);
  }, []);

  /** The image travels between its thumbnail and its frame: same object, two sizes. */
  const fly = useCallback((i: number, to: "open" | "closed", done?: () => void) => {
    const small = thumbOf(i)?.getBoundingClientRect();
    const el = strip.current?.querySelector<HTMLElement>("[data-now] img");
    if (!small || !el || reduced) return done?.();
    const big = el.getBoundingClientRect();
    // The thumbnail is cropped: we start from the visible part of the image, not from a squashed image.
    const ratio = Math.max(small.width / big.width, small.height / big.height);
    const cut = `inset(${((1 - small.height / (big.height * ratio)) / 2) * 100}% ${((1 - small.width / (big.width * ratio)) / 2) * 100}% round ${8 / ratio}px)`;
    const from = { transform: `translate(${small.x + small.width / 2 - big.x - big.width / 2}px, ${small.y + small.height / 2 - big.y - big.height / 2}px) scale(${ratio})`, clipPath: cut };
    const full = { transform: "none", clipPath: "inset(0% 0% round 8px)" };
    const run = el.animate(to === "open" ? [from, full] : [full, from], { duration: to === "open" ? 380 : 300, easing: "cubic-bezier(0.22, 1, 0.28, 1)", fill: to === "open" ? "none" : "forwards" });
    if (to === "closed") veil.current?.animate({ opacity: 0 }, { duration: 300, fill: "forwards" });
    run.finished.then(() => done?.(), () => undefined);
  }, [reduced]);

  const open = index !== null;
  usePageHold(open && !contained);
  const first = useRef(0);
  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    openDialog(el, contained);
    el.focus({ preventScroll: true });
    paint(0, 0);
    fly(first.current, "open");
    return () => stop.current();
  }, [open, contained, fly, paint]);

  const close = () => {
    if (index === null) return;
    const back = index;
    fly(back, "closed", () => {
      dialog.current?.close();
      setIndex(null);
      grid.current?.children[back]?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    });
  };
  const goTo = (to: number, velocity = 0) => {
    if (index === null) return;
    const width = dialog.current?.clientWidth ?? 0;
    const next = Math.max(0, Math.min(photos.length - 1, to));
    stop.current();
    if (next === index) return settle(velocity);
    if (reduced) return setIndex(next);
    setGoal(next);
    stop.current = spring({
      from: move.current.x,
      to: (index - next) * width,
      velocity,
      stiffness: 260,
      damping: 1,
      onFrame: (x) => paint(x, 0),
      onRest: () => {
        setIndex(next);
        setGoal(null);
        paint(0, 0);
      },
    });
  };
  const turn = (by: number) => index !== null && goTo((goal ?? index) + by);
  const settle = (velocity = 0) => {
    const { x, y } = move.current;
    stop.current();
    setGoal(null);
    if (reduced) return paint(0, 0);
    stop.current = Math.abs(x) > Math.abs(y) ? spring({ from: x, to: 0, velocity, onFrame: (v) => paint(v, 0) }) : spring({ from: y, to: 0, velocity, onFrame: (v) => paint(0, v) });
  };

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop.current();
    e.currentTarget.setPointerCapture(e.pointerId);
    // Caught in mid-flight, the row is counted from the nearest image.
    const page = Math.round(move.current.x / (dialog.current?.clientWidth || 1));
    grip.current = { x: e.clientX - move.current.x, y: e.clientY - move.current.y, axis: null, page, time: e.timeStamp, speed: 0, last: 0 };
  };
  const pull = (e: PointerEvent) => {
    const g = grip.current;
    if (!g || index === null) return;
    const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
    // The first clear movement chooses an axis: turn the page, or close. Never both.
    if (!g.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    const now = g.axis === "x" ? dx : dy;
    // A hand that stops loses its momentum.
    const gap = Math.max(1, e.timeStamp - g.time);
    g.speed = (gap > 80 ? 0 : g.speed * 0.4) + ((now - g.last) / gap) * 600;
    g.last = now;
    g.time = e.timeStamp;
    const edge = (index === 0 && dx > 0) || (index === photos.length - 1 && dx < 0);
    if (g.axis === "x") paint(edge ? dx * 0.28 : dx, 0);
    else paint(0, dy > 0 ? dy : dy * 0.28);
  };
  const drop = (e: PointerEvent) => {
    const g = grip.current;
    grip.current = null;
    const { x, y } = move.current;
    if (!g || index === null || (!x && !y)) return;
    const speed = e.timeStamp - g.time > 80 ? 0 : g.speed;
    if (y) return y + speed * 0.18 > 150 ? close() : settle(speed);
    const width = dialog.current?.clientWidth || 1;
    const aim = x + speed * 0.18 - g.page * width;
    goTo(index - g.page - (Math.abs(aim) > width * 0.4 ? Math.sign(aim) : 0), speed);
  };
  const keep = () => {
    grip.current = null;
    settle();
  };
  const keys = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else return;
    e.preventDefault();
  };

  const tool = "grid size-10 place-items-center rounded-full bg-(--sr-veil) text-(--sr-on-veil) outline-(--sr-on-veil) -outline-offset-4 focus-visible:outline-2 aria-disabled:opacity-30";
  return (
    <>
      <ul {...rest} ref={grid} className={`grid gap-1.5 ${className}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, ...style }}>
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              aria-label={words.open(p.alt)}
              onClick={() => {
                first.current = i;
                setIndex(i);
              }}
              style={{ visibility: index === i ? "hidden" : "visible" }}
              className="block aspect-square w-full overflow-hidden rounded-(--sr-radius-control) outline-(--sr-mark) outline-offset-2 transition-[box-shadow] duration-(--sr-dur-tap) hover:shadow-[0_0_0_2px_var(--sr-edge)] focus-visible:outline-2"
            >
              <img src={p.src} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {shown && index !== null && (
        <dialog
          ref={dialog}
          tabIndex={-1}
          aria-label={shown.alt}
          onKeyDown={keys}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          className={`${contained ? "absolute" : "fixed"} inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 outline-none`}
          dir="ltr"
        >
          <div ref={veil} aria-hidden="true" className="absolute inset-0 bg-(--sr-paper) transition-[opacity] duration-(--sr-dur-base) starting:opacity-0" />
          <div onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={keep} className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing">
            <div ref={strip} className="absolute inset-0 will-change-transform">
              {photos.map((p, i) => {
                const near = i >= Math.min(index, goal ?? index) - 1 && i <= Math.max(index, goal ?? index) + 1;
                return near ? (
                  <div key={p.id} data-now={i === index ? "" : undefined} aria-hidden={i !== index} className="absolute inset-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center p-3 pb-16" style={{ transform: `translateX(${(i - index) * 100}%)` }}>
                    <img src={p.src} alt={i === index ? p.alt : ""} draggable={false} className="max-h-full max-w-full rounded-(--sr-radius-control) object-contain" />
                  </div>
                ) : null;
              })}
            </div>
          </div>
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3">
            <p aria-live="polite" className="min-w-0 truncate ps-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
              <bdi className="text-(--sr-ink) tabular-nums">{words.position((goal ?? index) + 1, photos.length)}</bdi> <bdi>{(photos[goal ?? index] ?? shown).alt}</bdi>
            </p>
            <div className="flex shrink-0 gap-1.5">
              {([[-1, words.previous, "M10 3.5 5.5 8l4.5 4.5"], [1, words.next, "M6 3.5 10.5 8 6 12.5"]] as const).map(([by, name, path]) => (
                <button key={by} type="button" aria-label={name} aria-disabled={!photos[(goal ?? index) + by]} onClick={() => turn(by)} className={tool}>
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
                </button>
              ))}
              <button type="button" aria-label={words.close} onClick={close} className={tool}>
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
