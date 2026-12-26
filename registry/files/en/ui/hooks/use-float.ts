import { useLayoutEffect, type RefObject } from "react";

interface FloatOptions {
  /** Edge of the anchor the panel aligns with, in reading direction. */
  align?: "start" | "end";
  /** The panel takes the width of the anchor. */
  fit?: boolean;
  /** Preferred side. The other one is used when there is no room. */
  side?: "bottom" | "top";
  /** Gap with the anchor, in pixels. */
  gap?: number;
}

/**
 * Sets a panel next to its anchor, in the browser's top layer: neither a parent that clips its overflow
 * nor an open dialog hides it. It changes sides when room is short (`data-side`).
 * The panel carries `popover="manual"`. Without that attribute, it stays in its parent and nothing is calculated.
 */
export function useFloat(anchorRef: RefObject<HTMLElement | null>, panelRef: RefObject<HTMLElement | null>, open: boolean, { align = "start", fit = false, side = "bottom", gap = 6 }: FloatOptions = {}) {
  useLayoutEffect(() => {
    const el = panelRef.current;
    const from = anchorRef.current;
    if (!open || !el || !from || !el.popover) return;
    el.showPopover();
    const place = () => {
      const a = from.getBoundingClientRect();
      const wide = document.documentElement.clientWidth;
      if (fit) el.style.width = `${a.width}px`;
      const below = window.innerHeight - a.bottom - gap - 8;
      const above = a.top - gap - 8;
      const tall = el.offsetHeight;
      const up = side === "top" ? tall <= above || above > below : tall > below && above > below;
      const atRight = (align === "end") !== (getComputedStyle(from).direction === "rtl");
      el.dataset.side = up ? "top" : "bottom";
      el.style.left = `${Math.max(8, Math.min(wide - el.offsetWidth - 8, atRight ? a.right - el.offsetWidth : a.left))}px`;
      el.style.top = `${up ? a.top - gap - tall : a.bottom + gap}px`;
    };
    place();
    // The page can scroll under an open panel, and a filtered list changes height.
    const observer = new ResizeObserver(place);
    observer.observe(el);
    observer.observe(from);
    window.addEventListener("scroll", place, { capture: true, passive: true });
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
      if (el.matches(":popover-open")) el.hidePopover();
    };
  }, [anchorRef, panelRef, open, align, fit, side, gap]);
}
