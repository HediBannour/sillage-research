"use client";

import { useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface RollingNumberProps extends Omit<ComponentProps<"span">, "children"> {
  /** Le nombre affiché. S'il monte, les chiffres roulent vers le haut. */
  value: number;
  /** Monnaie, décimales, signe, unité : les options de `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** @default "fr-FR" */
  locale?: string;
  /**
   * Durée du roulement, en millisecondes.
   * @default 560
   */
  duration?: number;
  /**
   * Lit la nouvelle valeur aux lecteurs d'écran. À laisser éteint si elle change sans cesse.
   * @default false
   */
  announced?: boolean;
  className?: string;
}

export interface NumberPart {
  /** Un rang garde sa clé : les unités restent les unités, quel que soit le nombre de chiffres. */
  key: string;
  text: string;
  /** De 0 à 9, ou -1 pour une virgule, une espace, une monnaie. */
  digit: number;
}
export interface NumberRoll {
  from: number;
  to: number;
}

const mod = (n: number) => ((n % 10) + 10) % 10;
/** Les dix chiffres, dans l'écriture de cette langue. */
const glyphsOf = (writer: Intl.NumberFormat) => {
  const { locale, numberingSystem } = writer.resolvedOptions();
  const plain = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  return Array.from({ length: 10 }, (_, i) => plain.format(i));
};

/** Découpe un nombre écrit en chiffres et en signes. */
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
 * Le chemin de chaque chiffre. Un nombre qui monte ne roule que vers le haut : de 9 à 0, on passe la dizaine, on ne revient pas en arrière.
 * `before` : place où chaque rang se trouve à cet instant, même au milieu d'un roulement. Un rang nouveau part de 0.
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
  /** Rangs disparus, à effacer là où ils étaient. */
  gone: (NumberPart & { left: number })[];
  /** Place de chaque signe avant le changement, pour qu'il glisse vers la nouvelle. */
  lefts: Map<string, number>;
}

const EASE = "cubic-bezier(0.22, 0.8, 0.24, 1)";

/** Un nombre qui change. Ses chiffres roulent dans le sens du changement, les unités d'abord ; le reste glisse pour faire la place. */
export function RollingNumber({ value, format, locale = "fr-FR", duration = 560, announced = false, className = "", ref, ...rest }: RollingNumberProps) {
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
      // Interrompu en route, un chiffre repart de l'endroit exact où il est.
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
    // Une fois posé, le nombre redevient dix nœuds au lieu de cent.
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
  // Les chiffres se lisent toujours de gauche à droite ; la monnaie, elle, se place dans le sens de la langue.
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
