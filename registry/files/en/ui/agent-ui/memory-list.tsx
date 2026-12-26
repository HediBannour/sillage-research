"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";
import { composing } from "@/lib/sillage/keys";

export interface Memory {
  id: string;
  /** What is remembered, in one sentence. */
  text: string;
  /** How the agent knows: “Said by you on March 3”. */
  source: string;
  /** The original exchange. */
  href?: string;
  /** Inferred by the agent, never stated. The list asks whether it is right. */
  guessed?: boolean;
}

export interface MemoryListProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children"> {
  /** Name of the list: “What Leo remembers about you”. */
  label: string;
  /** The memories, in the order you want them read. */
  items: readonly Memory[];
  /** Erases for good. Return a promise: the line only says “Forgotten” once the erasure is confirmed. */
  onForget: (id: string) => unknown;
  /** Puts back a memory that was just forgotten. Left out, there is no way back. */
  onRestore?: (memory: Memory) => unknown;
  /** Saves the corrected sentence. */
  onEdit: (id: string, text: string) => unknown;
  /** The person confirms what the agent had inferred. */
  onConfirm?: (id: string) => unknown;
  /** True: the agent no longer remembers anything new. */
  paused?: boolean;
  /** Return a promise: if it fails, the switch goes back and the list says so. Left out, the memory cannot be paused. */
  onPausedChange?: (paused: boolean) => unknown;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  learn: "Remember new things",
  paused: "Paused: nothing new is remembered. What is written here is still used.",
  guessed: "Inferred, never stated",
  right: "That’s right",
  wrong: "That’s wrong",
  edit: "Correct",
  forget: "Forget",
  field: "The remembered sentence",
  save: "Save",
  cancel: "Cancel",
  forgotten: "Forgotten",
  restore: "Put back",
  busy: "One moment…",
  failed: "Nothing changed. You can try again.",
  still: "It could not be erased. It is still remembered.",
  empty: "Nothing is remembered yet.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `inline-flex min-h-8 items-center justify-center rounded-(--sr-radius-control) px-2.5 font-medium disabled:opacity-50 pointer-coarse:min-h-11 ${FOCUS}`;
const QUIET = `${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`;
const LINED = `${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`;

/** What an agent remembers, how it knows, and the means to correct it or make it forget. */
export function MemoryList({ label, items, onForget, onRestore, onEdit, onConfirm, paused = false, onPausedChange, labels, className = "", ref, ...rest }: MemoryListProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const alive = useRef(true);
  /** The choice on its way to the server. The switch already moves; the sentence waits until it is true. */
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const pause = async () => {
    if (wanted !== null) return;
    setStuck(false);
    setWanted(!paused);
    let ok = true;
    try {
      await onPausedChange?.(!paused);
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setWanted(null);
    setStuck(!ok);
  };
  /** Erased memories keep their line: you can read what just went away, and put it back. */
  const [gone, setGone] = useState<{ memory: Memory; at: number }[]>([]);
  const rows = [...items];
  const ghosts = gone.filter(({ memory }) => !items.some((one) => one.id === memory.id));
  for (const { memory, at } of [...ghosts].sort((a, b) => a.at - b.at)) rows.splice(Math.min(at, rows.length), 0, memory);

  return (
    <section {...rest} ref={root} aria-labelledby={`${id}-label`} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 id={`${id}-label`} className="text-(length:--sr-text-base)/[1.55] font-medium">{label}</h3>
        {onPausedChange && (
          <button type="button" role="switch" aria-checked={!(wanted ?? paused)} aria-busy={wanted !== null || undefined} onClick={() => void pause()} className={`group/switch flex min-h-8 items-center gap-3 rounded-(--sr-radius-control) text-(--sr-ink-2) hover:text-(--sr-ink) pointer-coarse:min-h-11 ${FOCUS}`}>
            {words.learn}
            <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full bg-(--sr-edge) outline outline-transparent -outline-offset-1 transition-colors duration-(--sr-dur-base) group-aria-checked/switch:bg-(--sr-mark) forced-colors:group-aria-checked/switch:bg-[Highlight]">
              <span className="absolute start-0.5 top-0.5 size-4 rounded-full bg-(--sr-paper) transition-[inset-inline-start,background-color] duration-(--sr-dur-base) ease-(--sr-ease-enter) group-aria-checked/switch:start-4.5 group-aria-checked/switch:bg-(--sr-on-mark) forced-colors:bg-[ButtonText]" />
            </span>
          </button>
        )}
      </div>
      <p role="status" className={`mb-3 empty:sr-only ${stuck ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>{stuck ? words.failed : paused ? words.paused : ""}</p>
      {rows.length === 0 ? (
        <p className="border-y border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      ) : (
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule)">
          {rows.map((memory, at) => (
            <Row
              key={memory.id}
              memory={memory}
              words={words}
              forgotten={!items.some((one) => one.id === memory.id)}
              onForget={async () => {
                await onForget(memory.id);
                setGone((all) => [...all.filter((one) => one.memory.id !== memory.id), { memory, at }]);
              }}
              onRestore={onRestore && (async () => {
                await onRestore(memory);
                setGone((all) => all.filter((one) => one.memory.id !== memory.id));
              })}
              onEdit={(text) => onEdit(memory.id, text)}
              onConfirm={onConfirm && (() => onConfirm(memory.id))}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface RowProps {
  memory: Memory;
  words: typeof LABELS;
  forgotten: boolean;
  onForget: () => unknown;
  onRestore?: () => unknown;
  onEdit: (text: string) => unknown;
  onConfirm?: () => unknown;
}
function Row({ memory, words, forgotten, onForget, onRestore, onEdit, onConfirm }: RowProps) {
  const id = useId();
  const box = useRef<HTMLLIElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const alive = useRef(true);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const editing = draft !== null;
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (!editing) return;
    field.current?.focus();
    field.current?.setSelectionRange(field.current.value.length, field.current.value.length);
  }, [editing]);

  /** The pressed button may be gone: focus stays on this line, unless the person has moved elsewhere. */
  const back = () => keepFocus(() => box.current?.querySelector<HTMLElement>("[data-first]") ?? box.current);
  const run = async (work: () => unknown, trouble: string, then?: () => void) => {
    if (busy) return;
    setBusy(true);
    setFailed("");
    let ok = true;
    try {
      await work();
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setBusy(false);
    if (ok) then?.();
    else setFailed(trouble);
    back();
  };
  const cancel = () => {
    setDraft(null);
    setFailed("");
    back();
  };
  const save = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft?.trim() ?? "";
    // Emptied or unchanged: nothing to save. Erasing goes through “Forget”, which says so.
    if (!text || text === memory.text) return cancel();
    void run(() => onEdit(text), words.failed, () => setDraft(null));
  };

  return (
    <li ref={box} tabIndex={-1} aria-busy={busy || undefined} className={`py-3 ${FOCUS}`}>
      {editing ? (
        <form onSubmit={save} className="grid gap-2">
          <textarea
            ref={field}
            dir={draft ? "auto" : undefined}
            rows={1}
            value={draft}
            readOnly={busy}
            aria-label={words.field}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (composing(e)) return;
              if (e.key === "Enter" && !e.shiftKey) save(e);
              if (e.key !== "Escape") return;
              e.preventDefault();
              e.stopPropagation();
              cancel();
            }}
            className="field-sizing-content max-h-40 min-h-11 w-full resize-none rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 py-2.5 leading-5 outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:text-(length:--sr-text-base)/[1.55]"
          />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{words.save}</button>
            <button type="button" disabled={busy} onClick={cancel} className={QUIET}>{words.cancel}</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0 flex-1 basis-64">
            <p id={`${id}-text`} className={`text-pretty wrap-anywhere ${forgotten ? "text-(--sr-ink-2) line-through" : ""}`}><bdi>{memory.text}</bdi></p>
            <p className="mt-0.5 text-(--sr-ink-2)">
              {forgotten ? words.forgotten : (
                <>
                  {memory.guessed && `${words.guessed}. `}
                  {memory.href ? <a href={memory.href} className={`-my-1 inline-block rounded-(--sr-radius-inner) py-1 underline decoration-(--sr-edge) underline-offset-4 hover:text-(--sr-ink) hover:decoration-current ${FOCUS}`}>{memory.source}</a> : memory.source}
                </>
              )}
            </p>
          </div>
          <div className="-me-2.5 flex flex-wrap items-center gap-1">
            {forgotten ? (
              onRestore && <button type="button" data-first="" disabled={busy} aria-describedby={`${id}-text`} onClick={() => void run(onRestore, words.failed)} className={LINED}>{words.restore}</button>
            ) : memory.guessed && onConfirm ? (
              <>
                <button type="button" data-first="" disabled={busy} aria-describedby={`${id}-text`} onClick={() => void run(onConfirm, words.failed)} className={LINED}>{words.right}</button>
                <button type="button" disabled={busy} aria-describedby={`${id}-text`} onClick={() => void run(onForget, words.still)} className={LINED}>{words.wrong}</button>
                <button type="button" disabled={busy} aria-describedby={`${id}-text`} onClick={() => setDraft(memory.text)} className={QUIET}>{words.edit}</button>
              </>
            ) : (
              <>
                <button type="button" data-first="" disabled={busy} aria-describedby={`${id}-text`} onClick={() => setDraft(memory.text)} className={`-ms-2.5 ${QUIET}`}>{words.edit}</button>
                <button type="button" disabled={busy} aria-describedby={`${id}-text`} onClick={() => void run(onForget, words.still)} className={QUIET}>{words.forget}</button>
              </>
            )}
          </div>
        </div>
      )}
      <p role="status" className={failed ? "mt-1 text-(--sr-bad)" : "sr-only"}>{failed || (busy ? words.busy : forgotten ? words.forgotten : "")}</p>
    </li>
  );
}
