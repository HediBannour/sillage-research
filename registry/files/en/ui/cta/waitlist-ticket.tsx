"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type FormEvent } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";

/** What your server answers. Everything is optional: the ticket only writes what it receives. */
export interface TicketAnswer {
  /** The real place in line. */
  place?: number;
  /** A reference to keep. */
  code?: string;
}

export interface WaitlistTicketProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** What people are waiting for. */
  title: string;
  /** When, and what the person will receive. */
  text: string;
  /** Written on the back of the stub: a place, a season, a version. */
  stub: string;
  /** Signs up the address, and returns the real place if you know it. Otherwise, `null`. */
  onJoin: (email: string) => Promise<TicketAnswer | null>;
  /**
   * Language of the numbers.
   * @default "en-US"
   */
  locale?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Email address",
  join: "Take a ticket",
  joining: "Printing it",
  invalid: "Something is missing in this address. Example: name@domain.com",
  failed: "The ticket did not go through. Your address is still here: try again.",
  holder: "In the name of",
  place: "Place",
  code: "Reference",
  done: "You are on the list.",
};

/** Bars drawn from the name: the same ticket always has the same ones. */
function barsOf(seed: string): number[] {
  let state = 7;
  for (const letter of seed) state = (state * 31 + (letter.codePointAt(0) ?? 0)) % 65_521;
  return Array.from({ length: 26 }, () => {
    state = (state * 75 + 74) % 65_537;
    return 1 + (state % 4);
  });
}

/** A waitlist that gives a ticket back. The stub comes off once the sign-up is done, not before. */
export function WaitlistTicket({ title, text, stub, onJoin, locale = "en-US", labels, className = "", ...rest }: WaitlistTicketProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<"ask" | "busy" | "done">("ask");
  const [error, setError] = useState<"invalid" | "failed" | null>(null);
  const [answer, setAnswer] = useState<TicketAnswer>({});
  const field = useRef<HTMLInputElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const join = (event: FormEvent) => {
    event.preventDefault();
    if (phase !== "ask") return;
    const to = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      setError("invalid");
      return field.current?.focus();
    }
    setError(null);
    setPhase("busy");
    // A sign-up that fails before it even promises also counts as a failure.
    new Promise<TicketAnswer | null>((given) => given(onJoin(to))).then(
      (given) => {
        if (!alive.current) return;
        setAnswer(given ?? {});
        setPhase("done");
        keepFocus(() => done.current);
      },
      () => {
        if (!alive.current) return;
        setPhase("ask");
        setError("failed");
      },
    );
  };
  const torn = phase === "done";
  const facts = [answer.place !== undefined && [words.place, answer.place.toLocaleString(locale)], answer.code && [words.code, answer.code]].filter((row): row is [string, string] => Array.isArray(row));
  // The notches and the teeth are cut out of the paper: no circle laid on top, the page background shows through.
  const notch = "[--n:9px] @xl:[mask:radial-gradient(circle_var(--n)_at_var(--at)_0,#0000_98%,#000)_top/100%_51%_no-repeat,radial-gradient(circle_var(--n)_at_var(--at)_100%,#0000_98%,#000)_bottom/100%_51%_no-repeat]";
  return (
    <div {...rest} data-torn={torn} className={`group/ticket [:where(&)]:w-full [:where(&)]:max-w-2xl text-(--sr-ink) @container ${className}`}>
      <div className="grid @xl:grid-cols-[minmax(0,1fr)_11rem]">
        <div className={`flex min-h-56 flex-col justify-between gap-6 rounded-(--sr-radius-panel) bg-(--sr-card) p-6 [--at:100%] rtl:[--at:0%] @xl:rounded-e-none @xl:p-8 ${notch}`}>
          <div>
            <h3 className="text-(length:--sr-text-2xl)/[1.08] leading-tight font-medium tracking-tight text-balance">{title}</h3>
            <p className="mt-2 max-w-md text-pretty text-(--sr-ink-2)">{text}</p>
          </div>
          {torn ? (
            <div ref={done} tabIndex={-1} role="status" className="outline-none [transition:opacity_var(--sr-dur-slow),translate_var(--sr-dur-slow)_var(--sr-ease-enter)] starting:translate-y-(--sr-shift-3) starting:opacity-0">
              <p className="font-medium text-(--sr-good)">{words.done}</p>
              <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3 text-(length:--sr-text-sm)/[1.45]">
                {[[words.holder, email.trim()], ...facts].map(([name, value]) => (
                  <div key={name} className="min-w-0"><dt className="text-(--sr-ink-2)">{name}</dt><dd className="mt-0.5 font-medium break-words tabular-nums"><bdi>{value}</bdi></dd></div>
                ))}
              </dl>
            </div>
          ) : (
            <form noValidate onSubmit={join}>
              <label htmlFor={id} className="mb-1.5 block text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{words.field}</label>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={field}
                  id={id}
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  readOnly={phase === "busy"}
                  aria-invalid={error === "invalid" || undefined}
                  aria-describedby={error ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                  className="h-12 min-w-0 flex-[1_1_12rem] rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-paper) px-4 text-(length:--sr-text-base)/[1.55] outline-(--sr-mark) focus-visible:outline-2 aria-invalid:border-(--sr-bad)"
                />
                <button type="submit" aria-disabled={phase === "busy" || undefined} className="h-12 grow rounded-(--sr-radius-control) bg-(--sr-mark) px-5 font-medium text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 transition-[background-color,scale] duration-(--sr-dur-tap) hover:bg-(--sr-mark-hover) focus-visible:outline-2 active:scale-(--sr-press) @xl:grow-0">{phase === "busy" ? words.joining : words.join}</button>
              </div>
              <p id={`${id}-error`} role="alert" className={error ? "mt-2 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)" : "sr-only"}>{error && words[error]}</p>
            </form>
          )}
        </div>
        {/* The stub: it holds by the perforation, then leans and moves away. */}
        <div aria-hidden="true" className={`relative hidden origin-bottom-left rounded-e-(--sr-radius-panel) bg-(--sr-card) transition-[rotate,translate] duration-(--sr-dur-scene) ease-(--sr-ease-settle) [--at:0%] group-data-[torn=true]/ticket:translate-x-3 group-data-[torn=true]/ticket:rotate-[5deg] rtl:origin-bottom-right rtl:[--at:100%] rtl:group-data-[torn=true]/ticket:-translate-x-3 rtl:group-data-[torn=true]/ticket:-rotate-[5deg] @xl:block ${notch}`}>
          <span className="absolute inset-y-4 start-0 border-s-2 border-dashed border-(--sr-rule-strong)" />
          <span className="flex h-full items-stretch justify-between gap-4 py-7 ps-8 pe-6">
            <span className="rotate-180 self-end text-(length:--sr-text-lg)/[1.4] leading-tight font-medium tracking-tight [text-orientation:sideways] [writing-mode:vertical-rl]">{stub}</span>
            <span className="flex w-14 flex-col justify-between">
              {barsOf(torn ? email : stub).map((size, i) => <span key={i} className="w-full origin-right bg-(--sr-ink) transition-[scale] duration-(--sr-dur-slow) ease-(--sr-ease-enter)" style={{ height: size, scale: torn ? "1 1" : "0.35 1", transitionDelay: `${i * 14}ms` } as CSSProperties} />)}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
