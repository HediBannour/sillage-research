"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";

/** Rien : c'est bon. Une phrase : pourquoi c'est non, écrite pour la personne. Une promesse refusée : une panne, dite avec les mots de la pièce. */
type Answer = Promise<void> | Promise<string | undefined>;

export interface SignInProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "title"> {
  /** Titre : « Entrer chez Caldera ». */
  title: string;
  /** Sous le titre : ce qui attend de l'autre côté, ou pour qui c'est. */
  children?: ReactNode;
  /** Envoie un code à cette adresse. Répondez pareil que le compte existe ou non : la page ne doit pas dire qui est client. */
  onEmail: (email: string) => Answer;
  /** Vérifie le code. Bon : c'est à vous d'ouvrir la suite. */
  onCode: (code: string, email: string) => Answer;
  /** Entre avec une clé d'accès de l'appareil. Sans cette fonction, rien n'est proposé. */
  onPasskey?: () => Answer;
  /** L'entrée de l'entreprise : « Entrer avec votre entreprise ». */
  providers?: readonly { id: string; label: string }[];
  /** Reçoit l'entrée choisie. À vous d'ouvrir la page de connexion de l'entreprise. */
  onProvider?: (id: string) => unknown;
  /** Adresse déjà connue sur cet appareil. */
  defaultEmail?: string;
  /**
   * Nombre de chiffres du code.
   * @default 6
   */
  digits?: number;
  /**
   * Secondes avant de pouvoir redemander un code.
   * @default 30
   */
  resendAfter?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  email: "Adresse mail",
  next: "Recevoir un code",
  passkey: "Entrer avec cet appareil",
  or: "ou",
  invalid: "Il manque une partie de l’adresse\u00a0: elle s’écrit nom@exemple.fr.",
  sent: (email: string) => `Si un compte existe pour ${email}, un code vient de partir.`,
  code: (digits: number) => `Code à ${digits} chiffres`,
  change: "Changer d’adresse",
  verify: "Entrer",
  resend: "Renvoyer un code",
  wait: (seconds: number) => `Renvoyer dans ${seconds} s`,
  again: "Un nouveau code vient de partir. L’ancien ne marche plus.",
  spam: "Rien reçu\u00a0? Regardez dans les indésirables.",
  working: "Un instant…",
  failed: "Nous n’avons pas pu joindre le serveur. Réessayez.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const FIELD = `h-11 w-full rounded-(--sr-radius-control) border bg-(--sr-card) px-3 pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`;
const LINK = "underline decoration-(--sr-edge) underline-offset-4 hover:decoration-current";
const BUTTON = `inline-flex min-h-11 w-full items-center justify-center rounded-(--sr-radius-control) px-4 font-medium disabled:opacity-60 ${FOCUS}`;

/** Entrer sans mot de passe : une adresse, un code, et rien à retenir. La page ne dit jamais si un compte existe. */
export function SignIn({ title, children, onEmail, onCode, onPasskey, providers = [], onProvider, defaultEmail = "", digits = 6, resendAfter = 30, labels, className = "", ref, ...rest }: SignInProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const field = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  /** Le bouton pressé, tant que sa réponse n'est pas là. */
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const [note, setNote] = useState("");
  const [left, setLeft] = useState(0);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  // Une étape demandée par la personne : le focus y arrive avec elle. Au chargement de la page, il ne bouge pas.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) field.current?.focus();
  }, [step]);

  /** Attend la réponse. Rend vrai si c'est bon ; sinon dit pourquoi, et la saisie reste. */
  const ask = async (name: string, work: () => unknown) => {
    if (busy) return false;
    setBusy(name);
    setProblem("");
    setNote("");
    let said: unknown = words.failed;
    try {
      said = await work();
    } catch {
      // La cause technique n'aide pas la personne : elle reste dans vos journaux.
    }
    if (!alive.current) return false;
    setBusy(null);
    if (typeof said !== "string") return true;
    setProblem(said);
    return false;
  };
  const start = async (event: FormEvent) => {
    event.preventDefault();
    const to = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setProblem(words.invalid);
      field.current?.focus();
      return;
    }
    if (!(await ask("email", () => onEmail(to)))) return;
    setEmail(to);
    setCode("");
    setLeft(resendAfter);
    moved.current = true;
    setStep("code");
  };
  const verify = async (whole: string) => {
    if (whole.length !== digits || (await ask("code", () => onCode(whole, email)))) return;
    // Refusé : le code est sélectionné, la frappe suivante le remplace.
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.select();
    });
  };
  const resend = async () => {
    if (left > 0 || !(await ask("resend", () => onEmail(email)))) return;
    setLeft(resendAfter);
    setCode("");
    setNote(words.again);
    field.current?.focus();
  };

  const help = `${id}-help`;
  return (
    <section {...rest} ref={root} aria-labelledby={`${id}-title`} aria-busy={busy !== null || undefined} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <h3 id={`${id}-title`} className="text-(length:--sr-text-xl)/[1.2] font-medium text-balance">{title}</h3>
      {children && <div className="mt-1.5 text-(--sr-ink-2)">{children}</div>}

      {step === "email" ? (
        <>
          <form noValidate onSubmit={(e) => void start(e)} className="mt-6">
            <label htmlFor={`${id}-email`} className="mb-2 block font-medium">{words.email}</label>
            <input
              ref={field}
              id={`${id}-email`}
              type="email"
              name="email"
              dir="ltr"
              // « webauthn » : l'appareil propose sa clé d'accès dans la liste des adresses.
              autoComplete={onPasskey ? "username webauthn" : "username"}
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setProblem("");
              }}
              aria-invalid={problem === words.invalid || undefined}
              aria-describedby={help}
              className={`${FIELD} rtl:text-right ${problem === words.invalid ? "border-(--sr-bad)" : "border-(--sr-edge)"}`}
            />
            <p id={help} role="alert" className="mt-1.5 min-h-5 text-(length:--sr-text-xs)/[1.4] leading-5 text-(--sr-bad)">{problem}</p>
            <button type="submit" disabled={busy !== null} className={`${BUTTON} mt-2 bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{busy === "email" ? words.working : words.next}</button>
          </form>
          {(onPasskey || providers.length > 0) && (
            <>
              <p className="my-5 flex items-center gap-3 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) before:h-px before:flex-1 before:bg-(--sr-rule) after:h-px after:flex-1 after:bg-(--sr-rule)">{words.or}</p>
              <div className="grid gap-2">
                {onPasskey && (
                  <button type="button" disabled={busy !== null} onClick={() => void ask("passkey", onPasskey)} className={`${BUTTON} gap-2.5 border border-(--sr-edge) hover:bg-(--sr-lift)`}>
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="5.6" cy="5.4" r="2.9" />
                      <path d="M1.2 13.8c.2-2.7 2-4.4 4.4-4.4 1 0 1.9.3 2.6.8M12 6.4a2 2 0 0 1 .8 3.8v3.6l-1 .9-.9-1 .7-.8-.7-.9.6-.7v-1.1a2 2 0 0 1 .5-3.8Z" />
                    </svg>
                    {busy === "passkey" ? words.working : words.passkey}
                  </button>
                )}
                {providers.map((one) => (
                  <button key={one.id} type="button" disabled={busy !== null} onClick={() => void ask(one.id, () => onProvider?.(one.id))} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>
                    {busy === one.id ? words.working : one.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void verify(code);
          }}
          className="mt-6 [transition:opacity_var(--sr-dur-base),translate_var(--sr-dur-base)_var(--sr-ease-enter)] starting:translate-x-(--sr-shift-3) starting:opacity-0 rtl:starting:-translate-x-(--sr-shift-3)"
        >
          <p className="wrap-anywhere text-(--sr-ink-2)">
            {words.sent(email)}{" "}
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setProblem("");
                setNote("");
                setStep("email");
              }}
              className={`rounded-(--sr-radius-inner) py-1 text-(--sr-ink) ${LINK} ${FOCUS}`}
            >
              {words.change}
            </button>
          </p>
          <label htmlFor={`${id}-code`} className="mt-5 mb-2 block font-medium">{words.code(digits)}</label>
          <input
            ref={field}
            id={`${id}-code`}
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            aria-describedby={help}
            aria-invalid={problem ? true : undefined}
            readOnly={busy === "code"}
            // « 482 913 » ou « Votre code : 482913 » : seuls les chiffres comptent. Complet, il part tout seul.
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, digits);
              setCode(next);
              setProblem("");
              if (next.length === digits && next !== code) void verify(next);
            }}
            className={`${FIELD} text-center font-(family-name:--sr-font-code) text-(length:--sr-text-lg)/[1.4] tracking-[0.4em] indent-[0.4em] tabular-nums pointer-coarse:text-(length:--sr-text-lg)/[1.4]! ${problem ? "border-(--sr-bad)" : "border-(--sr-edge)"}`}
          />
          <p id={help} role="alert" className="mt-1.5 min-h-5 text-(length:--sr-text-xs)/[1.4] leading-5 text-(--sr-bad)">{problem}</p>
          <button type="submit" disabled={busy !== null || code.length !== digits} className={`${BUTTON} mt-2 bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{busy === "code" ? words.working : words.verify}</button>
          <p className="mt-4 text-(--sr-ink-2)">
            {words.spam}{" "}
            <button type="button" aria-disabled={left > 0 || busy !== null} onClick={() => void resend()} className={`rounded-(--sr-radius-inner) py-1 tabular-nums ${left > 0 ? "cursor-default" : `text-(--sr-ink) ${LINK}`} ${FOCUS}`}>
              {left > 0 ? words.wait(left) : words.resend}
            </button>
          </p>
        </form>
      )}
      <p role="status" className="mt-2 text-(--sr-ink-2) empty:sr-only">{note}</p>
    </section>
  );
}
