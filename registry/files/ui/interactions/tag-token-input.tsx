"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent } from "react";
import { useFloat } from "@/hooks/sillage/use-float";
import { composing } from "@/lib/sillage/keys";

export interface TagTokenInputProps extends Omit<ComponentProps<"div">, "children" | "id" | "onChange"> {
  /** Les étiquettes, dans l'ordre. */
  value: readonly string[];
  /** Appelé avec la liste après un ajout ou un retrait. */
  onChange: (value: string[]) => void;
  /** Nom du champ, visible. */
  label: string;
  placeholder?: string;
  /** Propositions, montrées quand la frappe leur ressemble. */
  suggestions?: readonly string[];
  /** Renvoie ce qui ne va pas, ou rien si la valeur convient. */
  validate?: (token: string) => string | undefined;
  /** Nombre maximal d'éléments. */
  limit?: number;
  /** Identifiant du champ de saisie. */
  id?: string;
  /** Nom du champ dans un formulaire : chaque élément part sous ce nom. */
  name?: string;
  /** Au moins un élément. */
  required?: boolean;
  disabled?: boolean;
  /** La liste reste dans son parent, au lieu de passer au-dessus de tout. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  remove: (token: string) => `Retirer ${token}`,
  removeHint: (token: string) => `Retirer ${token}\u00a0: Retour arrière`,
  twice: "Déjà dans la liste",
  full: "La liste est complète",
  added: (count: number) => `${count} ajoutés`,
};
/** Ce qui sépare deux éléments, à la frappe comme au collage. */
const BREAK = /[,;\n\t]+/;
const flat = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** Un champ qui range ce qu'on y tape en éléments. Une liste collée est découpée d'un coup. */
export function TagTokenInput({ value, onChange, label, placeholder, suggestions = [], validate, limit = Infinity, id, name, required = false, disabled = false, contained = false, labels, className = "", ...rest }: TagTokenInputProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const flash = useRef(0);
  useEffect(() => () => clearTimeout(flash.current), []);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [armed, setArmed] = useState<number | null>(null);
  const [again, setAgain] = useState<string | null>(null);
  const [pick, setPick] = useState(-1);
  const near = text.trim() ? suggestions.filter((s) => flat(s).includes(flat(text)) && !value.some((v) => flat(v) === flat(s))).slice(0, 5) : [];
  useFloat(field, list, near.length > 0, { fit: true });

  /** Ajoute ce qui convient, laisse dans le champ ce qui ne va pas : rien n'est jeté en silence. */
  const add = (parts: string[]) => {
    const next = [...value];
    const refused: string[] = [];
    let why = "";
    for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
      const twin = next.find((v) => flat(v) === flat(part));
      const wrong = twin ? words.twice : next.length >= limit ? words.full : validate?.(part);
      if (twin) {
        setAgain(twin);
        clearTimeout(flash.current);
        flash.current = window.setTimeout(() => setAgain(null), 500);
      }
      if (wrong) {
        why = wrong;
        if (!twin) refused.push(part);
      } else next.push(part);
    }
    const count = next.length - value.length;
    if (count) onChange(next);
    setText(refused.join(", "));
    setNote(why || (count > 1 ? words.added(count) : ""));
    setPick(-1);
  };
  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    setArmed(null);
    setNote("");
    input.current?.focus();
  };
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!BREAK.test(pasted.trim())) return;
    e.preventDefault();
    // La liste collée prend la place du texte sélectionné, comme dans n'importe quel champ.
    const { selectionStart, selectionEnd } = e.currentTarget;
    add((text.slice(0, selectionStart ?? text.length) + pasted + text.slice(selectionEnd ?? text.length)).split(BREAK));
  };
  const keys = (e: KeyboardEvent) => {
    if (composing(e)) return;
    if (e.key === "ArrowDown" && near.length) setPick((pick + 1) % near.length);
    else if (e.key === "ArrowUp" && near.length) setPick((pick - 1 + near.length) % near.length);
    // Champ vide, Entrée revient au formulaire.
    else if ((e.key === "Enter" && text.trim()) || e.key === "," || (e.key === "Tab" && text.trim() && near[pick])) add([near[pick] ?? text]);
    else if (e.key === "Escape" && (text || armed !== null)) {
      e.stopPropagation();
      setText("");
      setPick(-1);
      setArmed(null);
    } else if (text === "" && e.key === "Backspace" && value.length) {
      // Premier appui : le dernier élément se désigne. Second appui : il part.
      if (armed === null) setArmed(value.length - 1);
      else remove(armed);
    } else if (text === "" && e.key === "ArrowLeft" && value.length) setArmed(Math.max(0, (armed ?? value.length) - 1));
    else if (text === "" && e.key === "ArrowRight" && armed !== null) setArmed(armed + 1 < value.length ? armed + 1 : null);
    else {
      if (armed !== null) setArmed(null);
      return;
    }
    e.preventDefault();
  };

  return (
    <div {...rest} className={`[:where(&)]:relative ${className}`}>
      <label htmlFor={id ?? own} className="mb-2 block text-(length:--sr-text-sm)/[1.45] font-medium">{label}</label>
      <div ref={field} onPointerDown={(e) => e.target === e.currentTarget && (e.preventDefault(), input.current?.focus())} className="flex min-h-12 cursor-text flex-wrap items-center gap-1.5 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) p-1.5 outline-(--sr-mark) outline-offset-2 has-[input:focus-visible]:outline-2 has-[input:disabled]:opacity-50">
        {value.map((token, i) => (
          <span
            key={token}
            className={`flex min-h-8 max-w-full items-center gap-0.5 rounded-[calc(var(--sr-radius-control)-3px)] ps-2.5 text-(length:--sr-text-sm)/[1.45] [transition:background-color_var(--sr-dur-quick),scale_var(--sr-dur-base)_var(--sr-ease-settle),opacity_var(--sr-dur-quick)] starting:scale-90 starting:opacity-0 ${armed === i ? "bg-(--sr-mark) text-(--sr-on-mark) outline-2 -outline-offset-2 outline-transparent" : "bg-(--sr-lift)"} ${again === token ? "scale-108" : ""}`}
          >
            <span className="truncate">{token}</span>
            {name && <input type="hidden" name={name} value={token} disabled={disabled} />}
            <button type="button" tabIndex={-1} disabled={disabled} aria-label={words.remove(token)} onClick={() => remove(i)} className="grid size-7 shrink-0 place-items-center opacity-60 hover:opacity-100">
              <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" /></svg>
            </button>
          </span>
        ))}
        <input
          ref={input}
          id={id ?? own}
          required={required && value.length === 0}
          disabled={disabled}
          value={text}
          role="combobox"
          aria-expanded={near.length > 0}
          aria-controls={near.length ? `${own}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={near[pick] ? `${own}-${pick}` : undefined}
          aria-describedby={`${own}-note`}
          autoComplete="off"
          enterKeyHint="done"
          placeholder={value.length === 0 ? placeholder : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setNote("");
            setPick(-1);
            if (BREAK.test(next)) add(next.split(BREAK));
            else setText(next);
          }}
          onPaste={paste}
          onKeyDown={keys}
          onBlur={() => {
            setArmed(null);
            if (text.trim()) add([text]);
          }}
          className="min-w-28 flex-1 bg-transparent px-1.5 py-1 text-(length:--sr-text-sm)/[1.45] outline-none placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]"
        />
      </div>
      {near.length > 0 && (
        <ul ref={list} id={`${own}-list`} role="listbox" aria-label={label} popover={contained ? undefined : "manual"} className={`${contained ? "absolute inset-x-0 top-[calc(100%-1.25rem)] z-30" : "fixed inset-auto m-0"} rounded-(--sr-radius-panel) border border-(--sr-rule-strong) bg-(--sr-card) p-1 text-(--sr-ink) shadow-(--sr-float)`}>
          {near.map((s, i) => (
            <li key={s} id={`${own}-${i}`} role="option" aria-selected={i === pick} onPointerDown={(e) => { e.preventDefault(); add([s]); }} onPointerEnter={() => setPick(i)} className="flex min-h-9 cursor-default items-center rounded-(--sr-radius-control) px-3 text-(length:--sr-text-sm)/[1.45] -outline-offset-2 outline-transparent aria-selected:bg-(--sr-lift) aria-selected:outline-2">
              {s}
            </li>
          ))}
        </ul>
      )}
      <p id={`${own}-note`} aria-live="polite" className="mt-1.5 min-h-5 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{armed !== null ? words.removeHint(value[armed] ?? "") : note}</p>
    </div>
  );
}
