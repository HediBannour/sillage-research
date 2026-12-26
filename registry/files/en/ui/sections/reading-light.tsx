"use client";

import { Fragment, isValidElement, useImperativeHandle, useMemo, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { usePassage } from "@/hooks/sillage/use-passage";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface ReadingLightProps extends Omit<ComponentProps<"section">, "children"> {
  /** One or two sentences. Between two pieces of text, an element is a small scene that opens within the line when reading reaches it: an image, an SVG or a `span`, never a block. */
  text: readonly (string | ReactNode)[];
  /**
   * Words lit at the same time, at the edge of the light. 1: one after the other.
   * @default 5
   */
  edge?: number;
  /**
   * Keeps the text in the middle of the screen while reading. Otherwise it lights up as it rises.
   * @default true
   */
  pinned?: boolean;
  /**
   * Scroll length when the text is held, in window heights.
   * @default 1.2
   */
  length?: number;
  className?: string;
}

/** A sentence that lights up word by word at the pace of the scroll. Unlit, it can already be read. */
export function ReadingLight({ text, edge = 5, pinned = true, length = 1.2, className = "", style, ref, ...rest }: ReadingLightProps) {
  const track = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => track.current as HTMLElement, []);
  const reduced = useReducedMotion(track);
  // Each word and each scene has a rank. The space stays outside the words: the line breaks like an ordinary line.
  const { parts, count } = useMemo(() => {
    let rank = 0;
    const list = text.flatMap((piece, i) => {
      // A single space before a scene, none after: closed, it leaves neither a hole nor words stuck together.
      if (typeof piece !== "string") return [{ word: " " as ReactNode, rank: -1 }, { word: piece, rank: rank++ }];
      const own = `${typeof text[i - 1] === "string" ? " " : ""}${piece.trim()}`;
      return own.split(/(\s+)/).filter(Boolean).map((word) => ({ word: word as ReactNode, rank: /\S/.test(word) ? rank++ : -1 }));
    });
    return { parts: list, count: rank };
  }, [text]);
  usePassage(track, ({ hold, cross }, el) => el.style.setProperty("--read", String((reduced ? 1 : pinned ? hold * 1.12 : (cross - 0.2) / 0.45) * (count + edge))));
  const lines = (
    <p className="mx-auto max-w-4xl px-6 text-[clamp(1.6rem,4.6cqw,3.6rem)] leading-[1.18] font-medium tracking-tight">
      {parts.map(({ word, rank }, i) =>
        rank < 0 ? (
          <Fragment key={i}>{word}</Fragment>
        ) : (
          <span
            key={i}
            style={{ "--k": `clamp(0, (var(--read, 0) - ${rank}) / ${Math.max(1, edge)}, 1)` } as CSSProperties}
            // Unlit, a word takes the palest ink that stays readable. Never a transparency.
            className={typeof word === "string" ? "text-[color-mix(in_oklab,var(--sr-ink)_calc(var(--k)*100%),var(--sr-ink-3))]" : isValidElement(word) ? "inline-block h-[0.82em] w-[calc(var(--k)*1.9em)] overflow-hidden rounded-[0.2em] align-[-0.08em] [margin-inline-end:calc(var(--k)*0.24em)]" : undefined}
          >
            {typeof word === "string" ? word : <span className="block h-full w-[1.9em]">{word}</span>}
          </span>
        ),
      )}
    </p>
  );
  return (
    <section {...rest} ref={track} className={`[:where(&)]:relative [:where(&)]:w-full text-(--sr-ink) [container-type:inline-size] ${className}`} style={{ ...(pinned && !reduced && { height: `calc(${length + 1} * var(--story-view, 100svh))` }), ...style }}>
      {pinned && !reduced ? <div className="sticky top-0 grid content-center" style={{ height: "var(--story-view, 100svh)" }}>{lines}</div> : <div className="py-24">{lines}</div>}
    </section>
  );
}
