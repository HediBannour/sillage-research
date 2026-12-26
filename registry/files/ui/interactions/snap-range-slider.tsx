"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type PointerEvent } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface SnapRangeSliderProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  /** Une valeur, ou deux : la plus basse, puis la plus haute. */
  value: readonly number[];
  /** Appelé avec les valeurs choisies : une, ou deux pour un intervalle. */
  onChange: (value: number[]) => void;
  /** Ce que l'on règle : « Prix par nuit ». */
  label: string;
  /** Valeurs qui retiennent le curseur quand il passe à côté. */
  snaps?: readonly number[];
  /** Hauteur de chaque trait, de 0 à 1 : une répartition, par exemple. Sans elle, les traits sont égaux. */
  profile?: readonly number[];
  /** Mise en forme des valeurs. */
  format?: (value: number) => string;
  /**
   * Nombre de traits de la règle. Ignoré si `profile` est donné.
   * @default 56
   */
  ticks?: number;
  /** Nom du champ dans un formulaire. Avec deux valeurs, les deux partent sous ce nom. */
  name?: string;
  disabled?: boolean;
  /**
   * Langue des nombres, quand `format` n'est pas donné.
   * @default "fr-FR"
   */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  range: (low: string, high: string) => `${low} à ${high}`,
  low: (name: string) => `${name}, minimum`,
  high: (name: string) => `${name}, maximum`,
};

/** Un curseur, ou deux, sur une règle graduée qui se soulève sous la main et retient aux valeurs rondes. */
export function SnapRangeSlider({ min, max, step = 1, value, onChange, label, snaps = [], profile, format, ticks = 56, name, disabled = false, locale = "fr-FR", labels, className = "", ref, ...rest }: SnapRangeSliderProps) {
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
    // Le repère attire à moins de 1,6 % de la course, et seulement sous la main : au clavier, chaque pas compte.
    const snap = byHand ? snaps.find((s) => Math.abs(s - raw) / span < 0.016) : undefined;
    setStuck(snap !== undefined);
    let next = snap ?? raw;
    if (range) next = thumb === 0 ? Math.min(next, high) : Math.max(next, low);
    if (next === value[thumb]) return;
    onChange(value.map((v, i) => (i === thumb ? next : v)));
  };

  // Un appui sur la règle amène le curseur le plus proche, et le garde en main.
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
            // Sous la main, la règle se soulève autour du curseur : on voit où l'on est sans lire le chiffre.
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
            // Le curseur du haut de pile reste attrapable même quand les deux se touchent en bout de course.
            style={{ zIndex: range && thumb === 0 && at(low) > 0.5 ? 3 : 2 }}
            className={`pointer-events-none absolute inset-x-0 bottom-1 h-6 w-full appearance-none bg-transparent outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[5px] [&::-moz-range-thumb]:border-(--sr-mark) [&::-moz-range-thumb]:bg-(--sr-paper) [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-(--sr-mark) [&::-webkit-slider-thumb]:bg-(--sr-paper) [&::-webkit-slider-thumb]:transition-[border-width,scale] [&::-webkit-slider-thumb]:duration-(--sr-dur-quick) active:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:cursor-grabbing focus-visible:[&::-webkit-slider-thumb]:outline-2 focus-visible:[&::-webkit-slider-thumb]:outline-offset-2 focus-visible:[&::-webkit-slider-thumb]:outline-(--sr-mark) ${held === thumb && stuck ? "[&::-webkit-slider-thumb]:border-[8px]" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
