"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type PointerEvent } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface SnapRangeSliderProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  /** One value, or two: the lowest, then the highest. */
  value: readonly number[];
  /** Called with the chosen values: one, or two for an interval. */
  onChange: (value: number[]) => void;
  /** What is being set: “Price per night”. */
  label: string;
  /** Values that hold the handle when it passes nearby. */
  snaps?: readonly number[];
  /** Height of each line, from 0 to 1: a distribution, for example. Without it, the lines are equal. */
  profile?: readonly number[];
  /** Formatting of the values. */
  format?: (value: number) => string;
  /**
   * Number of lines on the ruler. Ignored if `profile` is given.
   * @default 56
   */
  ticks?: number;
  /** Name of the field in a form. With two values, both leave under this name. */
  name?: string;
  disabled?: boolean;
  /**
   * Language of the numbers, when `format` is not given.
   * @default "en-US"
   */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  range: (low: string, high: string) => `${low} to ${high}`,
  low: (name: string) => `${name}, minimum`,
  high: (name: string) => `${name}, maximum`,
};

/** A slider, with one handle or two, on a graduated ruler that rises under the hand and holds at round values. */
export function SnapRangeSlider({ min, max, step = 1, value, onChange, label, snaps = [], profile, format, ticks = 56, name, disabled = false, locale = "en-US", labels, className = "", ref, ...rest }: SnapRangeSliderProps) {
  const words = { ...LABELS, ...labels };
  const write = format ?? ((v: number) => new Intl.NumberFormat(locale).format(v));
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [held, setHeld] = useState<number | null>(null);
  const [stuck, setStuck] = useState(false);
  const span = max - min || 1;
  const at = (v: number) => (v - min) / span;
  const range = value.length > 1;
  const [first = min, second = first] = value;
  const [low, high] = range ? [first, second] : [min, first];
  const bars = profile ?? Array.from({ length: ticks }, () => 0);

  const change = (thumb: number, raw: number, byHand: boolean) => {
    // The mark attracts within 1.6% of the travel, and only under the hand: with the keyboard, every step counts.
    const snap = byHand ? snaps.find((s) => Math.abs(s - raw) / span < 0.016) : undefined;
    setStuck(snap !== undefined);
    let next = snap ?? raw;
    if (range) next = thumb === 0 ? Math.min(next, high) : Math.max(next, low);
    if (next === value[thumb]) return;
    onChange(value.map((v, i) => (i === thumb ? next : v)));
  };

  // A press on the ruler brings the nearest handle, and keeps it in hand.
  const rule = useRef<HTMLDivElement>(null);
  const valueAt = (e: PointerEvent) => {
    const box = rule.current?.getBoundingClientRect();
    if (!box) return min;
    const share = (e.clientX - box.left) / (box.width || 1);
    const placed = getComputedStyle(rule.current as Element).direction === "rtl" ? 1 - share : share;
    return Number(Math.min(max, Math.max(min, min + Math.round((placed * span) / step) * step)).toFixed(6));
  };
  const grab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary || disabled || e.target instanceof HTMLInputElement) return;
    const aim = valueAt(e);
    const thumb = range && (Math.abs(aim - high) < Math.abs(aim - low) || (low === high && aim > high)) ? 1 : 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    root.current?.querySelectorAll<HTMLInputElement>('input[type="range"]')[thumb]?.focus({ preventScroll: true });
    setHeld(thumb);
    change(thumb, aim, true);
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (held !== null && e.currentTarget.hasPointerCapture(e.pointerId)) change(held, valueAt(e), true);
  };

  return (
    <div {...rest} ref={root} className={`select-none ${disabled ? "opacity-45" : ""} ${className}`}>
      <div className="flex items-baseline justify-between gap-4 text-(length:--sr-text-sm)/[1.45]">
        <span className="text-(--sr-ink-2)">{label}</span>
        <output className="font-medium tabular-nums"><bdi>{range ? words.range(write(low), write(high)) : write(high)}</bdi></output>
      </div>
      <div onPointerDown={grab} onPointerMove={drag} onPointerUp={() => setHeld(null)} onPointerCancel={() => setHeld(null)} className="relative mt-3 h-14 touch-pan-y">
        <div ref={rule} aria-hidden="true" className="absolute inset-x-2.5 top-0 bottom-4 flex items-end justify-between">
          {bars.map((share, i) => {
            const place = i / (bars.length - 1);
            const inside = place >= at(low) - 1e-6 && place <= at(high) + 1e-6;
            // Under the hand, the ruler rises around the handle: you see where you are without reading the figure.
            const near = held === null ? 0 : Math.exp(-(((place - at(value[held] ?? low)) * 13) ** 2));
            const height = profile ? 0.12 + share * 0.88 : 0.3 + near * 0.62;
            return <span key={i} className={`${INKED} w-px flex-1 origin-bottom transition-[height,background-color] duration-(--sr-dur-tap) ${profile ? "mx-px max-w-2 rounded-t-[1px]" : "mx-[1.5px] max-w-px"} ${inside ? "bg-(--sr-mark)" : "bg-(--sr-rule-strong)"}`} style={{ height: `${height * 100}%` }} />;
          })}
        </div>
        {snaps.map((s) => (
          <span key={s} aria-hidden="true" className="absolute bottom-0 size-1 -translate-x-1/2 rounded-full bg-(--sr-ink-3) rtl:translate-x-1/2" style={{ insetInlineStart: `calc(0.625rem + ${at(s)} * (100% - 1.25rem))` }} />
        ))}
        {value.map((v, thumb) => (
          <input
            key={thumb}
            type="range"
            min={min}
            max={max}
            step={step}
            value={v}
            name={name}
            disabled={disabled}
            aria-label={range ? (thumb === 0 ? words.low(label) : words.high(label)) : label}
            aria-valuetext={write(v)}
            onPointerDown={() => setHeld(thumb)}
            onPointerUp={() => setHeld(null)}
            onPointerCancel={() => setHeld(null)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHeld(thumb)}
            onBlur={() => setHeld(null)}
            onChange={(e) => change(thumb, Number(e.target.value), e.nativeEvent instanceof InputEvent || !e.currentTarget.matches(":focus-visible"))}
            // The handle on top can still be caught even when the two touch at the end of the travel.
            style={{ zIndex: range && thumb === 0 && at(low) > 0.5 ? 3 : 2 }}
            className={`pointer-events-none absolute inset-x-0 bottom-1 h-6 w-full appearance-none bg-transparent outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[5px] [&::-moz-range-thumb]:border-(--sr-mark) [&::-moz-range-thumb]:bg-(--sr-paper) [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-(--sr-mark) [&::-webkit-slider-thumb]:bg-(--sr-paper) [&::-webkit-slider-thumb]:transition-[border-width,scale] [&::-webkit-slider-thumb]:duration-(--sr-dur-quick) active:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:cursor-grabbing focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-(--sr-mark) ${held === thumb && stuck ? "[&::-webkit-slider-thumb]:border-[8px]" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
