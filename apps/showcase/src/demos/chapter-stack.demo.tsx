import type { ReactNode } from "react";
import { ChapterStack, type Chapter } from "@/sections/chapter-stack";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
const Loom = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{children}</svg>
);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Un fil : trois brins qui tournent l'un autour de l'autre. */
const Strand = ({ shift }: { shift: number }) => <path d={`M${range(97).map((i) => `${i * 5} ${(180 + Math.sin(i * 0.24 + shift) * 34).toFixed(1)}`).join("L")}`} />;
/** Dessus, dessous : un point sur deux, le fil de trame cache celui de chaîne. */
const Weave = ({ gap, over, color }: { gap: number; over: (row: number, column: number) => boolean; color: string }) => {
  const [columns, rows] = [Math.ceil(480 / gap), Math.ceil(360 / gap)];
  return (
    <>
      {range(columns).map((c) => <path key={c} d={`M${c * gap + gap / 2} 0V360`} strokeWidth={gap * 0.62} strokeOpacity="0.3" />)}
      {range(rows).flatMap((r) => range(columns).filter((c) => over(r, c)).map((c) => <path key={`${r}-${c}`} d={`M${c * gap + 2} ${r * gap + gap / 2}h${gap - 4}`} strokeWidth={gap * 0.62} className={color} />))}
    </>
  );
};
const CHAPTERS: Chapter[] = [
  { id: "thread", title: "Le fil", text: "Des fibres trop courtes pour tenir seules. On les tord ensemble, et la torsion les serre.", scene: <Loom><Strand shift={0} /><Strand shift={2.1} /><Strand shift={4.2} /></Loom> },
  { id: "warp", title: "La chaîne", text: "Tous les fils tendus dans la longueur, avant de commencer. Un de travers, et il se voit jusqu’au bout.", scene: <Loom>{range(24).map((i) => <path key={i} d={`M${i * 20 + 10} 0V360`} strokeOpacity={i % 6 ? 0.45 : 1} />)}</Loom> },
  { id: "weft", title: "La trame", text: "Un seul fil qui va et vient. Un passage dessus, un passage dessous\u00a0: il ne peut plus sortir.", scene: <Loom><Weave gap={40} over={(r, c) => (r + c) % 2 === 0} color="stroke-(--sr-amber)" /></Loom> },
  { id: "cloth", title: "L’étoffe", text: "Décalez d’un fil à chaque rang et une diagonale apparaît. C’est le sergé, celui du jean.", scene: <Loom><Weave gap={20} over={(r, c) => (r + c) % 4 < 2} color="stroke-(--sr-ice)" /></Loom> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    peek: { kind: "range", label: "Tranche visible", min: 0, max: 40, step: 2, value: 14, unit: "px" },
    recede: { kind: "range", label: "Recul", min: 0, max: 0.2, step: 0.01, value: 0.06 },
  },
  act: scrolling([[0.34, 1500, 500], [0.68, 1500, 500], [1, 1500, 1000]]),
  render: ({ peek, recede }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.5}>
      <ChapterStack chapters={CHAPTERS} peek={mini ? 8 : peek} recede={recede} className="p-4 [--stack-top:1rem] [&_li]:min-h-0! sm:px-6" />
    </Port>
  ),
  usage: ({ peek, recede }) => ({ jsx: tag("ChapterStack", ["chapters={CHAPTERS}", prop("peek", peek, 14), prop("recede", recede, 0.06), 'className="mx-auto max-w-6xl px-6"']) }),
});
