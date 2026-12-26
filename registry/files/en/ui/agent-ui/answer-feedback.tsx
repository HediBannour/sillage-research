"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { composing } from "@/lib/sillage/keys";

export interface Feedback {
  verdict: "up" | "down";
  /** Ids of the checked reasons. */
  reasons: string[];
  /** What the person wrote, if anything. */
  comment: string;
}

export interface AnswerFeedbackProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onChange" | "role"> {
  /** The saved feedback, or `null`. */
  value: Feedback | null;
  /** Called on the first click, then a second time if a reason is added. `null` takes the feedback back. A rejected promise restores the previous feedback and keeps what was written. */
  onChange: (value: Feedback | null) => unknown;
  /** What may have been missing: three to five reasons, the most common first. */
  reasons: readonly { id: string; label: string }[];
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  label: "Your feedback on this answer",
  up: "Helpful",
  down: "Needs work",
  why: "What was missing? (optional)",
  more: "Say why",
  detail: "Anything else to add",
  send: "Send",
  close: "Close",
  thanks: "Thanks, noted.",
  removed: "Feedback removed.",
  failed: "Your feedback was not sent. You can try again.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";

/** The feedback is sent on the first click. “Why?” comes after, and leaving it unanswered erases nothing. */
export function AnswerFeedback({ value, onChange, reasons, labels, className = "", ref, ...rest }: AnswerFeedbackProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const down = useRef<HTMLButtonElement>(null);
  const alive = useRef(true);
  /** The last feedback given, and the queue of sends. */
  const turn = useRef(0);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  /** The feedback shown while the server answers. */
  const [wanted, setWanted] = useState<{ value: Feedback | null } | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState<"thanks" | "removed" | "failed" | null>(null);
  const shown = wanted ? wanted.value : value;
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  /** True if the feedback was saved and nothing replaced it in the meantime. */
  const give = async (next: Feedback | null) => {
    const mine = ++turn.current;
    setWanted({ value: next });
    setNote(null);
    // One after the other: feedback given twice in a row cannot cross paths on the server. The one in the middle is not sent.
    const sending = line.current.then(() => (mine === turn.current ? onChange(next) : undefined));
    line.current = sending.catch(() => undefined);
    let sent = true;
    try {
      await sending;
    } catch {
      sent = false;
    }
    if (!alive.current || mine !== turn.current) return false;
    setWanted(null);
    setNote(!sent ? "failed" : next ? "thanks" : "removed");
    return sent;
  };
  const judge = (verdict: Feedback["verdict"]) => {
    const again = shown?.verdict === verdict;
    setOpen(!again && verdict === "down");
    void give(again ? null : { verdict, reasons: [], comment: "" });
  };
  const reopen = () => {
    // Nothing started: we pick up from what was already said.
    if (!picked.length && !comment) {
      setPicked(value?.reasons ?? []);
      setComment(value?.comment ?? "");
    }
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    down.current?.focus();
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    // The panel leaves with its answer. Refused, it stays, with what was written.
    if (await give({ verdict: "down", reasons: picked, comment: comment.trim() })) close();
  };

  return (
    <div {...rest} ref={root} role="group" aria-label={words.label} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="flex flex-wrap items-center gap-1">
        {(["up", "down"] as const).map((verdict) => (
          <button
            key={verdict}
            ref={verdict === "down" ? down : undefined}
            type="button"
            aria-pressed={shown?.verdict === verdict}
            onClick={() => judge(verdict)}
            className={`group/vote inline-flex min-h-9 items-center gap-2 rounded-(--sr-radius-control) px-2.5 text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) hover:text-(--sr-ink) aria-pressed:bg-(--sr-mark-wash) aria-pressed:text-(--sr-ink) pointer-coarse:min-h-11 ${FOCUS}`}
          >
            <svg viewBox="0 0 16 16" className={`size-4 group-aria-pressed/vote:fill-current ${verdict === "down" ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.4 7.2h2.3v6H2.4zM6.4 7.1 8.7 2.3c1 .1 1.7.9 1.6 1.9l-.3 2.4h2.6c.9 0 1.5.8 1.3 1.6l-1 3.8c-.2.7-.8 1.2-1.5 1.2h-5z" />
            </svg>
            {words[verdict]}
          </button>
        ))}
        {shown?.verdict === "down" && !open && (
          <button type="button" onClick={reopen} className={`min-h-9 rounded-(--sr-radius-control) px-2.5 text-(--sr-ink) underline decoration-(--sr-edge) underline-offset-4 hover:decoration-current pointer-coarse:min-h-11 ${FOCUS}`}>
            {words.more}
          </button>
        )}
        <p role="status" className={`px-2.5 empty:sr-only ${note === "failed" ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>{note && words[note]}</p>
      </div>
      {open && (
        <form
          onSubmit={(e) => void send(e)}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || composing(e)) return;
            e.preventDefault();
            e.stopPropagation();
            close();
          }}
          className="mt-2 grid gap-3 rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-surface) p-4 [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:-translate-y-(--sr-shift-2) starting:opacity-0"
        >
          <fieldset className="min-w-0">
            <legend className="mb-2.5 text-(--sr-ink-2)">{words.why}</legend>
            <div className="flex flex-wrap gap-2">
              {reasons.map((reason) => (
                <label key={reason.id} className="inline-flex min-h-9 cursor-pointer items-center rounded-(--sr-radius-control) border border-(--sr-edge) px-3 transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) has-checked:border-(--sr-mark) has-checked:bg-(--sr-mark) has-checked:text-(--sr-on-mark) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sr-mark) pointer-coarse:min-h-11">
                  <input
                    type="checkbox"
                    checked={picked.includes(reason.id)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, reason.id] : picked.filter((one) => one !== reason.id))}
                    className="sr-only"
                  />
                  {reason.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${id}-detail`} className="text-(--sr-ink-2)">{words.detail}</label>
            <textarea
              id={`${id}-detail`}
              dir="auto"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={`mt-1.5 block field-sizing-content max-h-40 min-h-16 w-full resize-none rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 py-2 leading-5 pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={wanted !== null || (!picked.length && !comment.trim())} className={`min-h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 font-medium text-(--sr-on-mark) hover:bg-(--sr-mark-hover) disabled:opacity-45 ${FOCUS}`}>
              {words.send}
            </button>
            <button type="button" onClick={close} className={`min-h-10 rounded-(--sr-radius-control) px-4 font-medium text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink) ${FOCUS}`}>
              {words.close}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
