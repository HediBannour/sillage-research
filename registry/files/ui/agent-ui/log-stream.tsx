"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";

export type LogLevel = "info" | "warn" | "error";

export interface LogLine {
  id: string;
  /** Heure affichée, « 14:02:11 ». */
  time: string;
  level: LogLevel;
  text: string;
}

export interface LogStreamProps extends Omit<ComponentProps<"section">, "aria-label" | "children"> {
  /** Du plus ancien au plus récent. Les nouvelles lignes s'ajoutent à la fin. */
  lines: readonly LogLine[];
  /** Nom du journal. */
  label: string;
  /**
   * Lignes gardées à l'écran. Les plus anciennes sortent.
   * @default 400
   */
  keep?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  filter: "Filtrer",
  filterWhat: "Filtrer le journal",
  warns: "Alertes",
  errors: (count: number) => (count ? `Erreurs, ${count}` : "Erreurs"),
  warn: "alerte",
  error: "erreur",
  none: "Aucune ligne ne correspond.",
  waiting: "En attente de la première ligne.",
  missed: (count: number) => (count > 1 ? `${count} nouvelles lignes` : `${count} nouvelle ligne`),
  resume: "Reprendre le direct",
};

/** Regroupe les lignes identiques qui se suivent : « ×40 » se lit mieux que quarante lignes. */
export function foldLines(lines: readonly LogLine[]): (LogLine & { count: number })[] {
  const out: (LogLine & { count: number })[] = [];
  for (const line of lines) {
    const last = out.at(-1);
    if (last && last.text === line.text && last.level === line.level) {
      last.count++;
      last.time = line.time;
    } else out.push({ ...line, count: 1 });
  }
  return out;
}

/** Un journal qui défile tout seul, et qui s'arrête net dès que l'on remonte lire. */
export function LogStream({ lines, label, keep = 400, labels, className = "", ...rest }: LogStreamProps) {
  const words = { ...LABELS, ...labels };
  const box = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(true);
  const [seen, setSeen] = useState(0);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<LogLevel | "all">("all");
  const wanted = query.trim().toLowerCase();
  const fits = (l: LogLine) => (level === "all" || l.level === level) && (!wanted || l.text.toLowerCase().includes(wanted));
  const shown = foldLines(lines.filter(fits)).slice(-keep);
  // Seules comptent les lignes que le filtre laisse voir.
  const missed = follow ? 0 : lines.slice(seen).filter(fits).length;
  const errors = lines.filter((l) => l.level === "error").length;

  const last = shown.at(-1);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && follow) el.scrollTop = el.scrollHeight;
  }, [last?.id, last?.count, follow]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Un pas vers le haut suffit à tenir la lecture ; revenir en bas la relance.
    const read = () => {
      const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
      setFollow((was) => {
        if (was && !bottom) setSeen(lines.length);
        return bottom;
      });
    };
    el.addEventListener("scroll", read, { passive: true });
    return () => el.removeEventListener("scroll", read);
  }, [lines.length]);

  return (
    <section {...rest} aria-label={label} className={`[:where(&)]:relative flex flex-col overflow-hidden rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-surface) text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div className="flex items-center gap-2 border-b border-(--sr-rule) p-2">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={words.filter} aria-label={words.filterWhat} className="h-9 min-w-0 flex-1 rounded-(--sr-radius-control) bg-transparent px-2.5 outline-(--sr-mark) placeholder:text-(--sr-ink-3) focus-visible:outline-2 pointer-coarse:text-(length:--sr-text-base)/[1.55]" />
        {(["warn", "error"] as const).map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(level === l ? "all" : l)} className="min-h-9 rounded-(--sr-radius-control) px-3 text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 aria-pressed:bg-(--sr-mark) aria-pressed:text-(--sr-on-mark) forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText]">
            {l === "warn" ? words.warns : words.errors(errors)}
          </button>
        ))}
      </div>
      <div ref={box} role="log" aria-label={label} aria-live="off" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2 text-(length:--sr-text-xs)/[1.4] leading-6 outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
        {shown.map((line) => (
          <p key={line.id} className={`flex gap-3 rounded-(--sr-radius-inner) px-1 font-(family-name:--sr-font-code) ${line.level === "error" ? "bg-(--sr-bad-wash) text-(--sr-bad)" : line.level === "warn" ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}`}>
            <time className="shrink-0 text-(--sr-ink-2) tabular-nums">{line.time}</time>
            {line.level !== "info" && <span className="sr-only">{words[line.level]}</span>}
            <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">{line.text}</span>
            {line.count > 1 && <span className="shrink-0 text-(--sr-ink-2) tabular-nums">× {line.count}</span>}
          </p>
        ))}
        {shown.length === 0 && <p className="py-6 text-center text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{lines.length ? words.none : words.waiting}</p>}
      </div>
      {!follow && (
        <button
          type="button"
          onClick={() => {
            setFollow(true);
            if (!box.current) return;
            box.current.scrollTop = box.current.scrollHeight;
            // Le bouton disparaît : le focus passe au journal, que les flèches font défiler.
            box.current.focus({ preventScroll: true });
          }}
          className="absolute bottom-3 left-1/2 min-h-9 -translate-x-1/2 rounded-full bg-(--sr-mark) px-4 font-medium whitespace-nowrap text-(--sr-on-mark) shadow-(--sr-float) outline-(--sr-mark) outline-offset-2 transition-[opacity,translate] duration-(--sr-dur-base) ease-(--sr-ease-enter) focus-visible:outline-2 starting:translate-y-(--sr-shift-2) starting:opacity-0"
        >
          {missed ? words.missed(missed) : words.resume}
        </button>
      )}
    </section>
  );
}
