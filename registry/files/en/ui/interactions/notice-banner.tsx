"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";

export type NoticeTone = "bad" | "warn" | "info" | "good";

export interface Notice {
  id: string;
  /** `bad`: it blocks. `warn`: it will block. `info`: good to know. `good`: it is settled. */
  tone: NoticeTone;
  /** What is going on, then what it changes for the person. One sentence, two at most. */
  text: ReactNode;
  /** What can be done about it. With `href`, it is a link. */
  action?: { label: string; href?: string; onClick?: () => void };
  /** The cause is still there: no close button. The message leaves when you take it off the list. */
  sticky?: boolean;
}

export interface NoticeBannerProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** The current messages. The most serious goes first; when equally serious, your order is kept. */
  notices: readonly Notice[];
  /** Closed by the person. It is up to you to remember it was read, so as not to show it again tomorrow. */
  onDismiss: (id: string) => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  region: "Service messages",
  bad: "Incident",
  warn: "Warning",
  info: "Information",
  good: "Resolved",
  place: (at: number, of: number) => `${at} of ${of}`,
  next: "next message",
  close: "Close this message",
};

const RANK: Record<NoticeTone, number> = { bad: 0, warn: 1, info: 2, good: 3 };
const LOOK: Record<NoticeTone, { box: string; icon: string; path: string }> = {
  bad: { box: "bg-(--sr-bad-wash)", icon: "text-(--sr-bad)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM8 4.9v3.8M8 11v.1" },
  warn: { box: "bg-(--sr-warn-wash)", icon: "text-(--sr-warn)", path: "M8 2.2 14.5 13.5h-13ZM8 6.5v3.2M8 11.7v.1" },
  info: { box: "bg-(--sr-card)", icon: "text-(--sr-ink-2)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM8 7.4v3.8M8 4.9V5" },
  good: { box: "bg-(--sr-good-wash)", icon: "text-(--sr-good)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM5.2 8.2l2 2 3.7-4.1" },
};

/** The most serious first. When equally serious, the order received. */
export function bySeverity(notices: readonly Notice[]): Notice[] {
  return [...notices].sort((a, b) => RANK[a.tone] - RANK[b.tone]);
}

const BUTTON = "inline-flex min-h-9 items-center rounded-(--sr-radius-control) px-2.5 font-medium outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-rule) focus-visible:outline-2 pointer-coarse:min-h-11";

/** What everyone needs to know, at the top of the application. One message at a time, the most serious in front. */
export function NoticeBanner({ notices, onDismiss, labels, className = "", ref, ...rest }: NoticeBannerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const all = bySeverity(notices);
  const first = all[0];
  /** The message the person went to read. It holds as long as nothing more serious comes in. */
  const [read, setRead] = useState<{ id: string; behind: string } | null>(null);
  const at = Math.max(0, read && read.behind === first?.id ? all.findIndex((one) => one.id === read.id) : 0);
  const current = all[at];
  // The first message comes with the page: only the later ones fade in.
  const [opening] = useState(first?.id);

  const close = () => {
    if (!current) return;
    const left = all.filter((one) => one !== current);
    const next = left[at % left.length];
    setRead(next && left[0] ? { id: next.id, behind: left[0].id } : null);
    onDismiss(current.id);
    // The close button may have left with its message. The focus stays in this spot, and tabbing starts again from here.
    requestAnimationFrame(() => document.activeElement === document.body && root.current?.focus({ preventScroll: true }));
  };

  const Action = current?.action?.href ? "a" : "button";
  return (
    <section {...rest} ref={root} tabIndex={-1} aria-label={current && words.region} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2 ${className}`}>
      <div className={current && `flex items-start gap-3 py-1.5 ps-4 pe-2 transition-colors duration-(--sr-dur-base) ${LOOK[current.tone].box}`}>
        {current && (
          <svg viewBox="0 0 16 16" className={`mt-2.5 size-4 shrink-0 pointer-coarse:mt-3.5 ${LOOK[current.tone].icon}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={LOOK[current.tone].path} />
          </svg>
        )}
        <div className={current && "flex min-w-0 flex-1 flex-wrap items-center gap-x-3"}>
          {/* Both live regions exist before the first message: otherwise, it would not be read. */}
          {(["alert", "status"] as const).map((role) => (
            <div key={role} role={role} className="min-w-0 flex-1 basis-60 empty:sr-only">
              {current && (current.tone === "bad") === (role === "alert") && (
                <p key={current.id} className={`py-2 text-pretty pointer-coarse:py-3 ${current.id === opening ? "" : "[transition:opacity_var(--sr-dur-base)] starting:opacity-0"}`}>
                  <span className="sr-only">{`${words[current.tone]}: `}</span>
                  {current.text}
                </p>
              )}
            </div>
          ))}
          {current && (current.action || all.length > 1) && (
            <div className="-ms-2.5 flex flex-wrap items-center gap-x-1">
              {current.action && (
                <Action {...(current.action.href ? { href: current.action.href } : { type: "button" as const })} onClick={current.action.onClick} className={`${BUTTON} underline decoration-(--sr-edge) underline-offset-4 hover:decoration-current`}>
                  {current.action.label}
                </Action>
              )}
              {all.length > 1 && first && (
                <button
                  type="button"
                  aria-label={`${words.place(at + 1, all.length)}, ${words.next}`}
                  onClick={() => setRead({ id: (all[(at + 1) % all.length] as Notice).id, behind: first.id })}
                  className={`${BUTTON} gap-1.5 text-(--sr-ink-2) tabular-nums hover:text-(--sr-ink)`}
                >
                  <bdi>{words.place(at + 1, all.length)}</bdi>
                  <svg viewBox="0 0 16 16" className="size-3.5 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6 3 5 5-5 5" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>
        {current && !current.sticky && (
          <button type="button" aria-label={words.close} onClick={close} className={`${BUTTON} text-(--sr-ink-2) hover:text-(--sr-ink) pointer-coarse:px-3.5`}>
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
