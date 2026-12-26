"use client";

import { useImperativeHandle, useRef, type ComponentProps, type KeyboardEvent } from "react";

export interface DiffLine {
  kind: "same" | "add" | "del";
  text: string;
}

export interface DiffHunk {
  id: string;
  /** Ce que ce changement fait, en une phrase. Pas ce qu'il touche. */
  why: string;
  /** Première ligne concernée dans le fichier d'origine. */
  start: number;
  lines: readonly DiffLine[];
}

export type DiffVerdict = "kept" | "dropped";

export interface DiffReviewProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Chemin du fichier relu. */
  file: string;
  /** Les changements, dans l'ordre du fichier. */
  hunks: readonly DiffHunk[];
  /** Décision par changement. Absente, elle reste à prendre. */
  verdicts: Readonly<Record<string, DiffVerdict | undefined>>;
  /** Appelé avec un changement et la décision prise. `undefined` quand elle est annulée. */
  onDecide: (id: string, verdict: DiffVerdict | undefined) => void;
  /** Applique les changements gardés. */
  onApply?: () => void;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  title: (file: string) => `Changements dans ${file}`,
  left: (count: number) => `${count} à relire`,
  result: (kept: number, count: number) => (kept > 1 ? `${kept} gardés sur ${count}` : `${kept} gardé sur ${count}`),
  keep: "Garder",
  drop: "Retirer",
  /** Touches du clavier, une lettre chacune. */
  keepKey: "g",
  dropKey: "r",
  kept: "gardé",
  dropped: "retiré",
  lines: "Lignes",
  added: "ajouté",
  removed: "retiré",
  apply: "Appliquer",
  applySome: (count: number) => (count > 1 ? `Appliquer les ${count} gardés` : "Appliquer le changement gardé"),
  others: (count: number) => (count > 1 ? `Les ${count} autres ne seront pas appliqués.` : "Un changement n’est pas encore relu."),
};

/** Numéros de ligne, avant et après. Chaque morceau décale les suivants de ce qu'il ajoute ou retire. */
export function numberLines(hunks: readonly DiffHunk[]): [number, number][][] {
  let shift = 0;
  return hunks.map((hunk) => {
    let [before, after] = [hunk.start - 1, hunk.start - 1 + shift];
    const numbers = hunk.lines.map((line): [number, number] => {
      if (line.kind !== "add") before++;
      if (line.kind !== "del") after++;
      return [before, after];
    });
    shift = after - before;
    return numbers;
  });
}

/** Relire ce qu'un agent a changé, morceau par morceau. Chacun dit pourquoi il existe avant de montrer ses lignes. */
export function DiffReview({ file, hunks, verdicts, onDecide, onApply, labels, className = "", ref, ...rest }: DiffReviewProps) {
  const words = { ...LABELS, ...labels };
  const numbers = numberLines(hunks);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const left = hunks.filter((h) => !verdicts[h.id]).length;
  const kept = hunks.filter((h) => verdicts[h.id] === "kept").length;
  const decide = (id: string, verdict: DiffVerdict) => {
    const again = verdicts[id] === verdict;
    onDecide(id, again ? undefined : verdict);
    if (again) return;
    // On passe au suivant qui attend : relire dix changements demande dix gestes, pas trente.
    const at = hunks.findIndex((h) => h.id === id);
    const next = [...hunks.slice(at + 1), ...hunks.slice(0, at)].find((h) => !verdicts[h.id]);
    const target = root.current?.querySelector<HTMLElement>(next ? `[data-hunk="${CSS.escape(next.id)}"]` : "[data-apply]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  };
  const keys = (e: KeyboardEvent, id: string) => {
    // Ctrl + R recharge la page, il ne retire pas un changement.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const all = [...(root.current?.querySelectorAll<HTMLElement>("[data-hunk]") ?? [])];
    const at = all.indexOf(e.currentTarget as HTMLElement);
    if (e.key.toLowerCase() === words.keepKey) decide(id, "kept");
    else if (e.key.toLowerCase() === words.dropKey) decide(id, "dropped");
    // Dans les lignes, les flèches font défiler le code.
    else if (e.target !== e.currentTarget) return;
    else if (e.key === "ArrowDown") all[at + 1]?.focus();
    else if (e.key === "ArrowUp") all[at - 1]?.focus();
    else return;
    e.preventDefault();
  };
  return (
    <section {...rest} ref={root} aria-label={words.title(file)} className={`overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <header className="flex items-baseline justify-between gap-6 px-4 py-3">
        <h3 className="min-w-0 truncate font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4]">{file}</h3>
        <p className="shrink-0 text-(--sr-ink-2) tabular-nums"><bdi>{left ? words.left(left) : words.result(kept, hunks.length)}</bdi></p>
      </header>
      <ol>
        {hunks.map((h, at) => {
          const verdict = verdicts[h.id];
          return (
            <li key={h.id} data-hunk={h.id} tabIndex={0} aria-label={verdict ? `${h.why}, ${words[verdict]}` : h.why} onKeyDown={(e) => keys(e, h.id)} className="border-t border-(--sr-rule) outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
                <p className={`min-w-0 flex-1 basis-56 font-medium ${verdict === "dropped" ? "text-(--sr-ink-2) line-through" : ""}`}>{h.why}</p>
                <div className="flex gap-1.5">
                  {([["kept", words.keep], ["dropped", words.drop]] as const).map(([v, word]) => (
                    <button key={v} type="button" aria-pressed={verdict === v} aria-label={`${word}\u00a0: ${h.why}`} onClick={() => decide(h.id, v)} className="min-h-8 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-3 font-medium text-(--sr-ink-2) outline-(--sr-mark) hover:border-(--sr-edge) hover:text-(--sr-ink) focus-visible:outline-2 aria-pressed:border-(--sr-mark) aria-pressed:bg-(--sr-mark) aria-pressed:text-(--sr-on-mark) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]">{word}</button>
                  ))}
                </div>
              </div>
              <div className="grid transition-[grid-template-rows,opacity] duration-(--sr-dur-base) ease-(--sr-ease-enter)" style={{ gridTemplateRows: verdict === "dropped" ? "0fr" : "1fr", opacity: verdict === "dropped" ? 0 : 1 }}>
                <div tabIndex={0} role="region" aria-label={`${words.lines}, ${h.why}`} inert={verdict === "dropped"} className="min-h-0 overflow-x-auto overflow-y-hidden outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
                  <table className="w-full border-separate border-spacing-0 pb-3 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-5">
                    <tbody>
                      {h.lines.map((line, i) => (
                        <tr key={i} className={line.kind === "add" ? "bg-(--sr-good-wash)" : line.kind === "del" ? "bg-(--sr-bad-wash)" : ""}>
                          <td className="w-10 ps-4 text-end text-(--sr-ink-2) tabular-nums select-none">{line.kind === "add" ? "" : numbers[at]?.[i]?.[0]}</td>
                          <td className="w-10 px-2 text-end text-(--sr-ink-2) tabular-nums select-none">{line.kind === "del" ? "" : numbers[at]?.[i]?.[1]}</td>
                          <td className={`w-4 select-none ${line.kind === "add" ? "text-(--sr-good)" : "text-(--sr-bad)"}`}>
                            <span aria-hidden="true">{line.kind === "add" ? "+" : line.kind === "del" ? "−" : ""}</span>
                            <span className="sr-only">{line.kind === "add" ? words.added : line.kind === "del" ? words.removed : ""}</span>
                          </td>
                          <td className={`pe-4 whitespace-pre ${line.kind === "same" ? "text-(--sr-ink-2)" : ""}`}>{line.text || " "}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {onApply && (
        <footer className="flex items-center gap-4 border-t border-(--sr-rule) px-4 py-3">
          <button type="button" data-apply disabled={kept === 0} onClick={onApply} className="min-h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 font-medium text-(--sr-on-mark) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-mark-hover) focus-visible:outline-2 disabled:opacity-40">
            {kept === 0 || kept === hunks.length ? words.apply : words.applySome(kept)}
          </button>
          {left > 0 && <p className="text-(--sr-ink-2)">{words.others(left)}</p>}
        </footer>
      )}
    </section>
  );
}
