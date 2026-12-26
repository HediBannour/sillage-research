"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface EmptyFilter {
  id: string;
  /** Le filtre tel qu'il est posé : « En retard », « Juin ». */
  label: string;
  /** Combien de lignes reviendraient en l'enlevant, lui seul. */
  back: number;
}
export interface EmptyAction {
  label: string;
  /** Rendez une promesse : le bouton attend, et reste là si elle échoue. */
  onClick: () => unknown;
  /** Ce qui remplace le bouton une fois fait : « Demande envoyée à Nora ». */
  done?: string;
}

export interface EmptyStateProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "title"> {
  /** Pourquoi c'est vide. `first` : rien n'existe encore. `filtered` : des filtres cachent tout. `denied` : l'accès manque. `failed` : le chargement a raté. */
  kind: "first" | "filtered" | "denied" | "failed";
  /** Le constat, avec le nom des choses : « Aucune facture pour l'instant ». */
  title: string;
  /** Ce qui viendra ici, ou ce qui s'est passé. Une phrase. */
  children?: ReactNode;
  /** Ce qui sort de là : créer, réessayer, demander l'accès, tout effacer. */
  action?: EmptyAction;
  /** Une autre voie, plus discrète. */
  other?: EmptyAction;
  /** Avec `filtered` : les filtres posés. Celui qui rend le plus de lignes passe devant. */
  filters?: readonly EmptyFilter[];
  /** Enlève un filtre. La pièce disparaît avec lui : envoyez le focus sur la liste revenue. */
  onRemove?: (id: string) => void;
  /** La forme de ce qui viendra : une ou deux lignes sans texte. Dessinée dessous, elle s'efface vers le bas. */
  preview?: ReactNode;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  filters: "Enlever un filtre",
  back: (n: number) => (n > 1 ? `${n} résultats sans lui` : n === 1 ? "1 résultat sans lui" : "toujours rien sans lui"),
  working: "Un instant…",
  refused: "Ça n’a pas marché. Vous pouvez réessayer.",
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const ICON = {
  denied: "M4.5 7.2h7a1 1 0 0 1 1 1v4.3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V8.2a1 1 0 0 1 1-1ZM5.4 7.2V5a2.6 2.6 0 0 1 5.2 0v2.2",
  failed: "M8 2.2 14.5 13.5h-13ZM8 6.5v3.2M8 11.7v.1",
};

/** Une page vide dit pourquoi elle l'est. Filtrée, elle montre quel filtre cache tout, et ce que chacun rendrait. */
export function EmptyState({ kind, title, children, action, other, filters = [], onRemove, preview, labels, className = "", ...rest }: EmptyStateProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  // Une zone annoncée doit exister avant son texte : le constat y entre juste après l'affichage.
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSaid(title), 120);
    return () => clearTimeout(timer);
  }, [title]);
  const sorted = [...filters].sort((a, b) => b.back - a.back);
  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`[:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="max-w-lg py-2">
        {(kind === "denied" || kind === "failed") && (
          <svg viewBox="0 0 16 16" className={`mb-3 size-6 ${kind === "failed" ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}`} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICON[kind]} />
          </svg>
        )}
        <h3 id={`${id}-title`} className="text-(length:--sr-text-lg)/[1.4] font-medium text-balance">{title}</h3>
        {children && <div className="mt-1.5 text-pretty text-(--sr-ink-2)">{children}</div>}
        {kind === "filtered" && sorted.length > 0 && (
          <ul aria-label={words.filters} className="mt-5 grid justify-items-start gap-2">
            {sorted.map((one) => (
              <li key={one.id} className="max-w-full">
                <button type="button" onClick={() => onRemove?.(one.id)} aria-label={`${one.label}, ${words.back(one.back)}`} className={`group/filter flex min-h-9 max-w-full items-center gap-3 rounded-(--sr-radius-control) text-start pointer-coarse:min-h-11 ${FOCUS}`}>
                  <span className="inline-flex min-w-0 items-center gap-2 rounded-(--sr-radius-control) border border-(--sr-edge) px-2.5 py-1.5 group-hover/filter:bg-(--sr-lift)">
                    <span className="min-w-0 wrap-anywhere">{one.label}</span>
                    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </span>
                  <bdi className={`shrink-0 tabular-nums ${one.back > 0 ? "text-(--sr-ink)" : "text-(--sr-ink-2)"}`}>{words.back(one.back)}</bdi>
                </button>
              </li>
            ))}
          </ul>
        )}
        {(action || other) && (
          <div className="mt-5 flex flex-wrap items-start gap-x-2 gap-y-2">
            {action && <Act key={action.label} act={action} words={words} main={kind !== "filtered"} />}
            {other && <Act key={other.label} act={other} words={words} />}
          </div>
        )}
      </div>
      {preview && (
        // La suite de la liste, en creux : ce qu'on lira ici, à sa place.
        <div aria-hidden="true" inert className="mt-6 mask-[linear-gradient(#000,transparent)]">{preview}</div>
      )}
      <p role={kind === "failed" ? "alert" : "status"} className="sr-only">{said}</p>
    </section>
  );
}

function Act({ act, words, main = false }: { act: EmptyAction; words: typeof LABELS; main?: boolean }) {
  const [phase, setPhase] = useState<"ready" | "busy" | "done" | "refused">("ready");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const run = async () => {
    if (phase === "busy" || phase === "done") return;
    const answer = act.onClick();
    if (!(answer instanceof Promise)) {
      if (act.done) setPhase("done");
      return;
    }
    setPhase("busy");
    let ok = true;
    try {
      await answer;
    } catch {
      ok = false;
    }
    if (alive.current) setPhase(!ok ? "refused" : act.done ? "done" : "ready");
  };
  const done = phase === "done";
  return (
    <div>
      {/* Fait, le bouton devient la réponse : même place, et le focus n'a pas bougé. */}
      <button
        type="button"
        aria-disabled={phase === "busy" || done || undefined}
        onClick={() => void run()}
        className={`inline-flex min-h-10 items-center gap-2 rounded-(--sr-radius-control) font-medium pointer-coarse:min-h-11 ${FOCUS} ${done ? "cursor-default text-(--sr-good)" : main ? "bg-(--sr-mark) px-4 text-(--sr-on-mark) hover:bg-(--sr-mark-hover)" : "border border-(--sr-edge) px-4 hover:bg-(--sr-lift)"}`}
      >
        {done && (
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 8.5 3.2 3.2L13 4.8" />
          </svg>
        )}
        {done ? act.done : phase === "busy" ? words.working : act.label}
      </button>
      <p role="status" className={phase === "refused" ? "mt-1.5 text-(--sr-bad)" : "sr-only"}>{phase === "refused" ? words.refused : done ? act.done : ""}</p>
    </div>
  );
}
