"use client";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { INKED, writerIn } from "@/lib/sillage/plot";

export interface ShareDatum {
  label: string;
  value: number;
  /** Detail under the name. */
  hint?: string;
}

export interface ShareBarProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** What the bar shares out, written as a sentence. */
  title: string;
  /** The parts, in any order: they are sorted from largest to smallest. */
  data: readonly ShareDatum[];
  /** True: the parts have come down to their own line, to be compared. Without it, the component remembers it on its own. */
  compared?: boolean;
  /** Called when the person goes from the whole to the parts, or the other way around. */
  onComparedChange?: (compared: boolean) => void;
  /**
   * Parts separated at the start, when the component holds this state itself.
   * @default false
   */
  defaultCompared?: boolean;
  /**
   * Number of rows. Beyond it, the smallest parts go into “Others”, which names them.
   * @default 6
   */
  room?: number;
  /** Writes the quantities. By default, the number as the language writes it. */
  format?: (value: number) => string;
  /** Origin of the data. */
  note?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  view: "View",
  whole: "Whole",
  compare: "Compare",
  others: (count: number) => `Other (${count})`,
  total: (value: string) => `Total: ${value}`,
  tiny: "< 1",
  empty: "Nothing to share out yet.",
};

/**
 * Whole shares whose sum is exactly 100: they are rounded down, then the largest remainders receive the missing points.
 * Three thirds give 34, 33 and 33, never 99.
 */
export function sharesOf(values: readonly number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const whole = exact.map(Math.floor);
  const order = exact.map((_, i) => i).sort((a, b) => (exact[b] ?? 0) - (whole[b] ?? 0) - ((exact[a] ?? 0) - (whole[a] ?? 0)));
  const missing = 100 - whole.reduce((sum, v) => sum + v, 0);
  order.slice(0, missing).forEach((i) => (whole[i] = (whole[i] ?? 0) + 1));
  return whole;
}

const EASE = "cubic-bezier(0.65, 0.05, 0.36, 1)";

/** A whole and its parts. To compare them, each one comes down to its own line, without changing length. */
export function ShareBar({ title, data, compared, onComparedChange, defaultCompared = false, room = 6, format, note, labels, locale = "en-US", className = "", ref, ...rest }: ShareBarProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const reduced = useReducedMotion(root);
  const [inner, setInner] = useState(defaultCompared);
  const apart = compared ?? inner;
  const [at, setAt] = useState<number | null>(null);
  // On arriving on the page everything is in place; the texts only wait for the parts after a change of view.
  const [turned, setTurned] = useState(false);
  const write = format ?? writerIn(locale);

  const ranked = data.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const folded = ranked.length > room ? ranked.slice(room - 1) : [];
  const total = ranked.reduce((sum, d) => sum + d.value, 0);
  const parts = folded.length
    ? [...ranked.slice(0, room - 1), { label: words.others(folded.length), value: folded.reduce((sum, d) => sum + d.value, 0), hint: folded.map((d) => d.label).join(", ") }]
    : ranked;
  const shares = sharesOf(parts.map((p) => p.value));
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  // A part that exists is never “0%”.
  const say = (i: number) => (shares[i] ? percent.format((shares[i] ?? 0) / 100) : percent.formatToParts(0).map((p) => (p.type === "integer" ? words.tiny : p.value)).join(""));

  // Where each part was: it starts from there to join its new place.
  const before = useRef<DOMRect[]>([]);
  const pieces = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-piece]") ?? [])];
  const turn = (next: boolean) => {
    if (next === apart) return;
    before.current = pieces().map((p) => p.getBoundingClientRect());
    setInner(next);
    setTurned(true);
    onComparedChange?.(next);
  };
  useLayoutEffect(() => {
    const from = before.current;
    before.current = [];
    if (reduced || from.length === 0) return;
    pieces().forEach((piece, i) => {
      const was = from[i];
      const now = piece.getBoundingClientRect();
      if (!was || !now.width) return;
      piece.animate([{ transformOrigin: "0 0", transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.width / now.width}, ${was.height / now.height})` }, { transformOrigin: "0 0", transform: "none" }], {
        duration: 420,
        delay: i * 28,
        easing: EASE,
        fill: "backwards",
      });
    });
  }, [apart, reduced]);

  if (parts.length === 0) {
    return (
      <figure {...rest} ref={root} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  const paint = (i: number) => (folded.length && i === parts.length - 1 ? "bg-(--sr-series-0)" : "bg-(--sr-series-1)");
  const fade = (i: number) => (at === null || at === i ? "" : "opacity-35");
  const size = (i: number) => `${((parts[i]?.value ?? 0) / total) * 100}`;
  return (
    <figure {...rest} ref={root} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
        <fieldset className="flex gap-4 text-(--sr-ink-2)">
          <legend className="sr-only">{words.view}</legend>
          {([false, true] as const).map((mode) => (
            <label key={String(mode)} className="flex min-h-8 cursor-pointer items-center underline decoration-transparent underline-offset-4 hover:text-(--sr-ink) has-checked:text-(--sr-ink) has-checked:decoration-current has-focus-visible:outline-2 has-focus-visible:outline-(--sr-mark)">
              <input type="radio" name={id} checked={apart === mode} onChange={() => turn(mode)} className="sr-only" />
              {mode ? words.compare : words.whole}
            </label>
          ))}
        </fieldset>
      </div>
      {/* Everything the bar shows is written in the list: it is only there for the eye. */}
      <div aria-hidden="true" className={`@container relative mt-4 h-14 rounded-(--sr-radius-inner) outline-1 -outline-offset-1 outline-dashed transition-[outline-color] duration-(--sr-dur-slow) ${apart ? "outline-(--sr-edge)" : "outline-transparent"}`}>
        <p className={`absolute inset-0 flex items-center px-3 text-(--sr-ink-2) transition-opacity duration-(--sr-dur-base) ${apart ? "delay-(--sr-dur-base)" : "opacity-0"}`}><bdi>{words.total(write(total))}</bdi></p>
        {!apart && (
          <div className={`absolute inset-0 flex ${turned ? "" : "transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(0)] starting:[clip-path:inset(0_100%_0_0)] rtl:starting:[clip-path:inset(0_0_0_100%)]"}`}>
            {parts.map((part, i) => (
              <span key={part.label} className="shrink-0 pe-0.5 last:pe-0" style={{ width: `${size(i)}%` }} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)}>
                <span data-piece="" className={`relative block h-full overflow-clip rounded-[2px] transition-opacity duration-(--sr-dur-quick) ${i === 0 ? "rounded-s-(--sr-radius-inner)" : ""} ${i === parts.length - 1 ? "rounded-e-(--sr-radius-inner)" : ""} ${paint(i)} ${INKED} ${fade(i)}`}>
                  {/* Nothing is cut off: the width of the part decides whether its name and percentage are written, the percentage alone, or nothing. */}
                  {!(folded.length && i === parts.length - 1) && (
                    <span className={`absolute inset-y-0 start-0 flex flex-col justify-center overflow-clip leading-tight whitespace-nowrap text-(--sr-paper) ${turned ? "transition-opacity delay-(--sr-dur-base) duration-(--sr-dur-base) starting:opacity-0" : ""}`} style={{ width: `clamp(0px, (${size(i)}cqw - 4ch - 1.5rem) * 9999, 100%)` }}>
                      <span className="overflow-clip ps-3" style={{ height: `clamp(0px, (${size(i)}cqw - ${part.label.length * 0.86}ch - 1.5rem) * 9999, 1.25em)` }}>{part.label}</span>
                      <span className="ps-3 font-medium tabular-nums"><bdi>{say(i)}</bdi></span>
                    </span>
                  )}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
      <ul className="mt-3">
        {parts.map((part, i) => (
          <li key={part.label} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(4.5rem,auto)] items-baseline gap-x-4 pt-2.5 pb-3">
            <span className="min-w-0">
              <span className="block truncate">{part.label}</span>
              {part.hint && <span className="block truncate text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{part.hint}</span>}
            </span>
            <span className="font-medium tabular-nums"><bdi>{say(i)}</bdi></span>
            <span className="text-end text-(--sr-ink-2) tabular-nums"><bdi>{write(part.value)}</bdi></span>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 border-b border-(--sr-rule)" />
            {apart && <span aria-hidden="true" data-piece="" className={`absolute start-0 bottom-0 h-1.5 rounded-t-[2px] rounded-e-[2px] transition-opacity duration-(--sr-dur-quick) ${paint(i)} ${INKED} ${fade(i)}`} style={{ width: `calc(${size(i)}% - ${i === parts.length - 1 ? 0 : 2}px)` }} />}
          </li>
        ))}
      </ul>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
