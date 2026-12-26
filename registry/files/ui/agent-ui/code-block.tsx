"use client";

import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useCopy } from "@/hooks/sillage/use-copy";
import { INKS, inkLines } from "@/lib/sillage/code-ink";
import { scrollPort } from "@/lib/sillage/scroll-port";

export interface LineRange {
  from: number;
  to: number;
}

export interface CodeBlockProps extends Omit<ComponentProps<"figure">, "children"> {
  /** Le code à montrer, tel qu'il sera copié. */
  code: string;
  /** Langue du code : « tsx », « python », « bash », « diff »… Inconnue, le code garde une seule encre. */
  lang?: string;
  /** Nom du fichier, écrit au-dessus. */
  name?: string;
  /**
   * Numéro de la première ligne, quand l'extrait vient du milieu d'un fichier.
   * @default 1
   */
  start?: number;
  /** Lignes à montrer du doigt : « 4, 8-11 ». */
  marks?: string;
  /**
   * Lignes montrées avant de replier le reste. 0 : tout est montré.
   * @default 18
   */
  fold?: number;
  /** Vrai pendant que le code s'écrit : rien ne se replie. */
  streaming?: boolean;
  /** Boutons ajoutés à l'en-tête. Ils reçoivent les lignes choisies, ou `null`. */
  actions?: (picked: LineRange | null) => ReactNode;
  /** Prévient quand des lignes sont choisies, ou ne le sont plus. */
  onPick?: (picked: LineRange | null) => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  code: "Code",
  copy: "Copier",
  copyLines: (count: number) => (count > 1 ? `Copier ${count} lignes` : "Copier la ligne"),
  copied: "Copié",
  failed: "Copie refusée. Le code est sélectionné\u00a0: Ctrl + C ou Cmd + C.",
  wrap: "Retour à la ligne",
  more: (count: number) => (count > 1 ? `Voir les ${count} autres lignes` : "Voir l’autre ligne"),
  less: "Replier",
  picked: (from: number, to: number) => (from === to ? `Ligne ${from} choisie` : `Lignes ${from} à ${to} choisies`),
  hint: "Majuscule et flèche haut ou bas pour choisir des lignes.",
};

/** « 4, 8-11 » : les lignes 4, puis 8 à 11. Ce qui ne se lit pas est ignoré. */
export function rangesOf(marks = ""): LineRange[] {
  return [...marks.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)].map(([, a, b]) => {
    const [from, to] = [Number(a), Number(b ?? a)];
    return { from: Math.min(from, to), to: Math.max(from, to) };
  });
}
const inside = (line: number, { from, to }: LineRange) => line >= from && line <= to;

const QUIET = "flex min-h-8 items-center gap-1.5 rounded-(--sr-radius-control) px-2 text-(length:--sr-text-xs)/[1.4] font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11";

/** Un extrait de code. On choisit des lignes par leur numéro, et « Copier » n'emporte qu'elles. */
export function CodeBlock({ code, lang = "", name, start = 1, marks, fold = 18, streaming = false, actions, onPick, labels, className = "", ref, ...rest }: CodeBlockProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const body = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const kept = useRef<number | null>(null);
  const dragging = useRef(false);
  const [open, setOpen] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [grip, setGrip] = useState<{ anchor: number; end: number } | null>(null);
  const { state, copy } = useCopy();

  // Un saut de ligne final ne fait pas une ligne de plus.
  const text = code.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  const lines = inkLines(text, lang);
  const last = start + lines.length - 1;
  const lit = rangesOf(marks);
  // Une ligne ou deux cachées derrière un bouton ne valent pas le bouton. Une ligne montrée du doigt n'est jamais cachée.
  const foldable = !streaming && fold > 0 && lines.length > fold + 3;
  const short = Math.max(fold, ...lit.filter((r) => r.from <= last).map((r) => Math.min(r.to, last) - start + 1));
  const shown = foldable && !open ? lines.slice(0, short) : lines;
  const hidden = lines.length - shown.length;

  const picked = grip && grip.anchor <= last ? { from: Math.min(grip.anchor, grip.end), to: Math.min(last, Math.max(grip.anchor, grip.end)) } : null;
  const pick = (next: { anchor: number; end: number } | null) => {
    setGrip(next);
    onPick?.(next && { from: Math.min(next.anchor, next.end), to: Math.max(next.anchor, next.end) });
  };
  const press = (event: PointerEvent, line: number) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    // Au doigt, il n'y a pas de touche Majuscule : le second numéro touché ferme l'intervalle.
    const extend = event.shiftKey || (event.pointerType === "touch" && grip !== null && grip.anchor === grip.end && grip.anchor !== line);
    if (grip && extend) return pick({ anchor: grip.anchor, end: line });
    if (picked && picked.from === line && picked.to === line) return pick(null);
    dragging.current = event.pointerType === "mouse";
    pick({ anchor: line, end: line });
  };
  const keys = (event: KeyboardEvent) => {
    if (event.key === "Escape" && picked) {
      event.preventDefault();
      event.stopPropagation();
      return pick(null);
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!event.shiftKey || !step) return;
    event.preventDefault();
    const end = grip ? Math.max(start, Math.min(start + shown.length - 1, grip.end + step)) : start;
    pick({ anchor: grip?.anchor ?? start, end });
    body.current?.querySelector(`[data-line="${end}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const copyNow = async () => {
    const wanted = picked ? text.split("\n").slice(picked.from - start, picked.to - start + 1).join("\n") : text;
    if (await copy(wanted)) return;
    // Refusé par le navigateur : le texte est sélectionné, le raccourci du clavier fait le reste.
    if (body.current) getSelection()?.selectAllChildren(body.current);
  };
  const flip = () => {
    kept.current = toggle.current?.getBoundingClientRect().top ?? null;
    setOpen(!open);
  };
  // Replier un long code ferait fuir le bouton : la page suit, il reste sous le doigt.
  useLayoutEffect(() => {
    const was = kept.current;
    kept.current = null;
    if (was === null || open || !toggle.current || !root.current) return;
    (scrollPort(root.current) ?? window).scrollBy({ top: toggle.current.getBoundingClientRect().top - was, behavior: "instant" });
  }, [open]);

  const count = picked ? picked.to - picked.from + 1 : 0;
  const said = state === "copied" ? words.copied : state === "failed" ? words.failed : picked ? words.picked(picked.from, picked.to) : "";
  return (
    <figure {...rest} ref={root} aria-busy={streaming || undefined} className={`[:where(&)]:w-full [:where(&)]:min-w-0 overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <figcaption className="flex min-h-11 items-center gap-1 border-b border-(--sr-rule) ps-4 pe-1.5">
        <span id={id} className="min-w-0 flex-1 truncate font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">
          <bdi>{name ?? (lang || words.code)}</bdi>
        </span>
        {actions?.(picked)}
        <button type="button" aria-pressed={wrap} aria-label={words.wrap} title={words.wrap} onClick={() => setWrap(!wrap)} className={`${QUIET} aria-pressed:bg-(--sr-lift) aria-pressed:text-(--sr-ink)`}>
          <svg viewBox="0 0 16 16" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 4h12M2 8h9.5a2.25 2.25 0 0 1 0 4.5H8.5M10 10.5l-2 2 2 2M2 12h3" />
          </svg>
        </button>
        <button type="button" onClick={() => void copyNow()} className={QUIET}>
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {state === "copied" ? <path d="M3 8.5l3.5 3.5L13 4.5" /> : <path d="M5.5 5.5V3.2c0-.7.5-1.2 1.2-1.2h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2h-2.3M3.2 5.5h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2H3.2c-.7 0-1.2-.5-1.2-1.2V6.7c0-.7.5-1.2 1.2-1.2Z" />}
          </svg>
          {state === "copied" ? words.copied : picked ? words.copyLines(count) : words.copy}
        </button>
      </figcaption>
      {state === "failed" && <p className="border-b border-(--sr-rule) bg-(--sr-bad-wash) px-4 py-2 text-(length:--sr-text-xs)/[1.4] text-(--sr-bad)">{words.failed}</p>}
      <pre
        tabIndex={0}
        role="region"
        aria-labelledby={id}
        aria-describedby={`${id}-hint`}
        dir="ltr"
        translate="no"
        onKeyDown={keys}
        onPointerUp={() => (dragging.current = false)}
        onPointerLeave={() => (dragging.current = false)}
        className="overflow-x-auto overscroll-x-contain py-3 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-5 outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2"
      >
        <code ref={body} className={wrap ? "block" : "block w-max min-w-full"}>
          {shown.map((parts, i) => {
            const line = start + i;
            const marked = lit.some((r) => inside(line, r));
            const chosen = picked !== null && inside(line, picked);
            return (
              <span key={line} data-line={line} className={`flex border-s-2 ${marked ? "border-(--sr-ink)" : "border-transparent"} ${chosen ? "bg-(--sr-mark-wash)" : marked ? "bg-(--sr-lift)" : ""}`}>
                <span
                  aria-hidden="true"
                  onPointerDown={(e) => press(e, line)}
                  onPointerEnter={() => dragging.current && grip && pick({ anchor: grip.anchor, end: line })}
                  // Le numéro reste à l'écran quand une longue ligne défile. Il n'est pas emporté par une copie à la souris.
                  className={`sticky start-0 shrink-0 cursor-pointer ps-3 pe-4 text-end tabular-nums select-none hover:text-(--sr-ink) ${chosen ? "bg-(--sr-mark-wash) text-(--sr-ink)" : marked ? "bg-(--sr-lift) text-(--sr-ink-2)" : "bg-(--sr-surface) text-(--sr-ink-3)"}`}
                  style={{ minWidth: `calc(${String(last).length}ch + 1.75rem)` }}
                >
                  {line}
                </span>
                <span className={`min-w-0 flex-1 pe-4 ${wrap ? "wrap-anywhere whitespace-pre-wrap" : "whitespace-pre"}`}>
                  {parts.map((part, at) => (part.ink === "plain" ? part.text : <span key={at} className={INKS[part.ink]}>{part.text}</span>))}
                  {"\n"}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
      {foldable && (
        <button ref={toggle} type="button" aria-expanded={open} onClick={flip} className="block min-h-10 w-full border-t border-(--sr-rule) px-4 text-start text-(length:--sr-text-xs)/[1.4] font-medium text-(--sr-ink-2) outline-(--sr-mark) -outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:min-h-11">
          {open ? words.less : words.more(hidden)}
        </button>
      )}
      <span id={`${id}-hint`} hidden>{words.hint}</span>
      <span role="status" className="sr-only">{said}</span>
    </figure>
  );
}
