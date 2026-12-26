"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface UndoBarProps extends Omit<ComponentProps<"div">, "children"> {
  /** The row or the card that can be removed. `remove` launches the removal. */
  children: (remove: () => void) => ReactNode;
  /** What has just happened: “Conversation archived”. */
  message: string;
  /** Really deletes. Called once the delay is over, or earlier if the page is left. A rejected promise brings the row back. */
  onCommit: () => void | Promise<void>;
  /**
   * Delay to change your mind, in milliseconds. It stops under the pointer and under keyboard focus.
   * @default 5000
   */
  duration?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { undo: "Undo" };

/** Undo takes the exact place of what leaves: no question before, no message elsewhere. */
export function UndoBar({ children, message, onCommit, duration = 5000, labels, className = "", ref, ...rest }: UndoBarProps) {
  const words = { ...LABELS, ...labels };
  const [phase, setPhase] = useState<"here" | "asking" | "gone">("here");
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = over || focused;
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement, []);
  const undo = useRef<HTMLButtonElement>(null);
  const source = useRef<Element | null>(null);
  const left = useRef(duration);
  /** A removal announced and not yet done. */
  const owed = useRef(false);
  const alive = useRef(true);
  const commit = () => {
    if (!owed.current) return;
    owed.current = false;
    const answer = onCommit();
    if (answer instanceof Promise) answer.catch(() => alive.current && setPhase("here"));
  };
  const latest = useRef(commit);
  useEffect(() => {
    latest.current = commit;
  });

  useEffect(() => {
    // Going back restores the whole delay: a first try never puts you in a hurry.
    if (phase === "here") left.current = duration;
    if (phase !== "asking" || paused) return;
    const since = Date.now();
    const timer = setTimeout(() => setPhase("gone"), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(600, left.current - (Date.now() - since));
    };
  }, [phase, paused, duration]);
  useEffect(() => {
    if (phase === "asking") {
      owed.current = true;
      undo.current?.focus({ preventScroll: true });
    }
    if (phase !== "gone") return;
    const timer = setTimeout(() => latest.current(), 260);
    return () => clearTimeout(timer);
  }, [phase]);
  // What was announced is done, even if you change pages or if the tab closes before the end of the delay.
  useEffect(() => {
    alive.current = true;
    const leave = () => latest.current();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      alive.current = false;
      leave();
    };
  }, []);

  const bring = () => {
    owed.current = false;
    setPhase("here");
    requestAnimationFrame(() => (source.current instanceof HTMLElement && source.current.isConnected ? source.current : box.current?.querySelector<HTMLElement>("button"))?.focus());
  };
  return (
    <div {...rest} ref={box} className={`grid [transition:grid-template-rows_var(--sr-dur-base)_var(--sr-ease-move),opacity_var(--sr-dur-quick)] ${phase === "gone" ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"} ${className}`}>
      <div className="grid min-h-0 overflow-hidden">
        <div inert={phase !== "here"} onFocusCapture={(e) => (source.current = e.target)} className={`col-start-1 row-start-1 min-w-0 transition-[opacity,translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) ${phase === "here" ? "" : "-translate-x-(--sr-shift-4) opacity-0 rtl:translate-x-(--sr-shift-4)"}`}>
          {children(() => {
            setOver(false);
            setFocused(false);
            setPhase("asking");
          })}
        </div>
        {phase !== "here" && (
          <div
            onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)}
            onPointerLeave={() => setOver(false)}
            className="relative col-start-1 row-start-1 flex items-center justify-between gap-4 bg-(--sr-card) px-4 text-(length:--sr-text-sm)/[1.45] [transition:opacity_var(--sr-dur-base)] starting:opacity-0"
          >
            <span role="status" className="text-(--sr-ink-2)">{message}</span>
            <button
              ref={undo}
              type="button"
              onClick={bring}
              // With the keyboard, take the time you need: the delay only restarts on leaving the button. Escape confirms at once.
              onFocus={(e) => setFocused(e.currentTarget.matches(":focus-visible"))}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                setPhase("gone");
              }}
              className="min-h-9 rounded-(--sr-radius-control) px-3 font-medium text-(--sr-ink) outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2"
            >
              {words.undo}
            </button>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left animate-[sr-undo_var(--for)_linear_forwards] bg-(--sr-mark) rtl:origin-right" style={{ ["--for" as string]: `${duration}ms`, animationPlayState: paused || phase === "gone" ? "paused" : "running" }} />
            <style href="sr-undo" precedence="default">{`@keyframes sr-undo { to { transform: scaleX(0); } }`}</style>
          </div>
        )}
      </div>
    </div>
  );
}
