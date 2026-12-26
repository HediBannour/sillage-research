"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { usePageHold } from "@/hooks/sillage/use-page-hold";
import { openDialog } from "@/lib/sillage/open-dialog";

export interface AgentPromptParts {
  /** Ce qu'il faut faire, en une phrase. */
  task: string;
  /** Commande d'installation, si l'élément est publié. */
  install?: string;
  /** JSX exact, avec les réglages choisis à l'écran. */
  usage?: string;
  /** Contraintes à respecter, une par ligne. */
  rules?: readonly string[];
  /** Fichiers à créer tels quels. */
  files?: readonly { path: string; content: string }[];
}

/** Titres écrits dans le prompt lui-même. */
const PROMPT_LABELS = {
  install: "Installation\u00a0:",
  usage: "Utilise exactement cette configuration :",
  rules: "Contraintes\u00a0:",
  files: "Fichiers à créer sans les modifier\u00a0:",
};

/** Assemble un prompt complet : l'agent n'a rien à deviner ni à aller chercher. */
export function buildAgentPrompt({ task, install, usage, rules = [], files = [] }: AgentPromptParts, titles?: Partial<typeof PROMPT_LABELS>): string {
  const fence = "```";
  const words = { ...PROMPT_LABELS, ...titles };
  return [
    task,
    install && `${words.install}\n${fence}bash\n${install}\n${fence}`,
    usage && `${words.usage}\n${fence}tsx\n${usage}\n${fence}`,
    rules.length > 0 && `${words.rules}\n${rules.map((r) => `- ${r}`).join("\n")}`,
    files.length > 0 &&
      `${words.files}\n\n${files.map((f) => `${f.path}\n${fence}${f.path.split(".").pop() ?? ""}\n${f.content.trimEnd()}\n${fence}`).join("\n\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export interface CopyAgentPromptButtonProps extends Omit<ComponentProps<"div">, "children"> {
  /** Le prompt, ou une fonction appelée au clic pour refléter les réglages du moment. */
  prompt: string | (() => string);
  /**
   * Ajoute un bouton qui montre le prompt avant de le copier.
   * @default true
   */
  preview?: boolean;
  /** Appelé après une copie réussie. */
  onCopied?: (prompt: string) => void;
  /** @default "fr-FR" */
  locale?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  copy: "Copier le prompt agent",
  copied: "Prompt copié",
  failed: "Copie refusée",
  show: "Voir",
  title: "Prompt envoyé à l’agent",
  manual: "Le navigateur a refusé l’accès au presse-papiers. Le texte est sélectionné\u00a0: Ctrl + C ou Cmd + C.",
  close: "Fermer",
  size: (lines: string, tokens: string) => `${lines} lignes, environ ${tokens} jetons`,
};

const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";

/** Copie un prompt prêt à coller, et permet de le relire avant. */
export function CopyAgentPromptButton({ prompt, preview = true, onCopied, locale = "fr-FR", labels, className = "", ...rest }: CopyAgentPromptButtonProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLPreElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const [shown, setShown] = useState("");
  const [open, setOpen] = useState(false);
  const pressed = useRef(false);
  usePageHold(open);
  const read = () => (typeof prompt === "function" ? prompt() : prompt);
  const count = (n: number) => n.toLocaleString(locale);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Chaque copie relance le délai : une seconde copie garde sa confirmation entière.
  const report = (next: "copied" | "failed") => {
    clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => setState("idle"), 2200);
  };

  const show = (value: string) => {
    setShown(value);
    setOpen(true);
    if (dialog.current) openDialog(dialog.current);
  };
  const copy = async () => {
    const value = read();
    try {
      await navigator.clipboard.writeText(value);
      report("copied");
      onCopied?.(value);
    } catch {
      // Page non sécurisée ou permission refusée : on donne le texte plutôt qu'un échec muet.
      report("failed");
      show(value);
      requestAnimationFrame(() => {
        if (content.current) getSelection()?.selectAllChildren(content.current);
      });
    }
  };

  const face = { idle: words.copy, copied: words.copied, failed: words.failed };
  const order = ["idle", "copied", "failed"] as const;
  return (
    <div {...rest} className={`inline-flex items-stretch rounded-(--sr-radius-control) bg-(--sr-mark) text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-on-mark) ${className}`}>
      <button
        type="button"
        onClick={() => void copy()}
        className={`flex min-h-10 items-center gap-2.5 px-4 pointer-coarse:min-h-11 hover:bg-(--sr-mark-hover) ${preview ? "rounded-s-(--sr-radius-control)" : "rounded-(--sr-radius-control)"} ${FOCUS}`}
      >
        <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <g className={`transition-opacity duration-(--sr-dur-quick) ${state === "copied" ? "opacity-0" : ""}`}>
            <path d="M5.5 5.5V3.2c0-.7.5-1.2 1.2-1.2h6.1c.7 0 1.2.5 1.2 1.2v6.1c0 .7-.5 1.2-1.2 1.2h-2.3" />
            <rect x="2" y="5.5" width="8.5" height="8.5" rx="1.2" />
          </g>
          {/* La coche se trace : longueur ramenée à 1 */}
          <path
            d="M3 8.5l3.5 3.5L13 4.5"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={state === "copied" ? 0 : 1}
            className="transition-[stroke-dashoffset,opacity] duration-(--sr-dur-base) ease-(--sr-ease-enter)"
            opacity={state === "copied" ? 1 : 0}
          />
        </svg>
        <span className="grid text-start" aria-live="polite">
          {order.map((s) => (
            <span
              key={s}
              className={`[grid-area:1/1] transition-[opacity,translate,visibility] duration-(--sr-dur-base) ease-(--sr-ease-enter) ${
                s === state ? "visible" : "invisible opacity-0 [translate:0_var(--sr-shift-1)]"
              }`}
            >
              {face[s]}
            </span>
          ))}
        </span>
      </button>
      {preview && (
        <button type="button" onClick={() => show(read())} className={`rounded-e-(--sr-radius-control) border-s border-(--sr-on-mark)/30 px-3 hover:bg-(--sr-mark-hover) ${FOCUS}`}>
          {words.show}
          <span className="sr-only">{`\u00a0: ${words.title}`}</span>
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby={id}
        onClose={() => setOpen(false)}
        // Une sélection de texte qui finit sur le voile ne ferme rien : il faut y avoir appuyé.
        onPointerDown={(e) => (pressed.current = e.target === e.currentTarget)}
        onClick={(e) => pressed.current && e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(46rem,94vw)] rounded-(--sr-radius-panel) border border-(--sr-rule) bg-(--sr-paper) p-0 text-start font-normal text-(--sr-ink) opacity-0 shadow-(--sr-float) transition-[opacity,display,overlay] transition-discrete duration-(--sr-dur-base) backdrop:bg-(--sr-veil) open:opacity-100 starting:open:opacity-0"
      >
        <div className="flex max-h-[80dvh] flex-col">
          <header className="flex items-baseline justify-between gap-4 px-5 pt-4 pb-3">
            <h2 id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{words.title}</h2>
            <p className="text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{words.size(count(shown.split("\n").length), count(Math.max(1, Math.round(shown.length / 400)) * 100))}</p>
          </header>
          {state === "failed" && <p role="alert" className="bg-(--sr-warn-wash) px-5 py-2 text-(--sr-warn)">{words.manual}</p>}
          <pre ref={content} tabIndex={0} className="min-h-0 flex-1 overflow-auto overscroll-contain border-y border-(--sr-rule) bg-(--sr-card) px-5 py-4 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] leading-relaxed whitespace-pre-wrap outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
            {shown}
          </pre>
          <footer className="flex justify-end gap-2 px-5 py-3">
            <button type="button" onClick={() => dialog.current?.close()} className={`min-h-10 rounded-(--sr-radius-control) px-4 font-medium text-(--sr-ink-2) hover:bg-(--sr-lift) ${FOCUS}`}>
              {words.close}
            </button>
            <button type="button" onClick={() => void copy()} className={`min-h-10 rounded-(--sr-radius-control) bg-(--sr-mark) px-4 font-medium text-(--sr-on-mark) hover:bg-(--sr-mark-hover) ${FOCUS}`}>
              {face[state]}
            </button>
          </footer>
        </div>
      </dialog>
    </div>
  );
}
