import { Fragment, useEffect, useRef, useState } from "react";
import { copyText } from "~/lib/copy";
import { FACE, LOOK } from "~/ui/button";

/** Les textes du dépôt citent des noms entre accents graves : ils s'affichent en code. */
export function Marked({ text = "" }: { text?: string }) {
  return text.split("`").map((part, i) => (i % 2 ? <code key={i} className="text-xs text-ink">{part}</code> : part));
}

type State = "idle" | "done" | "failed";

interface CopyButtonProps {
  /** Le texte, ou une fonction appelée au clic pour refléter les réglages du moment. */
  text: string | (() => string | Promise<string>);
  label?: string;
  /** Nom complet pour les lecteurs d'écran, si le libellé est court. */
  name?: string;
  look?: keyof typeof LOOK;
  className?: string;
}

/** Copie un texte. Le libellé dit le résultat, pas l'intention. */
export function CopyButton({ text, label = "Copier", name, look = "line", className = "" }: CopyButtonProps) {
  const [state, setState] = useState<State>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const report = (next: State) => {
    clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  const face = { idle: label, done: "Copié", failed: "Refusé" };
  return (
    <button
      type="button"
      data-copy={state}
      aria-label={name}
      onClick={() => void copyText(typeof text === "function" ? text() : text).then(() => report("done"), () => report("failed"))}
      className={`${FACE} ${LOOK[look]} ${className}`}
    >
      <span className="inline-grid">
        {(["idle", "done", "failed"] as const).map((s) => (
          <span key={s} aria-hidden={s !== state} className={`text-center transition-[opacity,visibility] duration-(--sr-dur-quick) [grid-area:1/1] ${s === state ? "visible" : "invisible opacity-0"}`}>
            {face[s]}
          </span>
        ))}
      </span>
      <span className="sr-only" aria-live="polite">{state === "idle" ? "" : face[state]}</span>
    </button>
  );
}

/** Un chemin se coupe après une barre, jamais au milieu d'un nom. */
export function Path({ value }: { value: string }) {
  return (
    <span className="font-code text-xs wrap-break-word">
      {value.split("/").map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <>/<wbr /></>}
          {part}
        </Fragment>
      ))}
    </span>
  );
}

/** Une ligne à copier : une commande, un chemin. */
export function Line({ text, label }: { text: string; label?: string }) {
  return (
    <div>
      {label && <p className="label mb-2">{label}</p>}
      <div className="flex items-center gap-2 rounded-control border border-rule bg-card ps-4 pe-1">
        <code tabIndex={0} className="min-w-0 flex-1 overflow-x-auto py-3 text-xs whitespace-nowrap [scrollbar-width:none]">{text}</code>
        <CopyButton text={text} look="quiet" className="min-h-9! shrink-0 px-3!" />
      </div>
    </div>
  );
}

/** Code déjà coloré, dans une zone qui défile. */
export function Code({ html, title, className = "" }: { html: string; title: string; className?: string }) {
  return <div tabIndex={0} role="region" aria-label={title} translate="no" className={`code overflow-auto -outline-offset-2 ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
