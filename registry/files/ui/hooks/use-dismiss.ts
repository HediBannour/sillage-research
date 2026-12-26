import { useEffect, useRef, type RefObject } from "react";
import { concerns } from "@/lib/sillage/inert-zone";

/** Ferme un menu ou un panneau : clic à côté, touche Échap, ou focus parti ailleurs. */
export function useDismiss(ref: RefObject<HTMLElement | null>, active: boolean, onDismiss: (reason: "outside" | "escape") => void) {
  const latest = useRef(onDismiss);
  useEffect(() => {
    latest.current = onDismiss;
  });
  useEffect(() => {
    if (!active) return;
    const outside = (event: Event) => {
      if (event.target instanceof Element && !ref.current?.contains(event.target) && concerns(event, ref.current)) latest.current("outside");
    };
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || !concerns(event, ref.current)) return;
      // Un appui ferme une seule chose. Sans cela, la fenêtre qui contient la liste se fermerait avec elle.
      event.preventDefault();
      event.stopPropagation();
      latest.current("escape");
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key, true);
    };
  }, [ref, active]);
}
