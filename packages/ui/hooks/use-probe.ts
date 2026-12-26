import { useState, type KeyboardEvent, type PointerEvent } from "react";

export interface ProbeOptions {
  /** Nombre de points ou de colonnes. */
  count: number;
  /** Nom de la lecture, « Parcourir les mesures : Commandes ». */
  label: string;
  /** Phrase lue pour un rang. */
  read: (index: number) => string;
  /** Vrai pour des colonnes : le doigt vise un intervalle, pas un point. */
  bands?: boolean;
}

/** Lire un graphique point par point, à la souris, au doigt ou aux flèches. À poser sur la zone tracée. */
export function useProbe({ count, label, read, bands = false }: ProbeOptions) {
  const [at, setAt] = useState<number | null>(null);
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const follow = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left) / box.width;
    setAt(clamp(bands ? Math.floor(share * count) : Math.round(share * (count - 1))));
  };
  const here = at ?? count - 1;
  const bind = {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": Math.max(0, count - 1),
    "aria-valuenow": here,
    "aria-valuetext": count ? read(here) : undefined,
    onPointerMove: follow,
    onPointerDown: follow,
    // Le doigt levé, la valeur reste lisible : elle s'efface en touchant ailleurs, ou si le geste faisait défiler la page.
    onPointerLeave: (event: PointerEvent) => event.pointerType !== "touch" && setAt(null),
    onPointerCancel: () => setAt(null),
    onBlur: () => setAt(null),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Escape") return setAt(null);
      const next = { ArrowLeft: here - 1, ArrowDown: here - 1, ArrowRight: here + 1, ArrowUp: here + 1, Home: 0, End: count - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      // La première flèche montre le dernier point, elle ne le saute pas.
      setAt(at === null && event.key.startsWith("Arrow") ? here : clamp(next));
    },
  };
  return { at, setAt, bind };
}
