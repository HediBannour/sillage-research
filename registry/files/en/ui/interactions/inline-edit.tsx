"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type MouseEvent } from "react";
import { composing } from "@/lib/sillage/keys";

export interface InlineEditProps extends Omit<ComponentProps<"span">, "children" | "onChange"> {
  /** What is being edited, for someone who does not see the page: “Project name”. */
  label: string;
  /** The saved text. */
  value: string;
  /** Saves. Return a promise: if it fails, the typed text comes back into the field, with the reason. */
  onSave: (value: string) => unknown;
  /** What is missing from this value, or `null`. */
  check?: (value: string) => string | null;
  /** Written in place of an empty text. Without it, an empty text is refused. */
  placeholder?: string;
  /**
   * Several lines: Enter starts a new line, and Enter with Control or Command saves.
   * @default false
   */
  multiline?: boolean;
  disabled?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  edit: (label: string) => `Edit: ${label}`,
  empty: "At least one word is needed.",
  saving: "Saving…",
  saved: "Saved",
  failed: "Not saved. Your text is still here.",
};

/** The letter under the pointer. Two names for the same thing, depending on the browser. */
function letterAt(x: number, y: number, within: Node): number | null {
  const page = document as unknown as { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const spot = page.caretPositionFromPoint?.(x, y);
  if (spot) return within.contains(spot.offsetNode) ? spot.offset : null;
  const range = (document as unknown as { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(x, y);
  return range && within.contains(range.startContainer) ? range.startOffset : null;
}

/** A text you correct where it is, title or paragraph. It keeps its size, its place and its lines; the cursor lands on the letter you aimed at. */
export function InlineEdit({ label, value, onSave, check, placeholder, multiline = false, disabled = false, labels, className = "", ref, ...rest }: InlineEditProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const field = useRef<HTMLTextAreaElement>(null);
  const plain = useRef<HTMLButtonElement>(null);
  /** Where to put the cursor when opening: on a letter, on the whole text, or nowhere if the person is already elsewhere. */
  const spot = useRef<number | "all" | "none">("all");
  const alive = useRef(true);
  const [draft, setDraft] = useState<string | null>(null);
  /** The text on its way to the server: already shown, not yet promised. */
  const [sent, setSent] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  const [saved, setSaved] = useState(false);
  const editing = draft !== null;
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useLayoutEffect(() => {
    const el = field.current;
    if (!editing || !el || spot.current === "none") return;
    el.focus({ preventScroll: true });
    if (spot.current === "all") el.select();
    else el.setSelectionRange(spot.current, spot.current);
  }, [editing]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [saved]);

  const start = (event: MouseEvent<HTMLButtonElement>) => {
    // A keyboard click has no letter under it: everything is selected, ready to be replaced.
    spot.current = (event.detail > 0 && value ? letterAt(event.clientX, event.clientY, event.currentTarget) : null) ?? "all";
    setFault("");
    setSaved(false);
    setDraft(value);
  };
  /** Is focus still here? The field, as it disappears, lets it fall back to the page. */
  const near = () => document.activeElement === document.body || (root.current?.contains(document.activeElement) ?? false);
  const back = () => requestAnimationFrame(() => near() && plain.current?.focus({ preventScroll: true }));
  const cancel = () => {
    setDraft(null);
    setFault("");
    back();
  };
  const save = async () => {
    if (draft === null || sent !== null) return;
    const next = multiline ? draft.trim() : draft.replace(/\s+/g, " ").trim();
    if (next === value) return cancel();
    const wrong = next === "" ? (placeholder === undefined ? words.empty : null) : (check?.(next) ?? null);
    if (wrong) return setFault(wrong);
    setDraft(null);
    setFault("");
    setSent(next);
    back();
    let ok = true;
    try {
      await onSave(next);
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setSent(null);
    if (ok) return setSaved(true);
    // Refused: the typed text comes back into the field, nothing has to be done again. Without taking focus away from someone already writing further on.
    spot.current = near() ? next.length : "none";
    setDraft(next);
    setFault(words.failed);
  };
  const keys = (event: KeyboardEvent) => {
    if (composing(event)) return;
    if (event.key === "Enter" && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void save();
    }
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };

  const shown = sent ?? value;
  // The same size, the same weight, the same line breaks: the field lands exactly on the text.
  // Balanced lines, like those of a heading, do not allow it: a field cannot balance its own.
  // On touch, at least 16 px in both states: below that, the iPhone zooms the page as soon as you type.
  const same = "col-start-1 row-start-1 min-w-0 text-wrap whitespace-pre-wrap wrap-anywhere [font:inherit] [letter-spacing:inherit] text-start pointer-coarse:text-[length:max(1rem,1em)]";
  return (
    <span {...rest} ref={root} className={`[:where(&)]:block [:where(&)]:w-fit [:where(&)]:max-w-full ${className}`}>
      {/* On the right, room for the pencil is kept in both states: the text wraps at the same spot. */}
      <span className={`group/edit relative -ms-1.5 grid rounded-(--sr-radius-inner) ps-1.5 pe-[calc(0.7em+0.75rem)] ${editing ? `bg-(--sr-card) outline-2 ${fault ? "outline-(--sr-bad)" : "outline-(--sr-mark)"}` : disabled ? "" : "hover:bg-(--sr-lift)"}`}>
        {editing ? (
          <>
            {/* This invisible double gives the field its width and its lines: it grows letter by letter, in every browser. */}
            <span aria-hidden="true" className={`${same} invisible`}>{`${draft || placeholder || " "}\u200b`}</span>
            <textarea
              ref={field}
              rows={1}
              value={draft}
              placeholder={placeholder}
              // Empty, the field follows the page; filled, it follows what you write in it.
              dir={draft ? "auto" : undefined}
              aria-label={label}
              aria-invalid={fault !== "" || undefined}
              aria-describedby={`${id}-state`}
              enterKeyHint={multiline ? undefined : "done"}
              onChange={(event) => {
                // On a single line, pasted text loses its line breaks, not its words.
                setDraft(multiline ? event.target.value : event.target.value.replace(/\s*\n\s*/g, " "));
                setFault("");
              }}
              onKeyDown={keys}
              // Clicking elsewhere keeps what was written; only the Esc key gives it up. Switching windows closes nothing.
              onBlur={(event) => document.activeElement !== event.currentTarget && void save()}
              className={`${same} size-full resize-none overflow-hidden bg-transparent p-0 outline-none placeholder:text-(--sr-ink-2)`}
            />
          </>
        ) : (
          <button ref={plain} type="button" disabled={disabled} aria-label={`${shown || placeholder || ""}. ${words.edit(label)}`} aria-describedby={`${id}-state`} onClick={start} className={`${same} cursor-text outline-(--sr-mark) outline-offset-4 focus-visible:outline-2 disabled:cursor-default ${shown ? "" : "text-(--sr-ink-2)"} ${sent === null ? "" : "opacity-70"}`}>
            <span dir="auto">{shown || placeholder}</span>
            {/* Out of the flow, but where the text ends: at the end of the last line. */}
            {!disabled && (
              <svg viewBox="0 0 16 16" aria-hidden="true" className={`absolute inline ms-1.5 mt-[0.3em] size-[max(0.875rem,0.6em)] transition-opacity duration-(--sr-dur-quick) ${saved ? "text-(--sr-good)" : "text-(--sr-ink-2) opacity-0 group-focus-within/edit:opacity-100 group-hover/edit:opacity-100 pointer-coarse:opacity-100"}`} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d={saved ? "m3.4 8.6 3 3 6.2-6.8" : "m10.6 2.8 2.6 2.6L5.6 13l-3.2.6.6-3.2Z"} />
              </svg>
            )}
          </button>
        )}
      </span>
      <span id={`${id}-state`} role="status" className={fault ? "mt-1.5 block text-(length:--sr-text-sm)/[1.45] font-normal tracking-normal text-(--sr-bad)" : "sr-only"}>{fault || (sent !== null ? words.saving : saved ? words.saved : "")}</span>
    </span>
  );
}
