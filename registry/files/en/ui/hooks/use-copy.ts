import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/** Copies a text and keeps the result on screen for two seconds. A second copy restarts the delay: its confirmation stays whole. */
export function useCopy(stay = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string): Promise<boolean> => {
    // A page without HTTPS, or permission denied: the clipboard is missing, and that is said.
    const done = await Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(() => true, () => false);
    clearTimeout(timer.current);
    setState(done ? "copied" : "failed");
    timer.current = setTimeout(() => setState("idle"), stay);
    return done;
  };
  return { state, copy };
}
