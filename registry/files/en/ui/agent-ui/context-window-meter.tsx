"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface ContextPart {
  id: string;
  /** What takes up the room: instructions, tools, files, conversation. */
  label: string;
  /** Weight, in tokens. */
  tokens: number;
  /** Can be removed without breaking the conversation. */
  removable?: boolean;
}

export interface ContextWindowMeterProps extends Omit<ComponentProps<"section">, "aria-label" | "children" | "tabIndex"> {
  /** From the most stable to the most recent: the order in which the model reads. */
  parts: readonly ContextPart[];
  /** Size of the window, in tokens. */
  budget: number;
  /**
   * Share of the window beyond which the agent summarizes on its own.
   * @default 0.8
   */
  compactAt?: number;
  /** Called when the person frees part of the memory. Without it, nothing can be removed. */
  onRemove?: (id: string) => void;
  /** Summarizes the conversation now. */
  onCompact?: () => void;
  /** @default "en-US" */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Agent memory",
  used: (budget: string) => `of ${budget} tokens`,
  left: (tokens: string) => `${tokens} left before the summary`,
  soon: "Summary with the next message",
  full: (percent: string) => `${percent} of the memory in use`,
  remove: "Remove",
  compact: "Summarize now",
};
/** Four grays, from the most stable to the liveliest: the conversation, which grows, is the lightest. */
const STEPS = ["opacity-25", "opacity-45", "opacity-65", "opacity-100"];

/** What fills an agent's memory, and the margin before it summarizes. */
export function ContextWindowMeter({ parts, budget, compactAt = 0.8, onRemove, onCompact, locale = "en-US", labels, className = "", ref, ...rest }: ContextWindowMeterProps) {
  const words = { ...LABELS, ...labels };
  const tokenCount = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [lit, setLit] = useState<string | null>(null);
  const used = parts.reduce((sum, p) => sum + p.tokens, 0);
  const limit = budget * compactAt;
  const left = limit - used;
  const past = left <= 0;
  const share = (n: number) => `${Math.min(100, (n / budget) * 100)}%`;
  const remove = (id: string, at: number) => {
    onRemove?.(id);
    // The row goes away: focus moves to the next removable one, otherwise to the panel.
    requestAnimationFrame(() => {
      const all = [...(root.current?.querySelectorAll<HTMLElement>("[data-remove]") ?? [])];
      (all.find((el) => Number(el.dataset.remove) >= at) ?? all.at(-1) ?? root.current)?.focus({ preventScroll: true });
    });
  };
  return (
    <section {...rest} ref={root} tabIndex={-1} aria-label={words.title} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-none ${className}`}>
      <p className="flex items-baseline justify-between gap-6">
        <bdi className="font-medium">{tokenCount.format(used)} <span className="font-normal text-(--sr-ink-2)">{words.used(tokenCount.format(budget))}</span></bdi>
        <bdi className={past ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}>{past ? words.soon : words.left(tokenCount.format(left))}</bdi>
      </p>
      <div className="relative mt-3">
        <div role="img" aria-label={words.full(new Intl.NumberFormat(locale, { style: "percent" }).format(used / budget))} className={`flex h-3 gap-0.5 overflow-hidden rounded-full bg-(--sr-lift) ${INKED}`}>
          {parts.map((p, i) => (
            <span
              key={p.id}
              onPointerEnter={() => setLit(p.id)}
              onPointerLeave={() => setLit(null)}
              className={`h-full bg-(--sr-ink) transition-[width,opacity] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${lit && lit !== p.id ? "opacity-15" : STEPS[Math.max(0, STEPS.length - parts.length + i)] ?? "opacity-25"}`}
              style={{ width: share(p.tokens) }}
            />
          ))}
        </div>
        {/* The threshold is drawn on the bar: you see the margin instead of calculating it. */}
        <span aria-hidden="true" className="absolute -inset-y-1.5 w-px bg-(--sr-warn)" style={{ insetInlineStart: share(limit) }} />
      </div>
      <ul className="mt-5">
        {parts.map((p, i) => (
          <li
            key={p.id}
            onPointerEnter={() => setLit(p.id)}
            onPointerLeave={() => setLit(null)}
            className={`flex min-h-10 items-center gap-3 border-t border-(--sr-rule) transition-opacity duration-(--sr-dur-quick) ${lit && lit !== p.id ? "opacity-50" : ""}`}
          >
            <span aria-hidden="true" className={`size-2.5 rounded-[3px] bg-(--sr-ink) ${INKED} ${STEPS[Math.max(0, STEPS.length - parts.length + i)] ?? "opacity-25"}`} />
            <span className="min-w-0 flex-1 truncate">{p.label}</span>
            {p.removable && onRemove && (
              <button type="button" data-remove={i} aria-label={`${words.remove}: ${p.label}`} onClick={() => remove(p.id, i)} className="min-h-8 rounded-(--sr-radius-control) px-2 text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2">{words.remove}</button>
            )}
            <span className="w-14 text-end text-(--sr-ink-2) tabular-nums"><bdi>{tokenCount.format(p.tokens)}</bdi></span>
          </li>
        ))}
      </ul>
      {onCompact && (
        <button type="button" onClick={onCompact} className={`mt-4 min-h-10 rounded-(--sr-radius-control) px-4 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${past ? "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)"}`}>
          {words.compact}
        </button>
      )}
    </section>
  );
}
