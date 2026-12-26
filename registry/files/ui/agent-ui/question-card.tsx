"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";
import { keepFocus } from "@/lib/sillage/keep-focus";
import { composing } from "@/lib/sillage/keys";

export interface QuestionOption {
  id: string;
  label: string;
  /** Ce que ce choix entraîne. */
  hint?: string;
}

export interface AgentQuestion {
  id: string;
  /** La question, comme on la poserait à voix haute. */
  text: string;
  /** Ce que la réponse change. */
  why?: string;
  /** Les réponses proposées. Neuf au plus : au-delà, ce n'est plus une question. */
  options: readonly QuestionOption[];
  /** Plusieurs réponses à la fois. */
  many?: boolean;
  /** Ce que l'agent prendrait seul. Signalé, jamais choisi d'avance. */
  suggested?: string;
  /** Faux : pas de ligne pour répondre autrement. */
  open?: boolean;
}

export interface QuestionAnswer {
  /** Les réponses choisies, dans l'ordre de la liste. */
  picks: string[];
  /** Ce que la personne a écrit elle-même, ou une chaîne vide. */
  own: string;
}

export interface QuestionCardProps extends Omit<ComponentProps<"section">, "aria-labelledby" | "children" | "tabIndex"> {
  /** Qui demande. */
  agent: string;
  /** Les questions, une à la fois. */
  questions: readonly AgentQuestion[];
  /**
   * Appelé une seule fois, avec toutes les réponses, rangées par question.
   * Rendez une promesse : la carte attend sa fin, et garde les réponses si elle échoue.
   */
  onAnswer: (answers: Record<string, QuestionAnswer>) => unknown;
  /** L'agent continue avec ses propres choix. Absent, le bouton n'apparaît pas. */
  onDefer?: () => unknown;
  /** Réponses déjà données : la carte se résume et garde sa place dans la conversation. */
  answers?: Record<string, QuestionAnswer>;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  asks: (agent: string, count: number) => (count > 1 ? `${agent} a ${count} questions avant de continuer` : `${agent} a une question avant de continuer`),
  place: (at: number, of: number) => `${at} sur ${of}`,
  suggested: "son choix",
  many: "Plusieurs réponses possibles.",
  own: "Autre réponse",
  write: "Votre réponse",
  back: "Retour",
  next: "Continuer",
  send: "Envoyer",
  defer: "Laisser l’agent choisir",
  missing: "Choisissez une réponse, ou écrivez la vôtre.",
  sending: "Réponse envoyée à l’agent…",
  failed: "La réponse n’est pas partie. Elle est toujours là, vous pouvez recommencer.",
  answered: "Vous avez répondu",
  deferred: (agent: string) => `Vous avez laissé ${agent} choisir`,
};

interface Draft {
  picks: string[];
  /** Le texte écrit survit à un changement d'avis : on peut revenir dessus. */
  text: string;
  free: boolean;
}
const BLANK: Draft = { picks: [], text: "", free: false };
const answerOf = ({ picks, text, free }: Draft): QuestionAnswer => ({ picks, own: free ? text.trim() : "" });
const settled = (answer: QuestionAnswer) => answer.picks.length > 0 || answer.own !== "";

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const BUTTON = `inline-flex min-h-10 items-center justify-center rounded-(--sr-radius-control) px-4 font-medium disabled:opacity-50 ${FOCUS}`;

/** Un agent qui ne sait pas demande. Une question à la fois, une touche par réponse, et le droit de le laisser choisir. */
export function QuestionCard({ agent, questions, onAnswer, onDefer, answers, labels, className = "", ref, ...rest }: QuestionCardProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [at, setAt] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [phase, setPhase] = useState<"asking" | "sending" | "failed" | "answered" | "deferred">("asking");
  const [short, setShort] = useState(false);
  const locked = useRef(false);
  const draftOf = (question: AgentQuestion) => drafts[question.id] ?? BLANK;
  const last = questions.length - 1;

  // D'autres questions dans la même carte : on repart de la première.
  const key = questions.map((q) => q.id).join("\n");
  const [about, setAbout] = useState(key);
  if (about !== key) {
    setAbout(key);
    setAt(0);
    setDrafts({});
    setPhase("asking");
    setShort(false);
  }
  useEffect(() => void (locked.current = false), [about]);

  /** Une question suivie d'une autre, ou d'un résumé : le focus y va, il ne retombe pas en haut de la page. */
  const here = () => root.current?.querySelector<HTMLElement>("[data-here]");
  const send = async (work: () => unknown, then: "answered" | "deferred") => {
    if (locked.current) return;
    locked.current = true;
    setPhase("sending");
    try {
      await work();
      setPhase(then);
      keepFocus(here);
    } catch {
      locked.current = false;
      setPhase("failed");
    }
  };
  // Avant même que l'écran la montre : un chiffre tapé juste après Entrée répond déjà à la question suivante.
  const stepped = useRef(false);
  useLayoutEffect(() => {
    if (stepped.current) root.current?.querySelector<HTMLElement>("[data-here]")?.focus({ preventScroll: true });
    stepped.current = false;
  }, [at]);
  const step = (to: number) => {
    stepped.current = true;
    setShort(false);
    setAt(to);
  };
  const forward = (event: FormEvent) => {
    event.preventDefault();
    const question = questions[at];
    if (!question) return;
    if (!settled(answerOf(draftOf(question)))) return setShort(true);
    if (at < last) return step(at + 1);
    void send(() => onAnswer(Object.fromEntries(questions.map((q) => [q.id, answerOf(draftOf(q))]))), "answered");
  };
  const edit = (question: AgentQuestion, change: (draft: Draft) => Draft) => {
    setShort(false);
    setDrafts((all) => ({ ...all, [question.id]: change(all[question.id] ?? BLANK) }));
  };
  const pick = (question: AgentQuestion, option: string) =>
    edit(question, (draft) => {
      if (!question.many) return { ...draft, picks: [option], free: false };
      const kept = draft.picks.includes(option) ? draft.picks.filter((p) => p !== option) : [...draft.picks, option];
      return { ...draft, picks: question.options.map((o) => o.id).filter((o) => kept.includes(o)) };
    });
  /** Un chiffre répond, où que soit le focus dans la carte, sauf pendant qu'on écrit. */
  const press = (event: KeyboardEvent<HTMLElement>) => {
    const question = questions[at];
    if (!question || event.ctrlKey || event.metaKey || event.altKey || composing(event) || (event.target as Element).matches("input[type=text]")) return;
    const option = question.options[Number(event.key) - 1];
    if (!/^[1-9]$/.test(event.key) || !option || phase === "sending") return;
    event.preventDefault();
    pick(question, option.id);
    root.current?.querySelector<HTMLElement>(`[data-here] [data-option="${CSS.escape(option.id)}"]`)?.focus();
  };

  const done = answers ?? (phase === "answered" ? Object.fromEntries(questions.map((q) => [q.id, answerOf(draftOf(q))])) : null);
  if (done || phase === "deferred") {
    const said = (question: AgentQuestion) => {
      const answer = done?.[question.id];
      const picks = answer ? answer.picks : question.suggested ? [question.suggested] : [];
      return [...question.options.filter((o) => picks.includes(o.id)).map((o) => o.label), answer?.own].filter(Boolean).join(", ") || "—";
    };
    return (
      <section {...rest} ref={root} aria-labelledby={`${id}-done`} className={`[:where(&)]:w-full rounded-(--sr-radius-panel) border border-(--sr-rule) px-5 py-4 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
        <h3 id={`${id}-done`} data-here="" tabIndex={-1} className={`font-medium ${FOCUS}`}>{done ? words.answered : words.deferred(agent)}</h3>
        <dl className="mt-2 grid gap-2">
          {questions.map((question) => (
            <div key={question.id} className="flex flex-wrap justify-between gap-x-6">
              <dt className="text-(--sr-ink-2)">{question.text}</dt>
              <dd dir="auto" className="min-w-0 wrap-anywhere">{said(question)}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  const busy = phase === "sending";
  return (
    <section {...rest} ref={root} aria-labelledby={`${id}-title`} aria-busy={busy} onKeyDown={press} className={`@container [:where(&)]:w-full rounded-(--sr-radius-panel) border border-(--sr-edge) bg-(--sr-surface) p-5 text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="flex items-baseline justify-between gap-4 text-(--sr-ink-2)">
        <h3 id={`${id}-title`} className="text-wrap">{words.asks(agent, questions.length)}</h3>
        {last > 0 && <bdi className="shrink-0 tabular-nums">{words.place(at + 1, questions.length)}</bdi>}
      </div>
      <form onSubmit={forward} noValidate>
        {/* Toutes les questions partagent la même place : la carte a la hauteur de la plus longue, et les boutons ne bougent pas de l'une à l'autre. */}
        <div className="grid">
          {questions.map((question, q) => {
            const draft = draftOf(question);
            const here = q === at;
            const type = question.many ? "checkbox" : "radio";
            const row = "group/row flex min-h-11 cursor-pointer items-start gap-3 rounded-(--sr-radius-control) px-2 py-2.5 transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) has-checked:bg-(--sr-mark-wash) has-[input[type=checkbox]:focus-visible,input[type=radio]:focus-visible]:outline-2 has-[input[type=checkbox]:focus-visible,input[type=radio]:focus-visible]:-outline-offset-2 has-[input[type=checkbox]:focus-visible,input[type=radio]:focus-visible]:outline-(--sr-mark)";
            // Le numéro est la case : c'est la touche à presser, et ce qui se remplit.
            const box = "grid size-5.5 shrink-0 place-items-center rounded-(--sr-radius-inner) border border-(--sr-edge) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums transition-colors duration-(--sr-dur-quick) group-has-[input[type=checkbox]:checked,input[type=radio]:checked]/row:border-(--sr-mark) group-has-[input[type=checkbox]:checked,input[type=radio]:checked]/row:bg-(--sr-mark) group-has-[input[type=checkbox]:checked,input[type=radio]:checked]/row:text-(--sr-on-mark)";
            return (
              <fieldset
                key={question.id}
                {...(here ? { "data-here": "" } : { inert: true })}
                tabIndex={-1}
                disabled={busy}
                aria-describedby={question.why || question.many ? `${id}-${q}-why` : undefined}
                className={`col-start-1 row-start-1 min-w-0 outline-none transition-opacity duration-(--sr-dur-base) ${here ? "" : "invisible opacity-0"}`}
              >
                <legend className="pt-3 text-(length:--sr-text-lg)/[1.4] font-medium text-balance">{question.text}</legend>
                {(question.why || question.many) && <p id={`${id}-${q}-why`} className="mt-1 text-pretty text-(--sr-ink-2)">{[question.why, question.many && words.many].filter(Boolean).join(" ")}</p>}
                <div className="-mx-2 mt-3 grid gap-0.5">
                  {question.options.map((option, i) => (
                    <label key={option.id} className={row}>
                      <input type={type} name={`${id}-${q}`} data-option={option.id} checked={draft.picks.includes(option.id)} onChange={() => pick(question, option.id)} aria-keyshortcuts={String(i + 1)} className="sr-only" />
                      <span aria-hidden="true" className={box}>{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{option.label}</span>
                        {option.hint && <span className="block text-pretty text-(--sr-ink-2)">{option.hint}</span>}
                      </span>
                      {question.suggested === option.id && <span className="shrink-0 text-(--sr-ink-2)">{words.suggested}</span>}
                    </label>
                  ))}
                  {question.open !== false && (
                    <div className={`${row} items-center! py-1.5!`}>
                      <label className="grid min-h-6 shrink-0 cursor-pointer place-items-center">
                        <input type={type} name={`${id}-${q}`} checked={draft.free} onChange={(e) => edit(question, (d) => ({ ...d, free: e.target.checked, picks: question.many ? d.picks : [] }))} aria-label={words.own} className="sr-only" />
                        <span aria-hidden="true" className={box}>
                          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m10.5 3 2.5 2.5L6 12.5 3 13l.5-3Z" />
                          </svg>
                        </span>
                      </label>
                      <input
                        type="text"
                        // Vide, le champ suit la page ; rempli, il suit ce qu'on y écrit.
                        dir={draft.text ? "auto" : undefined}
                        value={draft.text}
                        placeholder={words.own}
                        aria-label={words.write}
                        onChange={(e) => edit(question, (d) => ({ text: e.target.value, free: e.target.value.trim() !== "" || (d.free && !question.many), picks: question.many || !e.target.value.trim() ? d.picks : [] }))}
                        // Entrée choisit un caractère pendant une composition : elle n'envoie pas la réponse.
                        onKeyDown={(e) => e.key === "Enter" && composing(e) && e.preventDefault()}
                        className="-ms-1 min-h-8 min-w-0 flex-1 rounded-(--sr-radius-inner) bg-transparent px-1 outline-(--sr-mark) placeholder:text-(--sr-ink-2) focus-visible:outline-2 pointer-coarse:text-(length:--sr-text-base)/[1.55]"
                      />
                    </div>
                  )}
                </div>
              </fieldset>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={busy} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)`}>{at < last ? words.next : words.send}</button>
          {at > 0 && <button type="button" disabled={busy} onClick={() => step(at - 1)} className={`${BUTTON} border border-(--sr-edge) hover:bg-(--sr-lift)`}>{words.back}</button>}
          {onDefer && <button type="button" disabled={busy} onClick={() => void send(onDefer, "deferred")} className={`${BUTTON} text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink) @max-xs:-ms-4 @xs:ms-auto`}>{words.defer}</button>}
        </div>
      </form>
      <p role="status" className={`mt-3 empty:sr-only ${phase === "failed" ? "text-(--sr-bad)" : short ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}`}>{busy ? words.sending : phase === "failed" ? words.failed : short ? words.missing : ""}</p>
    </section>
  );
}
