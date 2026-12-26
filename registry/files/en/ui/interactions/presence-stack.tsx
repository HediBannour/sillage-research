"use client";

import { useSyncExternalStore, type ComponentProps } from "react";

export interface PresencePerson {
  id: string;
  name: string;
  /** Address of a portrait. Without it, the initials. */
  photo?: string;
  /** What the person is doing: “editing the title”. */
  doing?: string;
  /** An agent is told apart from a person by its shape. */
  agent?: boolean;
}

export type SyncState = "saved" | "saving" | "offline" | "failed";

export interface PresenceStackProps extends Omit<ComponentProps<"div">, "children"> {
  /** Present now, the most recent first. */
  people: readonly PresencePerson[];
  /**
   * State of the save: done, in progress, offline, or refused by the server.
   * @default "saved"
   */
  sync?: SyncState;
  /** Moment of the last successful save. */
  savedAt?: Date;
  /** Changes kept on the device, offline. */
  pending?: number;
  /** Tries to save again. The button only appears after a failure. */
  onRetry?: () => void;
  /**
   * Visible portraits. The others are counted.
   * @default 4
   */
  max?: number;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  present: (count: number) => `${count} here now`,
  others: (names: string) => `And ${names}`,
  saved: "Saved",
  savedNow: "Saved just now",
  savedMinutes: (minutes: number) => `Saved ${minutes} min ago`,
  savedAt: (time: string) => `Saved at ${time}`,
  savedOn: (day: string, time: string) => `Saved on ${day} at ${time}`,
  saving: "Saving",
  offline: "Offline",
  offlinePending: (count: number) => (count > 1 ? `Offline, ${count} changes kept here` : `Offline, ${count} change kept here`),
  failed: "Not saved",
  retry: "Try again",
};

/** One time shared by all the bars, read every twenty seconds. Empty on the server: the server's time is not the reader's. */
const TICK = 20_000;
const everyTick = (tell: () => void) => {
  const timer = setInterval(tell, TICK);
  return () => clearInterval(timer);
};
const readTick = () => Math.floor(Date.now() / TICK) * TICK;

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase();
/** “Just now”, then whole minutes: a figure that changes every second draws the eye for nothing. */
const since = (at: Date | undefined, now: number | null, words: typeof LABELS, locale: string) => {
  if (!at || now === null) return words.saved;
  const minutes = Math.floor((now - at.getTime()) / 60000);
  if (minutes < 1) return words.savedNow;
  if (minutes < 60) return words.savedMinutes(minutes);
  const time = at.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  return new Date(now).toDateString() === at.toDateString() ? words.savedAt(time) : words.savedOn(at.toLocaleDateString(locale, { day: "numeric", month: "long" }), time);
};

/** Who is there, what they are doing, and whether the work is saved. */
export function PresenceStack({ people, sync = "saved", savedAt, pending = 0, onRetry, max = 4, locale = "en-US", labels, className = "", ...rest }: PresenceStackProps) {
  const words = { ...LABELS, ...labels };
  const now = useSyncExternalStore(everyTick, readTick, () => null);
  const shown = people.slice(0, max);
  const others = people.slice(max);
  const text = sync === "saving" ? words.saving : sync === "failed" ? words.failed : sync === "offline" ? (pending > 0 ? words.offlinePending(pending) : words.offline) : since(savedAt, now, words, locale);
  return (
    <div {...rest} className={`flex items-center gap-4 ${className}`}>
      <ul aria-label={words.present(people.length)} className="group/stack flex items-center">
        {shown.map((p, i) => (
          <li
            key={p.id}
            tabIndex={0}
            aria-label={p.doing ? `${p.name}, ${p.doing}` : p.name}
            className={`group relative outline-none [transition:margin_var(--sr-dur-base)_var(--sr-ease-enter),scale_var(--sr-dur-base)_var(--sr-ease-settle),opacity_var(--sr-dur-base)] starting:scale-50 starting:opacity-0 ${i > 0 ? "-ms-2 group-focus-within/stack:ms-1 group-hover/stack:ms-1" : ""}`}
            style={{ zIndex: shown.length - i }}
          >
            <span className={`relative grid size-9 place-items-center overflow-hidden border-2 border-(--sr-paper) bg-(--sr-lift) text-(length:--sr-text-xs)/[1.4] font-medium text-(--sr-ink) group-focus-visible:outline-2 group-focus-visible:outline-(--sr-mark) ${p.agent ? "rounded-(--sr-radius-control)" : "rounded-full"}`}>
              {p.photo ? <img src={p.photo} alt="" className="size-full object-cover" /> : initials(p.name)}
            </span>
            {p.doing && sync !== "offline" && <span aria-hidden="true" className="absolute end-0 bottom-0 size-2.5 rounded-full border-2 border-(--sr-paper) bg-(--sr-good) forced-color-adjust-none" />}
            <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-card) px-2.5 py-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap opacity-0 shadow-(--sr-float) transition-opacity duration-(--sr-dur-quick) group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="font-medium text-(--sr-ink)">{p.name}</span>
              {p.doing && <span className="text-(--sr-ink-2)"> {p.doing}</span>}
            </span>
          </li>
        ))}
        {others.length > 0 && (
          <li aria-label={words.others(others.map((p) => p.name).join(", "))} className="-ms-2 grid h-9 min-w-9 place-items-center rounded-full border-2 border-(--sr-paper) bg-(--sr-card) px-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums">
            <bdi>{`+${others.length}`}</bdi>
          </li>
        )}
      </ul>
      <p role="status" className="flex items-center gap-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
        <SyncGlyph state={sync} />
        <span key={text} className="[transition:opacity_var(--sr-dur-base)] starting:opacity-0">{text}</span>
      </p>
      {sync === "failed" && onRetry && <button type="button" onClick={onRetry} className="-ms-2 min-h-8 rounded-(--sr-radius-control) px-2 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink) underline decoration-(--sr-edge) underline-offset-4 outline-(--sr-mark) hover:decoration-(--sr-ink) focus-visible:outline-2">{words.retry}</button>}
    </div>
  );
}

function SyncGlyph({ state }: { state: SyncState }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${state === "failed" ? "text-(--sr-bad)" : state === "offline" ? "text-(--sr-warn)" : state === "saving" ? "animate-spin [animation-duration:1.4s] [animation-play-state:var(--sr-loop)]" : "text-(--sr-good)"}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {state === "saved" && <path d="M3 8.5 6.5 12 13 4.5" />}
      {state === "saving" && <path d="M13.5 8A5.5 5.5 0 0 1 4 11.8M2.5 8A5.5 5.5 0 0 1 12 4.2M12 1.8v2.6H9.4M4 14.2v-2.6h2.6" />}
      {state === "failed" && <path d="M8 2.2 14.4 13.4H1.6ZM8 6.4v3.2M8 11.4v.1" />}
      {state === "offline" && <path d="M2 2l12 12M5.2 5.6A3.6 3.6 0 0 0 4.4 12.6h7M7.3 4.1a4 4 0 0 1 4.6 3.3 2.7 2.7 0 0 1 2 3.6" />}
    </svg>
  );
}
