"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { INKED, writerIn } from "@/lib/sillage/plot";

export interface GridColumn<T> {
  id: string;
  label: string;
  /** La valeur brute : elle sert au tri et à la somme. `null` quand elle manque : la ligne passe à la fin, quel que soit le sens. */
  value: (row: T) => string | number | null;
  /** Ce qui s'affiche, quand la valeur brute ne suffit pas. */
  show?: (row: T) => ReactNode;
  /** Écrit un nombre dans son unité. Sert aussi à la somme de la sélection. */
  format?: (value: number) => string;
  /** Dessine la valeur derrière le nombre, à l'échelle de la colonne. */
  bar?: boolean;
  /** Additionne cette colonne dans le pied quand des lignes sont choisies. */
  sum?: boolean;
}

export interface DataGridProps<T extends { id: string }> extends Omit<ComponentProps<"div">, "children"> {
  /** Nom du tableau. */
  label: string;
  /** Les colonnes : leur titre, la valeur qui sert au tri, et ce qui s'affiche. */
  columns: readonly GridColumn<T>[];
  /** Les lignes. Le tableau les trie sans changer votre liste. */
  rows: readonly T[];
  /** Tri de départ. */
  defaultSort?: { column: string; down: boolean };
  /** Lignes choisies au départ. */
  defaultSelected?: readonly string[];
  /** Prévient à chaque changement de sélection. */
  onSelectedChange?: (ids: string[]) => void;
  /** Ce que l'on peut faire des lignes choisies : ces boutons apparaissent dans le pied. */
  actions?: (rows: readonly T[]) => ReactNode;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /**
   * Langue du tri et des nombres.
   * @default "fr-FR"
   */
  locale?: string;
  className?: string;
}

const LABELS = {
  all: "Tout choisir",
  choose: (name: string) => `Choisir ${name}`,
  rows: (count: number) => `${count} ligne${count > 1 ? "s" : ""}`,
  chosen: (count: number) => `${count} choisie${count > 1 ? "s" : ""}`,
  empty: "Aucune ligne.",
};

/** Un tableau que l'on trie et que l'on additionne : choisir des lignes donne leur somme, comme dans un tableur. */
export function DataGrid<T extends { id: string }>({ label, columns, rows, defaultSort, defaultSelected = [], onSelectedChange, actions, labels, locale = "fr-FR", className = "", ...rest }: DataGridProps<T>) {
  const words = { ...LABELS, ...labels };
  const [sort, setSort] = useState(defaultSort ?? null);
  // Les barres se dessinent à l'arrivée du tableau, pas à chaque tri : une ligne déplacée n'a pas changé de valeur.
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
  // Un nombre se lit d'abord du plus grand au plus petit, un nom de A à Z. Le troisième clic rend l'ordre d'origine.
  const order = (c: GridColumn<T>) => {
    const first = numeric(c);
    setMoved(true);
    if (sort?.column !== c.id) setSort({ column: c.id, down: first });
    else if (sort.down === first) setSort({ column: c.id, down: !first });
    else setSort(null);
  };
  const box = "size-4 accent-(--sr-mark) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
  // La case reste petite, ce que l'on touche ne l'est pas.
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
                    // Les lignes choisies puis masquées par un filtre restent choisies.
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
      {/* Le pied garde sa place : cocher une première ligne ne pousse pas le tableau. */}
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
