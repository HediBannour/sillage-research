import { useLayoutEffect, type RefObject } from "react";

interface FloatOptions {
  /** Bord de l'ancre sur lequel le panneau s'aligne, dans le sens de lecture. */
  align?: "start" | "end";
  /** Le panneau prend la largeur de l'ancre. */
  fit?: boolean;
  /** Côté préféré. L'autre sert quand la place y manque. */
  side?: "bottom" | "top";
  /** Écart avec l'ancre, en pixels. */
  gap?: number;
}

/**
 * Pose un panneau à côté de son ancre, dans la couche du dessus du navigateur : ni un parent qui coupe ce qui dépasse,
 * ni une fenêtre ouverte ne le cachent. Il change de côté s'il manque de place (`data-side`).
 * Le panneau porte `popover="manual"`. Sans cet attribut, il reste dans son parent et rien n'est calculé.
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
    // La page peut défiler sous un panneau ouvert, et une liste filtrée change de hauteur.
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
