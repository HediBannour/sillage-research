import { useEffect, useRef, useState } from "react";

/** Milliseconds between two renders. Formatting a long answer on every frame would keep the page busy for nothing: the eye cannot follow. */
const EVERY = 32;
/** Milliseconds to catch up two thirds of the delay. */
const CATCH = 300;

/**
 * A model sends its words in bursts; on screen, they are written in one stroke. The delay is caught up in less than half a second.
 * Whole text at once when nothing is arriving, when `steady` is false, or when the tab is hidden.
 */
export function useSteadyText(text: string, streaming: boolean, steady = true): string {
  const [shown, setShown] = useState(streaming && steady ? 0 : text.length);
  const at = useRef(shown);
  const goal = useRef(text);
  useEffect(() => {
    goal.current = text;
  });
  const running = steady && (streaming || shown < text.length);
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const passed = now - last;
      const left = goal.current.length - at.current;
      // A frame sometimes comes a little early: waiting for the next one would skip a turn.
      if (left > 0 && passed > EVERY - 4) {
        last = now;
        at.current += Math.max(1, Math.ceil(left * (1 - Math.exp(-passed / CATCH))));
        setShown(at.current);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame((now) => {
      last = now;
      step(now);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
  // Another text in place of the first, shorter: the count of the old one is not kept.
  if (shown > text.length) setShown(text.length);
  useEffect(() => {
    at.current = Math.min(at.current, text.length);
  }, [text]);
  if (!steady) return text;
  // A pair of codes, like an emoji, is not cut in two.
  const cut = /[\uD800-\uDBFF]$/.test(text.slice(0, shown)) ? shown - 1 : shown;
  return text.slice(0, cut);
}
