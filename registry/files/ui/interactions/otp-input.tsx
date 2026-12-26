"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export type OtpStatus = "idle" | "checking" | "error" | "success";

export interface OtpInputProps extends Omit<ComponentProps<"div">, "autoFocus" | "children" | "id" | "onChange"> {
  /** Ce qu'il faut saisir : « Code reçu par SMS ». */
  label: string;
  /**
   * Nombre de caractères.
   * @default 6
   */
  length?: number;
  /**
   * Taille d'un groupe. 0 : aucun groupe.
   * @default 3
   */
  group?: number;
  /**
   * Caractères acceptés.
   * @default "digits"
   */
  kind?: "digits" | "letters-digits";
  /** Valeur, si vous la pilotez. */
  value?: string;
  /** Appelé à chaque signe, avec le code tel qu'il est. */
  onChange?: (code: string) => void;
  /** Appelé quand la dernière case se remplit. Un code corrigé en son milieu attend Entrée : il ne part pas à chaque chiffre. */
  onComplete?: (code: string) => void;
  /**
   * Suite donnée au code. En `success`, les cases se rejoignent.
   * @default "idle"
   */
  status?: OtpStatus;
  /** Phrase sous le champ : l'aide, l'erreur ou la confirmation. Annoncée quand elle change. */
  message?: ReactNode;
  /** @default false */
  autoFocus?: boolean;
  /** Identifiant du champ. */
  id?: string;
  /** Nom du champ dans un formulaire. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Garde les caractères utiles d'une frappe ou d'un collage : « 482 913 » ou « Code : 482-913 » donnent 482913. */
export function cleanCode(text: string, length: number, kind: "digits" | "letters-digits" = "digits"): string {
  const parts = [...text.matchAll(kind === "digits" ? /\d+/g : /[A-Za-z\d]+/g)];
  // Un message entier a pu être collé : on cherche d'abord un code de la bonne longueur, d'un bloc ou coupé par un espace ou un tiret.
  for (let from = 0; from < parts.length; from++) {
    let code = "";
    let end = parts[from]?.index ?? 0;
    for (const part of parts.slice(from)) {
      if (code && !/^[ -]$/.test(text.slice(end, part.index))) break;
      code += part[0];
      end = part.index + part[0].length;
      if (code.length >= length) break;
    }
    // Des lettres seules sont un mot, pas un code : « Votre code » ne compte pas.
    if (code.length === length && /\d/.test(code)) return code.toUpperCase();
  }
  return parts.map((p) => p[0]).join("").toUpperCase().slice(0, length);
}

/** Un code à usage unique : un seul vrai champ, dessiné en cases. */
export function OtpInput({
  label,
  length = 6,
  group = 3,
  kind = "digits",
  value,
  onChange,
  onComplete,
  status = "idle",
  message,
  autoFocus = false,
  id,
  name,
  required = false,
  disabled = false,
  className = "",
  ...rest
}: OtpInputProps) {
  const own = useId();
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(row);
  const [typed, setTyped] = useState("");
  const [cursor, setCursor] = useState<{ from: number; to: number } | null>(null);
  const code = cleanCode(value ?? typed, length, kind);
  const locked = disabled || status === "checking" || status === "success";
  const sent = useRef("");

  const readCursor = () => {
    const el = input.current;
    if (!el || document.activeElement !== el) return setCursor(null);
    setCursor({ from: el.selectionStart ?? code.length, to: el.selectionEnd ?? code.length });
  };

  const send = (whole: string) => {
    sent.current = whole;
    onComplete?.(whole);
  };
  const take = (next: string) => {
    setTyped(next);
    if (next === code) return;
    onChange?.(next);
    if (next.length < length) sent.current = "";
    else if (code.length < length) send(next);
  };

  // Refusé : le champ fait non, puis tout est sélectionné. La frappe suivante remplace le code.
  useEffect(() => {
    if (status !== "error") return;
    input.current?.focus();
    input.current?.select();
    setCursor({ from: 0, to: input.current?.value.length ?? 0 });
    if (reduced) return;
    const nudge = [0, -5, 4, -2, 1, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    row.current?.animate(nudge, { duration: 320, easing: "linear" });
  }, [status, reduced]);

  /** Un clic sur une case remplie la sélectionne ; ailleurs, on reprend à la première case vide. */
  const press = (event: PointerEvent<HTMLInputElement>) => {
    if (locked || !row.current) return;
    event.preventDefault();
    const cells = [...row.current.querySelectorAll<HTMLElement>("[data-cell]")];
    const at = cells.findIndex((cell) => {
      const box = cell.getBoundingClientRect();
      return event.clientX >= box.left && event.clientX <= box.right;
    });
    input.current?.focus();
    if (at >= 0 && at < code.length) input.current?.setSelectionRange(at, at + 1);
    else input.current?.setSelectionRange(code.length, code.length);
    readCursor();
  };

  const joined = status === "success";
  const tone = status === "error" ? "border-(--sr-bad)" : joined ? "border-transparent" : "border-(--sr-edge)";
  return (
    <div {...rest} className={`inline-flex [:where(&)]:max-w-full flex-col ${className}`}>
      <label htmlFor={id ?? own} className={`text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink) ${disabled ? "opacity-50" : ""}`}>
        {label}
      </label>
      <div ref={row} className={`relative mt-3 flex ${disabled ? "opacity-50" : ""}`} dir="ltr">
        {Array.from({ length }, (_, i) => {
          const char = code[i];
          const last = Math.min(code.length, length - 1);
          const active = cursor !== null && !locked && (cursor.from === cursor.to ? i === Math.min(cursor.from, last) : i >= cursor.from && i < cursor.to);
          const breakBefore = group > 0 && i > 0 && i % group === 0;
          return (
            <span
              key={i}
              data-cell=""
              aria-hidden="true"
              className={`relative flex h-14 w-11 min-w-0 shrink items-center justify-center overflow-hidden border text-(length:--sr-text-xl)/[1.2] font-medium text-(--sr-ink) tabular-nums transition-[margin,border-radius,border-color,background-color] duration-(--sr-dur-slow) ease-(--sr-ease-enter) ${tone} ${
                active ? "z-10 outline-2 -outline-offset-1 outline-(--sr-mark)" : ""
              } ${joined ? "bg-(--sr-good-wash)" : "bg-(--sr-card)"}`}
              style={{
                marginInlineStart: i === 0 || joined ? 0 : breakBefore ? 20 : 6,
                borderRadius: joined
                  ? `${i === 0 ? "var(--sr-radius-control)" : 0} ${i === length - 1 ? "var(--sr-radius-control) var(--sr-radius-control)" : "0 0"} ${i === 0 ? "var(--sr-radius-control)" : 0}`
                  : "var(--sr-radius-control)",
              }}
            >
              {char ? (
                <span
                  key={char}
                  className={`transition-[translate,opacity] duration-(--sr-dur-base) ease-(--sr-ease-settle) starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none ${status === "checking" ? "animate-pulse [animation-play-state:var(--sr-loop)]" : ""}`}
                  style={status === "checking" ? { animationDelay: `${i * 90}ms` } : undefined}
                >
                  {char}
                </span>
              ) : (
                active && <span className="h-6 w-0.5 animate-pulse rounded-full bg-(--sr-ink) [animation-play-state:var(--sr-loop)]" />
              )}
            </span>
          );
        })}
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded-(--sr-radius-control) border border-(--sr-good) transition-opacity duration-(--sr-dur-slow) ${joined ? "" : "opacity-0"}`} />
        <input
          ref={input}
          id={id ?? own}
          name={name}
          required={required}
          disabled={disabled}
          minLength={length}
          type="text"
          inputMode={kind === "digits" ? "numeric" : "text"}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          readOnly={locked}
          value={code}
          aria-invalid={status === "error"}
          aria-describedby={message ? `${own}-message` : undefined}
          onChange={(event) => {
            take(cleanCode(event.target.value, length, kind));
            requestAnimationFrame(readCursor);
          }}
          onPaste={(event) => {
            event.preventDefault();
            const pasted = cleanCode(event.clipboardData.getData("text"), length, kind);
            if (!pasted || locked) return;
            take(pasted);
            // Collé par-dessus un code complet : c'est un nouveau code, pas une correction.
            if (pasted.length === length && code.length === length && pasted !== code) send(pasted);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || code.length < length || locked || code === sent.current) return;
            event.preventDefault();
            send(code);
          }}
          onSelect={readCursor}
          onFocus={readCursor}
          onBlur={() => setCursor(null)}
          onPointerDown={press}
          className="absolute inset-0 z-20 size-full cursor-text text-(length:--sr-text-base)/[1.55] opacity-0"
        />
      </div>
      <p id={`${own}-message`} role="status" className={`mt-3 min-h-5 text-(length:--sr-text-sm)/[1.45] ${status === "error" ? "text-(--sr-bad)" : status === "success" ? "text-(--sr-good)" : "text-(--sr-ink-2)"}`}>
        {message}
      </p>
    </div>
  );
}
