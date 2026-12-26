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

/** An action that waits for its answer, and says why when it is no. Returns true when it is done. */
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
/** The reason for a refusal, under what caused it. */
export function Problem({ children }: { children: string }) {
  return <p role="alert" className="mt-3 text-(length:--sr-text-sm)/[1.45] text-(--sr-bad) empty:sr-only">{children}</p>;
}
