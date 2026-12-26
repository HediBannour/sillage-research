"use client";

import { useCallback, useEffect, useId, useRef, useState, type ClipboardEvent, type ComponentProps, type DragEvent } from "react";
import { concerns } from "@/lib/sillage/inert-zone";

export interface MagneticDropzoneProps extends Omit<ComponentProps<"div">, "children" | "onPaste"> {
  /** Envoie un fichier. Rejeter la promesse affiche l'erreur ; `signal` s'interrompt si l'utilisateur annule. */
  onUpload: (file: File, context: { signal: AbortSignal; onProgress: (ratio: number) => void }) => Promise<void>;
  /** Types acceptés, au format de l'attribut HTML : ".pdf,image/*". */
  accept?: string;
  /** Poids maximal par fichier, en octets. */
  maxBytes?: number;
  /**
   * Accepte plusieurs fichiers.
   * @default true
   */
  multiple?: boolean;
  /** Ce qui est attendu, en clair : « PDF, 10 Mo au plus ». */
  hint?: string;
  /** Appelé quand un fichier déjà envoyé est retiré de la liste, pour l'effacer aussi de votre côté. */
  onRemove?: (file: File) => void;
  disabled?: boolean;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  idle: "Déposer des fichiers ici",
  armed: (n: number) => (n > 1 ? `Déposer ${n} fichiers` : "Déposer le fichier"),
  refused: "Ce type de fichier n’est pas accepté",
  browse: "Parcourir",
  or: "ou coller depuis le presse-papiers",
  cancel: "Annuler",
  retry: "Réessayer",
  remove: "Retirer",
  done: "Envoyé",
  tooBig: (max: string) => `Trop lourd\u00a0: ${max} au plus`,
  wrongType: "Type de fichier refusé",
  failed: "Envoi interrompu",
  units: ["o", "Ko", "Mo", "Go"] as readonly string[],
};

type Phase = "sending" | "done" | "failed" | "refused";
interface Item {
  id: number;
  file: File;
  phase: Phase;
  ratio: number;
  message?: string;
}
type Pull = "idle" | "armed" | "over" | "refused";

export function formatBytes(bytes: number, units: readonly string[] = LABELS.units, locale = "fr-FR"): string {
  let power = 0;
  // 999 950 octets s'arrondissent à 1 000 Ko : on passe à l'unité suivante avant d'écrire.
  while (power < units.length - 1 && Math.round((bytes / 1000 ** power) * 10) >= 10000) power++;
  return `${(bytes / 1000 ** power).toLocaleString(locale, { maximumFractionDigits: power ? 1 : 0 })} ${units[power]}`;
}

/** Pendant le glisser, le navigateur donne le type mais pas le nom : on traduit les extensions courantes. */
const TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".csv": "text/csv",
  ".txt": "text/plain",
  ".json": "application/json",
  ".zip": "application/zip",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** Même règle que l'attribut `accept` : extension, type exact ou famille. Sans nom ni type connu, laisse passer. */
export function accepts(accept: string | undefined, type: string, name?: string): boolean {
  if (!accept) return true;
  return accept.split(",").some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (rule.startsWith(".")) {
      if (name !== undefined) return name.toLowerCase().endsWith(rule);
      return type === "" || !TYPES[rule] || TYPES[rule] === type;
    }
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
/** Un texte ou un lien que l'on fait glisser n'est pas un fichier : la zone l'ignore. */
const hasFiles = (parcel: DataTransfer | null) => parcel?.types.includes("Files") ?? false;

/** Zone de dépôt qui s'ouvre vers le fichier qu'on approche, et refuse avant le lâcher. */
export function MagneticDropzone({ onUpload, accept, maxBytes, multiple = true, hint, onRemove, disabled = false, locale = "fr-FR", labels, className = "", ...rest }: MagneticDropzoneProps) {
  const words = { ...LABELS, ...labels };
  const weigh = (bytes: number) => formatBytes(bytes, words.units, locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const id = useId();
  const zone = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [pull, setPull] = useState<Pull>("idle");
  const [count, setCount] = useState(0);
  const serial = useRef(0);
  const aborts = useRef(new Map<number, AbortController>());

  useEffect(() => {
    const running = aborts.current;
    return () => running.forEach((a) => a.abort());
  }, []);

  // La zone réagit dès qu'un fichier entre dans la fenêtre, pas seulement au-dessus d'elle.
  useEffect(() => {
    let depth = 0;
    const isFile = (e: globalThis.DragEvent) => hasFiles(e.dataTransfer) && concerns(e, zone.current);
    const lean = (x: number, y: number) => {
      const el = zone.current;
      const inner = frame.current;
      if (!el || !inner) return;
      const box = el.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const outside = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2));
      const force = Math.exp(-outside / 220); // 1 au contact, presque rien à 600 px
      const far = Math.hypot(dx, dy) || 1;
      inner.style.setProperty("--pull-x", `${(dx / far) * 9 * force}px`);
      inner.style.setProperty("--pull-y", `${(dy / far) * 9 * force}px`);
      inner.style.setProperty("--pull", force.toFixed(3));
    };
    const enter = (e: globalThis.DragEvent) => {
      if (disabled || !isFile(e)) return;
      depth++;
      const files = [...(e.dataTransfer?.items ?? [])].filter((i) => i.kind === "file");
      setCount(files.length);
      // Le navigateur donne le type avant le lâcher, pas le nom : les règles par extension attendent.
      const allowed = files.length === 0 || files.some((f) => f.type === "" || accepts(accept, f.type));
      setPull((p) => (allowed ? (p === "over" ? p : "armed") : "refused"));
    };
    const reset = () => {
      depth = 0;
      setPull("idle");
      frame.current?.style.setProperty("--pull", "0");
      frame.current?.style.setProperty("--pull-x", "0px");
      frame.current?.style.setProperty("--pull-y", "0px");
    };
    const leave = (e: globalThis.DragEvent) => {
      if (isFile(e) && --depth <= 0) reset();
    };
    const over = (e: globalThis.DragEvent) => {
      if (!isFile(e)) return;
      e.preventDefault(); // un fichier lâché à côté ne doit pas remplacer la page
      if (!disabled) lean(e.clientX, e.clientY);
    };
    const drop = (e: globalThis.DragEvent) => {
      if (isFile(e)) e.preventDefault();
      reset();
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [accept, disabled]);

  const patch = useCallback((key: number, change: Partial<Item>) => {
    setItems((all) => all.map((i) => (i.id === key ? { ...i, ...change } : i)));
  }, []);
  const send = useCallback(
    async (key: number, file: File) => {
      const abort = new AbortController();
      aborts.current.set(key, abort);
      patch(key, { phase: "sending", ratio: 0, message: undefined });
      try {
        await onUpload(file, { signal: abort.signal, onProgress: (ratio) => patch(key, { ratio: Math.min(1, Math.max(0, ratio)) }) });
        if (!abort.signal.aborted) patch(key, { phase: "done", ratio: 1 });
      } catch (error) {
        if (!abort.signal.aborted) patch(key, { phase: "failed", message: error instanceof Error && error.message ? error.message : undefined });
      } finally {
        aborts.current.delete(key);
      }
    },
    [onUpload, patch],
  );
  const add = (files: Iterable<File>) => {
    if (disabled) return;
    const list = [...files].slice(0, multiple ? undefined : 1);
    const next = list.map((file): Item => {
      const problem = !accepts(accept, file.type, file.name)
        ? words.wrongType
        : maxBytes !== undefined && file.size > maxBytes
          ? words.tooBig(weigh(maxBytes))
          : undefined;
      return { id: ++serial.current, file, phase: problem ? "refused" : "sending", ratio: 0, message: problem };
    });
    // Un seul fichier admis : le nouveau remplace l'ancien, dont l'envoi s'arrête.
    if (!multiple && next.length > 0) aborts.current.forEach((a) => a.abort());
    setItems((all) => (multiple || next.length === 0 ? [...next, ...all] : next));
    for (const item of next) if (item.phase === "sending") void send(item.id, item.file);
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    add(event.dataTransfer.files);
  };
  const paste = (event: ClipboardEvent) => {
    if (event.clipboardData.files.length === 0) return;
    event.preventDefault();
    add(event.clipboardData.files);
  };
  const remove = (item: Item) => {
    aborts.current.get(item.id)?.abort();
    setItems((all) => all.filter((i) => i.id !== item.id));
    if (item.phase === "done") onRemove?.(item.file);
    // La ligne s'en va avec son bouton : le focus passe à « Parcourir », il ne se perd pas.
    zone.current?.querySelector("button")?.focus({ preventScroll: true });
  };

  const title = pull === "refused" ? words.refused : pull === "idle" ? words.idle : words.armed(count);
  const tone = pull === "refused" ? "text-(--sr-bad)" : pull === "idle" ? "text-(--sr-edge)" : "text-(--sr-mark)";
  return (
    <div {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} onPaste={paste}>
      {/* La zone prend le focus au clic : on y colle une capture sans passer par le bouton. */}
      <div
        ref={zone}
        tabIndex={disabled ? undefined : -1}
        onDragEnter={(e) => !disabled && hasFiles(e.dataTransfer) && setPull((p) => (p === "refused" ? p : "over"))}
        onDrop={drop}
        className={`relative rounded-(--sr-radius-panel) outline-none ${disabled ? "opacity-50" : ""} px-6 py-10 transition-colors duration-(--sr-dur-quick) ${
          pull === "refused" ? "bg-(--sr-bad-wash)" : pull === "over" ? "bg-(--sr-mark-wash)" : "bg-(--sr-card)"
        }`}
      >
        {/* Quatre équerres, comme des repères de coupe : elles s'écartent et penchent vers le fichier */}
        <div
          ref={frame}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-3 transition-[translate,scale,color] duration-(--sr-dur-base) ease-(--sr-ease-settle) ${tone}`}
          style={{
            translate: "calc(var(--pull-x, 0px) * var(--sr-travel)) calc(var(--pull-y, 0px) * var(--sr-travel))",
            scale: "calc(1 + 0.025 * var(--pull, 0) * var(--sr-travel))",
          }}
        >
          {["start-0 top-0 border-s-2 border-t-2", "end-0 top-0 border-e-2 border-t-2", "start-0 bottom-0 border-s-2 border-b-2", "end-0 bottom-0 border-e-2 border-b-2"].map((corner) => (
            <span key={corner} className={`absolute size-5 border-current ${corner}`} />
          ))}
        </div>
        <div className="relative flex flex-col items-center gap-3 text-center">
          <p id={`${id}-title`} aria-live="polite" className={`text-(length:--sr-text-lg)/[1.4] font-medium ${pull === "refused" ? "text-(--sr-bad)" : ""}`}>
            {title}
          </p>
          {hint && <p id={`${id}-hint`} className="text-(--sr-ink-2)">{hint}</p>}
          <p className="flex flex-wrap items-center justify-center gap-2 text-(--sr-ink-2)">
            <button
              type="button"
              disabled={disabled}
              aria-describedby={hint ? `${id}-hint` : undefined}
              onClick={() => input.current?.click()}
              className={`min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-surface) px-4 font-medium text-(--sr-ink) hover:bg-(--sr-lift) ${FOCUS}`}
            >
              {words.browse}
            </button>
            {words.or}
          </p>
          <input
            ref={input}
            type="file"
            accept={accept}
            multiple={multiple}
            tabIndex={-1}
            aria-labelledby={`${id}-title`}
            className="sr-only"
            onChange={(e) => {
              add(e.target.files ?? []);
              e.target.value = ""; // permet de reprendre le même fichier après un échec
            }}
          />
        </div>
      </div>

      {items.length > 0 && (
        <ul className="mt-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="grid transition-[grid-template-rows,opacity] duration-(--sr-dur-base) ease-(--sr-ease-move) [grid-template-rows:1fr] starting:opacity-0 starting:[grid-template-rows:0fr]"
            >
              <div className="min-h-0 overflow-hidden">
                <div className="flex items-center gap-4 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-4">
                      <span className="truncate">{item.file.name}</span>
                      <span className="shrink-0 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums">
                        <bdi>{item.phase === "sending" ? percent.format(item.ratio) : item.phase === "done" ? `${words.done}, ${weigh(item.file.size)}` : weigh(item.file.size)}</bdi>
                      </span>
                    </p>
                    {item.phase === "failed" || item.phase === "refused" ? (
                      <p role="alert" className="text-(--sr-bad)">{item.message ?? words.failed}</p>
                    ) : (
                      <span
                        role="progressbar"
                        aria-label={item.file.name}
                        aria-valuenow={Math.round(item.ratio * 100)}
                        className="mt-1.5 block h-1 overflow-hidden rounded-full bg-(--sr-rule) forced-color-adjust-none"
                      >
                        <span
                          className={`block h-full origin-left transition-[transform,background-color] duration-(--sr-dur-quick) rtl:origin-right ${item.phase === "done" ? "bg-(--sr-good)" : "bg-(--sr-mark)"}`}
                          style={{ transform: `scaleX(${item.ratio})` }}
                        />
                      </span>
                    )}
                  </div>
                  {item.phase === "failed" && (
                    <button type="button" onClick={() => void send(item.id, item.file)} className={`min-h-8 rounded-(--sr-radius-inner) px-2 font-medium ${FOCUS}`}>
                      {words.retry}
                    </button>
                  )}
                  <button type="button" onClick={() => remove(item)} className={`min-h-8 rounded-(--sr-radius-inner) px-2 text-(--sr-ink-2) hover:text-(--sr-ink) ${FOCUS}`}>
                    {item.phase === "sending" ? words.cancel : words.remove}
                    <span className="sr-only"> {item.file.name}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
