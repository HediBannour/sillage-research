import { useEffect, useRef, type RefObject } from "react";
import { scrollPort } from "@/lib/sillage/scroll-port";

/** Where an element stands in the frame that scrolls around it. */
export interface Passage {
  /** Its crossing: 0 when it is about to enter from the bottom, 1 when it has just left through the top. */
  cross: number;
  /** Its hold, if it is taller than the frame: 0 when its top reaches the top, 1 when its bottom reaches the bottom. */
  hold: number;
  /** Height of the frame, in pixels. */
  view: number;
}

/**
 * Calls `paint` when scrolling moves the element, once per frame at most.
 * Nothing goes back through React: `paint` sets a CSS variable, and the browser does the rest.
 */
export function usePassage(ref: RefObject<HTMLElement | null>, paint: (at: Passage, el: HTMLElement) => void) {
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const port = scrollPort(el);
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const top = port ? port.getBoundingClientRect().top : 0;
      const view = port ? port.clientHeight : window.innerHeight;
      const share = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 10_000) / 10_000;
      latest.current({ cross: share((top + view - box.top) / (view + box.height)), hold: share((top - box.top) / Math.max(1, box.height - view)), view }, el);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    const observer = new ResizeObserver(ask);
    observer.observe(el);
    if (port) observer.observe(port);
    // In capture, the page is heard like any other frame.
    window.addEventListener("scroll", ask, { capture: true, passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask, { capture: true });
      window.removeEventListener("resize", ask);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/** From 0 to 1 between two moments, with a soft start and a soft landing. */
export function between(at: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (at - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
