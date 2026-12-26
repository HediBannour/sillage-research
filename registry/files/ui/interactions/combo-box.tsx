"use client";

import { useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";
import { composing } from "@/lib/sillage/keys";

export interface ComboOption {
  value: string;
  label: string;
  /** Ce qui distingue deux noms proches. */
  hint?: string;
}

export interface ComboBoxProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** Tout ce que l'on peut choisir. Le champ filtre à la frappe. */
  options: readonly ComboOption[];
  /** La valeur choisie, ou `null`. */
  value: string | null;
  /** Appelé avec la valeur choisie, ou `null` quand le champ est vidé. */
  onChange: (value: string | null) => void;
  /** Nom du champ, visible. */
  label: string;
  placeholder?: string;
  /** Propose d'ajouter ce qui a été tapé quand rien ne correspond. */
  onCreate?: (text: string) => void;
  /** Identifiant du champ de saisie. */
  id?: string;
  /** Nom du champ dans un formulaire : la valeur choisie part avec lui. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Ouverte au départ. */
  defaultOpen?: boolean;
  /** Texte tapé au départ. */
  defaultQuery?: string;
  /** La liste reste dans son parent, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  placeholder: "Choisir",
  open: "Ouvrir la liste",
  close: "Fermer la liste",
  create: (text: string) => `Ajouter «\u00a0${text}\u00a0»`,
  empty: (text: string) => (text ? `Rien ne correspond à «\u00a0${text}\u00a0».` : "La liste est vide."),
  results: (count: number) => (count > 1 ? `${count} résultats` : `${count} résultat`),
};

const strip = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Met en valeur la partie du nom qui correspond, accents compris. */
function lit(label: string, query: string): ReactNode {
  const at = query ? strip(label).indexOf(strip(query)) : -1;
  if (at < 0) return label;
  return <>{label.slice(0, at)}<span className="text-(--sr-ink) underline decoration-(--sr-edge) underline-offset-4">{label.slice(at, at + query.length)}</span>{label.slice(at + query.length)}</>;
}

/** Une liste où l'on tape au lieu de dérouler. Le début d'un mot suffit, avec ou sans accents. */
export function ComboBox({ options, value, onChange, label, placeholder, onCreate, id, name, required = false, disabled = false, defaultOpen = false, defaultQuery = "", contained = false, labels, className = "", ref, ...rest }: ComboBoxProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const frame = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState<string | null>(defaultQuery || null);
  const rankOf = (wanted: string | null) => Math.max(0, options.findIndex((o) => o.value === wanted));
  const [at, setAt] = useState(() => (defaultQuery ? 0 : rankOf(value)));
  const chosen = options.find((o) => o.value === value);
  const asked = (query ?? "").trim();
  const found = options
    .map((o) => ({ o, rank: strip(o.label).startsWith(strip(asked)) ? 0 : strip(` ${o.label}`).includes(` ${strip(asked)}`) ? 1 : strip(`${o.label} ${o.hint ?? ""}`).includes(strip(asked)) ? 2 : 3 }))
    .filter((x) => x.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.o);
  const canCreate = onCreate !== undefined && asked !== "" && !options.some((o) => strip(o.label) === strip(asked));
  const count = found.length + (canCreate ? 1 : 0);
  const active = Math.min(at, Math.max(0, count - 1));

  useFloat(frame, list, open, { fit: true });
  const show = (rank: number) => requestAnimationFrame(() => document.getElementById(`${own}-${rank}`)?.scrollIntoView({ block: "nearest" }));
  /** La liste s'ouvre sur le choix en cours : Entrée le confirme, elle n'en prend pas un autre. */
  const reveal = () => {
    if (disabled || open) return;
    setAt(rankOf(value));
    setOpen(true);
    show(rankOf(value));
  };
  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  useDismiss(root, open, close);
  const pick = (i: number) => {
    const option = found[i];
    if (option) onChange(option.value);
    else if (canCreate) onCreate(asked);
    close();
  };
  const keys = (e: KeyboardEvent) => {
    if (composing(e)) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return reveal();
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + count) % Math.max(1, count);
      setAt(next);
      show(next);
    } else if (e.key === "Enter" && open && count) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Backspace" && !query && value) {
      // Un nom choisi s'efface d'un appui : il a été choisi d'un geste, pas tapé lettre à lettre.
      e.preventDefault();
      onChange(null);
      setAt(0);
      setOpen(true);
    }
  };
  const row = (on: boolean) => `flex min-h-10 cursor-pointer items-center gap-3 rounded-(--sr-radius-control) px-2.5 ${on ? "bg-(--sr-lift) outline-2 -outline-offset-2 outline-transparent" : ""}`;
  return (
    <div {...rest} ref={root} className={`[:where(&)]:relative text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${disabled ? "opacity-50" : ""} ${className}`}>
      <label htmlFor={id ?? own} className="mb-2 block font-medium">{label}</label>
      <div ref={frame} className="flex h-11 items-center rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) ps-3 pe-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--sr-mark)">
        <input
          ref={field}
          id={id ?? own}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? `${own}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open && count ? `${own}-${active}` : undefined}
          autoComplete="off"
          required={required}
          disabled={disabled}
          placeholder={chosen ? undefined : (placeholder ?? words.placeholder)}
          value={query ?? chosen?.label ?? ""}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setAt(0);
            setOpen(true);
            // Un champ vidé est un choix retiré : l'ancien ne revient pas en quittant le champ.
            if (next === "" && value !== null) onChange(null);
          }}
          onFocus={(e) => e.target.select()}
          onClick={reveal}
          onKeyDown={keys}
          className="h-full min-w-0 flex-1 bg-transparent text-(length:--sr-text-base)/[1.55] outline-none placeholder:text-(--sr-ink-3)"
        />
        <button type="button" tabIndex={-1} disabled={disabled} aria-label={open ? words.close : words.open} onClick={() => (open ? close() : (reveal(), field.current?.focus()))} className="grid size-9 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) hover:text-(--sr-ink)">
          <svg viewBox="0 0 16 16" className={`size-4 transition-[rotate] duration-(--sr-dur-base) ease-(--sr-ease-move) ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6.2 4 4 4-4" /></svg>
        </button>
        {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
      </div>
      {open && (
        <ul
          ref={list}
          id={`${own}-list`}
          role="listbox"
          aria-label={label}
          popover={contained ? undefined : "manual"}
          className={`${contained ? "absolute inset-x-0 top-full z-30 mt-1.5" : "fixed inset-auto m-0"} max-h-64 overflow-y-auto overscroll-contain rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) p-1.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float) transition-[opacity,translate] duration-(--sr-dur-quick) ease-(--sr-ease-enter) starting:-translate-y-(--sr-shift-1) starting:opacity-0`}
        >
          {found.map((o, i) => (
            <li
              key={o.value}
              id={`${own}-${i}`}
              role="option"
              aria-selected={o.value === value}
              onPointerMove={() => i !== active && setAt(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              className={row(i === active)}
            >
              <span className={`min-w-0 flex-1 truncate ${asked ? "text-(--sr-ink-2)" : ""}`}>{lit(o.label, asked)}</span>
              {o.hint && <span className="shrink-0 text-(--sr-ink-3)">{o.hint}</span>}
              {o.value === value && <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5" /></svg>}
            </li>
          ))}
          {canCreate && (
            <li id={`${own}-${found.length}`} role="option" aria-selected={false} onPointerMove={() => setAt(found.length)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(found.length)} className={row(active === found.length)}>
              {words.create(asked)}
            </li>
          )}
          {count === 0 && <li className="px-2.5 py-3 text-(--sr-ink-2)">{words.empty(asked)}</li>}
        </ul>
      )}
      <span role="status" className="sr-only">{open && asked ? words.results(found.length) : ""}</span>
    </div>
  );
}
