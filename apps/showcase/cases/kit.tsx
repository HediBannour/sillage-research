import { Component, useEffect, useState, type ReactNode } from "react";

declare global {
  interface Window {
    /** Ce que la pièce a signalé, dans l'ordre. scripts/check-cases.mjs le relit. */
    told: string[];
  }
}
window.told = [];
export const tell = (text: string) => void window.told.push(text);

export type Scenes = Record<string, () => ReactNode>;

/** La valeur que tient le parent, écrite à l'écran : le contrôle la lit là. */
export const Value = ({ children }: { children: ReactNode }) => <p id="value">{children}</p>;

/** Un bouton qui ouvre, et ce qu'il ouvre. */
export function Opener({ children }: { children: (open: boolean, setOpen: (open: boolean) => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id="open" type="button" onClick={() => setOpen(true)}>
        Ouvrir
      </button>
      {children(open, setOpen)}
    </>
  );
}

/** Une page qui se redessine sans cesse, comme sous un flux de données. */
export function useRedraw(every: number) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), every);
    return () => clearInterval(timer);
  }, [every]);
}

/** Des données qui arrivent après le premier affichage. */
export function useLate<T>(first: T, then: T, after = 300) {
  const [value, setValue] = useState(first);
  useEffect(() => {
    const timer = setTimeout(() => setValue(then), after);
    return () => clearTimeout(timer);
  }, [then, after]);
  return [value, setValue] as const;
}

/** Une pièce qui plante le dit, au lieu de laisser une page blanche. */
export class Net extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    return this.state.error ? <p id="crash">{this.state.error.message}</p> : this.props.children;
  }
}
