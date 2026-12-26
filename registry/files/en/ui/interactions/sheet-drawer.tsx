"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { openDialog } from "@/lib/sillage/open-dialog";
import { spring } from "@/lib/sillage/spring";

export interface SheetDrawerProps extends Omit<ComponentProps<"dialog">, "aria-label" | "children" | "onCancel" | "onKeyDown" | "open" | "tabIndex"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Title of the sheet, read on opening. */
  label: string;
  children: ReactNode;
  /**
   * Heights where the sheet settles, as a share of the screen, from lowest to highest.
   * @default [0.42, 0.92]
   */
  detents?: readonly number[];
  /**
   * Opening height: a rank in `detents`.
   * @default 0
   */
  start?: number;
  /**
   * Stiffness of the spring. Higher, the sheet answers more sharply.
   * @default 320
   */
  stiffness?: number;
  /** Stays in the positioned parent instead of covering the screen. */
  contained?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** Classes of the sheet itself: its width, its background. */
  className?: string;
}

const LABELS = { handle: "Change the height: up and down arrows" };
const DETENTS = [0.42, 0.92] as const;
/** Height of the handle. */
const GRIP = "1.75rem";

/** A sheet pulled up from the bottom, which settles at several heights and keeps the momentum of the finger. */
export function SheetDrawer({ open, onOpenChange, label, children, detents = DETENTS, start = 0, stiffness = 320, contained = false, labels, className = "", ref, ...rest }: SheetDrawerProps) {
  const words = { ...LABELS, ...labels };
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => dialog.current as HTMLDialogElement, []);
  const sheet = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(dialog);
  usePageHold(open && !contained);
  // Visible height, in pixels. The gesture writes in the style: no React render during the movement.
  const height = useRef(0);
  const at = useRef(start);
  const moving = useRef(false);
  const stop = useRef(() => {});
  const grip = useRef<{ y: number; from: number; last: number; time: number; speed: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const top = detents.at(-1) ?? 1;
  const room = () => dialog.current?.clientHeight ?? 0;
  const paint = (value: number) => {
    height.current = value;
    const full = room() * top;
    // Beyond the last height, the sheet resists like a rubber band.
    const shown = value > full ? full + (value - full) * 0.16 : value;
    if (sheet.current) sheet.current.style.transform = `translateY(calc(100% - ${shown.toFixed(1)}px))`;
    if (veil.current) veil.current.style.opacity = String(Math.min(1, Math.max(0, value / Math.max(1, full))));
  };
  /** Settled, the sheet only scrolls its visible part: the last line can be reached at any height. On the way, it is full. */
  const fill = (share: number) => {
    if (body.current) body.current.style.height = `calc(${((share / top) * 100).toFixed(2)}% - ${GRIP})`;
  };
  const go = (to: number, velocity = 0, done?: () => void) => {
    stop.current();
    fill(top);
    const land = () => {
      moving.current = false;
      done?.();
    };
    if (reduced) {
      paint(to);
      return land();
    }
    moving.current = true;
    stop.current = spring({ from: height.current, to, velocity, stiffness, onFrame: paint, onRest: land });
  };
  const settle = (rank: number, velocity = 0) => {
    at.current = Math.max(0, Math.min(detents.length - 1, rank));
    sheet.current?.setAttribute("data-detent", String(at.current));
    const share = detents[at.current] ?? 0.5;
    go(room() * share, velocity, () => {
      // The screen may have rotated on the way.
      paint(room() * share);
      fill(share);
    });
  };
  const resize = () => {
    if (dialog.current?.open && !grip.current && !moving.current) paint(room() * (detents[at.current] ?? 0.5));
  };
  const actions = useRef({ go, settle, paint, resize });
  useEffect(() => {
    actions.current = { go, settle, paint, resize };
  });

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      openDialog(el, contained);
      // Focus goes to the sheet, not to its handle: the title is read, and nothing gets a frame on opening.
      el.focus({ preventScroll: true });
      actions.current.paint(0);
      actions.current.settle(start);
    } else if (open) {
      // Opened again while it was going down: it goes back up.
      actions.current.settle(start);
    } else if (el.open) actions.current.go(0, 0, () => el.close());
  }, [open, contained, start]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    // Rotation of the screen, virtual keyboard: the sheet keeps its relative height.
    const observer = new ResizeObserver(() => actions.current.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop.current();
    };
  }, []);

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop.current();
    moving.current = false;
    dragged.current = false;
    // The pointer is held by what it touches: a simple click on the handle stays a click.
    (e.target instanceof Element ? e.target : e.currentTarget).setPointerCapture(e.pointerId);
    grip.current = { y: e.clientY, from: height.current, last: e.clientY, time: e.timeStamp, speed: 0, moved: false };
  };
  const pull = (e: PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    if (!g.moved) {
      if (Math.abs(e.clientY - g.y) < 4) return;
      g.moved = dragged.current = true;
      fill(top);
    }
    const gap = Math.max(1, e.timeStamp - g.time);
    g.speed = (gap > 80 ? 0 : g.speed * 0.4) + ((g.last - e.clientY) / gap) * 1000 * 0.6;
    g.last = e.clientY;
    g.time = e.timeStamp;
    paint(Math.max(0, g.from + g.y - e.clientY));
  };
  const drop = (e: PointerEvent) => {
    const g = grip.current;
    grip.current = null;
    if (!g) return;
    if (!g.moved || e.type === "pointercancel") return settle(at.current);
    // Where the sheet would go if it were left to run: that point chooses the height, not the position of the finger.
    const speed = e.timeStamp - g.time > 80 ? 0 : g.speed;
    const aim = (height.current + speed * 0.18) / Math.max(1, room());
    const lowest = detents[0] ?? 0.4;
    if (aim < lowest * 0.55) {
      // If the parent refuses the closing, the sheet comes back by itself to its first height.
      settle(0, speed);
      return onOpenChange(false);
    }
    const near = detents.reduce((best, d, i) => (Math.abs(d - aim) < Math.abs((detents[best] ?? 0) - aim) ? i : best), 0);
    settle(near, speed);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp") settle(at.current + 1);
    else if (e.key === "ArrowDown") {
      if (at.current === 0) onOpenChange(false);
      else settle(at.current - 1);
    } else return;
    e.preventDefault();
  };

  return (
    <dialog
      {...rest}
      ref={dialog}
      tabIndex={-1}
      aria-label={label}
      onCancel={(e) => {
        // A file picker canceled, inside the sheet, sends the same event: it does not close it.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onOpenChange(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        onOpenChange(false);
      }}
      className={`${contained ? "absolute" : "fixed"} inset-0 z-40 m-0 size-full max-h-none max-w-none overflow-clip bg-transparent p-0 text-(--sr-ink) outline-none backdrop:bg-transparent`}
    >
      <div ref={veil} aria-hidden="true" onClick={() => onOpenChange(false)} className="absolute inset-0 bg-(--sr-veil) opacity-0" />
      {/* On its way down it no longer answers: a double press would make the same choice twice. */}
      <div ref={sheet} inert={!open} className={`absolute inset-x-0 bottom-0 mx-auto flex [:where(&)]:max-w-xl flex-col rounded-t-[1.25rem] border border-b-0 border-(--sr-rule-strong) bg-(--sr-card) will-change-transform ${className}`} style={{ height: `${top * 100}%`, transform: "translateY(100%)" }}>
        <div onPointerDown={grab} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} className="shrink-0 cursor-grab touch-none active:cursor-grabbing">
          <button type="button" aria-label={words.handle} onKeyDown={keys} onClick={() => !dragged.current && settle(at.current === detents.length - 1 ? 0 : at.current + 1)} className="group mx-auto grid h-7 w-24 cursor-[inherit] place-items-center rounded-full outline-(--sr-mark) -outline-offset-4 focus-visible:outline-2">
            <span aria-hidden="true" className="h-1 w-9 rounded-full bg-(--sr-edge) transition-colors duration-(--sr-dur-quick) group-hover:bg-(--sr-ink-2) forced-colors:bg-[ButtonText]" />
          </button>
        </div>
        <div ref={body} className="min-h-0 shrink-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]" style={{ height: `calc(100% - ${GRIP})` }}>{children}</div>
      </div>
    </dialog>
  );
}
