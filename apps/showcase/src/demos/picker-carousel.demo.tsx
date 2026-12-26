import { useState } from "react";
import { PickerCarousel, type PickerChoice } from "@/interactions/picker-carousel";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Un ton se voit à la forme de sa voix : une onde régulière, vive, douce ou brisée. */
const Wave = ({ path }: { path: string }) => (
  <svg viewBox="0 0 80 80" className="size-20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="40" cy="40" r="37" strokeWidth="1" opacity="0.35" />
    <path d={path} />
  </svg>
);

const TONES: PickerChoice[] = [
  { id: "plain", label: "Sobre", description: "Va droit au résultat. Deux phrases, puis le détail si vous le demandez.", visual: <Wave path="M14 40h52" /> },
  { id: "teacher", label: "Pédagogue", description: "Explique le pourquoi, avec un exemple par idée.", visual: <Wave path="M14 40q6.5-14 13 0t13 0 13 0 13 0" /> },
  { id: "direct", label: "Direct", description: "Dit ce qui ne va pas en premier, sans l’adoucir.", visual: <Wave path="M14 40h10l5-18 9 36 8-26 5 8h15" /> },
  { id: "warm", label: "Chaleureux", description: "Prend des nouvelles, encourage, et garde un ton de conversation.", visual: <Wave path="M14 40c8-22 18-22 26 0s18 22 26 0" /> },
  { id: "thorough", label: "Minutieux", description: "Cite ses sources et signale chaque point incertain.", visual: <Wave path="M14 40h4v-8h6v14h6V28h6v22h6V32h6v14h6v-8h6v2h6" /> },
];
// #endregion

function Tone({ width, depth }: { width: number; depth: number }) {
  const [tone, setTone] = useState("teacher");
  return <PickerCarousel label="Ton de l’assistant" choices={TONES} value={tone} onChange={setTone} width={width} depth={depth} className="w-[34rem] max-w-full" />;
}

export default defineDemo({
  controls: {
    width: { kind: "range", label: "Largeur d’une carte", min: 130, max: 260, step: 2, value: 176, unit: "px" },
    depth: { kind: "range", label: "Relief", min: 0, max: 1, step: 0.05, value: 0.7 },
  },
  presets: [
    { label: "À plat", set: { depth: 0 } },
    { label: "Léger", set: { depth: 0.35 } },
    { label: "Tambour", set: { depth: 1 } },
  ],
  render: (v) => <Tone {...v} />,
  act: async (hand) => {
    for (const rank of [2, 3, 4, 2, 1]) {
      await hand.press(["[role=radio]", rank]);
      await hand.wait(rank === 4 ? 800 : 620);
    }
  },
  usage: ({ width, depth }) => ({
    hooks: 'const [tone, setTone] = useState("teacher");',
    jsx: tag("PickerCarousel", ['label="Ton de l’assistant"', "choices={TONES}", "value={tone}", "onChange={setTone}", prop("width", width, 176), prop("depth", depth, 0.7), 'className="w-[34rem] max-w-full"']),
  }),
});
