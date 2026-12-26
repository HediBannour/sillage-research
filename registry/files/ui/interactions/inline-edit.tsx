"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type MouseEvent } from "react";
import { composing } from "@/lib/sillage/keys";

export interface InlineEditProps extends Omit<ComponentProps<"span">, "children" | "onChange"> {
  /** Ce que l'on modifie, pour qui ne voit pas la page : « Nom du projet ». */
  label: string;
  /** Le texte enregistré. */
  value: string;
  /** Enregistre. Rendez une promesse : si elle échoue, le texte tapé revient dans le champ, avec la raison. */
  onSave: (value: string) => unknown;
  /** Ce qui manque à cette valeur, ou `null`. */
  check?: (value: string) => string | null;
  /** Écrit à la place d'un texte vide. Sans lui, un texte vide est refusé. */
  placeholder?: string;
  /**
   * Plusieurs lignes : Entrée passe à la ligne, et Entrée avec Contrôle ou Commande enregistre.
   * @default false
   */
  multiline?: boolean;
  disabled?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  edit: (label: string) => `Modifier\u00a0: ${label}`,
  empty: "Il faut au moins un mot.",
  saving: "Enregistrement…",
  saved: "Enregistré",
  failed: "Non enregistré. Votre texte est toujours là.",
};

/** La lettre sous le pointeur. Deux noms pour la même chose, selon le navigateur. */
function letterAt(x: number, y: number, within: Node): number | null {
  const page = document as unknown as { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const spot = page.caretPositionFromPoint?.(x, y);
  if (spot) return within.contains(spot.offsetNode) ? spot.offset : null;
  const range = (document as unknown as { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(x, y);
  return range && within.contains(range.startContainer) ? range.startOffset : null;
}

/** Un texte que l'on corrige où il est, titre ou paragraphe. Il garde sa taille, sa place et ses lignes ; le curseur tombe sur la lettre que l'on a visée. */
export function InlineEdit({ label, value, onSave, check, placeholder, multiline = false, disabled = false, labels, className = "", ref, ...rest }: InlineEditProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const field = useRef<HTMLTextAreaElement>(null);
  const plain = useRef<HTMLButtonElement>(null);
  /** Où poser le curseur à l'ouverture : sur une lettre, sur tout le texte, ou nulle part si la personne est déjà ailleurs. */
  const spot = useRef<number | "all" | "none">("all");
  const alive = useRef(true);
  const [draft, setDraft] = useState<string | null>(null);
  /** Le texte en route vers le serveur : déjà affiché, pas encore promis. */
  const [sent, setSent] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  const [saved, setSaved] = useState(false);
  const editing = draft !== null;
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useLayoutEffect(() => {
    const el = field.current;
    if (!editing || !el || spot.current === "none") return;
    el.focus({ preventScroll: true });
    if (spot.current === "all") el.select();
    else el.setSelectionRange(spot.current, spot.current);
  }, [editing]);
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [saved]);

  const start = (event: MouseEvent<HTMLButtonElement>) => {
    // Un clic au clavier n'a pas de lettre sous lui : tout est pris, prêt à être remplacé.
    spot.current = (event.detail > 0 && value ? letterAt(event.clientX, event.clientY, event.currentTarget) : null) ?? "all";
    setFault("");
    setSaved(false);
    setDraft(value);
  };
  /** Le focus est-il resté ici ? Le champ qui disparaît le laisse retomber sur la page. */
  const near = () => document.activeElement === document.body || (root.current?.contains(document.activeElement) ?? false);
  const back = () => requestAnimationFrame(() => near() && plain.current?.focus({ preventScroll: true }));
  const cancel = () => {
    setDraft(null);
    setFault("");
    back();
  };
  const save = async () => {
    if (draft === null || sent !== null) return;
    const next = multiline ? draft.trim() : draft.replace(/\s+/g, " ").trim();
    if (next === value) return cancel();
    const wrong = next === "" ? (placeholder === undefined ? words.empty : null) : (check?.(next) ?? null);
    if (wrong) return setFault(wrong);
    setDraft(null);
    setFault("");
    setSent(next);
    back();
    let ok = true;
    try {
      await onSave(next);
    } catch {
      ok = false;
    }
    if (!alive.current) return;
    setSent(null);
    if (ok) return setSaved(true);
    // Refusé : le texte tapé revient dans le champ, rien n'est à refaire. Sans reprendre le focus à qui écrit déjà plus loin.
    spot.current = near() ? next.length : "none";
    setDraft(next);
    setFault(words.failed);
  };
  const keys = (event: KeyboardEvent) => {
    if (composing(event)) return;
    if (event.key === "Enter" && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void save();
    }
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };

  const shown = sent ?? value;
  // Le même corps, la même graisse, les mêmes retours à la ligne : le champ se pose exactement sur le texte.
  // Des lignes équilibrées, comme celles d'un titre, ne le permettent pas : un champ ne sait pas équilibrer les siennes.
  // Au doigt, 16 px au moins dans les deux états : en dessous, l'iPhone agrandit la page dès que l'on écrit.
  const same = "col-start-1 row-start-1 min-w-0 text-wrap whitespace-pre-wrap wrap-anywhere [font:inherit] [letter-spacing:inherit] text-start pointer-coarse:text-[length:max(1rem,1em)]";
  return (
    <span {...rest} ref={root} className={`[:where(&)]:block [:where(&)]:w-fit [:where(&)]:max-w-full ${className}`}>
      {/* À droite, la place du crayon est gardée dans les deux états : le texte se replie au même endroit. */}
      <span className={`group/edit relative -ms-1.5 grid rounded-(--sr-radius-inner) ps-1.5 pe-[calc(0.7em+0.75rem)] ${editing ? `bg-(--sr-card) outline-2 ${fault ? "outline-(--sr-bad)" : "outline-(--sr-mark)"}` : disabled ? "" : "hover:bg-(--sr-lift)"}`}>
        {editing ? (
          <>
            {/* Ce double invisible donne sa largeur et ses lignes au champ : il grandit lettre à lettre, dans tous les navigateurs. */}
            <span aria-hidden="true" className={`${same} invisible`}>{`${draft || placeholder || " "}\u200b`}</span>
            <textarea
              ref={field}
              rows={1}
              value={draft}
              placeholder={placeholder}
              // Vide, le champ suit la page ; rempli, il suit ce qu'on y écrit.
              dir={draft ? "auto" : undefined}
              aria-label={label}
              aria-invalid={fault !== "" || undefined}
              aria-describedby={`${id}-state`}
              enterKeyHint={multiline ? undefined : "done"}
              onChange={(event) => {
                // Sur une seule ligne, un texte collé perd ses retours, pas ses mots.
                setDraft(multiline ? event.target.value : event.target.value.replace(/\s*\n\s*/g, " "));
                setFault("");
              }}
              onKeyDown={keys}
              // Cliquer ailleurs garde ce que l'on a écrit ; seule la touche Échap y renonce. Changer de fenêtre ne referme rien.
              onBlur={(event) => document.activeElement !== event.currentTarget && void save()}
              className={`${same} size-full resize-none overflow-hidden bg-transparent p-0 outline-none placeholder:text-(--sr-ink-2)`}
            />
          </>
        ) : (
          <button ref={plain} type="button" disabled={disabled} aria-label={`${shown || placeholder || ""}. ${words.edit(label)}`} aria-describedby={`${id}-state`} onClick={start} className={`${same} cursor-text outline-(--sr-mark) outline-offset-4 focus-visible:outline-2 disabled:cursor-default ${shown ? "" : "text-(--sr-ink-2)"} ${sent === null ? "" : "opacity-70"}`}>
            <span dir="auto">{shown || placeholder}</span>
            {/* Hors du flux, mais là où finit le texte : au bout de la dernière ligne. */}
            {!disabled && (
              <svg viewBox="0 0 16 16" aria-hidden="true" className={`absolute inline ms-1.5 mt-[0.3em] size-[max(0.875rem,0.6em)] transition-opacity duration-(--sr-dur-quick) ${saved ? "text-(--sr-good)" : "text-(--sr-ink-2) opacity-0 group-focus-within/edit:opacity-100 group-hover/edit:opacity-100 pointer-coarse:opacity-100"}`} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d={saved ? "m3.4 8.6 3 3 6.2-6.8" : "m10.6 2.8 2.6 2.6L5.6 13l-3.2.6.6-3.2Z"} />
              </svg>
            )}
          </button>
        )}
      </span>
      <span id={`${id}-state`} role="status" className={fault ? "mt-1.5 block text-(length:--sr-text-sm)/[1.45] font-normal tracking-normal text-(--sr-bad)" : "sr-only"}>{fault || (sent !== null ? words.saving : saved ? words.saved : "")}</span>
    </span>
  );
}
