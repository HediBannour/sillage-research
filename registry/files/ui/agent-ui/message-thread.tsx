"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useCopy } from "@/hooks/sillage/use-copy";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { composing } from "@/lib/sillage/keys";

export type MessageState = "sending" | "streaming" | "done" | "stopped" | "failed";

export interface ThreadMessage {
  id: string;
  from: "user" | "agent";
  /** Le texte, tel qu'il se copie et se corrige. */
  text: string;
  /** Nom écrit au-dessus, quand plusieurs personnes ou plusieurs agents parlent. */
  name?: string;
  /** Heure affichée, « 14:02 ». */
  time?: string;
  /** Jour affiché quand il change, « Hier ». */
  day?: string;
  /** @default "done" */
  state?: MessageState;
}

export interface MessageThreadProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Du plus ancien au plus récent. Une autre conversation à la même place se donne une autre `key`. */
  messages: readonly ThreadMessage[];
  /** Nom de la conversation. */
  label: string;
  /** Dessine un message : du Markdown, un appel d'outil. Sans ce réglage, son texte. */
  children?: (message: ThreadMessage) => ReactNode;
  /** Corrige une question déjà posée. La suite est à réécrire. Une promesse refusée garde le texte corrigé. */
  onEdit?: (id: string, text: string) => unknown;
  /** Refait une réponse, ou renvoie un message resté en panne. */
  onRetry?: (id: string) => void;
  /** Appelé en haut de la conversation, tant qu'il reste des messages plus anciens. */
  onOlder?: () => void;
  /** Ce que montre une conversation vide. */
  empty?: ReactNode;
  /** Sous la conversation : un champ de saisie. */
  footer?: ReactNode;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  you: "Vous",
  agent: "L’agent",
  thinking: "Réfléchit…",
  sending: "Envoi…",
  stopped: "Réponse arrêtée",
  failed: "La réponse s’est interrompue.",
  unsent: "Ce message n’est pas parti.",
  copy: "Copier",
  copied: "Copié",
  refused: "Copie refusée",
  retry: "Refaire la réponse",
  resend: "Renvoyer",
  edit: "Corriger",
  editing: "Corriger le message",
  rewrite: "La suite sera réécrite.",
  send: "Envoyer",
  cancel: "Annuler",
  notSaved: "La correction n’est pas partie. Votre texte est toujours là.",
  end: "Aller à la fin",
  follow: "Suivre la réponse",
  answered: (text: string) => `Réponse\u00a0: ${text}`,
};

/** Une question et ses réponses. Ce qui précède la première question forme un tour sans question. */
export function turnsOf(messages: readonly ThreadMessage[]): ThreadMessage[][] {
  const turns: ThreadMessage[][] = [];
  for (const message of messages) {
    const last = turns.at(-1);
    if (last && message.from === "agent") last.push(message);
    else turns.push([message]);
  }
  return turns;
}

const ICON = { copy: "M5.5 5.5V3.2c0-.7.5-1.2 1.2-1.2h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2h-2.3M3.2 5.5h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2H3.2c-.7 0-1.2-.5-1.2-1.2V6.7c0-.7.5-1.2 1.2-1.2Z", done: "M3 8.5l3.5 3.5L13 4.5", retry: "M13.5 8a5.5 5.5 0 1 1-1.7-4M13.5 2v3h-3", edit: "M10.5 3 13 5.5 5.5 13H3v-2.5Z" };
const QUIET = "grid size-8 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:size-11";
/** Marge gardée au-dessus de la question que l'on vient de poser. */
const MARGIN = 16;

/** Une conversation. La question monte en haut, la réponse s'écrit dessous, et ce que l'on est en train de lire ne bouge jamais. */
export function MessageThread({ messages, label, children, onEdit, onRetry, onOlder, empty, footer, labels, className = "", ...rest }: MessageThreadProps) {
  const words = { ...LABELS, ...labels };
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(box);
  const [away, setAway] = useState(false);
  const [follow, setFollow] = useState(false);
  const following = useRef(false);
  /** Le message qui sert de repère : sa place à l'écran est rendue si ce qui est au-dessus change. */
  const mark = useRef<{ el: HTMLElement; top: number } | null>(null);
  /** Vrai pendant que la question monte : corriger le défilement en route l'arrêterait. */
  const gliding = useRef(false);
  const turns = turnsOf(messages);
  const lastTurn = turns.at(-1);
  const question = lastTurn?.[0]?.from === "user" ? lastTurn[0].id : undefined;
  const newest = messages.at(-1);
  const writing = newest?.state === "streaming";
  // La place vide sous une réponse ne sert qu'aux questions posées ici : une conversation que l'on rouvre se lit par la fin.
  const any = messages.length > 0;
  const [past, setPast] = useState({ any, question });
  if (any && !past.any) setPast({ any, question: turns.length > 1 || (newest?.from === "agent" && !writing) ? question : undefined });
  const asked = question !== undefined && question !== past.question;
  const days = new Map(messages.map((m, i) => [m.id, m.day && m.day !== messages[i - 1]?.day ? m.day : null]));

  const toEnd = (smooth: boolean) => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: smooth && !reduced ? "smooth" : "instant" });

  const opened = useRef(false);
  const previous = useRef(question);
  useLayoutEffect(() => {
    if (opened.current || !any || !box.current) return;
    opened.current = true;
    box.current.scrollTop = box.current.scrollHeight;
  }, [any]);
  useLayoutEffect(() => {
    const el = box.current;
    if (previous.current === question) return;
    previous.current = question;
    if (!el || !asked) return;
    following.current = false;
    setFollow(false);
    el.style.setProperty("--room", `${el.clientHeight - MARGIN * 2}px`);
    const turn = inner.current?.querySelector<HTMLElement>("[data-turn]:last-child");
    gliding.current = !reduced;
    const landed = setTimeout(() => (gliding.current = false), 700);
    if (turn) el.scrollTo({ top: el.scrollTop + turn.getBoundingClientRect().top - el.getBoundingClientRect().top - MARGIN, behavior: reduced ? "instant" : "smooth" });
    return () => {
      clearTimeout(landed);
      gliding.current = false;
    };
  }, [question, asked, reduced]);

  useEffect(() => {
    const el = box.current;
    const list = inner.current;
    if (!el || !list) return;
    let was = el.scrollTop;
    const look = () => {
      const { top, bottom } = el.getBoundingClientRect();
      const seen = [...list.querySelectorAll<HTMLElement>("[data-message]")].find((m) => m.getBoundingClientRect().bottom > top + 1);
      mark.current = seen ? { el: seen, top: seen.getBoundingClientRect().top - top } : null;
      // La fin du texte, et non celle de la place laissée vide sous lui.
      const last = list.querySelector("[data-turn]:last-child > [data-message]:last-child") ?? list;
      setAway(last.getBoundingClientRect().bottom > bottom + 24);
    };
    const scrolled = () => {
      // Un pas vers le haut suffit à lâcher la fin.
      if (following.current && el.scrollTop < was - 2) {
        following.current = false;
        setFollow(false);
      }
      was = el.scrollTop;
      look();
    };
    const grown = () => {
      el.style.setProperty("--room", `${el.clientHeight - MARGIN * 2}px`);
      const kept = mark.current;
      if (following.current) el.scrollTop = el.scrollHeight;
      else if (kept?.el.isConnected && !gliding.current) {
        const shift = kept.el.getBoundingClientRect().top - el.getBoundingClientRect().top - kept.top;
        if (Math.abs(shift) > 0.5) el.scrollTop += shift;
      }
      was = el.scrollTop;
      look();
    };
    const observer = new ResizeObserver(grown);
    observer.observe(el);
    observer.observe(list);
    el.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", scrolled);
    };
  }, []);

  // Une seule demande à la fois : la suivante attend qu'un message plus ancien soit arrivé.
  const oldest = messages[0]?.id;
  const older = useRef(onOlder);
  useEffect(() => {
    older.current = onOlder;
  });
  useEffect(() => {
    const el = box.current;
    if (!el || oldest === undefined) return;
    let called = false;
    const near = () => {
      if (called || el.scrollTop > 160 || el.scrollHeight <= el.clientHeight) return;
      called = true;
      older.current?.();
    };
    el.addEventListener("scroll", near, { passive: true });
    return () => el.removeEventListener("scroll", near);
  }, [oldest]);

  const jump = (event: KeyboardEvent) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!event.altKey || !step || event.target instanceof HTMLTextAreaElement) return;
    event.preventDefault();
    const all = [...(inner.current?.querySelectorAll<HTMLElement>("[data-message]") ?? [])];
    const from = all.findIndex((m) => m.contains(document.activeElement));
    const next = all[from < 0 ? (step < 0 ? all.length - 1 : 0) : Math.max(0, Math.min(all.length - 1, from + step))];
    next?.focus({ preventScroll: true });
    next?.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
  };

  // La réponse est lue une fois finie : mot à mot, elle couperait sans cesse la parole au lecteur d'écran.
  const [heard, setHeard] = useState({ id: newest?.id, state: newest?.state, said: "" });
  if (heard.id !== newest?.id || heard.state !== newest?.state) {
    const ended = heard.id === newest?.id && heard.state === "streaming" && newest?.state !== "streaming";
    setHeard({ id: newest?.id, state: newest?.state, said: ended && newest ? (newest.state === "failed" ? words.failed : newest.state === "stopped" ? words.stopped : words.answered(newest.text.slice(0, 400))) : "" });
  }

  return (
    <section {...rest} aria-label={label} className={`[:where(&)]:relative [:where(&)]:min-h-0 flex flex-col text-(--sr-ink) ${className}`}>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={box}
          role="log"
          aria-live="off"
          aria-label={label}
          aria-busy={writing || undefined}
          tabIndex={0}
          onKeyDown={jump}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-(--sr-mark) -outline-offset-2 [overflow-anchor:none] focus-visible:outline-2"
        >
          <div ref={inner} className="px-4 py-4">
            {turns.map((turn, t) => (
              <div key={turn[0]?.id} data-turn className={`space-y-5 not-first:mt-8 ${asked && t === turns.length - 1 ? "min-h-(--room)" : ""}`}>
                {turn.map((message) => (
                  <Message key={message.id} message={message} day={days.get(message.id) ?? null} recent={t === turns.length - 1} words={words} onEdit={onEdit} onRetry={onRetry}>
                    {children?.(message) ?? <p dir="auto" className="leading-relaxed wrap-break-word whitespace-pre-wrap">{message.text}</p>}
                  </Message>
                ))}
              </div>
            ))}
          </div>
          {messages.length === 0 && empty && <div className="grid min-h-full place-items-center p-6">{empty}</div>}
        </div>
        {away && !follow && (
          <button
            type="button"
            onClick={() => {
              if (writing) {
                following.current = true;
                setFollow(true);
              }
              toEnd(!writing);
              box.current?.focus({ preventScroll: true });
            }}
            className="absolute bottom-3 left-1/2 flex min-h-9 -translate-x-1/2 items-center gap-2 rounded-full border border-(--sr-rule-strong) bg-(--sr-surface) px-4 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap shadow-(--sr-float) outline-(--sr-mark) outline-offset-2 transition-[opacity,translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-11 starting:translate-y-(--sr-shift-2) starting:opacity-0"
          >
            <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 3v10M3.8 8.8 8 13l4.2-4.2" />
            </svg>
            {writing ? words.follow : words.end}
          </button>
        )}
      </div>
      {footer}
      <span role="status" className="sr-only">{heard.said}</span>
    </section>
  );
}

interface MessageProps extends Pick<MessageThreadProps, "onEdit" | "onRetry"> {
  message: ThreadMessage;
  day: string | null;
  /** Du dernier tour : ses boutons restent visibles. */
  recent: boolean;
  words: typeof LABELS;
  children: ReactNode;
}

function Message({ message, day, recent, words, onEdit, onRetry, children }: MessageProps) {
  const { id, from, name, text, time, state = "done" } = message;
  const mine = from === "user";
  const { state: copied, copy } = useCopy();
  const [editing, setEditing] = useState(false);
  const pen = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLElement>(null);
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => (pen.current ?? root.current)?.focus({ preventScroll: true }));
  };
  const waiting = state === "streaming" && text === "";
  const settled = state !== "streaming" && state !== "sending";
  const again = onRetry && settled && (state === "failed" || (!mine && recent));
  const note = state === "sending" ? words.sending : state === "stopped" ? words.stopped : state === "failed" ? (mine ? words.unsent : words.failed) : "";
  return (
    <>
      {day && <p className="py-2 text-center text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)"><bdi>{day}</bdi></p>}
      <article
        ref={root}
        data-message={from}
        tabIndex={-1}
        aria-label={[name ?? (mine ? words.you : words.agent), time].filter(Boolean).join(", ")}
        className={`group/message rounded-(--sr-radius-control) outline-(--sr-mark) outline-offset-4 focus-visible:outline-2 ${mine ? "ms-auto w-fit max-w-[88%]" : "min-w-0"} ${editing ? "w-full" : ""}`}
      >
        {name && <p className={`mb-1 text-(length:--sr-text-sm)/[1.45] font-medium ${mine ? "text-end" : ""}`}><bdi>{name}</bdi></p>}
        {editing && onEdit ? (
          <Correction text={text} words={words} onCancel={close} onSend={(next) => onEdit(id, next)} onSent={close} />
        ) : (
          <div className={`${mine ? "rounded-(--sr-radius-panel) bg-(--sr-card) px-4 py-2.5" : ""} ${state === "sending" ? "opacity-60" : ""}`}>
            {waiting ? <p className="text-(--sr-ink-2) motion-safe:animate-pulse">{words.thinking}</p> : children}
          </div>
        )}
        {!editing && (
          <div className={`flex min-h-8 items-center gap-0.5 pt-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) ${mine ? "justify-end" : "-ms-2"}`}>
            {note && <span role={state === "failed" ? "alert" : undefined} className={`px-2 ${state === "failed" ? "text-(--sr-bad)" : ""}`}>{note}</span>}
            {/* Toujours là pour le dernier échange et au doigt ; ailleurs, au survol ou au focus. Leur place est gardée. */}
            <span className={`flex items-center gap-0.5 transition-opacity duration-(--sr-dur-quick) ${settled ? "" : "invisible"} ${recent || state === "failed" ? "" : "opacity-0 group-focus-within/message:opacity-100 group-hover/message:opacity-100 pointer-coarse:opacity-100"}`}>
              {text !== "" && (
                <button type="button" aria-label={copied === "copied" ? words.copied : copied === "failed" ? words.refused : words.copy} title={words.copy} onClick={() => void copy(text)} className={`${QUIET} ${copied === "failed" ? "text-(--sr-bad)!" : ""}`}>
                  <Icon path={copied === "copied" ? ICON.done : ICON.copy} />
                </button>
              )}
              {again && (
                <button type="button" aria-label={mine ? words.resend : words.retry} title={mine ? words.resend : words.retry} onClick={() => onRetry(id)} className={QUIET}>
                  <Icon path={ICON.retry} />
                </button>
              )}
              {mine && onEdit && (
                <button ref={pen} type="button" aria-label={words.edit} title={words.edit} onClick={() => setEditing(true)} className={QUIET}>
                  <Icon path={ICON.edit} />
                </button>
              )}
            </span>
            {time && settled && <time className={`px-1.5 ${mine ? "order-first" : ""} opacity-0 transition-opacity duration-(--sr-dur-quick) group-hover/message:opacity-100 group-focus-within/message:opacity-100 pointer-coarse:opacity-100`}><bdi>{time}</bdi></time>}
          </div>
        )}
        <span role="status" className="sr-only">{copied === "copied" ? words.copied : copied === "failed" ? words.refused : ""}</span>
      </article>
    </>
  );
}

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

function Correction({ text, words, onCancel, onSend, onSent }: { text: string; words: typeof LABELS; onCancel: () => void; onSend: (text: string) => unknown; onSent: () => void }) {
  const [value, setValue] = useState(text);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = field.current;
    el?.focus({ preventScroll: true });
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const ready = value.trim() !== "" && value !== text && state !== "sending";
  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!ready) return;
    setState("sending");
    try {
      await onSend(value.trim());
      onSent();
    } catch {
      setState("failed");
    }
  };
  return (
    <form onSubmit={(e) => void send(e)} className="rounded-(--sr-radius-panel) border border-(--sr-edge) bg-(--sr-card) p-2 focus-within:border-(--sr-ink-2)">
      <textarea
        ref={field}
        value={value}
        aria-label={words.editing}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (composing(e)) return;
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onCancel();
          } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void send();
          }
        }}
        className="block field-sizing-content max-h-72 min-h-16 w-full resize-none bg-transparent px-2 py-1.5 outline-none pointer-coarse:text-(length:--sr-text-base)/[1.55]"
      />
      <div className="flex flex-wrap items-center gap-2 pt-1 text-(length:--sr-text-sm)/[1.45]">
        <p role={state === "failed" ? "alert" : undefined} className={`me-auto px-2 text-(length:--sr-text-xs)/[1.4] ${state === "failed" ? "text-(--sr-bad)" : "text-(--sr-ink-2)"}`}>{state === "failed" ? words.notSaved : words.rewrite}</p>
        <button type="button" onClick={onCancel} className="min-h-9 rounded-(--sr-radius-control) px-3 font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11">{words.cancel}</button>
        <button type="submit" disabled={!ready} className="min-h-9 rounded-(--sr-radius-control) bg-(--sr-mark) px-3 font-medium text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-mark-hover) focus-visible:outline-2 disabled:bg-(--sr-lift) disabled:text-(--sr-ink-3) pointer-coarse:min-h-11">{words.send}</button>
      </div>
    </form>
  );
}
