"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";

export type ToastTone = "info" | "good" | "bad";

export interface Toast {
  id: string;
  /** Ce qui vient de se passer, en une phrase courte. */
  title: string;
  /** Une précision, si elle aide à décider. */
  detail?: string;
  tone?: ToastTone;
  /** Une seule action : annuler, réessayer, voir. */
  action?: { label: string; onClick: () => void };
  /**
   * Durée à l'écran, en millisecondes. 0 : reste jusqu'à sa fermeture.
   * @default 6000
   */
  duration?: number;
}

export interface ToastStackProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "onBlur" | "onFocus" | "onPointerEnter" | "onPointerLeave"> {
  /** Du plus ancien au plus récent. */
  toasts: readonly Toast[];
  /** Appelé quand un message part, seul ou chassé par la personne. */
  onDismiss: (id: string) => void;
  /**
   * Coin de l'écran.
   * @default "bottom-end"
   */
  position?: "bottom-end" | "bottom-center" | "top-end";
  /**
   * Nombre de messages visibles quand la pile est fermée.
   * @default 3
   */
  visible?: number;
  /** Reste dans le parent positionné au lieu de flotter au-dessus de la page. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { region: "Notifications", close: "Fermer" };
const GAP = 10;
const PEEK = 12;
const AWAY = 90;
/** Temps de lecture garanti à un message qui repasse devant, après avoir attendu derrière un plus récent. */
const AGAIN = 2500;

/** La liste et ses deux gestes. À placer une fois, au sommet de l'application. */
export function useToasts(initial: readonly Toast[] = []) {
  const [toasts, setToasts] = useState<readonly Toast[]>(initial);
  const count = useRef(0);
  const dismiss = useCallback((id: string) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const push = useCallback((toast: Omit<Toast, "id">) => {
    count.current += 1;
    const id = `toast-${count.current}`;
    setToasts((all) => [...all, { ...toast, id }]);
    return id;
  }, []);
  return { toasts, push, dismiss };
}

/** Place de chaque message, du plus récent (0) au plus ancien : empilés, ou écartés quand on s'en approche. */
export function layout(heights: readonly number[], open: boolean, visible: number): { y: number; scale: number; height: number; shown: boolean }[] {
  const front = heights[0] ?? 0;
  let below = 0;
  return heights.map((height, i) => {
    const place = open
      ? { y: below, scale: 1, height, shown: true }
      : { y: i * PEEK, scale: Math.max(0.8, 1 - i * 0.05), height: i === 0 ? height : front, shown: i < visible };
    below += height + GAP;
    return place;
  });
}

/** Des messages brefs, empilés. La pile s'écarte au survol ou au focus, et le temps s'arrête. */
export function ToastStack({ toasts, onDismiss, position = "bottom-end", visible = 3, contained = false, labels, className = "", ref, ...rest }: ToastStackProps) {
  const text = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const list = useRef<HTMLOListElement>(null);
  const origin = useRef<Element | null>(null);
  const [near, setOpen] = useState(false);
  const open = near && toasts.length > 0;
  const [heights, setHeights] = useState<Record<string, number>>({});
  const newest = [...toasts].reverse();
  const top = position === "top-end";
  const places = layout(newest.map((t) => heights[t.id] ?? 64), open, visible);
  const total = open ? places.reduce((sum, p) => sum + p.height + GAP, -GAP) : (places[0]?.height ?? 0) + Math.min(visible - 1, Math.max(0, newest.length - 1)) * PEEK;

  const measure = useCallback((id: string, height: number) => setHeights((all) => (all[id] === height ? all : { ...all, [id]: height })), []);
  // Dans la couche du dessus, un message reste visible devant une fenêtre ouverte. Une fenêtre plus récente l'a recouvert : il repasse devant.
  const last = toasts.at(-1)?.id;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el?.popover) return;
    if (el.matches(":popover-open") && document.querySelector("dialog:modal")) el.hidePopover();
    el.showPopover();
  }, [last, contained]);
  // Le bouton qui avait le focus vient de partir avec son message : le suivant le reçoit, ou l'endroit d'où l'on venait.
  const dismiss = (id: string, refocus: boolean) => {
    onDismiss(id);
    if (toasts.length <= 1) setOpen(false);
    if (refocus) requestAnimationFrame(() => (list.current?.querySelector<HTMLElement>("button") ?? (origin.current instanceof HTMLElement ? origin.current : null))?.focus());
  };
  const onBlur = (event: FocusEvent) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false);

  const corner = { "bottom-end": "bottom-0 end-0", "bottom-center": "bottom-0 left-1/2 -translate-x-1/2", "top-end": "top-0 end-0" }[position];
  return (
    <section
      {...rest}
      ref={root}
      popover={contained ? undefined : "manual"}
      aria-label={text.region}
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) origin.current = e.relatedTarget;
        setOpen(true);
      }}
      onBlur={onBlur}
      className={`${contained ? "absolute" : "fixed inset-auto m-0 overflow-visible border-0 bg-transparent"} ${corner} z-50 [:where(&)]:w-[min(23rem,100%)] p-4 text-(--sr-ink) ${toasts.length === 0 ? "pointer-events-none" : ""} ${className}`}
    >
      {/* La zone annoncée existe avant le premier message : sinon, il ne serait pas lu. */}
      <ol ref={list} aria-live="polite" className="relative transition-[height] duration-(--sr-dur-slow) ease-(--sr-ease-enter)" style={{ height: Math.max(0, total) }}>
        {newest.map((toast, i) => {
          const place = places[i];
          return place ? <Message key={toast.id} toast={toast} place={place} depth={i} top={top} open={open} close={text.close} onMeasure={measure} onDismiss={dismiss} /> : null;
        })}
      </ol>
    </section>
  );
}

interface MessageProps {
  toast: Toast;
  place: ReturnType<typeof layout>[number];
  depth: number;
  top: boolean;
  open: boolean;
  close: string;
  onMeasure: (id: string, height: number) => void;
  onDismiss: (id: string, refocus: boolean) => void;
}

function Message({ toast, place, depth, top, open, close, onMeasure, onDismiss }: MessageProps) {
  const { id, title, detail, tone = "info", action, duration = 6000 } = toast;
  const inner = useRef<HTMLDivElement>(null);
  const [born, setBorn] = useState(false);
  const [gone, setGone] = useState<"no" | "time" | "swipe">("no");
  const [pull, setPull] = useState<number | null>(null);
  const start = useRef(0);
  const left = useRef(duration);
  const focused = useRef(false);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const observer = new ResizeObserver(() => onMeasure(id, el.offsetHeight + 2));
    observer.observe(el);
    onMeasure(id, el.offsetHeight + 2);
    const frame = requestAnimationFrame(() => setBorn(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [id, onMeasure]);

  const leave = (how: "time" | "swipe") => {
    focused.current = inner.current?.parentElement?.contains(document.activeElement) ?? false;
    setGone(how);
  };
  // La pile ouverte arrête le temps ; il reprend là où il en était. Caché derrière un autre, un message ne part pas sans avoir été relu.
  const hidden = depth > 0;
  useEffect(() => {
    if (duration === 0 || open || gone !== "no") return;
    const since = Date.now();
    const timer = hidden ? undefined : setTimeout(() => leave("time"), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(hidden ? Math.min(AGAIN, duration) : 900, left.current - (Date.now() - since));
    };
  }, [duration, open, gone, hidden]);
  useEffect(() => {
    if (gone === "no") return;
    const timer = setTimeout(() => onDismiss(id, focused.current), 190);
    return () => clearTimeout(timer);
  });

  const grab = (event: PointerEvent<HTMLLIElement>) => {
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    start.current = event.clientX;
    setPull(0);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drop = () => {
    if (pull !== null && Math.abs(pull) > AWAY) leave("swipe");
    else setPull(null);
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    leave("time");
  };

  const sign = top ? 1 : -1;
  const y = !born ? -sign * 24 : gone === "time" && depth === 0 ? -sign * 12 : place.y * sign;
  const x = gone === "swipe" ? Math.sign(pull ?? 1) * 420 : (pull ?? 0);
  const seen = born && gone === "no" && place.shown;
  return (
    <li
      role={tone === "bad" ? "alert" : undefined}
      onPointerDown={grab}
      onPointerMove={(e) => pull !== null && gone === "no" && setPull(e.clientX - start.current)}
      onPointerUp={drop}
      onPointerCancel={() => setPull(null)}
      onKeyDown={keys}
      inert={!place.shown || (!open && depth > 0)}
      className={`absolute inset-x-0 overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) text-(--sr-ink) shadow-(--sr-float) touch-pan-y ${top ? "top-0 origin-top" : "bottom-0 origin-bottom"}`}
      style={{
        zIndex: 100 - depth,
        height: place.height,
        opacity: seen ? 1 : 0,
        transform: `translate(${x}px, ${y}px) scale(${place.scale})`,
        transition: pull !== null && gone === "no" ? "none" : "transform var(--sr-dur-slow) var(--sr-ease-enter), opacity var(--sr-dur-quick) linear, height var(--sr-dur-slow) var(--sr-ease-enter)",
      }}
    >
      <div ref={inner} className="flex items-start gap-3 p-4 transition-opacity duration-(--sr-dur-quick)" style={{ opacity: open || depth === 0 ? 1 : 0 }}>
        <Sign tone={tone} />
        <div className="min-w-0 flex-1 text-(length:--sr-text-sm)/[1.45]">
          <p className="font-medium">{title}</p>
          {detail && <p className="mt-0.5 text-(--sr-ink-2)">{detail}</p>}
        </div>
        {action && (
          <button
            type="button"
            onClick={() => {
              action.onClick();
              leave("time");
            }}
            className="-my-1.5 min-h-8 shrink-0 rounded-(--sr-radius-control) border border-(--sr-edge) px-3 text-(length:--sr-text-sm)/[1.45] font-medium outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-lift) focus-visible:outline-2"
          >
            {action.label}
          </button>
        )}
        <button type="button" aria-label={`${close}\u00a0: ${title}`} onClick={() => leave("time")} className="-m-1.5 grid size-8 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2">
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
          </svg>
        </button>
      </div>
    </li>
  );
}

/** Un signe différent par ton : la couleur n'est jamais seule. */
function Sign({ tone }: { tone: ToastTone }) {
  return (
    <svg viewBox="0 0 16 16" className={`mt-0.5 size-4 shrink-0 ${{ info: "text-(--sr-ink-2)", good: "text-(--sr-good)", bad: "text-(--sr-bad)" }[tone]}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {tone === "good" && <path d="M3 8.5l3.5 3.5L13 4.5" />}
      {tone === "bad" && <path d="M8 2.2 14.5 13.5H1.5ZM8 6.5v3.2M8 11.7v.1" />}
      {tone === "info" && <path d="M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM8 7.5v3.5M8 5v.1" />}
    </svg>
  );
}
