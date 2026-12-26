"use client";

import { useId, useState, type ComponentProps } from "react";

export interface Suggestion {
  id: string;
  /** What the button reads. A blank to fill in is written in braces: “Summarize {a document}”. */
  label: string;
  /** What is sent to the agent, when it needs more than the button's name. Same braces. */
  prompt?: string;
  /** One more line: what the agent will look up. Shown in the list, not side by side. */
  hint?: string;
}
/** The position of a blank in the text, to select in your field. */
export interface Blank {
  start: number;
  end: number;
}

export interface PromptSuggestionsProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children"> {
  /** From the most useful to the least useful. */
  items: readonly Suggestion[];
  /** The text is complete: it is sent. */
  onSend: (text: string, item: Suggestion) => void;
  /** A blank is left: nothing is sent. Put the text in your field, and select the first blank. */
  onFill: (text: string, blanks: Blank[], item: Suggestion) => void;
  /** Title, above. */
  label: string;
  /**
   * How many show at a time. The next ones wait behind “Other ideas”.
   * @default 3
   */
  count?: number;
  /**
   * One below the other to start, side by side to carry on.
   * @default "list"
   */
  layout?: "list" | "row";
  /** The agent is preparing them: their place is already taken. */
  loading?: boolean;
  /** An answer is under way: they can be read, but not sent. */
  disabled?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  more: "Other ideas",
  fresh: (n: number) => (n > 1 ? `${n} other ideas` : "One other idea"),
  blank: "to fill in",
  loading: "Ideas on their way",
};

/** “Summarize {this contract}”: the text without its braces, and the position of each blank. */
export function blanksOf(prompt: string): { text: string; blanks: Blank[] } {
  let text = "";
  let from = 0;
  const blanks: Blank[] = [];
  for (const found of prompt.matchAll(/\{([^{}]+)\}/g)) {
    text += prompt.slice(from, found.index);
    blanks.push({ start: text.length, end: text.length + (found[1]?.length ?? 0) });
    text += found[1];
    from = found.index + found[0].length;
  }
  return { text: text + prompt.slice(from), blanks };
}

/** The button's name, each blank drawn as a blank. */
function Gapped({ label }: { label: string }) {
  const { text, blanks } = blanksOf(label);
  return (
    <>
      {blanks.flatMap(({ start, end }, i) => [
        text.slice(blanks[i - 1]?.end ?? 0, start),
        <span key={start} className="rounded-(--sr-radius-inner) border border-dashed border-(--sr-edge) px-1.5 text-(--sr-ink-2)">{text.slice(start, end)}</span>,
      ])}
      {text.slice(blanks.at(-1)?.end ?? 0)}
    </>
  );
}

/** Something to start with, or to carry on. A suggestion with a blank is not sent: it lands in the field, the blank already selected. */
export function PromptSuggestions({ items, onSend, onFill, label, count = 3, layout = "list", loading = false, disabled = false, labels, className = "", ...rest }: PromptSuggestionsProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [turn, setTurn] = useState({ from: 0, of: "" });
  // Other suggestions came in: we show them from the first one.
  const of = items.map((item) => item.id).join();
  const from = turn.of === of ? turn.from : 0;
  const size = Math.min(count, items.length);
  const visible = Array.from({ length: size }, (_, i) => items[(from + i) % items.length] as Suggestion);
  const row = layout === "row";
  if (!loading && !size) return null;
  return (
    <section {...rest} aria-labelledby={`${id}-label`} aria-busy={loading || undefined} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className={`mb-2 flex min-h-9 items-center justify-between gap-4 ${row ? "" : "px-3"}`}>
        <h3 id={`${id}-label`} className="font-medium">{label}</h3>
        {!loading && items.length > size && (
          <button
            type="button"
            onClick={() => setTurn({ from: (from + size) % items.length, of })}
            className="-me-2.5 inline-flex min-h-9 items-center gap-2 rounded-(--sr-radius-control) px-2.5 text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11"
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13.2 8a5.2 5.2 0 1 1-1.5-3.7M13.4 2v3h-3" />
            </svg>
            {words.more}
          </button>
        )}
      </div>
      <ul className={row ? "flex flex-wrap gap-2" : "divide-y divide-(--sr-rule) border-y border-(--sr-rule)"}>
        {loading
          ? Array.from({ length: count }, (_, i) => (
              <li key={i} aria-hidden="true" className={`flex animate-pulse items-center [animation-play-state:var(--sr-loop)] ${row ? "h-9 rounded-(--sr-radius-control) border border-(--sr-rule) px-3" : "h-12 px-3"}`}>
                <span className="h-2.5 rounded-(--sr-radius-inner) bg-(--sr-lift)" style={{ width: row ? `${[7, 10, 8][i % 3]}rem` : `${[62, 78, 54][i % 3]}%` }} />
              </li>
            ))
          : visible.map((item) => {
              const { text, blanks } = blanksOf(item.prompt ?? item.label);
              const open = blanks.length > 0;
              return (
                <li key={`${from}-${item.id}`} className="min-w-0 [transition:opacity_var(--sr-dur-base)] starting:opacity-0">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => (open ? onFill(text, blanks, item) : onSend(text, item))}
                    className={`flex items-center gap-3 px-3 text-start outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 disabled:opacity-45 disabled:hover:bg-transparent ${row ? "min-h-9 rounded-(--sr-radius-control) border border-(--sr-edge) outline-offset-2 pointer-coarse:min-h-11" : "min-h-12 w-full py-2 -outline-offset-2"}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span dir="auto" className="leading-6"><Gapped label={item.label} /></span>
                      {open && <span className="sr-only">, {words.blank}</span>}
                      {item.hint && !row && <span dir="auto" className="block text-(--sr-ink-2)">{item.hint}</span>}
                    </span>
                    {/* An arrow: it leaves. A cursor: there is still something to write. */}
                    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 text-(--sr-ink-2) ${open ? "" : "rtl:-scale-x-100"}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={open ? "M5.5 2.8c1.4 0 2.5.6 2.5 1.7v7c0 1.1-1.1 1.7-2.5 1.7M10.5 2.8C9.1 2.8 8 3.4 8 4.5v7c0 1.1 1.1 1.7 2.5 1.7" : "M4 12 12 4M5.5 4H12v6.5"} />
                    </svg>
                  </button>
                </li>
              );
            })}
      </ul>
      <p role="status" className="sr-only">{loading ? words.loading : turn.of === of && <span key={from}>{words.fresh(size)}</span>}</p>
    </section>
  );
}
