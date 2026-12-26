import { HintTooltip } from "@/interactions/hint-tooltip";
import { defineDemo, prop } from "~/lib/demo";

// #region exemple
const TOOLS = [
  { name: "Aligner à gauche", keys: ["Ctrl", "Maj", "L"], path: "M2.5 4h11M2.5 8h7M2.5 12h9" },
  { name: "Centrer", keys: ["Ctrl", "E"], path: "M2.5 4h11M4.5 8h7M3.5 12h9" },
  { name: "Aligner à droite", keys: ["Ctrl", "Maj", "R"], path: "M2.5 4h11M6.5 8h7M4.5 12h9" },
  { name: "Liste à puces", keys: ["Ctrl", "Maj", "8"], path: "M6 4h7.5M6 8h7.5M6 12h7.5M2.8 4h.01M2.8 8h.01M2.8 12h.01" },
];
// #endregion

const Bar = ({ side, open = false, contained = false }: { side: "top" | "bottom"; open?: boolean; contained?: boolean }) => (
  <div className="flex gap-1 rounded-panel border border-rule bg-surface p-1.5">
    {TOOLS.map((t, i) => (
      <HintTooltip key={t.name} label={t.name} keys={t.keys} side={side} contained={contained}>
        <button type="button" aria-label={t.name} className={`grid size-11 place-items-center rounded-control outline-mark hover:bg-lift hover:text-ink focus-visible:outline-2 ${open && i === 1 ? "bg-lift text-ink" : "text-ink-2"}`}>
          <svg viewBox="0 0 16 16" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d={t.path} /></svg>
        </button>
      </HintTooltip>
    ))}
  </div>
);

export default defineDemo({
  controls: { side: { kind: "select", label: "Côté", options: ["top", "bottom"], value: "top" } },
  render: ({ side }, mini, live) =>
    live ? (
      <Bar side={side} contained />
    ) : mini ? (
      <div className="grid justify-items-center gap-2">
        <span className="flex gap-2 rounded-control bg-ink px-2.5 py-1.5 text-xs font-medium text-paper">Centrer <span className="opacity-70">Ctrl E</span></span>
        <Bar side={side} open />
      </div>
    ) : (
      <Bar side={side} />
    ),
  act: async (hand) => {
    await hand.over(["button", 0]);
    await hand.wait(1100);
    // Une fois la première aide venue, les voisines n'attendent plus.
    for (const i of [1, 2, 3]) {
      await hand.over(["button", i], undefined, 260);
      await hand.wait(620);
    }
    await hand.over(["button", 1], undefined, 420);
    await hand.wait(900);
  },
  usage: ({ side }) => ({
    jsx: `<div className="flex gap-1">\n  {TOOLS.map((t) => (\n    <HintTooltip key={t.name} label={t.name} keys={t.keys}${side === "top" ? "" : ` ${prop("side", side)}`}>\n      <button type="button" aria-label={t.name} className="grid size-11 place-items-center rounded-(--sr-radius-control) hover:bg-(--sr-lift)">\n        <svg viewBox="0 0 16 16" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d={t.path} /></svg>\n      </button>\n    </HintTooltip>\n  ))}\n</div>`,
  }),
});
