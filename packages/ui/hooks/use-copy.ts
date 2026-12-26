import { useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/** Copie un texte et garde le résultat deux secondes à l'écran. Une seconde copie relance le délai : sa confirmation reste entière. */
export function useCopy(stay = 2000) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string): Promise<boolean> => {
    // Page sans HTTPS, ou permission refusée : le presse-papiers manque, et cela se dit.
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
