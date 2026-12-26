"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { tick } from "@/lib/sillage/tick";

export interface NumberStepperProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** The quantity. */
  value: number;
  /** Called with the new quantity, already between `min` and `max`. */
  onChange: (value: number) => void;
  /** Name of the field, read and displayed. */
  label: string;
  /** @default 0 */
  min?: number;
  /** @default 99 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Unit written after the number. */
  unit?: string;
  /**
   * A very brief sound at each step, lower at the limit.
   * @default false
   */
  sound?: boolean;
  /** Identifier of the field. */
  id?: string;
  /** Name of the field in a form: the number leaves without formatting. */
  name?: string;
  disabled?: boolean;
  /**
   * Language of the numbers, on screen as well as when typing.
   * @default "en-US"
   */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  less: (name: string) => `Decrease ${name}`,
  more: (name: string) => `Increase ${name}`,
};

/** Reads a number typed in the chosen language: “1 250,5” in French, “1,250.5” in English. */
export function readNumber(text: string, locale: string): number {
  const parts = new Intl.NumberFormat(locale).formatToParts(12_345.6);
  const sign = (type: "group" | "decimal") => parts.find((p) => p.type === type)?.value ?? "";
  const bare = text.replace(/\s/g, "").replaceAll(sign("group").trim() || "\u202f", "").replace(sign("decimal"), ".");
  return bare === "" ? NaN : Number(bare);
}

/** A number you raise, hold, or type. Held, it speeds up. */
export function NumberStepper({ value, onChange, label, min = 0, max = 99, step = 1, unit, sound = false, id, name, disabled = false, locale = "en-US", labels, className = "", ...rest }: NumberStepperProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [bump, setBump] = useState({ at: 0, way: 0 });
  const timer = useRef(0);
  const latest = useRef(value);
  /** The gesture in progress has already made steps: the click that ends it adds none. */
  const stepped = useRef(false);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(n);

  const fit = (n: number) => Math.min(max, Math.max(min, Math.round((n - min) / step) * step + min));
  const move = (by: number) => {
    const next = Number(fit(latest.current + by).toFixed(6));
    const stuck = next === latest.current;
    setBump((b) => ({ at: b.at + 1, way: stuck ? 0 : Math.sign(by) }));
    if (sound) tick(stuck ? "end" : "step");
    if (stuck) return false;
    latest.current = next;
    onChange(next);
    return true;
  };
  const release = () => clearTimeout(timer.current);
  // With the mouse, the first step leaves on press. With a finger, it waits for release: scrolling the page from “+” changes nothing.
  // Held, the steps come closer together: 400 ms, then down to 45 ms.
  const hold = (e: PointerEvent, by: number) => {
    if (e.button !== 0 || !e.isPrimary) return;
    release();
    // The parent may have refused or capped the last step: we start again from what it displays.
    latest.current = value;
    stepped.current = e.pointerType === "mouse";
    if (stepped.current && !move(by)) return;
    let gap = 400;
    const again = () => {
      stepped.current = true;
      if (!move(by)) return;
      gap = Math.max(45, gap === 400 ? 140 : gap * 0.88);
      timer.current = window.setTimeout(again, gap);
    };
    timer.current = window.setTimeout(again, gap);
  };
  const press = (by: number) => {
    if (stepped.current) stepped.current = false;
    else {
      latest.current = value;
      move(by);
    }
  };
  const commit = () => {
    if (draft === null) return;
    const typed = readNumber(draft, locale);
    if (Number.isFinite(typed)) onChange(Number(fit(typed).toFixed(6)));
    setDraft(null);
  };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key];
    if (by !== undefined) {
      e.preventDefault();
      setDraft(null);
      latest.current = value;
      move(by);
    } else if (e.key === "Enter") commit();
    else if (e.key === "Escape" && draft !== null) {
      e.preventDefault();
      e.stopPropagation();
      setDraft(null);
    }
  };

  const side = (by: number, title: string, path: string) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={title}
      disabled={disabled || (by < 0 ? value <= min : value >= max)}
      onPointerDown={(e) => hold(e, by)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => press(by)}
      className="grid w-11 touch-manipulation place-items-center text-(--sr-ink-2) select-none hover:bg-(--sr-lift) hover:text-(--sr-ink) active:bg-(--sr-rule) disabled:text-(--sr-ink-3) disabled:opacity-50"
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d={path} /></svg>
    </button>
  );
  return (
    <div {...rest} className={`flex items-center justify-between gap-6 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <label htmlFor={id ?? own} className="font-medium">{label}</label>
      <div className="flex h-11 overflow-hidden rounded-(--sr-radius-control) border border-(--sr-edge) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sr-mark)">
        {side(-step, words.less(label), "M3.5 8h9")}
        <span className="relative grid min-w-16 place-items-center overflow-hidden border-x border-(--sr-rule) px-2">
          <input
            id={id ?? own}
            role="spinbutton"
            aria-valuenow={value}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuetext={unit ? `${show(value)} ${unit}` : undefined}
            inputMode={Number.isInteger(step) && Number.isInteger(min) ? "numeric" : "decimal"}
            autoComplete="off"
            disabled={disabled}
            value={draft ?? show(value)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={keys}
            className={`col-start-1 row-start-1 field-sizing-content max-w-24 min-w-8 bg-transparent text-center text-(length:--sr-text-base)/[1.55] tabular-nums outline-none ${draft === null ? "text-transparent caret-transparent" : ""}`}
          />
          {/* The digit arrives from the side it is heading for. At the limit, it resists. */}
          {draft === null && (
            <span
              key={bump.at}
              aria-hidden="true"
              style={{ "--from": bump.way === 0 ? "0px" : `calc(var(--sr-shift-3) * ${bump.way})` } as CSSProperties}
              className={`pointer-events-none col-start-1 row-start-1 text-(length:--sr-text-base)/[1.55] tabular-nums transition-[translate,opacity] duration-(--sr-dur-base) ease-(--sr-ease-enter) starting:translate-y-(--from) starting:opacity-40 ${disabled ? "opacity-50" : ""}`}
            >
              {show(value)}
              {unit && <span className="ps-1 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{unit}</span>}
            </span>
          )}
        </span>
        {side(step, words.more(label), "M3.5 8h9M8 3.5v9")}
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      </div>
    </div>
  );
}
