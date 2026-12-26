"use client";

import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";
import { useFloat } from "@/hooks/sillage/use-float";
import { composing } from "@/lib/sillage/keys";

export interface ContextItem {
  id: string;
  /** Nom affiché : un fichier, une page, une conversation. */
  label: string;
  /** Précision qui distingue deux noms proches : un chemin, une date. */
  hint?: string;
  /** Poids dans la fenêtre du modèle, en jetons. */
  tokens: number;
}

export interface ComposerMode {
  id: string;
  label: string;
  /** Ce que l'agent a le droit de faire, en une phrase. */
  hint: string;
}

export interface ComposerMessage {
  text: string;
  mode: string;
  context: ContextItem[];
}

export interface AgentComposerProps extends Omit<ComponentProps<"form">, "children" | "onSubmit"> {
  /** Rendez une promesse : si l'envoi échoue, le texte et les pièces jointes reviennent dans le champ. */
  onSend: (message: ComposerMessage) => unknown;
  /**
   * L'agent travaille : le bouton devient Arrêter, et un envoi se met en file.
   * @default false
   */
  running?: boolean;
  /** Appelé quand la personne arrête l'agent. Sans lui, pas de bouton d'arrêt. */
  onStop?: () => void;
  /** Messages en attente, du premier au dernier. */
  queue?: readonly string[];
  /** Appelé quand un message en file est retiré, avec sa place dans la file. */
  onUnqueue?: (index: number) => void;
  /** Ce que l'on peut joindre en tapant @. */
  sources?: readonly ContextItem[];
  /** Pièces jointes au départ. */
  defaultContext?: readonly ContextItem[];
  /** Du plus prudent au plus libre. Le choix reste visible : c'est une permission. */
  modes?: readonly ComposerMode[];
  /** Permission choisie au départ, par son identifiant. Sans elle, la première. */
  defaultMode?: string;
  /**
   * Taille de la fenêtre du modèle, en jetons.
   * @default 200000
   */
  budget?: number;
  /** Jetons déjà pris par la conversation. */
  used?: number;
  placeholder?: string;
  /** Texte de départ. */
  defaultText?: string;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Message à l’agent",
  send: "Envoyer",
  queue: "Mettre en file",
  stop: "Arrêter l’agent",
  attach: "Joindre",
  remove: "Retirer",
  waiting: "En file",
  sources: "À joindre",
  none: "Rien ne porte ce nom.",
  found: (count: number) => (count > 1 ? `${count} pièces proposées` : `${count} pièce proposée`),
  mode: "Ce que l’agent peut faire",
  room: (used: string, budget: string) => `${used} jetons sur ${budget}`,
  over: "Le contexte dépasse la mémoire du modèle. Retirez une pièce jointe.",
  failed: "Le message n’est pas parti. Il est revenu dans le champ.",
};
const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";

/** Estimation courante : un jeton pour un peu moins de quatre signes. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 3.7);

/** Mention en cours de frappe, juste avant le curseur : « @fac » donne { at, query: "fac" }. */
export function mentionAt(text: string, caret: number): { at: number; query: string } | null {
  const before = text.slice(0, caret);
  const found = /(?:^|\s)@([^\s@]{0,40})$/.exec(before);
  return found ? { at: before.length - (found[1]?.length ?? 0) - 1, query: found[1] ?? "" } : null;
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** La saisie d'un agent : le message, ce qu'il emporte, ce que l'agent a le droit de faire, et la place qu'il reste. */
export function AgentComposer({
  onSend,
  running = false,
  onStop,
  queue = [],
  onUnqueue,
  sources = [],
  defaultContext = [],
  modes = [],
  defaultMode,
  budget = 200_000,
  used = 0,
  placeholder,
  defaultText = "",
  locale = "fr-FR",
  labels,
  className = "",
  ...rest
}: AgentComposerProps) {
  const text = { ...LABELS, ...labels };
  const whole = new Intl.NumberFormat(locale);
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(defaultText);
  const [context, setContext] = useState<readonly ContextItem[]>(defaultContext);
  const [wanted, setMode] = useState(defaultMode);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [mention, setMention] = useState<{ at: number; query: string } | null>(null);
  const [pick, setPick] = useState(0);

  const free = sources.filter((s) => !context.some((c) => c.id === s.id));
  const found = mention ? free.filter((s) => fold(`${s.label} ${s.hint ?? ""}`).includes(fold(mention.query))).slice(0, 6) : [];
  const chosen = Math.min(pick, Math.max(0, found.length - 1));
  const total = used + estimateTokens(value) + context.reduce((sum, c) => sum + c.tokens, 0);
  const share = total / budget;
  const over = share > 1;
  const ready = value.trim() !== "" && !over;
  // Les permissions peuvent arriver après le premier affichage : le mode envoyé est toujours celui qui se lit à l'écran.
  const current = modes.find((m) => m.id === wanted) ?? modes[0];
  const mode = current?.id ?? "";
  useFloat(box, panel, mention !== null, { side: "top", fit: true, gap: 8 });

  // Où remettre le curseur une fois le texte récrit. Sans attendre l'image suivante : une lettre tapée vite passerait devant.
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current !== null) field.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [value]);

  const track = () => {
    const el = field.current;
    const next = el && el.selectionStart === el.selectionEnd ? mentionAt(el.value, el.selectionStart) : null;
    if (next?.at !== mention?.at || next?.query !== mention?.query) {
      setMention(next);
      setPick(0);
    }
  };
  const attach = (item: ContextItem) => {
    setContext((all) => [...all, item]);
    // La mention tapée disparaît du texte : la pièce est désormais jointe, visible et comptée.
    if (mention) {
      const after = value.slice(mention.at + mention.query.length + 1);
      // Une seule espace en trop, celle de la mention : l'indentation d'un code collé reste intacte.
      setValue(value.slice(0, mention.at) + (/\s$/.test(value.slice(0, mention.at)) ? after.replace(/^ /, "") : after));
      caret.current = mention.at;
    }
    setMention(null);
    field.current?.focus();
  };
  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!ready) return;
    const [typed, joined] = [value, context];
    setValue("");
    setContext([]);
    setMention(null);
    setFailed(false);
    // Le bouton s'éteint avec le champ vide : le focus reste là où l'on écrit.
    field.current?.focus({ preventScroll: true });
    try {
      await onSend({ text: typed.trim(), mode, context: [...joined] });
    } catch {
      setFailed(true);
      setValue((now) => [typed, now].filter((part) => part.trim() !== "").join("\n"));
      setContext((now) => [...joined, ...now.filter((c) => !joined.some((j) => j.id === c.id))]);
    }
  };
  const detach = (id: string) => {
    setContext((all) => all.filter((c) => c.id !== id));
    field.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (composing(event)) return;
    if (mention && found.length > 0) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        return setPick((chosen + step + found.length) % found.length);
      }
      const item = found[chosen];
      if ((event.key === "Enter" || event.key === "Tab") && item) {
        event.preventDefault();
        return attach(item);
      }
    }
    if (event.key === "Escape" && mention) {
      event.preventDefault();
      event.stopPropagation();
      return setMention(null);
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };
  const openSources = () => {
    const el = field.current;
    if (!el) return;
    const at = el.selectionStart;
    const lead = at > 0 && !/\s/.test(value[at - 1] ?? "") ? " @" : "@";
    setValue(value.slice(0, at) + lead + value.slice(at));
    setMention({ at: at + lead.length - 1, query: "" });
    setPick(0);
    caret.current = at + lead.length;
    el.focus();
  };

  return (
    <form {...rest} onSubmit={(e) => void send(e)} className={`[:where(&)]:relative text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      {queue.length > 0 && (
        <ol aria-label={text.waiting} className="mx-3 rounded-t-(--sr-radius-panel) border border-b-0 border-(--sr-rule) bg-(--sr-surface) px-3 py-1">
          {queue.map((message, i) => (
            <li key={i} className="flex items-center gap-3 py-1 text-(--sr-ink-2) not-first:border-t not-first:border-(--sr-rule)">
              <span className="min-w-0 flex-1 truncate">{message}</span>
              {onUnqueue && (
                <button type="button" aria-label={`${text.remove}\u00a0: ${message}`} onClick={() => {
                    onUnqueue(i);
                    field.current?.focus({ preventScroll: true });
                  }}
                  className={`grid size-7 shrink-0 place-items-center rounded-(--sr-radius-control) hover:bg-(--sr-lift) hover:text-(--sr-ink) ${FOCUS}`}>
                  <Cross />
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      <div ref={box} className="relative rounded-(--sr-radius-panel) border border-(--sr-edge) bg-(--sr-card) transition-[border-color] duration-(--sr-dur-quick) focus-within:border-(--sr-ink-2)">
        {mention && (
          <div ref={panel} popover="manual" className="fixed inset-auto m-0 rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-surface) p-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float)">
            {found.length === 0 ? (
              <p className="px-3 py-2.5 text-(--sr-ink-2)">{text.none}</p>
            ) : (
              <ul id={`${id}-sources`} role="listbox" aria-label={text.sources}>
                {found.map((item, i) => (
                  <li
                    key={item.id}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={i === chosen}
                    onPointerEnter={() => setPick(i)}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      attach(item);
                    }}
                    className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-(--sr-radius-control) px-3 ${i === chosen ? "bg-(--sr-lift) forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : ""}`}
                  >
                    <span className="font-medium">{item.label}</span>
                    {item.hint && <span className="min-w-0 truncate text-(--sr-ink-2)">{item.hint}</span>}
                    <span className="ms-auto shrink-0 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums">{whole.format(item.tokens)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {context.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 px-3 pt-3">
            {context.map((item) => (
              <li key={item.id} className="flex max-w-full items-center rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-surface) ps-2.5 transition-[opacity,scale] duration-(--sr-dur-base) ease-(--sr-ease-settle) starting:scale-90 starting:opacity-0 motion-reduce:transition-none">
                <span className="truncate" title={item.hint}>{item.label}</span>
                <button type="button" aria-label={`${text.remove}\u00a0: ${item.label}`} onClick={() => detach(item.id)} className={`grid size-7 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) hover:text-(--sr-ink) ${FOCUS}`}>
                  <Cross />
                </button>
              </li>
            ))}
          </ul>
        )}

        <label htmlFor={id} className="sr-only">{text.field}</label>
        <textarea
          ref={field}
          id={id}
          rows={2}
          value={value}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-controls={mention && found.length > 0 ? `${id}-sources` : undefined}
          aria-activedescendant={mention && found.length > 0 ? `${id}-${chosen}` : undefined}
          aria-invalid={over}
          aria-describedby={over ? `${id}-over` : undefined}
          onChange={(e) => {
            setValue(e.target.value);
            setFailed(false);
            track();
          }}
          onSelect={track}
          onBlur={() => setMention(null)}
          onKeyDown={onKeyDown}
          className="block field-sizing-content max-h-64 min-h-18 w-full resize-none bg-transparent px-4 pt-3 pb-2 text-(length:--sr-text-base)/[1.55] text-(--sr-ink) outline-none placeholder:text-(--sr-ink-3)"
        />

        <div className="flex flex-wrap items-center gap-1 p-2">
          {sources.length > 0 && (
            <button type="button" onClick={openSources} className={`flex min-h-9 items-center gap-1.5 rounded-(--sr-radius-control) px-2.5 text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink) ${FOCUS}`}>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              {text.attach}
            </button>
          )}
          {modes.length > 0 && (
            <label className={`relative flex min-h-9 items-center rounded-(--sr-radius-control) text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink) has-focus-visible:outline-2 ${FOCUS}`}>
              <span className="sr-only">{text.mode}</span>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="field-sizing-content min-h-9 cursor-pointer appearance-none rounded-(--sr-radius-control) bg-transparent ps-2.5 pe-7 font-medium text-current outline-none pointer-coarse:text-(length:--sr-text-base)/[1.55]">
                {modes.map((m) => (
                  <option key={m.id} value={m.id} className="bg-(--sr-surface) text-(--sr-ink)">{m.label}</option>
                ))}
              </select>
              <svg viewBox="0 0 16 16" className="pointer-events-none absolute end-2 size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4.5 6.5 8 10l3.5-3.5" />
              </svg>
            </label>
          )}
          <div className="ms-auto flex items-center gap-2">
            <Gauge share={share} percent={new Intl.NumberFormat(locale, { style: "percent" }).format(share)} label={text.room(whole.format(total), whole.format(budget))} />
            {running && onStop && (
              <button type="button" onClick={onStop} aria-label={text.stop} title={text.stop} className={`grid size-9 place-items-center rounded-(--sr-radius-control) border border-(--sr-edge) hover:bg-(--sr-lift) ${FOCUS}`}>
                <span className="size-3 rounded-[2px] bg-(--sr-ink)" />
              </button>
            )}
            {(!running || value.trim() !== "") && (
              <button type="submit" disabled={!ready} aria-label={running ? text.queue : text.send} title={running ? text.queue : text.send} className={`grid size-9 place-items-center rounded-(--sr-radius-control) bg-(--sr-mark) text-(--sr-on-mark) transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-mark-hover) disabled:bg-(--sr-lift) disabled:text-(--sr-ink-3) ${FOCUS}`}>
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
      <p id={`${id}-over`} role="status" className={`mt-2 min-h-5 px-1 ${over || failed ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>
        {over ? text.over : failed ? text.failed : current?.hint}
      </p>
      <span role="status" className="sr-only">{mention ? (found.length ? text.found(found.length) : text.none) : ""}</span>
    </form>
  );
}

function Cross() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  );
}

/** La place prise dans la mémoire du modèle. Le détail en jetons est au survol, et dans le nom lu. */
function Gauge({ share, percent, label }: { share: number; percent: string; label: string }) {
  const full = Math.min(1, share);
  const tone = share > 1 ? "text-(--sr-bad)" : share > 0.8 ? "text-(--sr-warn)" : "text-(--sr-ink-2)";
  return (
    <span role="img" aria-label={label} title={label} className={`flex items-center gap-1.5 px-1 text-(length:--sr-text-xs)/[1.4] tabular-nums ${tone}`}>
      <svg viewBox="0 0 16 16" className="size-4 -rotate-90" fill="none" strokeWidth="2.2" aria-hidden="true">
        <circle cx="8" cy="8" r="6" stroke="var(--sr-rule-strong)" />
        <circle cx="8" cy="8" r="6" stroke="currentColor" pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-(--sr-dur-slow) ease-(--sr-ease-enter)" style={{ strokeDashoffset: 1 - full }} />
      </svg>
      <bdi>{percent}</bdi>
    </span>
  );
}
