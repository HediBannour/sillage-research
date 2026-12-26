"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";

export interface MenuAction {
  id: string;
  label: string;
  /** Shortcut shown at the end of the row. */
  keys?: string;
  /** Action that erases or commits: written in red, always last. */
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface ActionMenuProps extends Omit<ComponentProps<"div">, "children"> {
  /** Content of the button. */
  children: ReactNode;
  /** Name of the button, if it is only an icon. */
  label?: string;
  /** One group per list: a thin line separates them. */
  groups: readonly (readonly MenuAction[])[];
  /**
   * Edge of the button the menu aligns with.
   * @default "start"
   */
  align?: "start" | "end";
  /** Open at the start. */
  defaultOpen?: boolean;
  /** The menu stays in its parent, instead of going above everything. */
  contained?: boolean;
  className?: string;
}

/** A menu you open, or go through in a single gesture: press, slide, release on the action. */
export function ActionMenu({ children, label, groups, align = "start", defaultOpen = false, contained = false, className = "", ref, ...rest }: ActionMenuProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const list = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const drag = useRef<{ id: number; x: number; y: number; far: boolean } | null>(null);
  const typed = useRef({ text: "", time: 0 });

  useDismiss(root, open, (reason) => close(reason === "escape"));
  useFloat(button, list, open, { align });
  const items = () => [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
  const reveal = (which?: "first" | "last") => {
    setOpen(true);
    if (which) requestAnimationFrame(() => items().at(which === "first" ? 0 : -1)?.focus());
  };
  function close(back = true) {
    setOpen(false);
    if (back) button.current?.focus({ preventScroll: true });
  }
  const run = (item: MenuAction) => {
    close();
    item.onSelect();
  };
  // The one-stroke gesture: the row under the finger is designated on the way, chosen on release.
  useEffect(() => {
    if (!open) return;
    const under = (e: globalThis.PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[role="menuitem"]:not(:disabled)');
    const move = (e: globalThis.PointerEvent) => {
      const d = drag.current;
      // A second finger placed elsewhere does not lead this gesture.
      if (!d || e.pointerId !== d.id) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.far = true;
      if (d.far && list.current?.contains(under(e) ?? null)) under(e)?.focus();
    };
    const up = (e: globalThis.PointerEvent) => {
      const d = drag.current;
      if (e.pointerId !== d?.id) return;
      drag.current = null;
      if (d.far && list.current?.contains(under(e) ?? null)) under(e)?.click();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
    };
  }, [open]);

  const keys = (e: KeyboardEvent) => {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? all.length - 1 : at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      return all[(to + all.length) % all.length]?.focus();
    }
    if (e.key === "Tab") return close(false);
    // Typing the first letters leads to the action.
    if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = typed.current;
      t.text = e.timeStamp - t.time < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
      t.time = e.timeStamp;
      all.find((el) => (el.textContent ?? "").toLowerCase().startsWith(t.text))?.focus();
    }
  };
  const press = (e: PointerEvent) => {
    if (e.button !== 0) return;
    // The button does not keep the pointer: it must be able to hover the menu during the gesture.
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (open) return close();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false };
    reveal();
  };

  return (
    <div {...rest} ref={root} className={`[:where(&)]:relative inline-block text-(length:--sr-text-sm)/[1.45] ${className}`}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onPointerDown={press}
        onClick={(e) => e.detail === 0 && (open ? close() : reveal("first"))}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          reveal(e.key === "ArrowDown" ? "first" : "last");
        }}
        className="inline-flex min-h-10 touch-none items-center gap-2 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-3.5 font-medium text-(--sr-ink) outline-(--sr-mark) outline-offset-2 select-none hover:border-(--sr-edge) hover:bg-(--sr-lift) focus-visible:outline-2 aria-expanded:bg-(--sr-lift)"
      >
        {children}
      </button>
      {open && (
        <div
          ref={list}
          id={id}
          role="menu"
          aria-label={label}
          onKeyDown={keys}
          popover={contained ? undefined : "manual"}
          className={`${contained ? `absolute top-full z-30 mt-1.5 ${align === "end" ? "end-0" : "start-0"}` : "fixed inset-auto m-0"} grid max-h-[calc(100dvh-1rem)] min-w-56 overflow-y-auto overscroll-contain rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) p-1.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float) transition-[opacity,translate] duration-(--sr-dur-quick) ease-(--sr-ease-enter) starting:-translate-y-(--sr-shift-1) starting:opacity-0`}
        >
          {groups.map((group, g) => (
            <div key={g} role="group" className="not-first:mt-1.5 not-first:border-t not-first:border-(--sr-rule) not-first:pt-1.5">
              {group.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  disabled={item.disabled}
                  onPointerMove={(e) => e.pointerType === "mouse" && e.currentTarget.focus({ preventScroll: true })}
                  onClick={() => run(item)}
                  className={`flex min-h-9 w-full items-center justify-between gap-8 rounded-(--sr-radius-control) px-2.5 text-start outline-hidden -outline-offset-2 focus:bg-(--sr-lift) disabled:opacity-40 ${item.danger ? "text-(--sr-bad)" : "text-(--sr-ink)"}`}
                >
                  {item.label}
                  {item.keys && <kbd className="[font-family:inherit] text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{item.keys}</kbd>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
