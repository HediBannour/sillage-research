"use client";

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { measureLetters, type Letter } from "@/lib/sillage/letters";

export interface WordMorphProps extends Omit<ComponentProps<"span">, "children"> {
  /** The text shown. Changing it triggers the passage. */
  text: string;
  /**
   * Duration of the passage, in milliseconds.
   * @default 480
   */
  duration?: number;
  className?: string;
}

/**
 * For each letter of the new text, the rank of the one in the old text that becomes it, or -1.
 * The longest common subsequence: the letters kept never cross.
 */
export function matchOf(before: readonly string[], after: readonly string[]): number[] {
  const [n, m] = [before.length, after.length];
  const best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  const at = (i: number, j: number) => best[i]?.[j] ?? 0;
  const same = (i: number, j: number) => before[i]?.toLocaleLowerCase() === after[j]?.toLocaleLowerCase();
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) (best[i] as Uint16Array)[j] = same(i, j) ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const from = new Array<number>(m).fill(-1);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (same(i, j)) from[j++] = i++;
    else if (at(i + 1, j) >= at(i, j + 1)) i++;
    else j++;
  }
  return from;
}

const EASE = "cubic-bezier(0.5, 0, 0.1, 1)";

/** One word becomes another. The letters they share slide to their new place, the others fade out or appear. */
export function WordMorph({ text, duration = 480, className = "", ref, ...rest }: WordMorphProps) {
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const word = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(root);
  const last = useRef(text);

  // The real text stays in place during the whole passage: it carries the layout, the reading and the selection. Only copies move.
  useLayoutEffect(() => {
    const [host, real, over] = [root.current, word.current, stage.current];
    if (!host || !real || !over) return;
    const end = () => {
      over.replaceChildren();
      real.style.removeProperty("color");
    };
    const before = last.current;
    last.current = text;
    const node = real.firstChild;
    if (before === text || reduced || !(node instanceof Text) || !before) return end();
    // The old word, put back in its place for an instant to be measured as it is now: the font may have arrived, the window may have changed.
    const measure = (value: string) => {
      node.data = value;
      return { letters: measureLetters(real, host), width: host.offsetWidth };
    };
    const past = measure(before);
    const { letters, width } = measure(text);

    // Interrupted, the passage starts again from the letters as they are on screen.
    const frame = host.getBoundingClientRect();
    const scale = frame.width / (width || 1) || 1;
    const flying = [...over.querySelectorAll<HTMLElement>("[data-kept]")].map((el): Letter => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent ?? "", left: (r.left - frame.left) / scale, top: (r.top - frame.top) / scale, width: r.width / scale, height: r.height / scale };
    });
    const old = flying.length ? flying : past.letters;
    over.replaceChildren();
    const put = (l: Letter) => {
      const el = document.createElement("span");
      el.textContent = l.text;
      el.className = "absolute whitespace-pre";
      el.style.cssText = `left:${l.left}px;top:${l.top}px;line-height:${l.height}px`;
      over.append(el);
      return el;
    };
    const from = matchOf(old.map((l) => l.text), letters.map((l) => l.text));
    const kept = new Set(from);
    const time = { duration, easing: EASE, fill: "both" } as const;
    letters.forEach((l, i) => {
      const was = old[from[i] ?? -1];
      const el = put(l);
      el.dataset.kept = "";
      if (was) el.animate([{ translate: `${was.left - l.left}px ${was.top - l.top}px` }, { translate: "0 0" }], time);
      else el.animate([{ opacity: 0, scale: 0.8, filter: "blur(3px)" }, { opacity: 0, scale: 0.8, filter: "blur(3px)", offset: 0.35 }, { opacity: 1, scale: 1, filter: "blur(0)" }], time);
    });
    old.forEach((l, i) => {
      if (!kept.has(i)) put(l).animate([{ opacity: 1, scale: 1, filter: "blur(0)" }, { opacity: 0, scale: 0.8, filter: "blur(3px)" }], { ...time, duration: duration * 0.5 });
    });
    real.style.color = "transparent";
    // In a sentence, what follows slides instead of jumping. Over several lines, the width does not change that way.
    const flat = (list: Letter[]) => new Set(list.map((l) => Math.round(l.top))).size <= 1;
    if (flat(past.letters) && flat(letters) && past.width !== width) host.animate([{ width: `${past.width}px` }, { width: `${width}px` }], { duration, easing: EASE });
    const clock = host.animate([], { duration });
    clock.onfinish = end;
    return () => {
      clock.onfinish = null;
      clock.cancel();
    };
  }, [text, duration, reduced]);

  return (
    <span {...rest} ref={root} className={`[:where(&)]:relative inline-block ${className}`}>
      <span ref={word}>{text}</span>
      <span ref={stage} aria-hidden="true" className="pointer-events-none absolute inset-0" />
    </span>
  );
}
