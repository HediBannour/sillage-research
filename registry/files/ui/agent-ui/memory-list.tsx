"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";
import { composing } from "@/lib/sillage/keys";

export interface Memory {
  id: string;
  /** Ce qui est retenu, en une phrase. */
  text: string;
  /** D'où l'agent le tient : « Dit par vous le 3 mars ». */
  source: string;
  /** L'échange d'origine. */
  href?: string;
  /** Déduit par l'agent, jamais dit. La liste demande si c'est juste. */
  guessed?: boolean;
}

export interface MemoryListProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children"> {
  /** Nom de la liste : « Ce que Léo retient de vous ». */
  label: string;
  /** Les souvenirs, dans l'ordre où vous voulez qu'on les lise. */
  items: readonly Memory[];
  /** Efface pour de bon. Rendez une promesse : la ligne ne dit « Oublié » qu'une fois l'effacement confirmé. */
  onForget: (id: string) => unknown;
  /** Remet un souvenir que l'on vient d'oublier. Absent, il n'y a pas de retour. */
  onRestore?: (memory: Memory) => unknown;
  /** Enregistre la phrase corrigée. */
  onEdit: (id: string, text: string) => unknown;
  /** La personne confirme ce que l'agent avait déduit. */
  onConfirm?: (id: string) => unknown;
  /** Vrai : l'agent ne retient plus rien de nouveau. */
  paused?: boolean;
  /** Rendez une promesse : si elle échoue, l'interrupteur revient et la liste le dit. Absent, la mémoire ne se met pas en pause. */
  onPausedChange?: (paused: boolean) => unknown;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  learn: "Retenir de nouvelles choses",
  paused: "En pause\u00a0: rien de nouveau n’est retenu. Ce qui est écrit ici sert encore.",
  guessed: "Déduit, jamais dit",
  right: "C’est juste",
  wrong: "C’est faux",
  edit: "Corriger",
  forget: "Oublier",
  field: "La phrase retenue",
  save: "Enregistrer",
  cancel: "Annuler",
  forgotten: "Oublié",
  restore: "Remettre",
  busy: "Un instant…",
  failed: "Rien n’a changé. Vous pouvez recommencer.",
  still: "L’effacement a échoué. C’est toujours retenu.",
  empty: "Rien n’est retenu pour l’instant.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `inline-flex min-h-8 items-center justify-center rounded-(--sr-radius-control) px-2.5 font-medium disabled:opacity-50 pointer-coarse:min-h-11 ${FOCUS}`;
const QUIET = `${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)`;
const LINED = `${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`;

/** Ce qu'un agent retient, d'où il le tient, et de quoi le corriger ou le lui faire oublier. */
export function MemoryList({ label, items, onForget, onRestore, onEdit, onConfirm, paused = false, onPausedChange, labels, className = "", ref, ...rest }: MemoryListProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const alive = useRef(true);
  /** Le choix en route vers le serveur. L'interrupteur bouge déjà ; la phrase, elle, attend que ce soit vrai. */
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
  /** Les souvenirs effacés gardent leur ligne : on lit ce qui vient de partir, et on peut le remettre. */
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

  /** Le bouton pressé a pu disparaître : le focus reste sur cette ligne, sauf si la personne est partie ailleurs. */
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
    // Vidée ou inchangée : rien à enregistrer. Effacer passe par « Oublier », qui le dit.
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
