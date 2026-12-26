"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";

export type NoticeTone = "bad" | "warn" | "info" | "good";

export interface Notice {
  id: string;
  /** `bad` : ça bloque. `warn` : ça va bloquer. `info` : à savoir. `good` : c'est réglé. */
  tone: NoticeTone;
  /** Ce qui se passe, puis ce que ça change pour la personne. Une phrase, deux au plus. */
  text: ReactNode;
  /** Ce qu'elle peut y faire. Avec `href`, c'est un lien. */
  action?: { label: string; href?: string; onClick?: () => void };
  /** La cause est encore là : pas de croix. Le message s'en va quand vous le retirez de la liste. */
  sticky?: boolean;
}

export interface NoticeBannerProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Les messages en cours. Le plus grave passe devant ; à gravité égale, votre ordre est gardé. */
  notices: readonly Notice[];
  /** Fermé par la personne. À vous de retenir qu'elle l'a lu, pour ne pas le lui remontrer demain. */
  onDismiss: (id: string) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  region: "Messages du service",
  bad: "Incident",
  warn: "Attention",
  info: "Information",
  good: "Réglé",
  place: (at: number, of: number) => `${at} sur ${of}`,
  next: "message suivant",
  close: "Fermer ce message",
};

const RANK: Record<NoticeTone, number> = { bad: 0, warn: 1, info: 2, good: 3 };
const LOOK: Record<NoticeTone, { box: string; icon: string; path: string }> = {
  bad: { box: "bg-(--sr-bad-wash)", icon: "text-(--sr-bad)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM8 4.9v3.8M8 11v.1" },
  warn: { box: "bg-(--sr-warn-wash)", icon: "text-(--sr-warn)", path: "M8 2.2 14.5 13.5h-13ZM8 6.5v3.2M8 11.7v.1" },
  info: { box: "bg-(--sr-card)", icon: "text-(--sr-ink-2)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM8 7.4v3.8M8 4.9V5" },
  good: { box: "bg-(--sr-good-wash)", icon: "text-(--sr-good)", path: "M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 0 1 8 1.8ZM5.2 8.2l2 2 3.7-4.1" },
};

/** Le plus grave d'abord. À gravité égale, l'ordre reçu. */
export function bySeverity(notices: readonly Notice[]): Notice[] {
  return [...notices].sort((a, b) => RANK[a.tone] - RANK[b.tone]);
}

const BUTTON = "inline-flex min-h-9 items-center rounded-(--sr-radius-control) px-2.5 font-medium outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-rule) focus-visible:outline-2 pointer-coarse:min-h-11";

/** Ce que tout le monde doit savoir, en haut de l'application. Un message à la fois, le plus grave devant. */
export function NoticeBanner({ notices, onDismiss, labels, className = "", ref, ...rest }: NoticeBannerProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const all = bySeverity(notices);
  const first = all[0];
  /** Le message que la personne est allée lire. Il tient tant que rien de plus grave n'arrive. */
  const [read, setRead] = useState<{ id: string; behind: string } | null>(null);
  const at = Math.max(0, read && read.behind === first?.id ? all.findIndex((one) => one.id === read.id) : 0);
  const current = all[at];
  // Le premier message est là avec la page : seuls ceux d'après apparaissent en fondu.
  const [opening] = useState(first?.id);

  const close = () => {
    if (!current) return;
    const left = all.filter((one) => one !== current);
    const next = left[at % left.length];
    setRead(next && left[0] ? { id: next.id, behind: left[0].id } : null);
    onDismiss(current.id);
    // La croix a pu partir avec son message. Le focus reste à cette place, et la tabulation repart d'ici.
    requestAnimationFrame(() => document.activeElement === document.body && root.current?.focus({ preventScroll: true }));
  };

  const Action = current?.action?.href ? "a" : "button";
  return (
    <section {...rest} ref={root} tabIndex={-1} aria-label={current && words.region} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2 ${className}`}>
      <div className={current && `flex items-start gap-3 py-1.5 ps-4 pe-2 transition-colors duration-(--sr-dur-base) ${LOOK[current.tone].box}`}>
        {current && (
          <svg viewBox="0 0 16 16" className={`mt-2.5 size-4 shrink-0 pointer-coarse:mt-3.5 ${LOOK[current.tone].icon}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={LOOK[current.tone].path} />
          </svg>
        )}
        <div className={current && "flex min-w-0 flex-1 flex-wrap items-center gap-x-3"}>
          {/* Les deux zones annoncées existent avant le premier message : sinon, il ne serait pas lu. */}
          {(["alert", "status"] as const).map((role) => (
            <div key={role} role={role} className="min-w-0 flex-1 basis-60 empty:sr-only">
              {current && (current.tone === "bad") === (role === "alert") && (
                <p key={current.id} className={`py-2 text-pretty pointer-coarse:py-3 ${current.id === opening ? "" : "[transition:opacity_var(--sr-dur-base)] starting:opacity-0"}`}>
                  <span className="sr-only">{`${words[current.tone]}\u00a0: `}</span>
                  {current.text}
                </p>
              )}
            </div>
          ))}
          {current && (current.action || all.length > 1) && (
            <div className="-ms-2.5 flex flex-wrap items-center gap-x-1">
              {current.action && (
                <Action {...(current.action.href ? { href: current.action.href } : { type: "button" as const })} onClick={current.action.onClick} className={`${BUTTON} underline decoration-(--sr-edge) underline-offset-4 hover:decoration-current`}>
                  {current.action.label}
                </Action>
              )}
              {all.length > 1 && first && (
                <button
                  type="button"
                  aria-label={`${words.place(at + 1, all.length)}, ${words.next}`}
                  onClick={() => setRead({ id: (all[(at + 1) % all.length] as Notice).id, behind: first.id })}
                  className={`${BUTTON} gap-1.5 text-(--sr-ink-2) tabular-nums hover:text-(--sr-ink)`}
                >
                  <bdi>{words.place(at + 1, all.length)}</bdi>
                  <svg viewBox="0 0 16 16" className="size-3.5 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6 3 5 5-5 5" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>
        {current && !current.sticky && (
          <button type="button" aria-label={words.close} onClick={close} className={`${BUTTON} text-(--sr-ink-2) hover:text-(--sr-ink) pointer-coarse:px-3.5`}>
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
