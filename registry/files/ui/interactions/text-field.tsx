"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type PointerEvent, type ReactNode } from "react";

type Field = HTMLInputElement | HTMLTextAreaElement;

export interface TextFieldProps extends Omit<ComponentProps<"div">, "autoFocus" | "children" | "id" | "inputMode" | "onChange"> {
  /** Nom du champ, toujours visible. */
  label: string;
  /** Le texte saisi. */
  value: string;
  /** Appelé à chaque frappe. */
  onChange: (value: string) => void;
  /**
   * Nature de la saisie. Elle choisit le clavier du téléphone ; `password` ajoute le bouton qui montre.
   * @default "text"
   */
  type?: "text" | "email" | "password" | "url" | "tel" | "search";
  /**
   * Plus d'une : la hauteur de départ d'un texte long. Le champ grandit avec lui.
   * @default 1
   */
  lines?: number;
  /** L'aide, sous le champ. Une erreur prend sa place : rien ne saute. */
  hint?: ReactNode;
  /** Ce qui manque à cette valeur, ou `null`. Dit une fois la saisie quittée, retiré dès que c'est corrigé. */
  check?: (value: string) => string | null;
  /** Le refus du serveur. La première frappe l'efface. */
  error?: string | null;
  /** Une correction à proposer une fois la saisie quittée, ou `null`. `nearMail` repère une adresse mal tapée. */
  suggest?: (value: string) => string | null;
  /** Caractères acceptés. Au-delà, rien n'est coupé : le champ le dit. */
  max?: number;
  /** Texte fixe avant la saisie, « https:// ». Collé avec la valeur, il n'est pas doublé. */
  before?: string;
  /** Texte fixe après la saisie, « € ». */
  after?: string;
  /** Écrit « facultatif » à côté du nom. */
  optional?: boolean;
  placeholder?: string;
  autoComplete?: string;
  /** Clavier du téléphone, quand `type` ne suffit pas. */
  inputMode?: ComponentProps<"input">["inputMode"];
  autoFocus?: boolean;
  /** Identifiant du champ. */
  id?: string;
  /** Nom du champ dans un formulaire. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  optional: "facultatif",
  missing: "À remplir.",
  tooLong: (max: number) => `${max} caractères au plus. Rien n’a été coupé.`,
  meant: (text: string) => `Vouliez-vous dire ${text}\u00a0?`,
  show: "Voir",
  hide: "Masquer",
  caps: "Les majuscules sont verrouillées.",
};

const MAILS = ["gmail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr", "yahoo.com", "yahoo.fr", "icloud.com", "orange.fr", "wanadoo.fr", "laposte.net", "free.fr", "live.fr", "proton.me"];

/** Nombre de fautes de frappe entre deux mots : lettre en trop, oubliée, changée, ou deux lettres inversées. */
function slips(a: string, b: string): number {
  let older: number[] = [];
  let old = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? (older[j - 2] ?? 99) + 1 : 99;
      row[j] = Math.min((old[j] ?? 99) + 1, (row[j - 1] ?? 99) + 1, (old[j - 1] ?? 99) + (a[i - 1] === b[j - 1] ? 0 : 1), swapped);
    }
    [older, old] = [old, row];
  }
  return old[b.length] ?? 99;
}
/** « lea@gmial.com » : « lea@gmail.com ». `null` si le domaine est connu, ou ne ressemble à aucun de ceux qui le sont. */
export function nearMail(value: string, domains: readonly string[] = MAILS): string | null {
  const at = value.lastIndexOf("@");
  const given = value.slice(at + 1).trim().toLowerCase();
  if (at < 1 || given === "" || domains.includes(given)) return null;
  // gmail n'existe qu'en .com : « gmail.fr » est une faute, alors que « yahoo.it » n'en est pas une.
  const [near] = given.startsWith("gmail.") ? ["gmail.com"] : domains.filter((d) => slips(given, d) <= (d.length > 8 ? 2 : 1)).sort((a, b) => slips(given, a) - slips(given, b));
  return near ? value.slice(0, at + 1) + near : null;
}

const count = (text: string) => [...text].length;

/** Un champ de saisie. L'erreur attend que l'on ait fini, dit ce qui manque, et s'en va dès que c'est corrigé. */
export function TextField({ label, value, onChange, type = "text", lines = 1, hint, check, error = null, suggest, max, before = "", after = "", optional = false, placeholder, autoComplete, inputMode, autoFocus = false, id, name, required = false, disabled = false, labels, className = "", ...rest }: TextFieldProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const field = useRef<Field>(null);
  /** La saisie a été quittée : elle peut être jugée. Une valeur déjà là au départ l'est tout de suite. */
  const [judged, setJudged] = useState(value !== "");
  /** Ce que le navigateur reproche à une valeur, dans sa langue. */
  const [native, setNative] = useState({ of: "", text: "" });
  const [server, setServer] = useState({ error, gone: false });
  if (server.error !== error) setServer({ error, gone: false });
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);

  const size = count(value);
  const over = max !== undefined && size > max;
  // Un champ facultatif laissé vide n'est jamais en faute.
  const faultOf = (text: string) => (text === "" ? null : max !== undefined && count(text) > max ? words.tooLong(max) : (check?.(text) ?? null));
  const fault = faultOf(value);
  const problem = (server.gone ? null : error) ?? (over ? fault : null) ?? (judged ? (fault ?? (native.of === value && native.text ? native.text : null)) : null);
  const idea = judged && !problem && value !== "" ? (suggest?.(value) ?? null) : null;

  // Le formulaire qui contient le champ ne part pas tant qu'il est en faute.
  useEffect(() => field.current?.setCustomValidity(fault ?? ""), [fault]);
  // Un mot de passe repart caché : c'est à cette condition que le navigateur propose de le retenir.
  useEffect(() => {
    const form = field.current?.form;
    if (!visible || !form) return;
    const cover = () => setVisible(false);
    form.addEventListener("submit", cover);
    return () => form.removeEventListener("submit", cover);
  }, [visible]);

  const read = (el: Field, text: string) => {
    el.setCustomValidity(faultOf(text) ?? "");
    setNative({ of: text, text: el.validity.valueMissing ? words.missing : el.validationMessage });
    return el.validity.valid;
  };
  const change = (el: Field) => {
    let next = el.value;
    if (before && next.startsWith(before)) next = next.slice(before.length);
    if (after && next.endsWith(after)) next = next.slice(0, -after.length).trimEnd();
    if (error) setServer({ error, gone: true });
    // Corrigé : le reproche s'en va. Le suivant attendra que l'on ait de nouveau fini.
    if (read(el, next)) setJudged(false);
    onChange(next);
  };
  const refused = (event: FormEvent<Field>) => {
    const el = event.currentTarget;
    // Le reproche s'écrit sous le champ. La bulle du navigateur, elle, disparaît toute seule.
    event.preventDefault();
    read(el, value);
    setJudged(true);
    const first = [...(el.form?.elements ?? [])].find((e) => e.matches("input, textarea, select") && !(e as Field).validity.valid);
    if (first === el) el.focus();
  };

  const shared = {
    id: id ?? own,
    name,
    value,
    placeholder,
    autoComplete,
    inputMode,
    autoFocus,
    required,
    disabled,
    "data-field": "",
    "aria-invalid": problem ? true : undefined,
    "aria-describedby": [before && `${own}-before`, after && `${own}-after`, `${own}-help`].filter(Boolean).join(" "),
    onInvalid: refused,
    onBlur: (e: { currentTarget: Field }) => {
      setCaps(false);
      if (value === "") return;
      read(e.currentTarget, value);
      setJudged(true);
    },
  };
  const look = "min-w-0 flex-1 bg-transparent px-3 text-start outline-none placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]";
  const plain = (type === "text" || type === "search") && !["url", "email", "tel"].includes(inputMode ?? "");
  return (
    <div {...rest} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${disabled ? "opacity-50" : ""} ${className}`}>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id ?? own} className="font-medium">{label}</label>
        {optional && <span className="text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{words.optional}</span>}
      </div>
      <div
        // Une adresse, un numéro ou un mot de passe s'écrivent de gauche à droite dans toutes les langues.
        dir={plain ? undefined : "ltr"}
        onPointerDown={(e: PointerEvent) => {
          if (!(e.target instanceof HTMLSpanElement)) return;
          e.preventDefault();
          field.current?.focus();
        }}
        className={`flex cursor-text items-stretch rounded-(--sr-radius-control) border bg-(--sr-card) has-[[data-field]:focus-visible]:outline-2 has-[[data-field]:focus-visible]:outline-offset-2 has-[[data-field]:focus-visible]:outline-(--sr-mark) ${problem ? "border-(--sr-bad)" : "border-(--sr-edge)"}`}
      >
        {before && <span id={`${own}-before`} className="-me-2.5 flex items-center ps-3 text-(--sr-ink-2) select-none">{before}</span>}
        {lines > 1 ? (
          <textarea {...shared} ref={(el) => void (field.current = el)} rows={lines} onChange={(e) => change(e.currentTarget)} className={`${look} field-sizing-content max-h-80 resize-none py-2.5 leading-5`} style={{ minHeight: `calc(${lines}lh + 1.25rem)` }} />
        ) : (
          <input
            {...shared}
            ref={(el) => void (field.current = el)}
            type={type === "password" && visible ? "text" : type}
            {...(plain ? {} : { autoCapitalize: "none", autoCorrect: "off", spellCheck: false })}
            onChange={(e) => change(e.currentTarget)}
            onKeyUp={(e) => type === "password" && setCaps(e.getModifierState("CapsLock"))}
            className={`${look} h-11 ${plain ? "" : "rtl:text-right"}`}
          />
        )}
        {after && <span id={`${own}-after`} className="-ms-2.5 flex items-center pe-3 text-(--sr-ink-2) select-none">{after}</span>}
        {type === "password" && (
          <button
            type="button"
            disabled={disabled}
            aria-label={`${visible ? words.hide : words.show}\u00a0: ${label}`}
            // Le curseur reste où il était dans le mot de passe.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              const el = field.current;
              const [from, to] = [el?.selectionStart ?? 0, el?.selectionEnd ?? 0];
              setVisible(!visible);
              if (el && document.activeElement === el) requestAnimationFrame(() => el.setSelectionRange(from, to));
            }}
            className="m-1 min-w-20 cursor-pointer rounded-[calc(var(--sr-radius-control)-3px)] px-3 text-(length:--sr-text-xs)/[1.4] font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2"
          >
            {visible ? words.hide : words.show}
          </button>
        )}
      </div>
      <div className="mt-1.5 flex min-h-5 gap-4 text-(length:--sr-text-xs)/[1.4] leading-5 text-(--sr-ink-2)">
        <div id={`${own}-help`} className="min-w-0 flex-1">
          <span aria-live="polite">
            {problem ? (
              <span className="text-(--sr-bad)">{problem}</span>
            ) : idea ? (
              <button
                type="button"
                onClick={() => {
                  onChange(idea);
                  setJudged(false);
                  field.current?.focus();
                }}
                className="-my-2.5 rounded-(--sr-radius-inner) py-2.5 text-start text-(--sr-ink) underline decoration-(--sr-edge) underline-offset-4 outline-(--sr-mark) -outline-offset-2 hover:decoration-current focus-visible:outline-2"
              >
                {words.meant(idea)}
              </button>
            ) : (
              caps && words.caps
            )}
          </span>
          {!problem && !idea && !caps && hint}
        </div>
        {max !== undefined && size >= max * 0.8 && <bdi className={`shrink-0 tabular-nums ${over ? "font-medium text-(--sr-bad)" : ""}`}>{size} / {max}</bdi>}
      </div>
    </div>
  );
}
