"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { tick } from "@/lib/sillage/tick";

export interface NumberStepperProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** La quantité. */
  value: number;
  /** Appelé avec la nouvelle quantité, déjà entre `min` et `max`. */
  onChange: (value: number) => void;
  /** Nom du champ, lu et affiché. */
  label: string;
  /** @default 0 */
  min?: number;
  /** @default 99 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Unité écrite après le nombre. */
  unit?: string;
  /**
   * Un son très bref à chaque pas, plus grave en butée.
   * @default false
   */
  sound?: boolean;
  /** Identifiant du champ. */
  id?: string;
  /** Nom du champ dans un formulaire : le nombre part sans mise en forme. */
  name?: string;
  disabled?: boolean;
  /**
   * Langue des nombres, à l'écran comme à la frappe.
   * @default "fr-FR"
   */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  less: (name: string) => `Diminuer ${name}`,
  more: (name: string) => `Augmenter ${name}`,
};

/** Lit un nombre tapé dans la langue choisie : « 1 250,5 » en français, « 1,250.5 » en anglais. */
export function readNumber(text: string, locale: string): number {
  const parts = new Intl.NumberFormat(locale).formatToParts(12_345.6);
  const sign = (type: "group" | "decimal") => parts.find((p) => p.type === type)?.value ?? "";
  const bare = text.replace(/\s/g, "").replaceAll(sign("group").trim() || "\u202f", "").replace(sign("decimal"), ".");
  return bare === "" ? NaN : Number(bare);
}

/** Un nombre que l'on monte, que l'on tient, ou que l'on tape. Maintenu, il accélère. */
export function NumberStepper({ value, onChange, label, min = 0, max = 99, step = 1, unit, sound = false, id, name, disabled = false, locale = "fr-FR", labels, className = "", ...rest }: NumberStepperProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [bump, setBump] = useState({ at: 0, way: 0 });
  const timer = useRef(0);
  const latest = useRef(value);
  /** Le geste en cours a déjà fait des pas : le clic qui le termine n'en ajoute pas. */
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
  // À la souris, le premier pas part à l'appui. Au doigt, il attend le lever : faire défiler la page depuis « + » ne change rien.
  // Tenu, les pas se rapprochent : 400 ms, puis jusqu'à 45 ms.
  const hold = (e: PointerEvent, by: number) => {
    if (e.button !== 0 || !e.isPrimary) return;
    release();
    // Le parent a pu refuser ou plafonner le dernier pas : on repart de ce qu'il affiche.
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
          {/* Le chiffre arrive du côté où il va. En butée, il résiste. */}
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
