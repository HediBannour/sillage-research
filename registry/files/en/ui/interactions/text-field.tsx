"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type PointerEvent, type ReactNode } from "react";

type Field = HTMLInputElement | HTMLTextAreaElement;

export interface TextFieldProps extends Omit<ComponentProps<"div">, "autoFocus" | "children" | "id" | "inputMode" | "onChange"> {
  /** Name of the field, always visible. */
  label: string;
  /** The text entered. */
  value: string;
  /** Called at every keystroke. */
  onChange: (value: string) => void;
  /**
   * Kind of input. It chooses the phone's keyboard; `password` adds the button that shows it.
   * @default "text"
   */
  type?: "text" | "email" | "password" | "url" | "tel" | "search";
  /**
   * More than one: the starting height of a long text. The field grows with it.
   * @default 1
   */
  lines?: number;
  /** The help, under the field. An error takes its place: nothing jumps. */
  hint?: ReactNode;
  /** What this value lacks, or `null`. Said once the field is left, removed as soon as it is corrected. */
  check?: (value: string) => string | null;
  /** The server's refusal. The first keystroke clears it. */
  error?: string | null;
  /** A correction to offer once the field is left, or `null`. `nearMail` spots a mistyped address. */
  suggest?: (value: string) => string | null;
  /** Accepted characters. Beyond that, nothing is cut: the field says so. */
  max?: number;
  /** Fixed text before the input, “https://”. Pasted with the value, it is not doubled. */
  before?: string;
  /** Fixed text after the input, “kg”. */
  after?: string;
  /** Writes “optional” next to the name. */
  optional?: boolean;
  placeholder?: string;
  autoComplete?: string;
  /** The phone's keyboard, when `type` is not enough. */
  inputMode?: ComponentProps<"input">["inputMode"];
  autoFocus?: boolean;
  /** Identifier of the field. */
  id?: string;
  /** Name of the field in a form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  optional: "optional",
  missing: "Fill this in.",
  tooLong: (max: number) => `${max} characters at most. Nothing was cut.`,
  meant: (text: string) => `Did you mean ${text}?`,
  show: "Show",
  hide: "Hide",
  caps: "Caps Lock is on.",
};

const MAILS = ["gmail.com", "outlook.com", "outlook.fr", "hotmail.com", "hotmail.fr", "yahoo.com", "yahoo.fr", "icloud.com", "orange.fr", "wanadoo.fr", "laposte.net", "free.fr", "live.fr", "proton.me"];

/** Number of typing mistakes between two words: an extra letter, a missing one, a changed one, or two letters swapped. */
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
/** “lea@gmial.com”: “lea@gmail.com”. `null` if the domain is known, or looks like none of those that are. */
export function nearMail(value: string, domains: readonly string[] = MAILS): string | null {
  const at = value.lastIndexOf("@");
  const given = value.slice(at + 1).trim().toLowerCase();
  if (at < 1 || given === "" || domains.includes(given)) return null;
  // gmail only exists in .com: “gmail.fr” is a mistake, whereas “yahoo.it” is not.
  const [near] = given.startsWith("gmail.") ? ["gmail.com"] : domains.filter((d) => slips(given, d) <= (d.length > 8 ? 2 : 1)).sort((a, b) => slips(given, a) - slips(given, b));
  return near ? value.slice(0, at + 1) + near : null;
}

const count = (text: string) => [...text].length;

/** An input field. The error waits until you are done, says what is missing, and goes away as soon as it is fixed. */
export function TextField({ label, value, onChange, type = "text", lines = 1, hint, check, error = null, suggest, max, before = "", after = "", optional = false, placeholder, autoComplete, inputMode, autoFocus = false, id, name, required = false, disabled = false, labels, className = "", ...rest }: TextFieldProps) {
  const words = { ...LABELS, ...labels };
  const own = useId();
  const field = useRef<Field>(null);
  /** The field has been left: it can be judged. A value already there at the start is judged at once. */
  const [judged, setJudged] = useState(value !== "");
  /** What the browser objects to in a value, in its own language. */
  const [native, setNative] = useState({ of: "", text: "" });
  const [server, setServer] = useState({ error, gone: false });
  if (server.error !== error) setServer({ error, gone: false });
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);

  const size = count(value);
  const over = max !== undefined && size > max;
  // An optional field left empty is never at fault.
  const faultOf = (text: string) => (text === "" ? null : max !== undefined && count(text) > max ? words.tooLong(max) : (check?.(text) ?? null));
  const fault = faultOf(value);
  const problem = (server.gone ? null : error) ?? (over ? fault : null) ?? (judged ? (fault ?? (native.of === value && native.text ? native.text : null)) : null);
  const idea = judged && !problem && value !== "" ? (suggest?.(value) ?? null) : null;

  // The form that contains the field does not leave as long as it is at fault.
  useEffect(() => field.current?.setCustomValidity(fault ?? ""), [fault]);
  // A password leaves hidden: on that condition the browser offers to remember it.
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
    // Corrected: the objection goes away. The next one will wait until the person has finished again.
    if (read(el, next)) setJudged(false);
    onChange(next);
  };
  const refused = (event: FormEvent<Field>) => {
    const el = event.currentTarget;
    // The objection is written under the field. The browser's bubble disappears by itself.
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
        // An address, a number or a password is written from left to right in every language.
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
            aria-label={`${visible ? words.hide : words.show}: ${label}`}
            // The cursor stays where it was in the password.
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
