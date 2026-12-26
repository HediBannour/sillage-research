import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

const LOOK = {
  main: "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)",
  line: "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)",
  quiet: "text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)",
  danger: "bg-(--sr-bad-wash) text-(--sr-bad) hover:brightness-125",
} as const;

export function Button({ look = "line", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOK }) {
  return <button type="button" className={`min-h-10 rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap transition-colors duration-(--sr-dur-quick) disabled:opacity-50 ${LOOK[look]} ${className}`} {...rest} />;
}

/** Copie, et dit ce qui s'est passé. */
export function Copy({ text, label = "Copier", onCopied, look = "line" }: { text: string; label?: string; onCopied?: () => void; look?: keyof typeof LOOK }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const report = (next: "done" | "failed") => {
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  return (
    <Button
      look={look}
      onClick={() =>
        void navigator.clipboard.writeText(text).then(
          () => {
            report("done");
            onCopied?.();
          },
          () => report("failed"),
        )
      }
    >
      <span aria-live="polite">{state === "done" ? "Copié" : state === "failed" ? "Copie refusée" : label}</span>
    </Button>
  );
}

export function Heading({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{title}</h1>
        {children && <p className="mt-2 max-w-prose text-(--sr-ink-2)">{children}</p>}
      </div>
      {aside}
    </header>
  );
}
