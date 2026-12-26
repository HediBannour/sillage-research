"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { composing } from "@/lib/sillage/keys";

export type ApprovalStatus = "pending" | "approved" | "denied" | "expired";
export type ApprovalScope = "once" | "session";

export interface ApprovalCardProps extends Omit<ComponentProps<"article">, "aria-labelledby" | "children" | "tabIndex" | "title"> {
  /** The action requested, in one sentence that starts with a verb. */
  title: string;
  /** Who is asking. */
  agent: string;
  /** What the action will touch exactly: table, amount, recipient. */
  effects: { label: string; value: ReactNode }[];
  /**
   * Can the action be undone? If not, approving requires a held press.
   * @default true
   */
  reversible?: boolean;
  /**
   * State of the request.
   * @default "pending"
   */
  status?: ApprovalStatus;
  /** Line shown once the decision is made: “by Ines, at 2:32 p.m.”. */
  decidedNote?: string;
  /**
   * Called only once per request, with the scope chosen.
   * Return a promise: the card waits for it to end, and hands control back if it fails.
   */
  onApprove: (scope: ApprovalScope) => unknown;
  /** Called only once, with the reason, possibly empty. The agent uses it to change its approach. */
  onDeny: (reason: string) => unknown;
  /**
   * Offers to allow the same action for the rest of the session. Ignored if the action is irreversible.
   * @default true
   */
  allowSession?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  asks: "asks for your approval",
  approve: "Approve",
  hold: "Hold to approve",
  confirm: "Press again to confirm",
  session: "Approve for this session",
  deny: "Deny",
  irreversible: "This action cannot be undone.",
  reason: "What should it do instead? (optional)",
  sendDeny: "Deny and send",
  cancel: "Cancel",
  approved: "Approved",
  denied: "Denied",
  expired: "Request expired, nothing was run",
  sending: "Answer sent to the agent…",
  failed: "Your answer did not get through. Nothing was run, you can try again.",
};

const HOLD_MS = 750;
/** Delay between two short presses: a double click does not count as confirmation. */
const APART_MS = 500;
const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `inline-flex min-h-10 items-center justify-center rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium disabled:opacity-50 ${FOCUS}`;

/** Human checkpoint: what is about to happen, then the decision. */
export function ApprovalCard({
  title,
  agent,
  effects,
  reversible = true,
  status = "pending",
  decidedNote,
  onApprove,
  onDeny,
  allowSession = true,
  labels,
  className = "",
  ref,
  ...rest
}: ApprovalCardProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [denying, setDenying] = useState(false);
  const [reason, setReason] = useState("");
  /** The request that has already been answered. The same card can serve for the next one. */
  const [answered, setAnswered] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const refuse = useRef<HTMLButtonElement>(null);
  const locked = useRef<string | null>(null);
  const sent = answered === title;

  useEffect(() => {
    if (denying) field.current?.focus();
  }, [denying]);
  // The buttons go away with the decision: focus moves to the card, it does not fall back to the top of the page.
  const settled = status !== "pending";
  useEffect(() => {
    if (!settled || locked.current === null) return;
    locked.current = null;
    root.current?.focus({ preventScroll: true });
  }, [settled]);
  // A decision made, or another request in the same card: nothing of the old answer remains.
  const [about, setAbout] = useState(title);
  if (about !== title || (settled && (answered !== null || denying))) {
    setAbout(title);
    setAnswered(null);
    setDenying(false);
    setReason("");
    setFailed(false);
  }

  /** One request, one answer: neither a held Enter, nor a double click, nor a second finger sends two. */
  const answer = async (reply: () => unknown) => {
    if (locked.current === title) return;
    locked.current = title;
    setAnswered(title);
    setFailed(false);
    try {
      await reply();
    } catch {
      locked.current = null;
      setAnswered(null);
      setFailed(true);
    }
  };
  const back = () => {
    setDenying(false);
    requestAnimationFrame(() => refuse.current?.focus());
  };

  if (settled) {
    const tone = status === "approved" ? "text-(--sr-good)" : status === "denied" ? "text-(--sr-bad)" : "text-(--sr-ink-2)";
    return (
      <article {...rest} ref={root} tabIndex={-1} className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-(--sr-radius-panel) border border-(--sr-rule) px-4 py-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) ${FOCUS} ${className}`}>
        <span role="status" className={`font-medium ${tone}`}>{text[status]}</span>
        <span className="text-(--sr-ink)">{title}</span>
        {decidedNote && <span>{decidedNote}</span>}
      </article>
    );
  }

  const deny = (event: FormEvent) => {
    event.preventDefault();
    void answer(() => onDeny(reason.trim()));
  };

  return (
    <article {...rest} ref={root} tabIndex={-1} aria-labelledby={id} aria-busy={sent} className={`rounded-(--sr-radius-panel) border border-(--sr-edge) bg-(--sr-surface) p-5 text-(--sr-ink) ${FOCUS} ${className}`}>
      <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
        {agent} {text.asks}
      </p>
      <h3 id={id} className="mt-1 text-(length:--sr-text-lg)/[1.4] font-medium text-balance">
        {title}
      </h3>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-y border-(--sr-rule) py-3 text-(length:--sr-text-sm)/[1.45]">
        {effects.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt className="text-(--sr-ink-2)">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {!reversible && (
        <p className="mt-3 flex items-center gap-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M8 2.2 14.5 13.5H1.5ZM8 6.5v3.2M8 11.7v.1" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          {text.irreversible}
        </p>
      )}

      {denying ? (
        <form onSubmit={deny} className="mt-4">
          <label htmlFor={`${id}-reason`} className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
            {text.reason}
          </label>
          <input
            ref={field}
            id={`${id}-reason`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={sent}
            onKeyDown={(e) => {
              if (e.key === "Enter" && composing(e)) e.preventDefault();
              if (e.key !== "Escape" || composing(e)) return;
              e.preventDefault();
              e.stopPropagation();
              back();
            }}
            className={`mt-1.5 min-h-10 w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-paper) px-3 text-(length:--sr-text-sm)/[1.45] pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" disabled={sent} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark)`}>
              {text.sendDeny}
            </button>
            <button type="button" disabled={sent} onClick={back} className={`${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift)`}>
              {text.cancel}
            </button>
          </div>
        </form>
      ) : (
        // A held key repeats the click: only the first press counts.
        <div className="mt-4 flex flex-wrap gap-2" onKeyDown={(e) => e.repeat && e.key === "Enter" && e.preventDefault()}>
          {reversible ? (
            <button type="button" disabled={sent} onClick={() => void answer(() => onApprove("once"))} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>
              {text.approve}
            </button>
          ) : (
            <HoldButton label={text.hold} confirmLabel={text.confirm} disabled={sent} onDone={() => void answer(() => onApprove("once"))} />
          )}
          {reversible && allowSession && (
            <button type="button" disabled={sent} onClick={() => void answer(() => onApprove("session"))} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>
              {text.session}
            </button>
          )}
          <button ref={refuse} type="button" disabled={sent} onClick={() => setDenying(true)} className={`${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`}>
            {text.deny}
          </button>
        </div>
      )}
      <p role="status" className={sent || failed ? `mt-3 text-(length:--sr-text-sm)/[1.45] ${failed ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}` : "sr-only"}>
        {sent ? text.sending : failed ? text.failed : ""}
      </p>
    </article>
  );
}

/**
 * A held press, or two separate presses: the second way serves the keyboard, screen readers
 * and hands that cannot hold a press. In both cases, a single short gesture is never enough.
 */
function HoldButton({ label, confirmLabel, disabled, onDone }: { label: string; confirmLabel: string; disabled: boolean; onDone: () => void }) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef(0);
  const since = useRef(0);
  const spent = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!armed) return;
    const reset = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(reset);
  }, [armed]);

  const release = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        clearTimeout(timer.current);
        spent.current = false;
        setHolding(true);
        timer.current = window.setTimeout(() => {
          spent.current = true;
          onDone();
        }, HOLD_MS);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // The click that follows a press held to the end does not count a second time.
        if (e.detail !== 0 && spent.current) return;
        if (armed) return e.timeStamp - since.current > APART_MS && onDone();
        since.current = e.timeStamp;
        setArmed(true);
      }}
      className={`${BUTTON} relative touch-none overflow-hidden border border-transparent bg-(--sr-bad-wash) text-(--sr-bad) select-none hover:border-(--sr-bad)`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-left bg-(--sr-bad) opacity-25 rtl:origin-right"
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transition: `transform ${holding ? `${HOLD_MS}ms linear` : "var(--sr-dur-quick) var(--sr-ease-enter)"}`,
        }}
      />
      <span className="relative">{armed ? confirmLabel : label}</span>
      <span role="status" className="sr-only">{armed ? confirmLabel : ""}</span>
    </button>
  );
}
