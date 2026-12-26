import type { ReactNode } from "react";
import { ReadingLight } from "@/sections/reading-light";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
const Tiny = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 38 16" preserveAspectRatio="xMidYMid slice" className="size-full bg-(--sr-lift)" aria-hidden="true">{children}</svg>;
const TEXT = [
  "La nuit tombe du haut vers le bas. Le ciel",
  <Tiny key="sky"><circle cx="27" cy="6" r="2.6" className="fill-(--sr-day)" /><path d="M5 5h.1M12 3h.1M17 8h.1M9 11h.1M33 12h.1" strokeWidth="1" strokeLinecap="round" className="stroke-(--sr-ink)" /></Tiny>,
  "d’abord, puis les toits",
  <Tiny key="roofs"><path d="M0 16V9l5-3 5 3 4-5 6 5 5-3 5 4 4-3 4 3v6z" className="fill-(--sr-ice)" /></Tiny>,
  "et la rue. Restent les fenêtres",
  <Tiny key="windows"><path d="M6 4h5v8H6zM16.5 4h5v8h-5zM27 4h5v8h-5z" className="fill-(--sr-amber)" /></Tiny>,
  "où quelqu’un lit encore.",
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    edge: { kind: "range", label: "Bord de la lumière", min: 1, max: 12, step: 1, value: 5, unit: "mots" },
    pinned: { kind: "toggle", label: "Texte retenu", value: true },
    length: { kind: "range", label: "Longueur de lecture", min: 0.6, max: 3, step: 0.1, value: 1.2 },
  },
  act: scrolling([[1, 4600, 1300]]),
  render: ({ edge, pinned, length }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.62}>
      <ReadingLight text={TEXT} edge={edge} pinned={pinned} length={length} />
    </Port>
  ),
  usage: ({ edge, pinned, length }) => ({ jsx: tag("ReadingLight", ["text={TEXT}", prop("edge", edge, 5), pinned ? "" : "pinned={false}", prop("length", length, 1.2)]) }),
});
