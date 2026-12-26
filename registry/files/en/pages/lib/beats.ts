import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * What the browser bar of a phone hides, then uncovers as it folds away. Zero everywhere else.
 * The text and the scene are composed for the screen with the bar open, `svh`; the scene extends below it by this length.
 */
export const BLEED = "100lvh - 100svh";

/** A ruler as high as the frame. `innerHeight` changes when the bar folds away: relying on it would make the scene jump while someone reads. */
function ruler(page: HTMLElement): HTMLElement {
  const stick = document.createElement("i");
  stick.setAttribute("aria-hidden", "true");
  stick.style.cssText = "position:absolute;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  page.append(stick);
  return stick;
}

/**
 * How far the reading has got: 0 when the middle of the first section passes the middle of the frame, 1 for the second.
 * Between the two, the value follows the finger: a scene uses it like a scroll wheel.
 */
export function beatOf(sections: readonly HTMLElement[], high: number): number {
  const middle = high / 2;
  let before = 0;
  for (const [i, section] of sections.entries()) {
    const box = section.getBoundingClientRect();
    const center = box.top + box.height / 2;
    if (center >= middle) return i === 0 ? 0 : i - 1 + (middle - before) / (center - before);
    before = center;
  }
  return Math.max(0, sections.length - 1);
}

/** Follows the `data-beat` sections of a page. `step`: the nearest one, for the text. `read`: the exact position, to be read inside a frame. `high`: the height of the frame. */
export function useBeats(root: RefObject<HTMLElement | null>): { step: number; read: () => number; high: () => number } {
  const sections = useRef<HTMLElement[]>([]);
  const frame = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const high = useCallback(() => frame.current?.offsetHeight ?? innerHeight, []);
  const read = useCallback(() => beatOf(sections.current, high()), [high]);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const stick = (frame.current = ruler(page));
    sections.current = [...page.querySelectorAll<HTMLElement>("[data-beat]")];
    const follow = () => setStep(Math.round(read()));
    const first = requestAnimationFrame(follow);
    // In a capture, the page may scroll inside a frame that is not the window.
    document.addEventListener("scroll", follow, { passive: true, capture: true });
    addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(first);
      document.removeEventListener("scroll", follow, { capture: true });
      removeEventListener("resize", follow);
      stick.remove();
    };
  }, [root, read]);
  return { step, read, high };
}

/** A band of the screen, in pixels from the top. */
export interface FreeBand {
  top: number;
  bottom: number;
}
/**
 * The largest band that the text of each section leaves free, when that section is in the middle of the screen.
 * An object placed in it never passes behind the words, in any language. A bar set at the top is marked with `data-bar`.
 */
export function useFreeBands(root: RefObject<HTMLElement | null>): readonly FreeBand[] {
  const [bands, setBands] = useState<readonly FreeBand[]>([]);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const stick = ruler(page);
    const bar = page.querySelector<HTMLElement>("[data-bar]");
    const frames = [...page.querySelectorAll("[data-beat]")].map((beat) => [...beat.children].find((one) => getComputedStyle(one).position === "sticky") ?? beat);
    const measure = () => {
      const tall = stick.offsetHeight;
      const next = frames.map((frame, i): FreeBand => {
        const box = frame.getBoundingClientRect();
        // A section taller than the screen extends beyond it by the same amount at the top and at the bottom. A shorter one leaves the end of the screen to the next.
        const [start, high] = [box.top + Math.max(0, box.height - tall) / 2, Math.min(box.height, tall)];
        const texts = [...frame.children].filter((one) => one.textContent?.trim()).map((one) => one.getBoundingClientRect()).filter(({ height }) => height > 1);
        // A bar that takes up space in the page pushes the first screen down, and only covers the next ones.
        const pushed = i === 0 ? box.top - page.getBoundingClientRect().top : 0;
        let from = Math.max(0, (bar?.offsetHeight ?? 0) - Math.round(pushed));
        let best = { top: from, bottom: from };
        for (const { top, bottom } of [...texts.sort((a, b) => a.top - b.top), { top: start + high, bottom: 0 }]) {
          const to = Math.round(Math.min(top - start, high));
          if (to - from > best.bottom - best.top) best = { top: from, bottom: to };
          from = Math.max(from, Math.round(bottom - start));
        }
        return best;
      });
      setBands((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    };
    // A font that arrives late changes the height of a text, not the height of its section.
    const watch = new ResizeObserver(measure);
    for (const one of [bar, ...frames.flatMap((frame) => [frame, ...frame.children])]) if (one) watch.observe(one);
    addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      removeEventListener("resize", measure);
      stick.remove();
    };
  }, [root]);
  return bands;
}

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** Goes from 0 to 1 between two bounds, with no corner at the start or at the end. */
export const ramp = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** The value from one shot to the next: one mark per section, a rest on each, a path in between. */
export function between(stops: readonly number[], at: number): number {
  const i = clamp(Math.floor(at), 0, stops.length - 1);
  const from = stops[i] ?? 0;
  return from + ((stops[i + 1] ?? from) - from) * ramp(0.08, 0.92, at - i);
}
/** The same path for a position. */
export const along = (stops: readonly (readonly [number, number, number])[], at: number): [number, number, number] => [
  between(stops.map((s) => s[0]), at),
  between(stops.map((s) => s[1]), at),
  between(stops.map((s) => s[2]), at),
];
/** The space left between an object and the text, in pixels. */
const AIR = 12;
/**
 * Fits an object into the free band. `y`: the height of its center, in pixels from the top. `fit`: the share of its size that it keeps.
 * `spans`: in each section, what it takes up above and below that center, in screen widths. If it is too large even when reduced to `least`, it overflows upwards: the text is below.
 */
export function fitBand(bands: readonly FreeBand[], at: number, width: number, spans: readonly (readonly [above: number, below: number])[], least = 0.66): { y: number; fit: number } {
  const seats = bands.map(({ top, bottom }, i) => {
    const [above, below] = spans[i] ?? [0, 0];
    const [room, size] = [bottom - top - AIR * 2, (above + below) * width];
    const fit = clamp(room / Math.max(size, 1), least, 1);
    return { y: bottom - AIR - Math.max(0, room - size * fit) / 2 - below * width * fit, fit };
  });
  return { y: between(seats.map((seat) => seat.y), at), fit: seats.length ? between(seats.map((seat) => seat.fit), at) : 1 };
}
/** How far a narrow landscape screen steps back: the object keeps its share of the width and does not bite into the text. On a phone, the text takes more room. */
export const stepBack = (aspect: number, lying = false) => Math.max(1, (lying ? 2.1 : 1.6) / Math.max(aspect, 1));
/** A phone lying down is too short to stack the text and the object: they stand side by side. In layout pixels, not in screen dots. */
export const isLying = (width: number, height: number) => width > height && width < 1024;
