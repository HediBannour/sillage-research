"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { keepFocus } from "@/lib/sillage/keep-focus";

export interface UnfoldCtaProps extends Omit<ComponentProps<"div">, "children" | "onSubmit"> {
  /** Ce que la personne obtient : « Recevoir l'accès ». */
  action: string;
  /** Envoie l'adresse. Le bouton attend la fin de la promesse, et montre l'échec si elle est rejetée. */
  onSubmit: (email: string) => Promise<unknown>;
  /** Ce qui rassure, sous le bouton : combien de messages, et quand. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Votre adresse e-mail",
  send: "Envoyer",
  sending: "Envoi",
  invalid: "Il manque quelque chose à cette adresse. Exemple\u00a0: prenom@domaine.fr",
  failed: "L’envoi n’a pas abouti. Votre adresse est toujours là\u00a0: réessayez.",
  done: "C’est noté. Un message part vers",
};

/** Un bouton qui se déplie en champ, à l'endroit même où l'on a cliqué. On ne change ni de page ni d'idée. */
export function UnfoldCta({ action, onSubmit, note, labels, className = "", ...rest }: UnfoldCtaProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [phase, setPhase] = useState<"shut" | "open" | "busy" | "done">("shut");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<"invalid" | "failed" | null>(null);
  const [widths, setWidths] = useState<{ shut: number; send: number } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const second = useRef<HTMLSpanElement>(null);
  const open = phase === "open" || phase === "busy";
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Le même bouton passe d'un mot à l'autre : les deux largeurs se lisent dans le texte, polices comprises.
  useLayoutEffect(() => {
    const [a, b] = [first.current, second.current];
    if (!a || !b) return;
    const measure = () => setWidths({ shut: Math.ceil(a.offsetWidth), send: Math.ceil(b.offsetWidth) });
    const observer = new ResizeObserver(measure);
    observer.observe(a);
    observer.observe(b);
    return () => observer.disconnect();
  }, [phase === "done"]); // eslint-disable-line react-hooks/exhaustive-deps

  const unfold = () => {
    // Le champ s'ouvre tout de suite, dans le geste : sinon le clavier du téléphone ne viendrait pas.
    flushSync(() => setPhase("open"));
    field.current?.focus({ preventScroll: true });
  };
  const fold = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || phase !== "open" || email) return;
    setPhase("shut");
    setError(null);
    button.current?.focus();
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (phase === "shut") return unfold();
    if (phase === "busy") return;
    const to = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setError("invalid");
      return field.current?.focus();
    }
    setError(null);
    setPhase("busy");
    // Un envoi qui échoue avant même de promettre compte aussi comme un échec.
    new Promise((sent) => sent(onSubmit(to))).then(
      () => {
        if (!alive.current) return;
        setPhase("done");
        keepFocus(() => done.current);
      },
      () => {
        if (!alive.current) return;
        setPhase("open");
        setError("failed");
      },
    );
  };
  return (
    <div {...rest} className={`[:where(&)]:w-full [:where(&)]:max-w-md text-(--sr-ink) ${className}`}>
      {phase === "done" ? (
        <p ref={done} tabIndex={-1} role="status" className="flex min-h-14 items-center gap-3 rounded-(--sr-radius-panel) bg-(--sr-good-wash) px-5 py-3 text-(--sr-good) outline-none [transition:opacity_var(--sr-dur-slow)] starting:opacity-0">
          <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength="1" d="m4 10.5 4 4 8-9" className="[stroke-dasharray:1] [stroke-dashoffset:0] [transition:stroke-dashoffset_var(--sr-dur-slow)_var(--sr-ease-enter)_120ms] starting:[stroke-dashoffset:1]" /></svg>
          <span className="min-w-0 break-words">{words.done} <bdi className="font-medium">{email.trim()}</bdi></span>
        </p>
      ) : (
        <form
          noValidate
          onSubmit={send}
          onKeyDown={fold}
          data-open={open}
          style={widths ? ({ "--shut": `${widths.shut}px`, "--send": `${widths.send}px` } as CSSProperties) : undefined}
          className="group/unfold relative h-14 w-(--shut,max-content) max-w-full rounded-(--sr-radius-panel) border border-transparent transition-[width,background-color,border-color] duration-(--sr-dur-slow) ease-(--sr-ease-enter) focus-within:data-[open=true]:border-(--sr-mark) data-[open=true]:w-full data-[open=true]:border-(--sr-edge) data-[open=true]:bg-(--sr-card)"
        >
          <div inert={!open} className="absolute inset-y-0 start-0 end-[calc(var(--send,8rem)+4px)] grid content-center ps-5 opacity-0 transition-opacity duration-(--sr-dur-base) group-data-[open=true]/unfold:opacity-100 group-data-[open=true]/unfold:delay-(--sr-dur-quick)">
            {/* Le nom du champ reste au-dessus de ce que l'on écrit : il ne disparaît pas à la première lettre. */}
            <label htmlFor={id} className="text-(length:--sr-text-xs)/[1.4] leading-4 text-(--sr-ink-2)">{words.field}</label>
            <input
              ref={field}
              id={id}
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              spellCheck={false}
              value={email}
              readOnly={phase === "busy"}
              aria-invalid={error === "invalid" || undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              className="w-full bg-transparent text-(length:--sr-text-base)/[1.55] leading-6 outline-none"
            />
          </div>
          <button
            ref={button}
            type="submit"
            aria-expanded={phase === "shut" ? false : undefined}
            aria-disabled={phase === "busy" || undefined}
            className="absolute inset-y-0 end-0 w-full overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-mark) font-medium text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 [transition:width_var(--sr-dur-slow)_var(--sr-ease-enter),inset_var(--sr-dur-slow)_var(--sr-ease-enter),background-color_var(--sr-dur-quick),scale_var(--sr-dur-tap)] group-data-[open=true]/unfold:inset-y-1 group-data-[open=true]/unfold:end-1 group-data-[open=true]/unfold:w-(--send) hover:bg-(--sr-mark-hover) focus-visible:outline-2 active:scale-(--sr-press) forced-colors:border"
          >
            <span ref={first} aria-hidden={open || undefined} className={`absolute top-1/2 left-1/2 -translate-1/2 px-7 whitespace-nowrap transition-opacity duration-(--sr-dur-quick) ${open ? "opacity-0" : "delay-(--sr-dur-quick)"}`}>{action}</span>
            <span ref={second} aria-hidden={!open || undefined} className={`absolute top-1/2 left-1/2 -translate-1/2 px-5 whitespace-nowrap transition-opacity duration-(--sr-dur-quick) ${open ? "delay-(--sr-dur-quick)" : "opacity-0"} ${phase === "busy" ? "animate-pulse [animation-play-state:var(--sr-loop)]" : ""}`}>{phase === "busy" ? words.sending : words.send}</span>
          </button>
        </form>
      )}
      <p id={`${id}-error`} role="alert" className={error ? "mt-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)" : "sr-only"}>{error && words[error]}</p>
      {note && phase !== "done" && !error && <p className="mt-2.5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{note}</p>}
    </div>
  );
}
