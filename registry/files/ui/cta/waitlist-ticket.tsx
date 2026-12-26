"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type FormEvent } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";

/** Ce que répond votre serveur. Tout est facultatif : le billet n'écrit que ce qu'il reçoit. */
export interface TicketAnswer {
  /** La place réelle dans la file. */
  place?: number;
  /** Une référence à garder. */
  code?: string;
}

export interface WaitlistTicketProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Ce que l'on attend. */
  title: string;
  /** Quand, et ce que la personne recevra. */
  text: string;
  /** Écrit au dos du talon : un lieu, une saison, une version. */
  stub: string;
  /** Inscrit l'adresse, et rend la place réelle si vous la connaissez. Sinon, `null`. */
  onJoin: (email: string) => Promise<TicketAnswer | null>;
  /**
   * Langue des nombres.
   * @default "fr-FR"
   */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  field: "Adresse e-mail",
  join: "Prendre un billet",
  joining: "On l’imprime",
  invalid: "Il manque quelque chose à cette adresse. Exemple\u00a0: prenom@domaine.fr",
  failed: "Le billet n’est pas parti. Votre adresse est toujours là\u00a0: réessayez.",
  holder: "Au nom de",
  place: "Place",
  code: "Référence",
  done: "Vous êtes sur la liste.",
};

/** Des barres tirées du nom : le même billet a toujours les mêmes. */
function barsOf(seed: string): number[] {
  let state = 7;
  for (const letter of seed) state = (state * 31 + (letter.codePointAt(0) ?? 0)) % 65_521;
  return Array.from({ length: 26 }, () => {
    state = (state * 75 + 74) % 65_537;
    return 1 + (state % 4);
  });
}

/** Une liste d'attente qui rend un billet. Le talon se détache quand l'inscription est faite, pas avant. */
export function WaitlistTicket({ title, text, stub, onJoin, locale = "fr-FR", labels, className = "", ...rest }: WaitlistTicketProps) {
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
    // Une inscription qui échoue avant même de promettre compte aussi comme un échec.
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
  // Les encoches et les dents se découpent dans le papier : aucun rond posé dessus, le fond de la page passe.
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
        {/* Le talon : il tient par la perforation, puis se penche et s'écarte. */}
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
