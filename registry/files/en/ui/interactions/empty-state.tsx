"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface EmptyFilter {
  id: string;
  /** The filter as it stands: “Overdue”, “June”. */
  label: string;
  /** How many rows would come back by removing it, and only it. */
  back: number;
}
export interface EmptyAction {
  label: string;
  /** Return a promise: the button waits, and stays there if it fails. */
  onClick: () => unknown;
  /** What replaces the button once done: “Request sent to Nora”. */
  done?: string;
}

export interface EmptyStateProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "title"> {
  /** Why it is empty. `first`: nothing exists yet. `filtered`: filters hide everything. `denied`: access is missing. `failed`: loading went wrong. */
  kind: "first" | "filtered" | "denied" | "failed";
  /** The finding, with things called by their name: “No invoices yet”. */
  title: string;
  /** What will come here, or what happened. One sentence. */
  children?: ReactNode;
  /** What gets people out of here: create, try again, ask for access, clear all. */
  action?: EmptyAction;
  /** Another way out, more discreet. */
  other?: EmptyAction;
  /** With `filtered`: the active filters. The one that gives back the most rows goes first. */
  filters?: readonly EmptyFilter[];
  /** Removes a filter. The piece disappears with it: send the focus to the list that came back. */
  onRemove?: (id: string) => void;
  /** The shape of what is coming: one or two rows without text. Drawn underneath, it fades out toward the bottom. */
  preview?: ReactNode;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  filters: "Remove a filter",
  back: (n: number) => (n > 1 ? `${n} results without it` : n === 1 ? "1 result without it" : "still nothing without it"),
  working: "One moment…",
  refused: "That did not work. You can try again.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const ICON = {
  denied: "M4.5 7.2h7a1 1 0 0 1 1 1v4.3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V8.2a1 1 0 0 1 1-1ZM5.4 7.2V5a2.6 2.6 0 0 1 5.2 0v2.2",
  failed: "M8 2.2 14.5 13.5h-13ZM8 6.5v3.2M8 11.7v.1",
};

/** An empty page says why it is empty. Filtered, it shows which filter hides everything, and what each would give back. */
export function EmptyState({ kind, title, children, action, other, filters = [], onRemove, preview, labels, className = "", ...rest }: EmptyStateProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  // A live region must exist before its text: the finding goes in just after the page shows.
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSaid(title), 120);
    return () => clearTimeout(timer);
  }, [title]);
  const sorted = [...filters].sort((a, b) => b.back - a.back);
  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="max-w-lg py-2">
        {(kind === "denied" || kind === "failed") && (
          <svg viewBox="0 0 16 16" className={`mb-3 size-6 ${kind === "failed" ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}`} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICON[kind]} />
          </svg>
        )}
        <h3 id={`${id}-title`} className="text-(length:--sr-text-lg)/[1.4] font-medium text-balance">{title}</h3>
        {children && <div className="mt-1.5 text-pretty text-(--sr-ink-2)">{children}</div>}
        {kind === "filtered" && sorted.length > 0 && (
          <ul aria-label={words.filters} className="mt-5 grid justify-items-start gap-2">
            {sorted.map((one) => (
              <li key={one.id} className="max-w-full">
                <button type="button" onClick={() => onRemove?.(one.id)} aria-label={`${one.label}, ${words.back(one.back)}`} className={`group/filter flex min-h-9 max-w-full items-center gap-3 rounded-(--sr-radius-control) text-start pointer-coarse:min-h-11 ${FOCUS}`}>
                  <span className="inline-flex min-w-0 items-center gap-2 rounded-(--sr-radius-control) border border-(--sr-edge) px-2.5 py-1.5 group-hover/filter:bg-(--sr-lift)">
                    <span className="min-w-0 wrap-anywhere">{one.label}</span>
                    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </span>
                  <bdi className={`shrink-0 tabular-nums ${one.back > 0 ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>{words.back(one.back)}</bdi>
                </button>
              </li>
            ))}
          </ul>
        )}
        {(action || other) && (
          <div className="mt-5 flex flex-wrap items-start gap-x-2 gap-y-2">
            {action && <Act key={action.label} act={action} words={words} main={kind !== "filtered"} />}
            {other && <Act key={other.label} act={other} words={words} />}
          </div>
        )}
      </div>
      {preview && (
        // The rest of the list, in outline: what will be read here, where it will be.
        <div aria-hidden="true" inert className="mt-6 mask-[linear-gradient(#000,transparent)]">{preview}</div>
      )}
      <p role={kind === "failed" ? "alert" : "status"} className="sr-only">{said}</p>
    </section>
  );
}

function Act({ act, words, main = false }: { act: EmptyAction; words: typeof LABELS; main?: boolean }) {
  const [phase, setPhase] = useState<"ready" | "busy" | "done" | "refused">("ready");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const run = async () => {
    if (phase === "busy" || phase === "done") return;
    const answer = act.onClick();
    if (!(answer instanceof Promise)) {
      if (act.done) setPhase("done");
      return;
    }
    setPhase("busy");
    let ok = true;
    try {
      await answer;
    } catch {
      ok = false;
    }
    if (alive.current) setPhase(!ok ? "refused" : act.done ? "done" : "ready");
  };
  const done = phase === "done";
  return (
    <div>
      {/* Once done, the button becomes the answer: same place, and the focus has not moved. */}
      <button
        type="button"
        aria-disabled={phase === "busy" || done || undefined}
        onClick={() => void run()}
        className={`inline-flex min-h-10 items-center gap-2 rounded-(--sr-radius-control) font-medium pointer-coarse:min-h-11 ${FOCUS} ${done ? "cursor-default text-(--sr-good)" : main ? "bg-(--sr-mark) px-4 text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-edge) px-4 hover:bg-(--sr-lift)"}`}
      >
        {done && (
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 8.5 3.2 3.2L13 4.8" />
          </svg>
        )}
        {done ? act.done : phase === "busy" ? words.working : act.label}
      </button>
      <p role="status" className={phase === "refused" ? "mt-1.5 text-(--sr-bad)" : "sr-only"}>{phase === "refused" ? words.refused : done ? act.done : ""}</p>
    </div>
  );
}
