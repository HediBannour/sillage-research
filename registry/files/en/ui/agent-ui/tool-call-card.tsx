"use client";

import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { formatDuration } from "@/lib/sillage/duration";

export type ToolCallStatus = "queued" | "running" | "success" | "error";

export interface ToolCallCardProps extends Omit<ComponentProps<"article">, "children"> {
  /** Name of the tool, as the agent calls it. */
  name: string;
  /** State of the call. */
  status: ToolCallStatus;
  /** Arguments sent. Summed up on one line, detailed on opening. */
  args?: Record<string, unknown>;
  /** Result: plain text or an element already laid out. */
  result?: ReactNode;
  /** Error message, shown without having to open the card. */
  error?: string;
  /** Measured duration, in milliseconds, once the call is over. */
  durationMs?: number;
  /** Start of the call (`Date.now()`). Shows a stopwatch during the run. */
  startedAt?: number;
  /** Runs the call again. The button only appears after an error. */
  onRetry?: () => void;
  /**
   * Opens the details on first display.
   * @default false
   */
  defaultOpen?: boolean;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  queued: "Queued",
  running: "Running",
  success: "Succeeded",
  error: "Failed",
  args: "Arguments",
  result: "Result",
  noArgs: "No arguments",
  noResult: "No result yet",
  retry: "Run again",
  more: (count: number) => ` and ${count} more`,
  absent: "undefined",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";

/** Writes a value on one line, cut in the middle to keep the beginning and the end of a path. */
function brief(value: unknown, absent: string, max = 32): string {
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? absent);
  return text.length <= max ? text : `${text.slice(0, max - 13)}…${text.slice(-12)}`;
}

/** Always one decimal: going from “800 ms” to “1 s”, then to “1.2 s”, would make the word beside it jump. */
function Elapsed({ since, locale }: { since: number; locale: string }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  const spent = Math.max(0, now - since);
  const seconds = (spent / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return <>{spent < 59_950 ? `${seconds} s` : formatDuration(spent, locale)}</>;
}

/** A tool call: readable when closed, verifiable when open. */
export function ToolCallCard({
  name,
  status,
  args = {},
  result,
  error,
  durationMs,
  startedAt,
  onRetry,
  defaultOpen = false,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: ToolCallCardProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const entries = Object.entries(args);

  return (
    <article {...rest} className={`rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} data-status={status}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className={`flex w-full items-center gap-3 rounded-(--sr-radius-panel) px-3 py-2.5 text-start hover:bg-(--sr-lift) ${FOCUS}`}
        >
          <StatusMark status={status} />
          <span className="min-w-0 flex-1">
            <bdi className="font-medium">{name}</bdi>
            {entries.length > 0 && (
              <span className="ms-2 text-(--sr-ink-3) max-sm:hidden">
                <bdi>
                  {entries.slice(0, 2).map(([key, value]) => `${key} ${brief(value, text.absent)}`).join(", ")}
                  {entries.length > 2 && text.more(entries.length - 2)}
                </bdi>
              </span>
            )}
          </span>
          <span className="shrink-0 tabular-nums text-(--sr-ink-2)">
            <bdi className={status === "error" ? "text-(--sr-bad)" : undefined}>{text[status]}</bdi>
            {status === "running" && startedAt !== undefined && (
              <span className="ms-2" aria-hidden="true">
                <bdi>
                  <Elapsed since={startedAt} locale={locale} />
                </bdi>
              </span>
            )}
            {durationMs !== undefined && status !== "running" && <span className="ms-2"><bdi>{formatDuration(durationMs, locale)}</bdi></span>}
          </span>
          <svg
            viewBox="0 0 12 12"
            className={`size-3 shrink-0 text-(--sr-ink-3) transition-transform duration-(--sr-dur-base) ease-(--sr-ease-enter) ${open ? "rotate-90" : "rtl:rotate-180"}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M4 2l4 4-4 4" />
          </svg>
        </button>
      </h3>

      {status === "error" && error && (
        <div role="alert" className="flex items-start justify-between gap-4 border-t border-(--sr-rule) bg-(--sr-bad-wash) px-3 py-2.5 last:rounded-b-(--sr-radius-panel)">
          <p className="text-(--sr-bad)">{error}</p>
          {onRetry && (
            <button type="button" onClick={onRetry} className={`min-h-6 shrink-0 rounded-(--sr-radius-inner) font-medium underline underline-offset-3 ${FOCUS}`}>
              {text.retry}
            </button>
          )}
        </div>
      )}

      <div
        id={id}
        className="grid transition-[grid-template-rows,visibility] duration-(--sr-dur-base) ease-(--sr-ease-move)"
        style={{ gridTemplateRows: open ? "1fr" : "0fr", visibility: open ? "visible" : "hidden" }}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col gap-4 border-t border-(--sr-rule) px-3 py-3">
            <section>
              <h4 className="mb-1.5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{text.args}</h4>
              {entries.length === 0 ? (
                <p className="text-(--sr-ink-2)">{text.noArgs}</p>
              ) : (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  {entries.map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="text-(--sr-ink-2)">{key}</dt>
                      <dd dir="auto" className="min-w-0 justify-self-start font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed break-words whitespace-pre-wrap">
                        {typeof value === "string" ? value : (JSON.stringify(value, null, 2) ?? text.absent)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            {status !== "error" && (
              <section>
                <h4 className="mb-1.5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{text.result}</h4>
                {result === undefined ? (
                  <p className="text-(--sr-ink-2)">{text.noResult}</p>
                ) : typeof result === "string" ? (
                  <pre dir="auto" tabIndex={0} role="region" aria-label={text.result} className="max-h-64 overflow-auto rounded-(--sr-radius-control) bg-(--sr-card) p-3 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed whitespace-pre-wrap outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
                    {result}
                  </pre>
                ) : (
                  result
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/** The whole SVG turns, not its arc: the graphics card takes care of it, without recalculating the layout. */
const SPIN = "animate-spin [animation-duration:1.1s] [animation-play-state:var(--sr-loop)]";

/** The shape changes with the state, not only the color. */
function StatusMark({ status }: { status: ToolCallStatus }) {
  const tone = { queued: "text-(--sr-ink-3)", running: "text-(--sr-mark)", success: "text-(--sr-good)", error: "text-(--sr-bad)" }[status];
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${tone} ${status === "running" ? SPIN : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {status === "queued" && <circle cx="8" cy="8" r="6" strokeDasharray="2.4 2.3" />}
      {status === "running" && (
        <>
          <circle cx="8" cy="8" r="6" opacity="0.25" />
          <path d="M8 2a6 6 0 0 1 6 6" strokeLinecap="round" />
        </>
      )}
      {status === "success" && <path d="M3 8.5l3.5 3.5L13 4.5" strokeLinecap="round" strokeLinejoin="round" />}
      {status === "error" && <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />}
    </svg>
  );
}
