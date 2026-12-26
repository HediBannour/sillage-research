"use client";

import { Fragment, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { composing } from "@/lib/sillage/keys";
import { openDialog } from "@/lib/sillage/open-dialog";

export interface Command {
  id: string;
  label: string;
  /** Groups the results under a heading. */
  group?: string;
  /** Words that also lead to this command: synonyms, former name. */
  keywords?: readonly string[];
  /** Detail at the end of the row: shortcut, type, date. */
  hint?: string;
  onSelect: () => void;
}

export interface CommandPaletteProps extends Omit<ComponentProps<"dialog">, "aria-label" | "children" | "onClick" | "onClose" | "onPointerDown" | "open"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The actions and pages the palette can open. */
  commands: readonly Command[];
  /**
   * Global shortcut: the letter, with Ctrl or Cmd. `null` to listen to nothing.
   * @default "k"
   */
  hotkey?: string | null;
  /** Commands shown before anything is typed. By default, all of them. */
  suggestedIds?: readonly string[];
  /**
   * Maximum number of results displayed.
   * @default 40
   */
  limit?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Search",
  placeholder: "Name, use or keyword",
  suggested: "Suggestions",
  results: (n: number) => (n === 1 ? "1 result" : `${n} results`),
  empty: (query: string) => `Nothing for “${query}”.`,
  emptyHint: "Try a shorter word, or what it does rather than its name.",
};

/** Accents, curly apostrophes and non-breaking spaces do not count: nobody types them. */
const plain = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("\u2019", "'").replaceAll("\u00a0", " ").toLowerCase();

export interface Match {
  score: number;
  /** Positions of the recognized letters in the label. */
  at: number[];
}

const isHead = (text: string, i: number) => i === 0 || /[^\p{L}\p{N}]/u.test(text[i - 1] ?? "");

/** The query as it is in the label. In the middle of a word, it is worth less than at the beginning. */
function matchWhole(query: string, label: string): Match | null {
  let best: Match | null = null;
  for (let i = label.indexOf(query); i >= 0; i = label.indexOf(query, i + 1)) {
    const score = (isHead(label, i) ? 140 : 40 + query.length * 6) - i * 0.5;
    if (!best || score > best.score) best = { score, at: Array.from({ length: query.length }, (_, k) => i + k) };
  }
  return best;
}

/** The letters in order, preferring the beginnings of words: “gl” for “general ledger”. */
function matchLetters(query: string, label: string): Match | null {
  const at: number[] = [];
  let heads = 0;
  let runs = 0;
  for (const char of query) {
    const from = (at.at(-1) ?? -1) + 1;
    let pick = -1;
    for (let j = from; j < label.length; j++) {
      if (label[j] !== char) continue;
      if (pick < 0) pick = j;
      if ((j === from && at.length > 0) || isHead(label, j)) {
        pick = j;
        break;
      }
    }
    if (pick < 0) return null;
    if (isHead(label, pick)) heads++;
    else if (pick === from && at.length > 0) runs++;
    at.push(pick);
  }
  // Too many isolated letters: the likeness is a coincidence.
  const solid = (heads + runs) / query.length;
  return solid >= 0.7 ? { score: 20 + solid * 80 * (heads / Math.max(1, query.length - runs)), at } : null;
}

/**
 * Compares a query with a label, ignoring accents and case.
 * Returns null if nothing matches, otherwise a score and the recognized letters.
 */
export function match(query: string, label: string): Match | null {
  const q = plain(query).trim();
  const l = plain(label);
  if (q === "") return { score: 0, at: [] };
  const found = [matchWhole(q, l), matchLetters(q.replace(/\s+/g, ""), l)].filter((m) => m !== null);
  if (found.length === 0) return null;
  const best = found.reduce((a, b) => (b.score > a.score ? b : a));
  return { score: best.score - l.length * 0.1, at: best.at }; // when tied, the shortest label
}

/** Go anywhere without leaving the keyboard. */
export function CommandPalette({ open, onOpenChange, commands, hotkey = "k", suggestedIds, limit, labels, className = "", ref, ...rest }: CommandPaletteProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => dialog.current as HTMLDialogElement, []);
  const pressed = useRef(false);
  const chosen = useRef<Command | null>(null);
  usePageHold(open);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      // Held down, the shortcut does not make the dialog flicker.
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.repeat && event.key.toLowerCase() === hotkey) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, open, onOpenChange]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) openDialog(el);
    if (!open && el.open) el.close();
    // The command leaves once the dialog is closed: if it puts the focus somewhere, it stays there.
    if (!open) chosen.current?.onSelect();
    if (!open) chosen.current = null;
  }, [open]);

  return (
    <dialog
      {...rest}
      ref={dialog}
      aria-label={labels?.title ?? LABELS.title}
      onClose={() => {
        onOpenChange(false);
        setQuery("");
        setActive(0);
      }}
      onPointerDown={(e) => void (pressed.current = e.target === e.currentTarget)}
      onClick={(e) => pressed.current && e.target === e.currentTarget && onOpenChange(false)}
      // The entrance is immediate: with the keyboard, you type before an animation ends. Only the exit fades.
      className={`mx-auto mt-[12dvh] mb-auto [:where(&)]:w-[min(38rem,94vw)] overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-paper) p-0 text-(--sr-ink) opacity-0 shadow-(--sr-float) transition-[opacity,display,overlay] transition-discrete duration-(--sr-dur-quick) backdrop:bg-(--sr-veil) open:opacity-100 open:duration-0 ${className}`}
    >
      <CommandPanel
        commands={commands}
        suggestedIds={suggestedIds}
        limit={limit}
        labels={labels}
        autoFocus
        query={query}
        onQueryChange={setQuery}
        active={active}
        onActiveChange={setActive}
        onRun={(command) => {
          chosen.current = command;
          onOpenChange(false);
        }}
      />
    </dialog>
  );
}

export interface CommandPanelProps extends Pick<CommandPaletteProps, "commands" | "suggestedIds" | "limit" | "labels"> {
  query: string;
  onQueryChange: (query: string) => void;
  /** Rank of the row chosen with the keyboard. */
  active: number;
  onActiveChange: (index: number) => void;
  onRun: (command: Command) => void;
  autoFocus?: boolean;
}

/** The content of the palette, without its dialog: to be placed in a page or a panel. */
export function CommandPanel({ commands, suggestedIds, limit = 40, labels, query, onQueryChange, active, onActiveChange, onRun, autoFocus = false }: CommandPanelProps) {
  const text = { ...LABELS, ...labels };
  const id = useId();
  const list = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    if (query.trim() === "") {
      const base = suggestedIds ? suggestedIds.map((s) => commands.find((c) => c.id === s)).filter((c) => c !== undefined) : commands;
      return base.slice(0, limit).map((command) => ({ command, at: [] as number[] }));
    }
    return commands
      .flatMap((command) => {
        const direct = match(query, command.label);
        const alias = Math.max(0, ...(command.keywords ?? []).map((k) => match(query, k)?.score ?? 0));
        if (!direct && alias === 0) return [];
        return [{ command, at: direct?.at ?? [], score: Math.max(direct?.score ?? 0, alias * 0.7) }];
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }, [query, commands, suggestedIds, limit]);

  const at = Math.min(active, results.length - 1);
  useEffect(() => {
    // The list scrolls alone: scrollIntoView would also move the page around it.
    const box = list.current;
    const row = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!box || !row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
  }, [at, results]);

  const run = (command: Command | undefined) => {
    if (command) onRun(command);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (composing(event)) return;
    const last = results.length - 1;
    if (event.key === "ArrowDown") onActiveChange(at >= last ? 0 : at + 1);
    else if (event.key === "ArrowUp") onActiveChange(at <= 0 ? last : at - 1);
    else if (event.key === "Home" && event.ctrlKey) onActiveChange(0);
    else if (event.key === "End" && event.ctrlKey) onActiveChange(last);
    else if (event.key === "Enter") run(results[at]?.command);
    else return;
    event.preventDefault();
  };

  return (
    <div className="flex max-h-[min(30rem,70dvh)] flex-col" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-3 border-b border-(--sr-rule) px-4">
        <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-(--sr-ink-3)" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <input
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={results[at] ? `${id}-${at}` : undefined}
          aria-label={text.title}
          placeholder={text.placeholder}
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            onActiveChange(0);
          }}
          className="min-h-13 w-full bg-transparent text-(length:--sr-text-base)/[1.55] outline-none placeholder:text-(--sr-ink-3)"
        />
      </div>
      <p role="status" className="sr-only">
        {query ? text.results(results.length) : ""}
      </p>
      <div ref={list} id={`${id}-list`} role="listbox" aria-label={text.title} className="relative min-h-0 overflow-y-auto overscroll-contain p-1.5">
        {results.length === 0 && (
          <div className="px-3 py-8 text-(length:--sr-text-sm)/[1.45]">
            <p className="font-medium">{text.empty(query)}</p>
            <p className="mt-1 text-(--sr-ink-2)">{text.emptyHint}</p>
          </div>
        )}
        {results.map(({ command, at: letters }, i) => {
          // Group headings only make sense in the original order, not in a ranking.
          const heading = query.trim() === "" && command.group !== results[i - 1]?.command.group ? command.group : undefined;
          return (
            <Fragment key={command.id}>
              {heading && <p role="presentation" className="px-3 pt-3 pb-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{heading}</p>}
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => i !== at && onActiveChange(i)}
                onClick={() => run(command)}
                className="flex min-h-10 cursor-pointer items-center justify-between gap-4 rounded-(--sr-radius-control) px-3 py-1.5 text-(length:--sr-text-sm)/[1.45] -outline-offset-2 outline-transparent aria-selected:bg-(--sr-lift) aria-selected:outline-2"
              >
                <span className="min-w-0 truncate">
                  <Highlight label={command.label} at={letters} />
                </span>
                <span className="shrink-0 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{command.hint ?? (query.trim() !== "" ? command.group : undefined)}</span>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Highlight({ label, at }: { label: string; at: number[] }) {
  if (at.length === 0) return <>{label}</>;
  const set = new Set(at);
  return (
    <>
      {[...label].map((char, i) =>
        set.has(i) ? (
          <mark key={i} className="bg-transparent font-semibold text-(--sr-ink)">{char}</mark>
        ) : (
          <Fragment key={i}>{char}</Fragment>
        ),
      )}
    </>
  );
}
