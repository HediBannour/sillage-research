"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface Purpose {
  id: string;
  /** Ce que ça fait, en quelques mots : « Mesurer l'audience ». */
  label: string;
  /** Qui s'en sert, et pour quoi. Une phrase, sans jargon. */
  detail: ReactNode;
  /** Le site ne marche pas sans : dit, mais pas demandé. */
  required?: boolean;
}
/** Le choix, tel que vous le gardez. */
export interface Consent {
  /** Finalités acceptées. */
  given: string[];
  /** Toutes celles proposées ce jour-là. Une nouvelle se redemande. */
  asked: string[];
  /** Date du choix, au format ISO. */
  at: string;
}

export interface ConsentBannerProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "onChange"> {
  open: boolean;
  /** Reçoit `false` après un choix, ou quand on referme sans rien changer. */
  onOpenChange: (open: boolean) => void;
  /** Ce à quoi les traceurs servent, un usage par ligne. */
  purposes: readonly Purpose[];
  /** Le choix enregistré. `null` tant qu'il n'y en a pas : rien ne doit être déposé. */
  value: Consent | null;
  /** Le choix, à garder tel quel. Un refus est un choix : il arrive ici aussi. */
  onChange: (value: Consent) => void;
  /** Qui demande, et où lire le reste. */
  children?: ReactNode;
  /** Reste dans le parent positionné au lieu de flotter au-dessus de la page. */
  contained?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: "Ce que vous acceptez, ou pas",
  refuse: "Tout refuser",
  accept: "Tout accepter",
  save: "Garder ce choix",
  always: "Toujours actif",
  close: "Fermer sans rien changer",
};

/** Faut-il demander ? Oui sans choix enregistré, si une finalité s'est ajoutée, ou si le choix a vieilli. Non quand il n'y a rien à refuser. */
export function mustAsk(purposes: readonly Purpose[], saved: Consent | null, now: Date, months = 6): boolean {
  const optional = purposes.filter((one) => !one.required);
  if (!optional.length) return false;
  if (!saved || optional.some((one) => !saved.asked.includes(one.id))) return true;
  const until = new Date(saved.at);
  until.setMonth(until.getMonth() + months);
  // Une date illisible ne prouve rien : on redemande.
  return !(now < until);
}

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `min-h-11 rounded-(--sr-radius-control) px-3 font-medium ${FOCUS}`;

/** Le choix des cookies en une seule page : chaque usage avec son interrupteur, éteint au départ, et deux boutons qui se valent. */
export function ConsentBanner({ open, onOpenChange, purposes, value, onChange, children, contained = false, labels, className = "", ref, ...rest }: ConsentBannerProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const title = useRef<HTMLHeadingElement>(null);
  const origin = useRef<Element | null>(null);
  const optional = purposes.filter((one) => !one.required).map((one) => one.id);
  const saved = optional.filter((one) => value?.given.includes(one));
  const [draft, setDraft] = useState<string[] | null>(null);
  const picked = draft ?? saved;
  const changed = picked.length !== saved.length || picked.some((one) => !saved.includes(one));

  // Rouvert depuis un lien, il prend le focus et le rend. Au premier passage, il ne le vole pas : on peut lire la page d'abord.
  const before = useRef(open);
  useEffect(() => {
    if (before.current === open) return;
    before.current = open;
    if (open) {
      // Montré dans une zone inerte, il ne prend pas le focus : il n'a rien à rendre.
      origin.current = root.current?.closest("[inert]") ? null : document.activeElement;
      title.current?.focus({ preventScroll: true });
    } else if (document.activeElement === document.body && origin.current instanceof HTMLElement) origin.current.focus({ preventScroll: true });
  }, [open]);

  const leave = () => {
    setDraft(null);
    onOpenChange(false);
  };
  const choose = (given: string[]) => {
    onChange({ given, asked: optional, at: new Date().toISOString() });
    leave();
  };
  if (!open) return null;
  return (
    <section
      {...rest}
      ref={root}
      aria-labelledby={`${id}-title`}
      onKeyDown={(e) => {
        // Sans choix enregistré, Échap ne décide de rien à la place de la personne.
        if (e.key !== "Escape" || !value) return;
        e.preventDefault();
        e.stopPropagation();
        leave();
      }}
      className={`${contained ? "absolute" : "fixed"} inset-x-4 bottom-4 z-40 flex flex-col rounded-(--sr-radius-panel) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) shadow-(--sr-float) [:where(&)]:max-h-[min(40rem,85%)] [:where(&)]:max-w-md [transition:opacity_var(--sr-dur-slow),translate_var(--sr-dur-slow)_var(--sr-ease-enter)] starting:translate-y-(--sr-shift-3) starting:opacity-0 ${className}`}
    >
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-5 pb-1">
        <div className="flex items-start justify-between gap-3">
          <h3 ref={title} id={`${id}-title`} tabIndex={-1} className="rounded-(--sr-radius-inner) text-(length:--sr-text-base)/[1.55] font-medium text-balance outline-(--sr-mark) outline-offset-4 focus-visible:outline-2">{words.title}</h3>
          {value && (
            <button type="button" aria-label={words.close} onClick={leave} className={`-me-2 -mt-1.5 grid size-9 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink) pointer-coarse:size-11 ${FOCUS}`}>
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          )}
        </div>
        {children && <div className="mt-1 text-pretty text-(--sr-ink-2)">{children}</div>}
        <ul className="mt-3 divide-y divide-(--sr-rule) border-t border-(--sr-rule)">
          {purposes.map((one) => (
            <li key={one.id}>
              {one.required ? (
                <div className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{one.label}</p>
                    <div className="text-pretty text-(--sr-ink-2)">{one.detail}</div>
                  </div>
                  <span className="shrink-0 text-(--sr-ink-2)">{words.always}</span>
                </div>
              ) : (
                <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
                  <span className="min-w-0">
                    <span id={`${id}-${one.id}`} className="block font-medium">{one.label}</span>
                    <span id={`${id}-${one.id}-detail`} className="block text-pretty text-(--sr-ink-2)">{one.detail}</span>
                  </span>
                  <span className="relative mt-0.5 h-6 w-11 shrink-0">
                    <input
                      type="checkbox"
                      role="switch"
                      aria-labelledby={`${id}-${one.id}`}
                      aria-describedby={`${id}-${one.id}-detail`}
                      checked={picked.includes(one.id)}
                      onChange={(e) => setDraft(e.target.checked ? [...picked, one.id] : picked.filter((x) => x !== one.id))}
                      className="peer size-full cursor-pointer appearance-none rounded-full bg-(--sr-edge) outline-(--sr-mark) outline-offset-2 transition-colors duration-(--sr-dur-base) hover:bg-(--sr-ink-3) checked:bg-(--sr-mark) checked:hover:bg-(--sr-mark-hover) focus-visible:outline-2 forced-colors:border forced-colors:border-[ButtonText] forced-colors:checked:bg-[Highlight]"
                    />
                    <span aria-hidden="true" className="pointer-events-none absolute start-[3px] top-[3px] size-4.5 rounded-full bg-(--sr-paper) transition-[inset-inline-start,background-color] duration-(--sr-dur-base) ease-(--sr-ease-enter) peer-checked:start-[calc(100%-21px)] peer-checked:bg-(--sr-on-mark) forced-colors:bg-[ButtonText]" />
                  </span>
                </label>
              )}
            </li>
          ))}
        </ul>
      </div>
      {/* Refuser et accepter : même taille, même poids, même niveau. Dès qu'un interrupteur bouge, son choix prend leur place, sans décaler la liste. */}
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-(--sr-rule) p-4">
        {changed ? (
          <button type="button" onClick={() => choose(picked)} className={`${BUTTON} col-span-2 bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{words.save}</button>
        ) : (
          <>
            <button type="button" onClick={() => choose([])} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>{words.refuse}</button>
            <button type="button" onClick={() => choose(optional)} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>{words.accept}</button>
          </>
        )}
      </div>
    </section>
  );
}
