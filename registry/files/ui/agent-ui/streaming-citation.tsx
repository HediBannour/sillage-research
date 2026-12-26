"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type PointerEvent } from "react";
import { useDismiss } from "@/hooks/sillage/use-dismiss";
import { useFloat } from "@/hooks/sillage/use-float";

export interface CitationSource {
  id: string;
  title: string;
  /** Origine lisible : « Code du travail, art. L1234-1 », « docs.stripe.com ». */
  origin: string;
  /** Passage exact qui soutient l'affirmation. */
  excerpt?: string;
  href?: string;
}

export interface StreamingCitationProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Réponse, avec un marqueur `[[id]]` après chaque affirmation sourcée.
   * Peut grandir à chaque rendu : un marqueur à moitié reçu n'est jamais affiché.
   */
  text: string;
  /** Sources connues. Un marqueur dont la source n'est pas encore là s'affiche comme en attente. */
  sources: readonly CitationSource[];
  /**
   * La réponse est en train d'arriver.
   * @default false
   */
  streaming?: boolean;
  /**
   * Souligne en pointillé les phrases sans source, une fois la réponse complète.
   * @default true
   */
  flagUnsourced?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  sources: "Sources",
  source: "Source",
  pending: "Source en cours de vérification",
  unsourced: "Phrase sans source",
  writing: "Réponse en cours",
  noSource: "Aucune source citée. À vérifier avant de s’appuyer dessus.",
};

interface Sentence {
  text: string;
  cites: string[];
}

/** Abréviations dont le point ne finit pas une phrase : « art. L1234-1 », « M. Dupont », « p. 12 », « e.g. ». */
const SHORT = /\b(?:[Aa]rt|[Aa]l|[Cc]f|[Cc]hap|[Ff]ig|[Vv]ol|[Rr]éf|[Ee]nv|[Ee]x|[Aa]v|[Ss]ec|pp?|vs|approx|e\.g|i\.e|M|MM|Mme|Mlle|Mr|Mrs|Ms|Dr|Pr|Prof|Ste?|Inc|Ltd|[A-Z](?=\.\s?\d))\.(?=\s)/g;
const DOT = "\u2024"; // un point qui n'en est pas un, le temps du découpage

/** Découpe en paragraphes puis en phrases, chacune avec les sources qui la suivent. */
export function parseAnswer(raw: string): Sentence[][] {
  const safe = raw.replace(/\[(?:\[[^\]]*\]?)?$/, "").replace(SHORT, (m) => m.replaceAll(".", DOT)); // sans le marqueur incomplet en fin de flux
  return safe
    .split(/\n{2,}/)
    .filter((p) => p.trim() !== "")
    .map((paragraph) =>
      [...paragraph.matchAll(/((?:(?!\[\[)[\s\S])*?(?:[.!?…](?=\s|\[\[|$)|(?=\[\[)|$))((?:\s*\[\[[^\]]+\]\])*)([.!?…]?\s*)/g)]
        .filter((m) => m[0] !== "")
        .map((m) => ({
          text: `${m[1] ?? ""}${m[3] ?? ""}`.replaceAll(DOT, "."),
          cites: [...(m[2] ?? "").matchAll(/\[\[([^\]]+)\]\]/g)].map((c) => c[1] ?? ""),
        })),
    );
}

/** Une réponse qui montre d'où vient chaque phrase, pendant qu'elle s'écrit. */
export function StreamingCitation({
  text: raw,
  sources,
  streaming = false,
  flagUnsourced = true,
  labels,
  className = "",
  ...rest
}: StreamingCitationProps) {
  const text = { ...LABELS, ...labels };
  const base = useId();
  const [focus, setFocus] = useState<string | null>(null);
  const paragraphs = useMemo(() => parseAnswer(raw), [raw]);
  // Numérotation par ordre d'apparition dans le texte, stable pendant l'écriture.
  const cited = useMemo(() => [...new Set(paragraphs.flat().flatMap((s) => s.cites))], [paragraphs]);
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);

  return (
    <div {...rest} className={`text-(--sr-ink) ${className}`}>
      <div aria-busy={streaming} className="flex max-w-[68ch] flex-col gap-4 leading-relaxed">
        {paragraphs.map((sentences, p) => (
          <p key={p}>
            {sentences.map((sentence, s) => {
              const lit = focus !== null && sentence.cites.includes(focus);
              const last = p === paragraphs.length - 1 && s === sentences.length - 1;
              const bare = flagUnsourced && !streaming && sentence.cites.length === 0 && sentence.text.trim().length > 24;
              return (
                <Fragment key={s}>
                  <span
                    title={bare ? text.unsourced : undefined}
                    className={`rounded-(--sr-radius-inner) box-decoration-clone transition-colors duration-(--sr-dur-quick) ${lit ? "bg-(--sr-note)" : ""} ${
                      bare ? "underline decoration-(--sr-edge) decoration-dotted underline-offset-4" : ""
                    }`}
                  >
                    {sentence.text.trimEnd()}
                    {bare && <span className="sr-only"> ({text.unsourced})</span>}
                  </span>
                  {sentence.cites.map((id, c) => (
                    // La même source peut être citée deux fois : chaque appel de note a son identifiant et sa carte.
                    <Marker
                      key={c}
                      id={`${base}${p}-${s}-${c}`}
                      number={cited.indexOf(id) + 1}
                      source={byId.get(id)}
                      labels={text}
                      onFocusChange={(on) => setFocus(on ? id : null)}
                    />
                  ))}
                  {last && streaming ? (
                    <span aria-hidden="true" className="ms-1 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] bg-(--sr-mark)" />
                  ) : (
                    " "
                  )}
                </Fragment>
              );
            })}
          </p>
        ))}
      </div>
      {/* Annoncé une seule fois : lire chaque mot du flux serait inécoutable. */}
      <p role="status" className="sr-only">
        {streaming ? text.writing : paragraphs.flat().map((s) => s.text).join("")}
      </p>

      {cited.length > 0 ? (
        <section className="mt-6 border-t border-(--sr-rule) pt-4">
          <h3 className="text-(length:--sr-text-sm)/[1.45] font-medium">{text.sources}</h3>
          <ol className="mt-2 flex flex-col text-(length:--sr-text-sm)/[1.45]">
            {cited.map((id, i) => {
              const source = byId.get(id);
              return (
                <li
                  key={id}
                  onPointerEnter={() => setFocus(id)}
                  onPointerLeave={() => setFocus(null)}
                  className={`flex gap-3 rounded-(--sr-radius-control) px-2 py-1.5 transition-colors duration-(--sr-dur-quick) ${focus === id ? "bg-(--sr-lift)" : ""}`}
                >
                  <span className="w-4 shrink-0 text-end text-(--sr-ink-3) tabular-nums">{i + 1}</span>
                  {source ? (
                    <span className="min-w-0">
                      {source.href ? (
                        <a href={source.href} className="underline decoration-(--sr-edge) underline-offset-3 outline-(--sr-mark) hover:decoration-(--sr-ink) focus-visible:outline-2">
                          {source.title}
                        </a>
                      ) : (
                        source.title
                      )}
                      <span className="block text-(--sr-ink-2)">{source.origin}</span>
                    </span>
                  ) : (
                    <span className="text-(--sr-ink-2)">{text.pending}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ) : (
        !streaming && raw.trim() !== "" && <p className="mt-6 border-t border-(--sr-rule) pt-4 text-(length:--sr-text-sm)/[1.45] text-(--sr-warn)">{text.noSource}</p>
      )}
    </div>
  );
}

function Marker({
  id,
  number,
  source,
  labels,
  onFocusChange,
}: {
  id: string;
  number: number;
  source: CitationSource | undefined;
  labels: typeof LABELS;
  onFocusChange: (on: boolean) => void;
}) {
  const root = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const [open, setOpen] = useState(false);
  useFloat(button, card, open);
  useDismiss(root, open, () => turn(false, 0));
  useEffect(() => () => clearTimeout(timer.current), []);

  function turn(on: boolean, delay: number) {
    onFocusChange(on);
    clearTimeout(timer.current);
    if (delay) timer.current = window.setTimeout(() => setOpen(on), delay);
    else setOpen(on);
  }
  // Le doigt « survole » et repart aussitôt : pour lui, c'est l'appui qui ouvre la carte.
  const hover = (on: boolean) => (e: PointerEvent) => e.pointerType === "mouse" && turn(on, on ? 180 : 120);
  return (
    <span ref={root} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
      <button
        ref={button}
        type="button"
        aria-describedby={id}
        aria-label={`${labels.source} ${number}`}
        onFocus={() => turn(true, 0)}
        onBlur={() => turn(false, 120)}
        onClick={() => turn(true, 0)}
        className={`relative mx-0.5 inline-flex h-[1.35em] min-w-[1.35em] -translate-y-[0.1em] items-center justify-center rounded-(--sr-radius-inner) px-1 align-middle text-(length:--sr-text-xs)/[1.4] font-medium tabular-nums outline-(--sr-mark) outline-offset-1 before:absolute before:-inset-1.5 focus-visible:outline-2 ${
          source ? "bg-(--sr-mark-wash) text-(--sr-ink) hover:bg-(--sr-mark) hover:text-(--sr-on-mark)" : "border border-dashed border-(--sr-edge) text-(--sr-ink-3)"
        }`}
      >
        {number}
      </button>
      <span
        ref={card}
        id={id}
        popover="manual"
        role="tooltip"
        className="fixed inset-auto m-0 max-w-80 rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-paper) p-3.5 text-start text-(length:--sr-text-sm)/[1.45] leading-snug font-normal text-(--sr-ink) opacity-0 shadow-(--sr-float) transition-[opacity,display,overlay] transition-discrete duration-(--sr-dur-quick) open:opacity-100 starting:open:opacity-0"
      >
        {source ? (
          <>
            <span className="block font-medium">{source.title}</span>
            <span className="block text-(--sr-ink-2)">{source.origin}</span>
            {source.excerpt && <span className="mt-2 block rounded-(--sr-radius-inner) bg-(--sr-card) px-3 py-2">{source.excerpt}</span>}
          </>
        ) : (
          labels.pending
        )}
      </span>
    </span>
  );
}
