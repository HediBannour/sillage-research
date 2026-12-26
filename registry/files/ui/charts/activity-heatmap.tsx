"use client";

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { INKED, writerIn } from "@/lib/sillage/plot";

export interface ActivityDay {
  /** Le jour, écrit « 2026-03-14 ». */
  date: string;
  value: number;
}

export interface ActivityHeatmapProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  title: string;
  /** Un jour par entrée, dans n'importe quel ordre. Les jours absents comptent zéro. */
  data: readonly ActivityDay[];
  /** Mot employé pour une unité, puis plusieurs : « livraison », « livraisons ». */
  unit: readonly [string, string];
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /**
   * Langue des dates et des nombres.
   * @default "fr-FR"
   */
  locale?: string;
  className?: string;
}

interface HeatCell {
  date: string;
  value: number;
}

const LABELS = {
  total: (count: string) => `${count} en tout`,
  less: "Moins",
  more: "Plus",
  empty: "Aucun jour enregistré.",
};

const DAY = 86_400_000;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const HEAT = [0, 28, 50, 74, 100];
const heatOf = (level: number) => (level === 0 ? "var(--sr-lift)" : `color-mix(in oklab, var(--sr-series-1) ${HEAT[level] ?? 100}%, var(--sr-paper))`);

/** Seuils par quarts des jours actifs : une journée exceptionnelle n'écrase pas toutes les autres. */
export function heatSteps(values: readonly number[]): [number, number, number] {
  const active = values.filter((v) => v > 0).sort((a, b) => a - b);
  const cut = (share: number) => active[Math.min(active.length - 1, Math.floor(active.length * share))] ?? 1;
  return [cut(0.25), cut(0.5), cut(0.75)];
}

/** Une année d'activité, un carré par jour. L'intensité suit les habitudes, pas le record. */
export function ActivityHeatmap({ title, data, unit, note, labels, locale = "fr-FR", className = "", ...rest }: ActivityHeatmapProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const grid = useRef<HTMLTableElement>(null);
  const [at, setAt] = useState<string | null>(null);
  const known = new Map(data.map((d) => [d.date, d.value]));
  // Le texte « 2026-03-14 » se range comme la date : ni l'ordre reçu ni un doublon ne décale la grille.
  const dates = [...known.keys()].sort();
  const [first, last] = [dates[0], dates.at(-1)];
  const values = [...known.values()];
  const [q1, q2, q3] = heatSteps(values);
  const level = (v: number) => (v <= 0 ? 0 : v < q1 ? 1 : v < q2 ? 2 : v < q3 ? 3 : 4);
  const total = values.reduce((sum, v) => sum + v, 0);
  const write = writerIn(locale);
  const plural = new Intl.PluralRules(locale);
  const count = (v: number) => `${write(v)} ${plural.select(v) === "one" ? unit[0] : unit[1]}`;
  if (!first || !last) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
        <figcaption className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  const wholeDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const shortMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  // La semaine commence le lundi.
  const start = utc(first) - ((new Date(utc(first)).getUTCDay() + 6) % 7) * DAY;
  const weeks = Math.floor((utc(last) - start) / DAY / 7) + 1;
  const cell = (week: number, day: number): HeatCell | null => {
    const time = start + (week * 7 + day) * DAY;
    if (time < utc(first) || time > utc(last)) return null;
    const date = new Date(time).toISOString().slice(0, 10);
    return { date, value: known.get(date) ?? 0 };
  };
  const months = Array.from({ length: weeks }, (_, w) => new Date(start + w * 7 * DAY + 3 * DAY));
  const shown = at ?? last;
  const move = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    const to = e.key === "Home" ? utc(first) : e.key === "End" ? utc(last) : by === undefined ? null : utc(shown) + by * DAY;
    if (to === null) return;
    e.preventDefault();
    if (to < utc(first) || to > utc(last)) return;
    const date = new Date(to).toISOString().slice(0, 10);
    setAt(date);
    grid.current?.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus();
  };
  return (
    <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p aria-hidden="true" className="text-(--sr-ink-2) tabular-nums"><bdi>{at ? `${wholeDate.format(utc(at))}\u00a0: ${count(known.get(at) ?? 0)}` : words.total(count(total))}</bdi></p>
      </div>
      <div className="relative mt-4 overflow-x-auto pb-1" dir="ltr">
        <table ref={grid} role="grid" aria-labelledby={id} className={`w-full border-separate border-spacing-[3px] text-(length:--sr-text-xs)/[1.4] transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(-10%_-2%)] starting:[clip-path:inset(-10%_102%_-10%_-2%)] ${INKED}`} onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)} onKeyDown={move}>
          <thead aria-hidden="true">
            <tr>
              <td className="w-8" />
              {months.map((m, w) => {
                const fresh = w === 0 || m.getUTCMonth() !== months[w - 1]?.getUTCMonth();
                return <td key={w} className="h-4 text-(--sr-ink-2)">{fresh && w < weeks - 1 && <span className="absolute -translate-y-2 whitespace-nowrap">{shortMonth.format(m)}</span>}</td>;
              })}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 7 }, (_, d) => (
              <tr key={d}>
                <td aria-hidden="true" className="pe-1.5 text-end leading-none text-(--sr-ink-2)">{d % 2 === 0 && shortDay.format(start + d * DAY)}</td>
                {Array.from({ length: weeks }, (_, w) => {
                  const c = cell(w, d);
                  if (!c) return <td key={w} />;
                  return (
                    <td
                      key={w}
                      data-date={c.date}
                      tabIndex={c.date === shown ? 0 : -1}
                      aria-label={`${wholeDate.format(utc(c.date))}, ${count(c.value)}`}
                      onPointerEnter={() => setAt(c.date)}
                      onFocus={() => setAt(c.date)}
                      className="h-3 min-w-2 rounded-[3px] outline-(--sr-mark) hover:outline-2 focus-visible:outline-2"
                      style={{ background: heatOf(level(c.value)) }}
                    />
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p aria-hidden="true" className="mt-3 flex items-center justify-end gap-1 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
        <span className="pe-1">{words.less}</span>
        {HEAT.map((mix, n) => <span key={mix} className={`size-3 rounded-[3px] ${INKED}`} style={{ background: heatOf(n) }} />)}
        <span className="ps-1">{words.more}</span>
      </p>
      {note && <p className="mt-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
