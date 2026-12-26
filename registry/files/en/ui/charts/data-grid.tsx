"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { INKED, writerIn } from "@/lib/sillage/plot";

export interface GridColumn<T> {
  id: string;
  label: string;
  /** The raw value: it is used for sorting and for the sum. `null` when it is missing: the row goes to the end, whatever the direction. */
  value: (row: T) => string | number | null;
  /** What is displayed, when the raw value is not enough. */
  show?: (row: T) => ReactNode;
  /** Writes a number in its unit. Also used for the sum of the selection. */
  format?: (value: number) => string;
  /** Draws the value behind the number, on the scale of the column. */
  bar?: boolean;
  /** Adds up this column in the footer when rows are chosen. */
  sum?: boolean;
}

export interface DataGridProps<T extends { id: string }> extends Omit<ComponentProps<"div">, "children"> {
  /** Name of the table. */
  label: string;
  /** The columns: their title, the value used for sorting, and what is displayed. */
  columns: readonly GridColumn<T>[];
  /** The rows. The table sorts them without changing your list. */
  rows: readonly T[];
  /** Starting sort. */
  defaultSort?: { column: string; down: boolean };
  /** Rows chosen at the start. */
  defaultSelected?: readonly string[];
  /** Reports every change of selection. */
  onSelectedChange?: (ids: string[]) => void;
  /** What can be done with the chosen rows: these buttons appear in the footer. */
  actions?: (rows: readonly T[]) => ReactNode;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /**
   * Language of the sorting and of the numbers.
   * @default "en-US"
   */
  locale?: string;
  className?: string;
}

const LABELS = {
  all: "Select all",
  choose: (name: string) => `Select ${name}`,
  rows: (count: number) => `${count} row${count === 1 ? "" : "s"}`,
  chosen: (count: number) => `${count} selected`,
  empty: "No rows.",
};

/** A table you sort and add up: choosing rows gives their sum, as in a spreadsheet. */
export function DataGrid<T extends { id: string }>({ label, columns, rows, defaultSort, defaultSelected = [], onSelectedChange, actions, labels, locale = "en-US", className = "", ...rest }: DataGridProps<T>) {
  const words = { ...LABELS, ...labels };
  const [sort, setSort] = useState(defaultSort ?? null);
  // The bars draw themselves when the table arrives, not on every sort: a row that moved has not changed value.
  const [moved, setMoved] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set(defaultSelected));
  const plain = writerIn(locale);
  const { compare } = new Intl.Collator(locale, { numeric: true });
  const by = columns.find((c) => c.id === sort?.column);
  const sorted = by
    ? [...rows].sort((a, b) => {
        const [x, y] = [by.value(a), by.value(b)];
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        const way = typeof x === "number" && typeof y === "number" ? x - y : compare(String(x), String(y));
        return sort?.down ? -way : way;
      })
    : rows;
  const tops = new Map(columns.filter((c) => c.bar).map((c) => [c.id, Math.max(...rows.map((r) => Number(c.value(r)) || 0), 1)]));
  const picked = rows.filter((r) => chosen.has(r.id));
  const all = rows.length > 0 && picked.length === rows.length;
  const numeric = (c: GridColumn<T>) => typeof rows.map((r) => c.value(r)).find((v) => v !== null) === "number";
  const choose = (next: Set<string>) => {
    setChosen(next);
    onSelectedChange?.([...next]);
  };
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (!next.delete(id)) next.add(id);
    choose(next);
  };
  // A number is read from largest to smallest first, a name from A to Z. The third click restores the original order.
  const order = (c: GridColumn<T>) => {
    const first = numeric(c);
    setMoved(true);
    if (sort?.column !== c.id) setSort({ column: c.id, down: first });
    else if (sort.down === first) setSort({ column: c.id, down: !first });
    else setSort(null);
  };
  const box = "size-4 accent-(--sr-mark) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
  // The checkbox stays small, what you touch does not.
  const touch = "-ms-2 grid size-8 cursor-pointer place-items-center";
  return (
    <div {...rest} className={`overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="max-h-[inherit] overflow-auto" tabIndex={0} role="region" aria-label={label}>
        <table className="w-full border-separate border-spacing-0">
          <caption className="sr-only">{label}</caption>
          <thead className="sticky top-0 z-10 bg-(--sr-surface)">
            <tr>
              <th scope="col" className="w-11 border-b border-(--sr-rule-strong) ps-4 text-start">
                <label className={touch}>
                  <input
                    ref={(input) => {
                      if (input) input.indeterminate = picked.length > 0 && !all;
                    }}
                    type="checkbox"
                    aria-label={words.all}
                    checked={all}
                    // Rows chosen and then hidden by a filter stay chosen.
                    onChange={() => choose(new Set(all ? [...chosen].filter((id) => !rows.some((r) => r.id === id)) : [...chosen, ...rows.map((r) => r.id)]))}
                    className={box}
                  />
                </label>
              </th>
              {columns.map((c) => {
                const on = sort?.column === c.id;
                return (
                  <th key={c.id} scope="col" aria-sort={on ? (sort.down ? "descending" : "ascending") : "none"} className={`border-b border-(--sr-rule-strong) px-2 font-normal ${numeric(c) ? "text-end" : "text-start"}`}>
                    <button type="button" onClick={() => order(c)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-(--sr-radius-control) px-2 whitespace-nowrap outline-(--sr-mark) -outline-offset-2 hover:text-(--sr-ink) focus-visible:outline-2 ${numeric(c) ? "flex-row-reverse" : ""} ${on ? "font-medium text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>
                      {c.label}
                      <svg viewBox="0 0 10 10" className={`size-2.5 transition-[rotate,opacity] duration-(--sr-dur-base) ease-(--sr-ease-move) ${on ? "" : "opacity-0"} ${on && !sort.down ? "rotate-180" : ""}`} fill="currentColor" aria-hidden="true"><path d="M1 3h8L5 8Z" /></svg>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const on = chosen.has(row.id);
              return (
                <tr key={row.id} className={on ? "bg-(--sr-lift)" : "hover:bg-(--sr-card)"}>
                  <td className="border-b border-(--sr-rule) ps-4"><label className={touch}><input type="checkbox" aria-label={words.choose(String(columns[0]?.value(row) ?? row.id))} checked={on} onChange={() => toggle(row.id)} className={box} /></label></td>
                  {columns.map((c, i) => {
                    const v = c.value(row);
                    const text = c.show?.(row) ?? <bdi>{typeof v === "number" ? (c.format ?? plain)(v) : (v ?? "–")}</bdi>;
                    return (
                      <td key={c.id} className={`relative h-11 border-b border-(--sr-rule) px-4 whitespace-nowrap ${numeric(c) ? "text-end tabular-nums" : ""} ${i === 0 ? "font-medium" : ""}`}>
                        {c.bar && typeof v === "number" && v > 0 && <span aria-hidden="true" className={`absolute inset-y-2.5 end-2 rounded-(--sr-radius-inner) bg-(--sr-series-1) opacity-25 transition-[width] duration-(--sr-dur-scene) ease-(--sr-ease-move) ${moved ? "" : "starting:w-0!"} ${INKED}`} style={{ width: `calc(${(v / (tops.get(c.id) ?? 1)) * 100}% - 0.5rem)` }} />}
                        <span className="relative">{text}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center text-(--sr-ink-2)">{words.empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {/* The footer keeps its place: checking a first row does not push the table. */}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-(--sr-rule) px-4 text-(--sr-ink-2) tabular-nums">
        <p role="status" className="flex flex-wrap items-center gap-x-6">
          {picked.length === 0 ? words.rows(rows.length) : (
            <>
              <bdi className="text-(--sr-ink)">{words.chosen(picked.length)}</bdi>
              {columns.filter((c) => c.sum).map((c) => <bdi key={c.id}>{c.label} <span className="text-(--sr-ink)">{(c.format ?? plain)(picked.reduce((t, r) => t + (Number(c.value(r)) || 0), 0))}</span></bdi>)}
            </>
          )}
        </p>
        {picked.length > 0 && actions && <div className="flex items-center gap-2 py-1.5">{actions(picked)}</div>}
      </div>
    </div>
  );
}
