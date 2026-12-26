import { useState, type ButtonHTMLAttributes } from "react";
import { said } from "./host";

export const FOCUS = "outline-(--sr-mark) outline-offset-2 focus-visible:outline-2";
const LOOK = {
  main: "bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover)",
  line: "border border-(--sr-rule-strong) hover:border-(--sr-edge) hover:bg-(--sr-lift)",
  quiet: "text-(--sr-ink-2) hover:bg-(--sr-lift) hover:text-(--sr-ink)",
} as const;

export function Button({ look = "line", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOK }) {
  return <button type="button" className={`inline-flex min-h-11 items-center justify-center rounded-(--sr-radius-control) px-5 text-(length:--sr-text-sm)/[1.45] font-medium whitespace-nowrap transition-colors duration-(--sr-dur-quick) ${FOCUS} ${LOOK[look]} ${className}`} {...rest} />;
}

/** Un geste qui attend sa réponse, et dit pourquoi si c'est non. Rend vrai quand c'est fait. */
export function useAct() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const act = async (work: () => Promise<unknown>) => {
    if (busy) return false;
    setBusy(true);
    setProblem("");
    try {
      await work();
      return true;
    } catch (error) {
      setProblem(said(error));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, problem, act };
}
/** La raison d'un refus, sous ce qui l'a causé. */
export function Problem({ children }: { children: string }) {
  return <p role="alert" className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad) empty:sr-only">{children}</p>;
}
