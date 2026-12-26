"use client";

import { useRef, useState, type ComponentProps, type KeyboardEvent } from "react";

export type InboxKind = "question" | "approval" | "failed" | "done";

export interface InboxItem {
  id: string;
  /** The agent writing. */
  agent: string;
  kind: InboxKind;
  title: string;
  /** What you need to know to answer without opening anything else. */
  detail?: string;
  /** Age, “4 min”. */
  age: string;
  /** One-gesture answers. The first is the one the agent recommends. */
  answers?: readonly string[];
}

export interface AgentInboxProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** What is waiting for an answer. Blocked agents come first. */
  items: readonly InboxItem[];
  /** Called with the request and the answer chosen or written. */
  onAnswer: (id: string, answer: string) => void;
  /** Files a message that has been read. */
  onArchive?: (id: string) => void;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Messages from agents",
  question: "question",
  approval: "needs approval",
  failed: "failed",
  done: "done",
  blocked: (count: number) => (count > 1 ? `${count} agents are waiting for you` : `${count} agent is waiting for you`),
  nobody: "No one is waiting",
  count: (count: number) => (count > 1 ? `${count} messages` : `${count} message`),
  archive: "Archive",
};
const waits = (item: InboxItem) => item.kind === "question" || item.kind === "approval";

/** Messages from several agents, the blocked ones first. You answer without opening the conversation. */
export function AgentInbox({ items, onAnswer, onArchive, labels, className = "", ...rest }: AgentInboxProps) {
  const words = { ...LABELS, ...labels };
  const list = useRef<HTMLUListElement>(null);
  /** Nothing chosen: the first waiting message opens, even if it arrives after the display. */
  const [chosen, setOpen] = useState<string | null>();
  const open = chosen === undefined ? items.find(waits)?.id : chosen;
  // A blocked agent costs time, an agent that is finished costs none.
  const sorted = [...items].sort((a, b) => Number(waits(b)) - Number(waits(a)));
  const blocked = items.filter(waits).length;
  const heads = () => [...(list.current?.querySelectorAll<HTMLElement>("[data-head]") ?? [])];
  const leave = (id: string, act: () => void) => {
    const at = sorted.findIndex((i) => i.id === id);
    const next = sorted[at + 1] ?? sorted[at - 1];
    act();
    setOpen(next && waits(next) ? next.id : null);
    // Handling a queue means going from one to the next: focus moves to the following message.
    requestAnimationFrame(() => (heads().find((h) => h.dataset.head === next?.id) ?? list.current)?.focus());
  };
  const keys = (e: KeyboardEvent, item: InboxItem) => {
    const all = heads();
    const at = all.indexOf(e.currentTarget as HTMLElement);
    if (e.key === "ArrowDown") all[at + 1]?.focus();
    else if (e.key === "ArrowUp") all[at - 1]?.focus();
    else if (e.key === "Delete" && onArchive && !waits(item)) leave(item.id, () => onArchive(item.id));
    else return;
    e.preventDefault();
  };
  return (
    <section {...rest} aria-label={words.title} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <p className="flex items-baseline justify-between gap-4 pb-3">
        <bdi className="text-(length:--sr-text-base)/[1.55] font-medium">{blocked ? words.blocked(blocked) : words.nobody}</bdi>
        <bdi className="text-(--sr-ink-2) tabular-nums">{words.count(items.length)}</bdi>
      </p>
      <ul ref={list} tabIndex={-1} className="border-b border-(--sr-rule) outline-none">
        {sorted.map((item) => {
          const shown = open === item.id;
          return (
            <li key={item.id} className={`border-t border-(--sr-rule) ${waits(item) ? "" : "text-(--sr-ink-2)"}`}>
              <button
                type="button"
                data-head={item.id}
                aria-expanded={shown}
                onClick={() => setOpen(shown ? null : item.id)}
                onKeyDown={(e) => keys(e, item)}
                className="group/head flex min-h-14 w-full items-center gap-3 rounded-(--sr-radius-control) py-2.5 text-start outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2"
              >
                <Sign kind={item.kind} />
                <span className="min-w-0 flex-1">
                  <span className={`block font-medium decoration-(--sr-edge) underline-offset-4 group-hover/head:underline ${shown ? "" : "truncate"}`}>{item.title}</span>
                  <span className="block truncate text-(--sr-ink-2)">{item.agent}<span className="sr-only">, {words[item.kind]}</span></span>
                </span>
                <bdi className="shrink-0 self-start pt-0.5 text-(--sr-ink-3) tabular-nums">{item.age}</bdi>
              </button>
              <div inert={!shown} className="grid transition-[grid-template-rows,opacity] duration-(--sr-dur-base) ease-(--sr-ease-enter)" style={{ gridTemplateRows: shown ? "1fr" : "0fr", opacity: shown ? 1 : 0 }}>
                <div className="min-h-0 overflow-hidden ps-8">
                  {item.detail && <p className="max-w-prose text-(--sr-ink-2)">{item.detail}</p>}
                  <div className="flex flex-wrap gap-2 pt-3 pb-5">
                    {item.answers?.map((answer, i) => (
                      <button key={answer} type="button" onClick={() => leave(item.id, () => onAnswer(item.id, answer))} className={`min-h-9 rounded-(--sr-radius-control) px-3.5 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${i === 0 ? "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-rule-strong) text-(--sr-ink) hover:border-(--sr-edge) hover:bg-(--sr-lift)"}`}>{answer}</button>
                    ))}
                    {!waits(item) && onArchive && <button type="button" onClick={() => leave(item.id, () => onArchive(item.id))} className="min-h-9 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-3.5 font-medium text-(--sr-ink) outline-(--sr-mark) hover:border-(--sr-edge) hover:bg-(--sr-lift) focus-visible:outline-2">{words.archive}</button>}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The shape says what kind of message it is, color only backs it up. */
function Sign({ kind }: { kind: InboxKind }) {
  const tone = { question: "text-(--sr-ink)", approval: "text-(--sr-warn)", failed: "text-(--sr-bad)", done: "text-(--sr-good)" }[kind];
  const path = { question: "M5.8 6.2a2.2 2.2 0 1 1 3.3 1.9c-.8.5-1.1.9-1.1 1.7M8 12.2v.01", approval: "M8 4.2v4.6M8 11.8v.01", failed: "M5 5l6 6M11 5l-6 6", done: "M4.4 8.4l2.5 2.5 4.8-5.4" }[kind];
  return (
    <svg viewBox="0 0 16 16" className={`size-5 shrink-0 self-start ${tone}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
