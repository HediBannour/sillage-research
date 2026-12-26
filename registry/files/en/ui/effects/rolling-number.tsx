"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface RollingNumberProps extends Omit<ComponentProps<"span">, "children"> {
  /** The number shown. If it goes up, the digits roll upward. */
  value: number;
  /** Currency, decimals, sign, unit: the options of `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** @default "en-US" */
  locale?: string;
  /**
   * Duration of the roll, in milliseconds.
   * @default 560
   */
  duration?: number;
  /**
   * Reads the new value to screen readers. Leave it off if it changes all the time.
   * @default false
   */
  announced?: boolean;
  className?: string;
}

export interface NumberPart {
  /** A place keeps its key: units stay units, whatever the number of digits. */
  key: string;
  text: string;
  /** From 0 to 9, or -1 for a comma, a space, a currency. */
  digit: number;
}
export interface NumberRoll {
  from: number;
  to: number;
}

const mod = (n: number) => ((n % 10) + 10) % 10;
/** The ten digits, in the script of this language. */
const glyphsOf = (writer: Intl.NumberFormat) => {
  const { locale, numberingSystem } = writer.resolvedOptions();
  const plain = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  return Array.from({ length: 10 }, (_, i) => plain.format(i));
};

/** Splits a written number into digits and signs. */
export function partsOf(writer: Intl.NumberFormat, value: number, glyphs = glyphsOf(writer)): NumberPart[] {
  const raw = writer.formatToParts(value);
  let whole = raw.reduce((n, p) => n + (p.type === "integer" ? [...p.value].length : 0), 0);
  let after = 0;
  const seen = new Map<string, number>();
  return raw.flatMap(({ type, value: text }): NumberPart[] => {
    if (type === "integer" || type === "fraction") return [...text].map((char) => ({ key: type === "integer" ? `i${--whole}` : `f${after++}`, text: char, digit: glyphs.indexOf(char) }));
    seen.set(type, (seen.get(type) ?? 0) + 1);
    return [{ key: type === "group" ? `g${whole}` : `${type}${seen.get(type)}`, text, digit: -1 }];
  });
}

/**
 * The path of each digit. A number going up only rolls upward: from 9 to 0, you pass the ten, you do not go back.
 * `before`: where each place is at this moment, even in the middle of a roll. A new place starts from 0.
 */
export function rollsOf(before: ReadonlyMap<string, number>, parts: readonly NumberPart[], rising: boolean): Map<string, NumberRoll> {
  const rolls = new Map<string, NumberRoll>();
  for (const { key, digit } of parts) {
    if (digit < 0) continue;
    const from = before.get(key) ?? 0;
    const base = rising ? Math.ceil(from - 1e-6) : Math.floor(from + 1e-6);
    const to = rising ? base + mod(digit - base) : base - mod(base - digit);
    if (to !== from) rolls.set(key, { from, to });
  }
  return rolls;
}

interface Scene {
  text: string;
  value: number;
  parts: NumberPart[];
  rolls: Map<string, NumberRoll>;
  /** Places that are gone, to be erased where they were. */
  gone: (NumberPart & { left: number })[];
  /** Position of each sign before the change, so that it slides toward the new one. */
  lefts: Map<string, number>;
}

const EASE = "cubic-bezier(0.22, 0.8, 0.24, 1)";

/** A number that changes. Its digits roll in the direction of the change, units first; the rest slides to make room. */
export function RollingNumber({ value, format, locale = "en-US", duration = 560, announced = false, className = "", ref, ...rest }: RollingNumberProps) {
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const reduced = useReducedMotion(root);
  const writer = new Intl.NumberFormat(locale, format);
  const glyphs = glyphsOf(writer);
  const text = writer.format(value);
  const [scene, setScene] = useState<Scene>(() => ({ text, value, parts: partsOf(writer, value, glyphs), rolls: new Map(), gone: [], lefts: new Map() }));

  const cells = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-part]") ?? [])];
  useLayoutEffect(() => {
    if (scene.text === text) return;
    const parts = partsOf(writer, value, glyphs);
    const settle = (next: Partial<Scene>) => setScene({ text, value, parts, rolls: new Map(), gone: [], lefts: new Map(), ...next });
    if (reduced) return settle({});
    const lefts = new Map<string, number>();
    const spots = new Map<string, number>();
    for (const cell of cells()) {
      const key = cell.dataset.part ?? "";
      lefts.set(key, cell.getBoundingClientRect().left);
      const roll = scene.rolls.get(key);
      const digit = scene.parts.find((p) => p.key === key)?.digit ?? 0;
      // Interrupted on the way, a digit starts again from exactly where it is.
      const done = cell.querySelector("[data-strip]")?.getAnimations()[0]?.effect?.getComputedTiming().progress ?? 1;
      spots.set(key, roll ? roll.from + (roll.to - roll.from) * done : digit);
    }
    const kept = new Set(parts.map((p) => p.key));
    const origin = root.current?.getBoundingClientRect().left ?? 0;
    settle({ rolls: rollsOf(spots, parts, value >= scene.value), lefts, gone: scene.parts.filter((p) => !kept.has(p.key)).map((p) => ({ ...p, left: (lefts.get(p.key) ?? 0) - origin })) });
  });

  useLayoutEffect(() => {
    if (scene.lefts.size === 0) return;
    const playing: Animation[] = [];
    const all = cells();
    const digits = all.filter((cell) => cell.querySelector("[data-strip]"));
    for (const cell of all) {
      const was = scene.lefts.get(cell.dataset.part ?? "");
      const shift = (was ?? 0) - cell.getBoundingClientRect().left;
      if (was === undefined) playing.push(cell.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.6, easing: "ease-out" }));
      else if (Math.abs(shift) > 0.5) playing.push(cell.animate([{ translate: `${shift}px 0` }, { translate: "0 0" }], { duration, easing: EASE }));
    }
    digits.reverse().forEach((cell, rank) => {
      const strip = cell.querySelector<HTMLElement>("[data-strip]");
      const roll = scene.rolls.get(cell.dataset.part ?? "");
      if (!strip || !roll) return;
      const low = Math.floor(Math.min(roll.from, roll.to));
      const count = Math.ceil(Math.max(roll.from, roll.to)) - low + 1;
      const at = (spot: number) => `0 ${(-(spot - low) / count) * 100}%`;
      playing.push(strip.animate([{ translate: at(roll.from) }, { translate: at(roll.to) }], { duration, delay: Math.min(rank * 32, 160), easing: EASE, fill: "both" }));
    });
    let live = true;
    // Once settled, the number goes back to ten nodes instead of a hundred.
    void Promise.allSettled(playing.map((a) => a.finished)).then(() => live && setScene((s) => (s === scene ? { ...s, rolls: new Map(), gone: [], lefts: new Map() } : s)));
    return () => {
      live = false;
    };
  }, [scene, duration]);

  const show = (part: NumberPart) => {
    const roll = scene.rolls.get(part.key);
    if (!roll) return <span key={part.key} data-part={part.key} className="inline-block">{part.text}</span>;
    const low = Math.floor(Math.min(roll.from, roll.to));
    const count = Math.ceil(Math.max(roll.from, roll.to)) - low + 1;
    return (
      <span key={part.key} data-part={part.key} className="relative inline-block overflow-clip mask-[linear-gradient(transparent,#000_16%,#000_84%,transparent)]">
        <span className="invisible">{part.text}</span>
        <span data-strip="" className="absolute inset-x-0 top-0">{Array.from({ length: count }, (_, i) => <span key={i} className="block">{glyphs[mod(low + i)]}</span>)}</span>
      </span>
    );
  };
  // Digits always read from left to right; the currency follows the direction of the language.
  const numeric = scene.parts.map((p) => p.digit >= 0);
  const [first, last] = [numeric.indexOf(true), numeric.lastIndexOf(true)];
  return (
    <span {...rest} ref={root} className={`[:where(&)]:relative inline-flex items-baseline whitespace-pre tabular-nums ${className}`}>
      <span aria-hidden="true" dir={/^(ar|fa|he|ur|ps)\b/.test(locale) ? "rtl" : "ltr"} className="inline-flex items-baseline select-none">
        {scene.parts.slice(0, Math.max(0, first)).map(show)}
        <span dir="ltr" className="inline-flex items-baseline">{(first < 0 ? scene.parts : scene.parts.slice(first, last + 1)).map(show)}</span>
        {first >= 0 && scene.parts.slice(last + 1).map(show)}
      </span>
      {scene.gone.map((part) => (
        <span key={part.key} aria-hidden="true" className="absolute top-0 opacity-0 transition-opacity duration-(--sr-dur-base) select-none starting:opacity-100" style={{ left: part.left }}>{part.text}</span>
      ))}
      <span role={announced ? "status" : undefined} className="sr-only">{text}</span>
    </span>
  );
}
