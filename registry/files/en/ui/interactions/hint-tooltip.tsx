"use client";

import { cloneElement, useEffect, useId, useImperativeHandle, useRef, type ComponentProps, type FocusEvent, type PointerEvent, type ReactElement } from "react";
import { concerns } from "@/lib/sillage/inert-zone";

export interface HintTooltipProps extends Omit<ComponentProps<"span">, "children" | "onBlur" | "onFocus" | "onPointerDown" | "onPointerEnter" | "onPointerLeave"> {
  /** The name of the action, in two or three words. */
  label: string;
  /** Keyboard shortcut, written as on the keys. */
  keys?: readonly string[];
  /**
   * Preferred side. The hint goes to the other one when room is short.
   * @default "top"
   */
  side?: "top" | "bottom";
  /** The hint stays inside its parent, instead of rising above everything. */
  contained?: boolean;
  /** The element explained: a single button or link. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  className?: string;
}

/** Delay before the first hint. Right after, the neighbors open without waiting. */
const FIRST = 500;
const WARM = 400;
let last = -Infinity;

/** The hint on hovering a button. The first one waits, the next ones come at once: you go through a toolbar without waiting. */
export function HintTooltip({ label, keys, side = "top", contained = false, children, className = "", ref, ...rest }: HintTooltipProps) {
  const id = useId();
  const tip = useRef<HTMLSpanElement>(null);
  const host = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLSpanElement, []);
  const timer = useRef(0);
  const off = useRef(() => {});
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      off.current();
    },
    [],
  );

  const shown = () => tip.current?.matches(contained ? "[open]" : ":popover-open") ?? false;
  const hide = () => {
    clearTimeout(timer.current);
    off.current();
    if (!shown()) return;
    last = performance.now();
    if (contained) tip.current?.removeAttribute("open");
    else tip.current?.hidePopover();
  };
  const show = (instant: boolean) => {
    const [el, from] = [tip.current, host.current?.firstElementChild?.getBoundingClientRect()];
    if (!el || !from) return;
    el.dataset.instant = String(instant);
    if (contained) {
      el.style.setProperty("--way", side === "top" ? "1" : "-1");
      el.setAttribute("open", "");
    } else {
      el.showPopover();
      const box = el.getBoundingClientRect();
      const room = document.documentElement.clientWidth - 8;
      // The hint stays in the window, and goes to the other side if there is no room.
      const x = Math.max(8, Math.min(room - box.width, from.x + from.width / 2 - box.width / 2));
      const above = side === "top" ? from.top > box.height + 12 : from.bottom + box.height + 12 > innerHeight;
      el.style.left = `${x}px`;
      el.style.top = `${above ? from.top - box.height - 8 : from.bottom + 8}px`;
      el.style.setProperty("--way", above ? "1" : "-1");
    }
    // Escape dismisses the hint without moving the mouse, even if the focus is elsewhere.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !concerns(e, el)) return;
      e.preventDefault();
      e.stopPropagation();
      hide();
    };
    off.current();
    document.addEventListener("keydown", key, true);
    off.current = () => document.removeEventListener("keydown", key, true);
  };
  const plan = () => {
    clearTimeout(timer.current);
    if (shown()) return;
    if (performance.now() - last < WARM) return show(true);
    timer.current = window.setTimeout(() => show(false), FIRST);
  };
  /** A brief respite: you can bring the mouse onto the hint, to read it with a magnifier for example. */
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, shown() ? 90 : 0);
  };

  return (
    <span
      {...rest}
      ref={host}
      className={`${contained ? "relative " : ""}inline-flex ${className}`}
      onPointerEnter={(e: PointerEvent) => e.pointerType === "mouse" && plan()}
      onPointerLeave={leave}
      onPointerDown={hide}
      // With the keyboard, the hint comes at once. On click, it does not come back.
      onFocus={(e: FocusEvent) => e.target.matches(":focus-visible") && show(true)}
      onBlur={hide}
    >
      {cloneElement(children, { "aria-describedby": [children.props["aria-describedby"], id].filter(Boolean).join(" ") })}
      <span
        ref={tip}
        id={id}
        role="tooltip"
        popover={contained ? undefined : "manual"}
        className={`${contained ? `absolute left-1/2 z-30 hidden -translate-x-1/2 ${side === "top" ? "bottom-[calc(100%+0.5rem)]" : "top-[calc(100%+0.5rem)]"}` : "fixed inset-auto m-0"} rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-ink) px-2.5 py-1.5 text-(length:--sr-text-xs)/[1.4] font-medium whitespace-nowrap text-(--sr-paper) open:flex open:items-center open:gap-2 open:transition-[opacity,translate] open:duration-(--sr-dur-quick) open:ease-(--sr-ease-enter) starting:open:translate-y-[calc(var(--sr-shift-1)*var(--way,1))] starting:open:opacity-0 data-[instant=true]:open:transition-none`}
      >
        {label}
        {keys && <span className="flex gap-1 opacity-70">{keys.map((k) => <kbd key={k} className="[font-family:inherit]">{k}</kbd>)}</span>}
      </span>
    </span>
  );
}
