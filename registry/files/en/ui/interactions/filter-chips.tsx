"use client";

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface FilterChip {
  id: string;
  label: string;
  /** Results this filter would leave. */
  count?: number;
  icon?: ReactNode;
}

export interface FilterChipsProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onChange" | "role"> {
  /** The filters, with the number of results each one would leave. */
  options: readonly FilterChip[];
  /** Identifiers of the active filters. */
  value: readonly string[];
  /** Called with the active filters after the gesture. */
  onChange: (value: string[]) => void;
  /** What is being filtered, for screen readers. */
  label: string;
  /**
   * Pull toward the pointer, in pixels. 0 to turn it off.
   * @default 4
   */
  pull?: number;
  /**
   * Puts the active filters first.
   * @default true
   */
  gather?: boolean;
  /** Name of the field in a form. Each active filter leaves under this name. */
  name?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { clear: "Clear all" };

/** Filters that gather at the front when activated, and lean toward the pointer. */
export function FilterChips({ options, value, onChange, label, pull = 4, gather = true, name, labels, className = "", ref, ...rest }: FilterChipsProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const places = useRef(new Map<string, { x: number; y: number }>());
  const reduced = useReducedMotion(root);
  const on = (id: string) => value.includes(id);
  const sorted = gather ? [...options.filter((o) => on(o.id)), ...options.filter((o) => !on(o.id))] : options;

  // A chip that changes rank slides to its new place, instead of appearing there.
  useLayoutEffect(() => {
    const base = root.current?.getBoundingClientRect();
    if (!base) return;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? []) {
      const key = el.dataset.chip ?? "";
      const now = { x: el.offsetLeft, y: el.offsetTop };
      const old = places.current.get(key);
      if (old && !reduced && (old.x !== now.x || old.y !== now.y))
        el.animate({ transform: [`translate(${old.x - now.x}px, ${old.y - now.y}px)`, "none"] }, { duration: 320, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
      places.current.set(key, now);
    }
  }, [value, options, gather, reduced]);

  const lean = (e: PointerEvent<HTMLElement>) => {
    if (reduced || pull === 0 || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.translate = `${(((e.clientX - box.left) / box.width - 0.5) * 2 * pull).toFixed(1)}px ${(((e.clientY - box.top) / box.height - 0.5) * 2 * pull).toFixed(1)}px`;
  };
  const straighten = (e: PointerEvent<HTMLElement>) => (e.currentTarget.style.translate = "");
  const clear = () => {
    // The button disappears with the last filter: focus moves to the first chip, it is not lost.
    root.current?.querySelector<HTMLElement>("[data-chip]")?.focus();
    onChange([]);
  };

  return (
    <div {...rest} ref={root} role="group" aria-label={label} className={`[:where(&)]:relative flex flex-wrap items-center gap-2 ${className}`}>
      {sorted.map((o) => (
        <button
          key={o.id}
          type="button"
          data-chip={o.id}
          aria-pressed={on(o.id)}
          onClick={() => onChange(on(o.id) ? value.filter((v) => v !== o.id) : [...value, o.id])}
          onPointerMove={lean}
          onPointerLeave={straighten}
          className="flex min-h-9 items-center gap-2 rounded-full border border-(--sr-rule-strong) px-3.5 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 [transition:translate_var(--sr-dur-base)_var(--sr-ease-enter),scale_var(--sr-dur-tap),background-color_var(--sr-dur-quick),color_var(--sr-dur-quick),border-color_var(--sr-dur-quick)] hover:border-(--sr-edge) hover:text-(--sr-ink) focus-visible:outline-2 active:scale-(--sr-press) aria-pressed:border-(--sr-mark) aria-pressed:bg-(--sr-mark) aria-pressed:text-(--sr-on-mark) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]"
        >
          {o.icon}
          {o.label}
          {o.count !== undefined && <span className="font-normal tabular-nums opacity-70">{o.count}</span>}
        </button>
      ))}
      {value.length > 0 && (
        <button type="button" onClick={clear} className="min-h-9 rounded-full px-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2) underline decoration-(--sr-rule-strong) underline-offset-4 outline-(--sr-mark) [transition:opacity_var(--sr-dur-base)] hover:text-(--sr-ink) focus-visible:outline-2 starting:opacity-0">
          {words.clear}
        </button>
      )}
      {name && value.map((id) => <input key={id} type="hidden" name={name} value={id} />)}
    </div>
  );
}
