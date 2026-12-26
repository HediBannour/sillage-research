import { useState, type KeyboardEvent, type PointerEvent } from "react";

export interface ProbeOptions {
  /** Number of points or columns. */
  count: number;
  /** Name of the reading, “Browse the measures: Orders”. */
  label: string;
  /** Sentence read for a rank. */
  read: (index: number) => string;
  /** True for columns: the finger aims at an interval, not a point. */
  bands?: boolean;
}

/** Read a chart point by point, with the mouse, a finger or the arrow keys. To be set on the plotted area. */
export function useProbe({ count, label, read, bands = false }: ProbeOptions) {
  const [at, setAt] = useState<number | null>(null);
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const follow = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setAt(clamp(bands ? Math.floor(share * count) : Math.round(share * (count - 1))));
  };
  const here = at ?? count - 1;
  const bind = {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": Math.max(0, count - 1),
    "aria-valuenow": here,
    "aria-valuetext": count ? read(here) : undefined,
    onPointerMove: follow,
    onPointerDown: follow,
    // Once the finger is lifted, the value stays readable: it goes away when touching elsewhere, or if the gesture was scrolling the page.
    onPointerLeave: (event: PointerEvent) => event.pointerType !== "touch" && setAt(null),
    onPointerCancel: () => setAt(null),
    onBlur: () => setAt(null),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Escape") return setAt(null);
      const next = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, Home: 0, End: count - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      // The first arrow press shows the last point, it does not skip it.
      setAt(at === null && event.key.startsWith("Arrow") ? here : clamp(next));
    },
  };
  return { at, setAt, bind };
}
