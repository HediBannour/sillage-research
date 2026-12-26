"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";

/** Nothing: all good. A sentence: why not, written for the person. A rejected promise: a failure, said in the piece's own words. */
type Answer = Promise<void> | Promise<string | undefined>;

export interface SignInProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "title"> {
  /** Title: “Sign in to Caldera”. */
  title: string;
  /** Under the title: what waits on the other side, or who it is for. */
  children?: ReactNode;
  /** Sends a code to this address. Answer the same way whether the account exists or not: the page must not say who is a customer. */
  onEmail: (email: string) => Answer;
  /** Checks the code. Correct: it is up to you to open what comes next. */
  onCode: (code: string, email: string) => Answer;
  /** Signs in with a passkey from the device. Without this function, nothing is offered. */
  onPasskey?: () => Answer;
  /** The company sign-in: “Sign in with your company”. */
  providers?: readonly { id: string; label: string }[];
  /** Receives the chosen provider. It is up to you to open the company's sign-in page. */
  onProvider?: (id: string) => unknown;
  /** Address already known on this device. */
  defaultEmail?: string;
  /**
   * Number of digits in the code.
   * @default 6
   */
  digits?: number;
  /**
   * Seconds before another code can be requested.
   * @default 30
   */
  resendAfter?: number;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  email: "Email address",
  next: "Send me a code",
  passkey: "Use this device",
  or: "or",
  invalid: "Part of the address is missing: it looks like name@example.com.",
  sent: (email: string) => `If there is an account for ${email}, a code is on its way.`,
  code: (digits: number) => `${digits}-digit code`,
  change: "Use another address",
  verify: "Sign in",
  resend: "Send another code",
  wait: (seconds: number) => `Send again in ${seconds} s`,
  again: "A new code is on its way. The previous one no longer works.",
  spam: "Nothing yet? Check your spam folder.",
  working: "One moment…",
  failed: "We could not reach the server. Try again.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const FIELD = `h-11 w-full rounded-(--sr-radius-control) border bg-(--sr-card) px-3 pointer-coarse:text-(length:--sr-text-base)/[1.55] ${FOCUS}`;
const LINK = "underline decoration-(--sr-edge) underline-offset-4 hover:decoration-current";
const BUTTON = `inline-flex min-h-11 w-full items-center justify-center rounded-(--sr-radius-control) px-4 font-medium disabled:opacity-60 ${FOCUS}`;

/** Signing in without a password: an address, a code, and nothing to remember. The page never says whether an account exists. */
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
  /** The pressed button, until its answer is in. */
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
  // A step the person asked for: the focus goes there with them. When the page loads, it does not move.
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) field.current?.focus();
  }, [step]);

  /** Waits for the answer. Returns true if all is well; otherwise says why, and what was typed stays. */
  const ask = async (name: string, work: () => unknown) => {
    if (busy) return false;
    setBusy(name);
    setProblem("");
    setNote("");
    let said: unknown = words.failed;
    try {
      said = await work();
    } catch {
      // The technical cause does not help the person: it stays in your logs.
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
    // Refused: the code is selected, the next keystroke replaces it.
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
              // “webauthn”: the device offers its passkey in the list of addresses.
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
            // “482 913” or “Your code: 482913”: only the digits count. Once complete, it sends itself.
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
