"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";
import { useCopy } from "@/hooks/sillage/use-copy";
import { ansiLines, ansiText, type AnsiPart, type AnsiTone } from "@/lib/sillage/ansi";
import { formatDuration } from "@/lib/sillage/duration";
import { composing } from "@/lib/sillage/keys";

export interface TerminalRun {
  id: string;
  command: string;
  /** The output received so far, colors and rewritten lines included. */
  output?: string;
  /** Exit code. Missing as long as the command is running. */
  code?: number;
  /** Duration, in milliseconds. */
  ms?: number;
  /** Folder it was started from. */
  folder?: string;
}

export interface TerminalSessionProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** From the first command to the last. */
  runs: readonly TerminalRun[];
  /** Name of the session. */
  label: string;
  /**
   * Lines kept from a successful command. A failure keeps four times as many.
   * @default 6
   */
  keep?: number;
  /** Adds an input line. */
  onRun?: (command: string) => void;
  /** Stops the command in progress. */
  onStop?: (id: string) => void;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  earlier: (count: number) => (count > 1 ? `${count} lines above` : "1 line above"),
  fold: "Collapse",
  running: "Running",
  succeeded: "Succeeded",
  failed: (code: number) => `Exit code ${code}`,
  silent: "No output.",
  copy: "Copy the command and its output",
  copied: "Copied",
  refused: "Copy blocked",
  stop: "Stop",
  prompt: "Command to run",
  empty: "No command yet.",
  end: "Go to the end",
  ended: (command: string, code: number) => `${command}: ${code === 0 ? "succeeded" : `failed, exit code ${code}`}`,
};

const TONES: Record<AnsiTone, string> = { bad: "text-(--sr-bad)", good: "text-(--sr-good)", warn: "text-(--sr-warn)", info: "text-(--sr-code-number)", note: "text-(--sr-code-string)", soft: "text-(--sr-ink-3)" };
const styleOf = ({ tone, bold, dim, underline }: AnsiPart) => [tone ? TONES[tone] : dim ? "text-(--sr-ink-2)" : "", bold ? "font-semibold" : "", underline ? "underline underline-offset-2" : ""].filter(Boolean).join(" ");

/** An agent's commands, each with its output and its verdict. A success folds, a failure stays open. */
export function TerminalSession({ runs, label, keep = 6, onRun, onStop, locale = "en-US", labels, className = "", ...rest }: TerminalSessionProps) {
  const words = { ...LABELS, ...labels };
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [follow, setFollow] = useState(true);
  const [typed, setTyped] = useState("");
  /** Rank in the history, counted from the end. 0: the line being written. */
  const [back, setBack] = useState(0);
  const last = runs.at(-1);
  const busy = last !== undefined && last.code === undefined;

  useLayoutEffect(() => {
    const el = box.current;
    if (el && follow) el.scrollTop = el.scrollHeight;
  }, [runs, follow]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setFollow(el.scrollHeight - el.scrollTop - el.clientHeight < 24);
    el.addEventListener("scroll", read, { passive: true });
    return () => el.removeEventListener("scroll", read);
  }, []);
  // The input disappears for the time of a command: focus waits for it, it does not fall back to the top of the page.
  const typing = useRef(false);
  useEffect(() => {
    if (busy || !typing.current) return;
    typing.current = false;
    if (box.current?.contains(document.activeElement)) field.current?.focus({ preventScroll: true });
  }, [busy]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const command = typed.trim();
    if (!command) return;
    typing.current = true;
    setTyped("");
    setBack(0);
    setFollow(true);
    onRun?.(command);
    box.current?.focus({ preventScroll: true });
  };
  const recall = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!step || composing(event)) return;
    event.preventDefault();
    const past = runs.map((r) => r.command).filter((c, i, all) => c !== all[i - 1]);
    const next = Math.max(0, Math.min(past.length, back + step));
    setBack(next);
    setTyped(next === 0 ? "" : (past.at(-next) ?? ""));
  };
  const interrupt = (event: KeyboardEvent) => {
    // Ctrl + C keeps its copy meaning when text is selected.
    if (!busy || !onStop || event.key !== "c" || !event.ctrlKey || getSelection()?.toString()) return;
    event.preventDefault();
    onStop(last.id);
  };

  const [heard, setHeard] = useState({ id: last?.id, code: last?.code, said: "" });
  if (heard.id !== last?.id || heard.code !== last?.code) setHeard({ id: last?.id, code: last?.code, said: last?.code === undefined ? "" : words.ended(last.command, last.code) });

  return (
    <section {...rest} aria-label={label} className={`@container [:where(&)]:relative [:where(&)]:min-w-0 flex flex-col overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-5 text-(--sr-ink) ${className}`}>
      {/* A terminal is written from left to right in every language. */}
      <div ref={box} dir="ltr" role="log" aria-live="off" aria-label={label} tabIndex={0} onKeyDown={interrupt} className="min-h-0 flex-1 overflow-auto overscroll-contain outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
        {runs.map((run) => <Run key={run.id} run={run} keep={keep} locale={locale} words={words} onStop={onStop} />)}
        {runs.length === 0 && <p className="px-4 py-6 font-(family-name:--sr-font-sans) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{words.empty}</p>}
        {onRun && !busy && (
          <form onSubmit={send} className="flex items-center gap-2 px-4 pb-1">
            <span aria-hidden="true" className="text-(--sr-ink-3) select-none">$</span>
            <input
              ref={field}
              value={typed}
              aria-label={words.prompt}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                setTyped(e.target.value);
                setBack(0);
              }}
              onKeyDown={recall}
              className="min-h-10 min-w-0 flex-1 bg-transparent outline-none pointer-coarse:min-h-11 pointer-coarse:text-(length:--sr-text-base)/[1.55]"
            />
          </form>
        )}
      </div>
      {!follow && (
        <button
          type="button"
          onClick={() => {
            setFollow(true);
            box.current?.focus({ preventScroll: true });
          }}
          className="absolute end-3 bottom-3 min-h-9 rounded-full border border-(--sr-rule-strong) bg-(--sr-surface) px-4 font-(family-name:--sr-font-sans) text-(length:--sr-text-sm)/[1.45] font-medium shadow-(--sr-float) outline-(--sr-mark) outline-offset-2 transition-opacity duration-(--sr-dur-base) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-11 starting:opacity-0"
        >
          {words.end}
        </button>
      )}
      <span role="status" className="sr-only">{heard.said}</span>
    </section>
  );
}

function Run({ run, keep, locale, words, onStop }: { run: TerminalRun; keep: number; locale: string; words: typeof LABELS; onStop?: (id: string) => void }) {
  const { id, command, output = "", code, ms, folder } = run;
  const [open, setOpen] = useState(false);
  const { state, copy } = useCopy();
  const busy = code === undefined;
  const failed = !busy && code !== 0;
  const lines = output === "" ? [] : ansiLines(output);
  // While it runs, and after a failure, the end is what matters: more of it is shown.
  const room = failed || busy ? keep * 4 : keep;
  const from = open || lines.length <= room + 1 ? 0 : lines.length - room;
  const verdict = busy ? words.running : failed ? words.failed(code) : words.succeeded;
  return (
    <div className="group/run border-b border-(--sr-rule) pb-2.5 last-of-type:border-b-0">
      {/* The command stays at the top while you go through its output: you always know what you are reading. */}
      <div className="sticky top-0 z-10 flex min-h-10 items-start gap-2 bg-(--sr-surface) px-4 pt-2.5 pb-1">
        <span aria-hidden="true" className="text-(--sr-ink-3) select-none">$</span>
        <p className="min-w-0 flex-1">
          <span className="font-medium wrap-anywhere whitespace-pre-wrap">{command}</span>
          {folder && <span className="ps-3 text-(--sr-ink-3) @max-md:hidden">{folder}</span>}
        </p>
        <button
          type="button"
          aria-label={state === "copied" ? words.copied : state === "failed" ? words.refused : words.copy}
          title={words.copy}
          onClick={() => void copy(`$ ${command}\n${ansiText(output)}`)}
          className={`-my-1 grid size-7 shrink-0 place-items-center rounded-(--sr-radius-control) opacity-0 outline-(--sr-mark) group-focus-within/run:opacity-100 group-hover/run:opacity-100 hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:size-10 pointer-coarse:opacity-100 ${state === "failed" ? "text-(--sr-bad)" : "text-(--sr-ink-2) hover:text-(--sr-ink)"}`}
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={state === "copied" ? "M3 8.5l3.5 3.5L13 4.5" : "M5.5 5.5V3.2c0-.7.5-1.2 1.2-1.2h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2h-2.3M3.2 5.5h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2H3.2c-.7 0-1.2-.5-1.2-1.2V6.7c0-.7.5-1.2 1.2-1.2Z"} />
          </svg>
        </button>
        {busy && onStop && (
          <button type="button" onClick={() => onStop(id)} className="-my-1 min-h-7 shrink-0 rounded-(--sr-radius-control) border border-(--sr-edge) px-2.5 font-(family-name:--sr-font-sans) font-medium outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-10">
            {words.stop}
          </button>
        )}
        <span className={`flex shrink-0 items-center gap-1.5 tabular-nums ${failed ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>
          {busy ? (
            <span aria-hidden="true" className="size-2 rounded-full bg-(--sr-ink-2) motion-safe:animate-pulse" />
          ) : (
            <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={failed ? "M3 3l6 6M9 3l-6 6" : "M2.2 6.4l2.6 2.6 5-5.6"} />
            </svg>
          )}
          <bdi className={failed ? "me-1.5 font-medium" : "sr-only"}>{verdict}</bdi>
          {ms !== undefined && <bdi>{formatDuration(ms, locale)}</bdi>}
        </span>
      </div>
      {(from > 0 || open) && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mx-2 min-h-7 rounded-(--sr-radius-control) px-2 text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-10">
          <bdi>{open ? words.fold : words.earlier(from)}</bdi>
        </button>
      )}
      {lines.length > 0 && (
        <pre dir="ltr" translate="no" className="px-4 text-(--sr-ink) wrap-anywhere whitespace-pre-wrap">
          {lines.slice(from).map((parts, i) => (
            <span key={from + i} className="block min-h-5">
              {parts.map((part, at) => {
                const look = styleOf(part);
                return look ? <span key={at} className={look}>{part.text}</span> : part.text;
              })}
              {"\n"}
            </span>
          ))}
        </pre>
      )}
      {lines.length === 0 && !busy && <p className="px-4 text-(--sr-ink-3)">{words.silent}</p>}
    </div>
  );
}
