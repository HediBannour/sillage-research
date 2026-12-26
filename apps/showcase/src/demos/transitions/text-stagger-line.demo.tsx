import "@craft/transitions/text-stagger-line/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Loop } from "~/ui/loop";

const LINES = ["Un carnet cousu main,", "qui s’ouvre à plat", "dès la première page."];

export default defineDemo({
  controls: {
    duration: ms("Durée", 760, 2000, 200),
    step: ms("Retard entre deux lignes", 90, 400),
  },
  presets: [
    { label: "Ensemble", set: { step: 0 } },
    { label: "Solennel", set: { duration: 1400, step: 260 } },
  ],
  render: (_, mini) => (
    <Loop mini={mini} every={2300}>
      {(turn) => (
        <h3 key={turn} className="text-stagger-line text-5xl leading-[1.08] font-medium tracking-tight text-ink max-sm:text-3xl">
          {LINES.map((line, i) => <span key={line} style={{ "--i": i } as CSSProperties}>{line}</span>)}
        </h3>
      )}
    </Loop>
  ),
  vars: (v) => ({ "--text-stagger-line-duration": `${v.duration}ms`, "--text-stagger-line-step": `${v.step}ms` }),
});
