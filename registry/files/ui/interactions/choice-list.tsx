"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { INKED } from "@/lib/sillage/plot";

export interface Choice {
  value: string;
  label: string;
  /** Ce qui aide à choisir. */
  hint?: string;
  /** Prix, durée, nombre : écrit au bout de la ligne. */
  note?: string;
  disabled?: boolean;
}

export interface ChoiceListProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Ce que l'on choisit, visible. */
  label: string;
  /** Les lignes à cocher. */
  options: readonly Choice[];
  /** Les valeurs cochées. */
  value: readonly string[];
  /** Les choix, toujours dans l'ordre de la liste. */
  onChange: (value: string[]) => void;
  /** Nombre de choix permis. Au-delà, la pièce dit d'en retirer un. */
  max?: number;
  /**
   * Ligne « Tout cocher » en tête. Absente quand `max` est donné.
   * @default true
   */
  all?: boolean;
  /** Nom des cases dans un formulaire. */
  name?: string;
  disabled?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  all: "Tout cocher",
  count: (count: number, total: number) => `${count} sur ${total}`,
  room: (count: number, max: number) => `${count} sur ${max} au plus`,
  full: (max: number) => (max > 1 ? `Pas plus de ${max}. Décochez-en un pour changer.` : "Un seul. Décochez-le pour changer."),
};

/** Le nouveau choix quand on passe de la ligne `from` à la ligne `to` : tout ce qui est entre les deux prend le même état. */
export function sweep(options: readonly Choice[], before: readonly string[], from: number, to: number, on: boolean, max = Infinity): string[] {
  const kept = new Set(before);
  const way = to < from ? -1 : 1;
  for (let i = from; i !== to + way; i += way) {
    const option = options[i];
    if (!option || option.disabled) continue;
    if (!on) kept.delete(option.value);
    else if (kept.size < max) kept.add(option.value);
  }
  return options.filter((o) => kept.has(o.value)).map((o) => o.value);
}

const Tick = ({ on, part = false, late = 0 }: { on: boolean; part?: boolean; late?: number }) => (
  <span aria-hidden="true" className={`grid size-[1.125rem] shrink-0 place-items-center rounded-[5px] border transition-colors duration-(--sr-dur-quick) ${INKED} ${on || part ? "border-(--sr-mark) bg-(--sr-mark) text-(--sr-on-mark)" : "border-(--sr-edge) bg-(--sr-paper)"}`} style={{ transitionDelay: `${late}ms` }}>
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path
        pathLength={1}
        d={part ? "M4 8h8" : "M3.4 8.4l3 3 6.2-6.8"}
        strokeDasharray="1.2"
        className="transition-[stroke-dashoffset] duration-(--sr-dur-base) ease-(--sr-ease-enter) motion-reduce:transition-none"
        style={{ strokeDashoffset: on || part ? 0 : 1.2, transitionDelay: `${late}ms` }}
      />
    </svg>
  </span>
);

/** Des cases à cocher. On en coche dix comme une : en glissant le long de la liste, ou de l'une à l'autre avec Majuscule. */
export function ChoiceList({ label, options, value, onChange, max, all = true, name, disabled = false, labels, className = "", ref, ...rest }: ChoiceListProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const head = useRef<HTMLInputElement>(null);
  /** Le geste en cours : d'où il part, l'état qu'il donne, et le choix d'avant, rendu aux lignes que l'on quitte. */
  const brush = useRef<{ from: number; to: number; on: boolean; before: readonly string[] } | null>(null);
  /** La dernière ligne touchée : Majuscule va d'elle à la suivante. */
  const [anchor, setAnchor] = useState<number | null>(null);
  const [refused, setRefused] = useState(false);
  /** Vrai juste après « Tout cocher » : les coches se dessinent l'une après l'autre. */
  const [wave, setWave] = useState(false);

  const open = options.filter((o) => !o.disabled);
  const count = options.filter((o) => value.includes(o.value)).length;
  const full = open.length > 0 && open.every((o) => value.includes(o.value));
  const some = count > 0 && !full;
  const limit = max ?? Infinity;
  useEffect(() => {
    if (head.current) head.current.indeterminate = some;
  });

  const apply = (from: number, to: number, on: boolean, before: readonly string[]) => {
    const wanted = sweep(options, before, from, to, on);
    const next = sweep(options, before, from, to, on, limit);
    setWave(false);
    setRefused(next.length < wanted.length);
    if (next.join("\n") !== value.join("\n")) onChange(next);
  };
  const flip = (row: number, far: boolean) => {
    const option = options[row];
    if (!option) return;
    apply(far && anchor !== null ? anchor : row, row, !value.includes(option.value), value);
    setAnchor(row);
  };
  const rowAt = (event: PointerEvent) => {
    const under = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-row]");
    return under && root.current?.contains(under) ? Number(under.dataset.row) : null;
  };
  const press = (event: PointerEvent, row: number) => {
    const option = options[row];
    if (event.button !== 0 || !event.isPrimary || event.shiftKey || disabled || !option || option.disabled) return;
    // Au doigt, la liste défile. Seule la colonne des cases se laisse parcourir.
    if (event.pointerType !== "mouse" && !(event.target as Element).closest("[data-tick]")) return;
    brush.current = { from: row, to: row, on: !value.includes(option.value), before: value };
  };
  const drag = (event: PointerEvent) => {
    const stroke = brush.current;
    if (!stroke) return;
    if (event.buttons === 0) return void (brush.current = null);
    const row = rowAt(event);
    if (row === null || row === stroke.to) return;
    stroke.to = row;
    apply(stroke.from, row, stroke.on, stroke.before);
    setAnchor(row);
  };
  /** Après un glissement, le clic du navigateur ne doit pas rebasculer la première case. */
  const [swept, setSwept] = useState(false);
  const stop = () => {
    const stroke = brush.current;
    brush.current = null;
    if (stroke && stroke.to !== stroke.from) {
      setSwept(true);
      setTimeout(() => setSwept(false));
    }
  };

  const keys = (event: KeyboardEvent<HTMLInputElement>, row: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    let next = row + step;
    while (options[next]?.disabled) next += step;
    const option = options[row];
    if (!options[next] || !option) return;
    // Majuscule et une flèche : la ligne suivante prend l'état de celle-ci.
    if (event.shiftKey) apply(row, next, value.includes(option.value), value);
    setAnchor(next);
    root.current?.querySelector<HTMLInputElement>(`[data-row="${next}"] input`)?.focus();
  };

  const row = "flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 select-none has-disabled:cursor-default has-disabled:opacity-50";
  return (
    <div {...rest} ref={root} role="group" aria-labelledby={`${id}-label`} className={`@container [:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-4 px-3">
        <span id={`${id}-label`} className="font-medium">{label}</span>
        <bdi className={`tabular-nums ${refused ? "font-medium text-(--sr-warn)" : "text-(--sr-ink-2)"}`}>{max === undefined ? words.count(count, options.length) : words.room(count, max)}</bdi>
      </div>
      {all && max === undefined && open.length > 1 && (
        <label className={`${row} rounded-(--sr-radius-control) text-(--sr-ink-2) hover:text-(--sr-ink) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--sr-mark)`}>
          <input
            ref={head}
            type="checkbox"
            checked={full}
            disabled={disabled}
            onChange={() => {
              setWave(true);
              setRefused(false);
              onChange(options.filter((o) => (o.disabled ? value.includes(o.value) : !full)).map((o) => o.value));
            }}
            className="sr-only"
          />
          <Tick on={full} part={some} />
          {words.all}
        </label>
      )}
      <div onPointerMove={drag} onPointerUp={stop} onPointerCancel={() => (brush.current = null)} onClickCapture={(e) => swept && (e.preventDefault(), e.stopPropagation())}>
        {options.map((option, i) => {
          const on = value.includes(option.value);
          const above = options[i - 1];
          const below = options[i + 1];
          // Des lignes cochées qui se suivent ne font qu'un bloc.
          const joined = `${on && above && value.includes(above.value) ? "" : "rounded-t-(--sr-radius-control)"} ${on && below && value.includes(below.value) ? "" : "rounded-b-(--sr-radius-control)"}`;
          return (
            <label
              key={option.value}
              data-row={i}
              onPointerDown={(e) => press(e, i)}
              // Firefox ne coche rien quand on clique un nom avec Majuscule : la pièce s'en charge partout.
              onClick={(e) => e.shiftKey && !disabled && !option.disabled && (e.preventDefault(), flip(i, true))}
              className={`${row} transition-[background-color,border-radius] duration-(--sr-dur-quick) has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-(--sr-mark) ${joined} ${on ? "bg-(--sr-mark-wash)" : "has-enabled:hover:bg-(--sr-lift)"}`}
            >
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={on}
                disabled={disabled || option.disabled}
                onChange={() => flip(i, false)}
                onKeyDown={(e) => keys(e, i)}
                className="sr-only"
              />
              <span data-tick="" className="-my-2 -ms-3 grid touch-none place-items-center self-stretch ps-3 pointer-coarse:-me-3 pointer-coarse:pe-3">
                <Tick on={on} late={wave ? Math.min(i, 14) * 22 : 0} />
              </span>
              <span className="min-w-0 flex-1 items-baseline justify-between gap-4 @sm:flex">
                {option.label}
                {option.hint && <span className="block text-(--sr-ink-2) @max-sm:text-(length:--sr-text-xs)/[1.4]"><bdi>{option.hint}</bdi></span>}
              </span>
              {option.note && <bdi className="shrink-0 text-(--sr-ink-2) tabular-nums">{option.note}</bdi>}
            </label>
          );
        })}
      </div>
      {max !== undefined && <p role="status" className="mt-1.5 min-h-5 px-3 text-(length:--sr-text-xs)/[1.4] text-(--sr-warn)">{refused ? words.full(max) : ""}</p>}
    </div>
  );
}
