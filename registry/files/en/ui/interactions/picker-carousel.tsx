"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface PickerChoice {
  id: string;
  label: string;
  /** What this choice changes, in one sentence. */
  description: string;
  /** A face, a color, a shape. */
  visual: ReactNode;
}

export interface PickerCarouselProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** The choices, from left to right. */
  choices: readonly PickerChoice[];
  /** Identifier of the choice in the center. */
  value: string;
  /** Called when a choice settles in the center. */
  onChange: (id: string) => void;
  /** What is being chosen: “Tone of the assistant”. */
  label: string;
  /** Name of the field in a form: the choice leaves with it. */
  name?: string;
  /**
   * Width of a card, in pixels.
   * @default 176
   */
  width?: number;
  /**
   * Relief: at 0 the cards stay flat, at 1 the side ones move away and turn.
   * @default 0.7
   */
  depth?: number;
  className?: string;
}

/** A choice made by scrolling: the card in the center is the answer. */
export function PickerCarousel({ choices, value, onChange, label, name, width = 176, depth = 0.7, className = "", ...rest }: PickerCarouselProps) {
  const id = useId();
  const rail = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(rail);
  const index = Math.max(0, choices.findIndex((c) => c.id === value));
  const chosen = choices[index];
  const state = useRef({ index, onChange, choices });
  /** True during a scroll launched by the code: it must not choose what it flies over. */
  const steering = useRef(false);

  const reach = (rank: number, smooth: boolean) => {
    const el = rail.current;
    const card = el?.children[rank] as HTMLElement | undefined;
    if (!el || !card) return;
    const left = card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2;
    // Already in place: no scroll will happen, so nothing to ignore afterwards.
    if (Math.abs(el.scrollLeft - left) < 2) return;
    steering.current = true;
    el.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });
  };

  useEffect(() => {
    state.current = { index, onChange, choices };
  });
  // Chosen by click, with the keyboard or by the rest of the page: the row always goes to the value.
  const placed = useRef(false);
  useEffect(() => {
    if (placed.current) reach(index, !reduced);
    placed.current = true;
  }, [index, reduced]);
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el) return;
    let frame = 0;
    let still: ReturnType<typeof setTimeout>;
    const shape = () => {
      frame = 0;
      const middle = el.scrollLeft + el.clientWidth / 2;
      let near = 0;
      let gap = Infinity;
      [...el.children].forEach((node, i) => {
        const card = node as HTMLElement;
        const off = (card.offsetLeft + card.offsetWidth / 2 - middle) / card.offsetWidth;
        if (Math.abs(off) < gap) [near, gap] = [i, Math.abs(off)];
        const bend = Math.max(-1.6, Math.min(1.6, off)) * (reduced ? 0 : depth);
        // The browser aligns the cell, distortion included: so its content is what leans, never the cell.
        const face = card.firstElementChild as HTMLElement;
        face.style.transform = `perspective(700px) translateX(${(-bend * 12).toFixed(2)}%) translateZ(${(-Math.abs(bend) * 90).toFixed(1)}px) rotateY(${(-bend * 26).toFixed(2)}deg)`;
        // The side cards step back, but their name stays readable.
        face.style.opacity = String(Math.max(0.6, 1 - Math.abs(off) * 0.3).toFixed(3));
      });
      return near;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(shape);
      clearTimeout(still);
      // The choice is made when the row settles, not while it is running.
      still = setTimeout(() => {
        const near = shape();
        const { index: now, choices: all, onChange: tell } = state.current;
        const picked = all[near];
        const steered = steering.current;
        steering.current = false;
        if (steered || near === now || !picked) return;
        tell(picked.id);
        // Choice refused by the page: the row returns to the current value.
        still = setTimeout(() => reach(state.current.index, !reduced), 60);
      }, 110);
    };
    const free = () => void (steering.current = false);
    const observer = new ResizeObserver(() => {
      reach(state.current.index, false);
      shape();
    });
    observer.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    // A hand on the row takes the choice back.
    for (const type of ["pointerdown", "wheel", "touchstart"]) el.addEventListener(type, free, { passive: true });
    return () => {
      for (const type of ["pointerdown", "wheel", "touchstart"]) el.removeEventListener(type, free);
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(still);
    };
  }, [depth, reduced, width]);

  const pick = (rank: number, focus = false) => {
    const next = choices[Math.max(0, Math.min(choices.length - 1, rank))];
    if (!next) return;
    if (next.id !== value) onChange(next.id);
    if (focus) rail.current?.querySelectorAll<HTMLElement>('[role="radio"]')[choices.indexOf(next)]?.focus({ preventScroll: true });
  };
  const keys = (e: KeyboardEvent) => {
    const rtl = rail.current && getComputedStyle(rail.current).direction === "rtl" ? -1 : 1;
    const to = { ArrowRight: index + rtl, ArrowLeft: index - rtl, ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: choices.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  };

  return (
    <div {...rest} className={`grid justify-items-center ${className}`}>
      <div
        ref={rail}
        role="radiogroup"
        aria-label={label}
        onKeyDown={keys}
        className="relative flex w-full snap-x snap-mandatory overflow-x-auto py-3 [scrollbar-width:none]"
        style={{ paddingInline: `calc(50% - ${width / 2}px)` }}
      >
        {choices.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={i === index}
            aria-describedby={i === index ? `${id}-text` : undefined}
            tabIndex={i === index ? 0 : -1}
            onClick={() => pick(i)}
            style={{ width }}
            className="group shrink-0 snap-center px-1.5 outline-none"
          >
            <span className="grid justify-items-center gap-4 rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-card) px-3 py-6 -outline-offset-2 outline-transparent transition-[border-color,background-color] duration-(--sr-dur-base) group-hover:border-(--sr-edge) group-aria-checked:border-(--sr-edge) group-aria-checked:bg-(--sr-lift) group-aria-checked:outline-2 group-focus-visible:outline-2 group-focus-visible:outline-(--sr-mark)">
              {c.visual}
              <span className="font-medium">{c.label}</span>
            </span>
          </button>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={chosen?.id ?? ""} />}
      <p id={`${id}-text`} className="mt-3 grid min-h-12 max-w-80 px-4 text-center text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
        <span key={chosen?.id} className="[transition:opacity_var(--sr-dur-base)_linear] starting:opacity-0">{chosen?.description}</span>
      </p>
    </div>
  );
}
