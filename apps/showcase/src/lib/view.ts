import { kept } from "~/lib/store";

export interface View {
  mode: "light" | "dark";
  motion: "full" | "reduce";
}

const view = kept<View>("sillage-view", {
  read: (saved) => {
    const { mode, motion } = (saved ?? {}) as Partial<Record<keyof View, unknown>>;
    return { mode: mode === "light" ? "light" : "dark", motion: motion === "reduce" ? "reduce" : "full" };
  },
  write: (value) => value,
  apply: ({ mode, motion }) => {
    const data = document.documentElement.dataset;
    data.mode = mode;
    if (motion === "reduce") data.motion = "reduce";
    else delete data.motion;
    // La barre du navigateur prend la couleur réelle de la page.
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(document.documentElement).backgroundColor);
  },
});

export const useView = view.use;
export const setView = (patch: Partial<View>) => view.set({ ...view.get(), ...patch });

/** Vrai si la page ne doit pas bouger, par réglage du site ou du système. */
export const still = () => view.get().motion === "reduce" || matchMedia("(prefers-reduced-motion: reduce)").matches;
