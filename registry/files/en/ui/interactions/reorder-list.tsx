"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { concerns } from "@/lib/sillage/inert-zone";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface ReorderListProps<T extends { id: string }> extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** The rows, in their current order. */
  items: readonly T[];
  /** Called with the list in its new order, on release. */
  onChange: (items: T[]) => void;
  /** Content of a row. */
  children: (item: T, index: number) => ReactNode;
  /** Name of a row, for the handle and the announcements. */
  nameOf: (item: T) => string;
  /** Name of the list. */
  label: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  move: (name: string) => `Move ${name}`,
  hint: "Up and down arrows change the position.",
  moved: (name: string, rank: number, count: number) => `${name}, position ${rank} of ${count}`,
};

/** Band, at the edge of the scrolling frame, where the held row makes the list move forward. */
const EDGE = 56;

interface Grip {
  at: number;
  y: number;
  scroll: number;
  tops: number[];
  heights: number[];
  port: HTMLElement | null;
  frame: number;
}

/** A list you arrange by hand. The held line follows the finger, the others move aside to make room for it. */
export function ReorderList<T extends { id: string }>({ items, onChange, children, nameOf, label, labels, className = "", ...rest }: ReorderListProps<T>) {
  const words = { ...LABELS, ...labels };
  const hint = useId();
  const list = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion(list);
  const [held, setHeld] = useState<{ from: number; to: number } | null>(null);
  const [said, setSaid] = useState("");
  const grip = useRef<Grip | null>(null);
  const before = useRef(new Map<string, number>());
  const rows = () => [...(list.current?.children ?? [])] as HTMLElement[];
  const order = items.map((item) => item.id).join("\n");

  // After a drop, each row slides from where the eye left it to its real place.
  useLayoutEffect(() => {
    for (const row of rows()) {
      const was = before.current.get(row.dataset.id ?? "");
      const now = row.getBoundingClientRect().top;
      if (was !== undefined && Math.abs(was - now) > 1 && !reduced) row.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: 230, easing: "cubic-bezier(0.16, 0.84, 0.32, 1)" });
    }
    before.current.clear();
  }, [order, held, reduced]);

  const remember = () => rows().forEach((row) => before.current.set(row.dataset.id ?? "", row.getBoundingClientRect().top));
  const place = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  };
  /** Gives each row back its place. Without a drop, nothing has changed. */
  const letGo = () => {
    if (!grip.current) return;
    cancelAnimationFrame(grip.current.frame);
    grip.current = null;
    remember();
    rows().forEach((row) => row.style.removeProperty("transform"));
    setHeld(null);
  };
  const settle = () => {
    if (!grip.current) return;
    letGo();
    const item = held && items[held.from];
    if (!held || !item || held.from === held.to) return;
    onChange(place(held.from, held.to));
    setSaid(words.moved(nameOf(item), held.to + 1, items.length));
  };

  const scrolled = (port: HTMLElement | null) => (port ? port.scrollTop : window.scrollY);
  const follow = (from: number) => {
    const g = grip.current;
    if (!g) return;
    const { tops, heights } = g;
    const [top, height] = [tops[from] ?? 0, heights[from] ?? 0];
    const end = (tops.at(-1) ?? 0) + (heights.at(-1) ?? 0) - height;
    const shift = Math.max(-top + (tops[0] ?? 0), Math.min(end - top, g.at - g.y + scrolled(g.port) - g.scroll));
    const middle = top + shift + height / 2;
    // The rank changes when the middle of the held row passes the middle of its neighbor.
    let to = from;
    tops.forEach((t, i) => {
      const half = t + (heights[i] ?? 0) / 2;
      if (i < from && middle < half) to = Math.min(to, i);
      if (i > from && middle > half) to = Math.max(to, i);
    });
    rows().forEach((row, i) => {
      const push = i === from ? shift : i > from && i <= to ? -height : i < from && i >= to ? height : 0;
      row.style.transform = push ? `translateY(${push}px)` : "";
    });
    setHeld((h) => (h && h.to !== to ? { from, to } : h));
  };
  const grab = (e: PointerEvent<HTMLButtonElement>, from: number) => {
    if (e.button !== 0 || !e.isPrimary || !list.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const port = scrollPort(list.current);
    const all = rows();
    const g: Grip = { at: e.clientY, y: e.clientY, scroll: scrolled(port), tops: all.map((r) => r.offsetTop), heights: all.map((r) => r.offsetHeight), port, frame: 0 };
    grip.current = g;
    setHeld({ from, to: from });
    // A list longer than the screen moves forward when the held row touches an edge.
    const drift = () => {
      if (grip.current !== g) return;
      const box = port?.getBoundingClientRect();
      const [top, bottom] = [Math.max(0, box?.top ?? 0), Math.min(window.innerHeight, box?.bottom ?? window.innerHeight)];
      const push = Math.max(0, g.at - (bottom - EDGE)) - Math.max(0, top + EDGE - g.at);
      if (push && Math.abs(g.at - g.y) > 4) {
        const was = scrolled(port);
        (port ?? window).scrollBy({ top: Math.max(-14, Math.min(14, push * 0.25)), behavior: "instant" });
        if (scrolled(port) !== was) follow(from);
      }
      g.frame = requestAnimationFrame(drift);
    };
    g.frame = requestAnimationFrame(drift);
  };
  const keys = (e: KeyboardEvent, at: number) => {
    const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: items.length - 1 }[e.key];
    const item = items[at];
    if (to === undefined || !item) return;
    e.preventDefault();
    if (to < 0 || to >= items.length || to === at) return;
    remember();
    onChange(place(at, to));
    setSaid(words.moved(nameOf(item), to + 1, items.length));
    const { id } = item;
    requestAnimationFrame(() => rows().find((r) => r.dataset.id === id)?.querySelector<HTMLElement>("[data-handle]")?.focus());
  };

  const latest = useRef(letGo);
  useEffect(() => {
    latest.current = letGo;
  });
  // Escape during the gesture: everything goes back, and the dialog around it stays open.
  const holding = held !== null;
  useEffect(() => {
    if (!holding) return;
    const cancel = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !concerns(e, list.current)) return;
      e.preventDefault();
      e.stopPropagation();
      latest.current();
    };
    document.addEventListener("keydown", cancel, true);
    return () => document.removeEventListener("keydown", cancel, true);
  }, [holding]);
  // The list changed under the hand: the places read at the grab are worth nothing any more.
  useEffect(() => () => latest.current(), [order]);

  return (
    <div {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <ul ref={list} aria-label={label} className="relative">
        {items.map((item, i) => (
          <li
            key={item.id}
            data-id={item.id}
            className={`relative flex items-center gap-2 border-b pe-3 ${held?.from === i ? "z-10 rounded-(--sr-radius-control) border-transparent bg-(--sr-lift) shadow-(--sr-float)" : `border-(--sr-rule) bg-(--sr-paper) ${held ? "transition-transform duration-(--sr-dur-base) ease-(--sr-ease-enter)" : ""}`}`}
          >
            <button
              type="button"
              data-handle
              aria-label={words.move(nameOf(item))}
              aria-describedby={hint}
              onPointerDown={(e) => grab(e, i)}
              onPointerMove={(e) => {
                if (!grip.current || !held) return;
                grip.current.at = e.clientY;
                follow(held.from);
              }}
              onPointerUp={settle}
              onPointerCancel={letGo}
              onKeyDown={(e) => keys(e, i)}
              className="grid h-12 w-10 shrink-0 cursor-grab touch-none place-items-center rounded-(--sr-radius-control) text-(--sr-ink-3) outline-(--sr-mark) -outline-offset-2 hover:text-(--sr-ink) focus-visible:outline-2 active:cursor-grabbing"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">{[4, 8, 12].flatMap((y) => [6, 10].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}</svg>
            </button>
            <div className="min-w-0 flex-1 py-3">{children(item, i)}</div>
          </li>
        ))}
      </ul>
      <span id={hint} hidden>{words.hint}</span>
      <span role="status" className="sr-only">{said}</span>
    </div>
  );
}
