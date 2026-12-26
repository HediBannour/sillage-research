"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface FluidSegmentedControlProps<T extends string = string> extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Options, de largeurs libres. Au-delà de cinq, préférer une liste. */
  options: readonly SegmentOption<T>[];
  /** La valeur choisie. */
  value: T;
  /** Appelé avec la valeur choisie, au relâcher. */
  onChange: (value: T) => void;
  /** Nom du réglage, lu par les lecteurs d'écran. */
  label: string;
  /** Nom du champ dans un formulaire : la valeur choisie part avec lui. */
  name?: string;
  /** Bloque tous les choix. */
  disabled?: boolean;
  /**
   * Hauteur : 40 px ou 32 px.
   * @default "md"
   */
  size?: "md" | "sm";
  className?: string;
}

/** Enregistre les deux bords comme des longueurs : chacun peut alors avoir sa propre durée. */
function registerEdges() {
  for (const name of ["--seg-start", "--seg-end"]) {
    try {
      CSS.registerProperty({ name, syntax: "<length>", inherits: true, initialValue: "0px" });
    } catch {
      // Déjà enregistrée, ou non prise en charge : l'indicateur se place sans s'étirer.
    }
  }
}

/** La rangée et son échelle : dans une fenêtre qui s'ouvre en grandissant, un pixel de l'écran n'est pas un pixel de la rangée. */
function frameOf(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  return { box, scale: box.width / el.offsetWidth || 1, rtl: getComputedStyle(el).direction === "rtl" };
}

interface Edges {
  start: number;
  end: number;
}

/** Choix exclusif : la sélection s'étire vers sa cible, et se fait glisser au doigt. */
export function FluidSegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  label,
  name,
  disabled = false,
  size = "md",
  className = "",
  ref,
  ...rest
}: FluidSegmentedControlProps<T>) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<(Edges & { moved: boolean }) | null>(null);
  /** Seul un choix s'anime. Au chargement, au changement de police ou de largeur, la sélection est simplement à sa place. */
  const put = (next: Edges | undefined, moved: boolean) =>
    setEdges((old) => {
      if (!next) return null;
      return old && old.start === next.start && old.end === next.end ? old : { ...next, moved };
    });
  const [back, setBack] = useState(false);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => frame.current as HTMLDivElement, []);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const index = Math.max(0, options.findIndex((o) => o.value === value));

  /** Bords de chaque segment, mesurés depuis le début de la ligne (droite en RTL). */
  const measure = (): Edges[] => {
    const el = track.current;
    if (!el) return [];
    const { box, scale, rtl } = frameOf(el);
    return [...el.querySelectorAll<HTMLElement>('[role="radio"]')].map((node) => {
      const b = node.getBoundingClientRect();
      const [left, right] = [(b.left - box.left) / scale, (box.right - b.right) / scale];
      return rtl ? { start: right, end: left } : { start: left, end: right };
    });
  };

  useEffect(registerEdges, []);
  const shown = useRef(index);
  useLayoutEffect(() => {
    const place = (moved: boolean) => {
      // Plus large que son conteneur, la rangée défile : le choix courant reste visible.
      const box = frame.current?.getBoundingClientRect();
      const node = track.current?.querySelectorAll('[role="radio"]')[index]?.getBoundingClientRect();
      if (frame.current && box && node) frame.current.scrollLeft += Math.min(0, node.left - box.left - 2) + Math.max(0, node.right - box.right + 2);
      put(measure()[index], moved);
    };
    place(shown.current !== index);
    shown.current = index;
    const observer = new ResizeObserver(() => place(false));
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [index, options]);

  const pick = (next: number) => {
    const option = options[next];
    if (!option || disabled || option.disabled || next === index) return;
    setBack(next < index);
    onChange(option.value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const rtl = track.current ? getComputedStyle(track.current).direction === "rtl" : false;
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    for (let i = 1; i <= options.length; i++) {
      const next = (index + step * i + options.length * i) % options.length;
      if (options[next]?.disabled) continue;
      pick(next);
      track.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
      return;
    }
  };

  /** Pendant le glissement, l'indicateur suit le doigt et prend la largeur du segment survolé. */
  const follow = (clientX: number): number => {
    const el = track.current;
    const all = measure();
    if (!el || all.length === 0) return index;
    const { box, scale, rtl } = frameOf(el);
    const full = box.width / scale;
    const x = Math.min(full, Math.max(0, (rtl ? box.right - clientX : clientX - box.left) / scale));
    const near = all.reduce((best, e, i) => {
      const gap = (j: Edges | undefined) => (j ? Math.abs((j.start + full - j.end) / 2 - x) : Infinity);
      return gap(e) < gap(all[best]) && !options[i]?.disabled ? i : best;
    }, index);
    const target = all[near];
    if (target) {
      const width = full - target.start - target.end;
      const inset = all[0]?.start ?? 0;
      const start = Math.min(full - width - inset, Math.max(inset, x - width / 2));
      put({ start, end: full - start - width }, false);
    }
    return near;
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.button === 0 && event.isPrimary && !disabled) drag.current = { x: event.clientX, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    // Relâché hors de la rangée avant d'avoir glissé : personne ne tient plus la sélection.
    if (d && event.buttons === 0) return leave();
    if (!d || (!d.moved && Math.abs(event.clientX - d.x) < 5)) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    follow(event.clientX);
  };
  /** Geste abandonné, ou repris par le système : la sélection revient où elle était. */
  const leave = () => {
    const moved = drag.current?.moved;
    drag.current = null;
    setDragging(false);
    if (moved) put(measure()[index], true);
  };
  const onPointerUp = (event: PointerEvent) => {
    const moved = drag.current?.moved;
    drag.current = null;
    setDragging(false);
    if (!moved) return;
    const near = follow(event.clientX);
    if (near === index) put(measure()[index], true);
    else pick(near);
  };

  const cell = `flex items-center justify-center gap-2 font-medium whitespace-nowrap pointer-coarse:min-h-10 ${size === "md" ? "min-h-9 px-4 text-(length:--sr-text-sm)/[1.45]" : "min-h-7 px-3 text-(length:--sr-text-xs)/[1.4]"}`;
  const lead = "calc(var(--sr-dur-base) * 0.75) var(--sr-ease-enter)";
  const trail = "calc(var(--sr-dur-base) * 1.5) var(--sr-ease-enter)";
  return (
    <div {...rest} ref={frame} className={`inline-flex [:where(&)]:max-w-full overflow-x-auto rounded-(--sr-radius-control) [scrollbar-width:none] ${className}`}>
      <div
        ref={track}
        role="radiogroup"
        aria-label={label}
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={leave}
        className="relative inline-flex shrink-0 touch-pan-y rounded-(--sr-radius-control) bg-(--sr-card) p-0.5 select-none"
        style={{
          ["--seg-start" as string]: `${edges?.start ?? 0}px`,
          ["--seg-end" as string]: `${edges?.end ?? 0}px`,
          transition: dragging || !edges?.moved ? "none" : `--seg-start ${back ? lead : trail}, --seg-end ${back ? trail : lead}`,
        }}
      >
        {options.map((option, i) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={i === index}
            disabled={disabled || option.disabled}
            tabIndex={i === index ? 0 : -1}
            onClick={() => !dragging && pick(i)}
            className={`${cell} rounded-[calc(var(--sr-radius-control)-2px)] text-(--sr-ink-2) outline-(--sr-mark) hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-45`}
          >
            {option.icon}
            {option.label}
          </button>
        ))}
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        {/* Copie aux couleurs de la sélection, découpée par les deux bords */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex bg-(--sr-mark) p-0.5 text-(--sr-on-mark) forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] [clip-path:inset(2px_var(--seg-end)_2px_var(--seg-start)_round_calc(var(--sr-radius-control)-2px))] rtl:[clip-path:inset(2px_var(--seg-start)_2px_var(--seg-end)_round_calc(var(--sr-radius-control)-2px))]"
          style={{ visibility: edges ? "visible" : "hidden" }}
        >
          {options.map((option) => (
            <span key={option.value} className={cell}>
              {option.icon}
              {option.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
