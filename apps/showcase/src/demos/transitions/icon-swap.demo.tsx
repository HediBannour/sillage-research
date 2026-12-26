import "@craft/transitions/icon-swap/transition.css";
import { useEffect, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const DRAW = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const BUTTON = "press grid size-14 place-items-center rounded-control border border-rule bg-card text-ink hover:border-rule-strong [&_svg]:size-6";

function Pair() {
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className="flex items-start gap-10 text-center text-sm text-ink-2">
      <div className="flex w-20 flex-col items-center gap-3">
        <button type="button" aria-label="Copier le lien" onClick={() => setCopied(true)} className={BUTTON}>
          <span className="icon-swap" aria-hidden="true">
            <svg data-on={copied ? undefined : ""} viewBox="0 0 16 16" {...DRAW}><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" /><path d="M10.5 3.2A1.4 1.4 0 0 0 9.3 2.5H4A1.5 1.5 0 0 0 2.5 4v5.3a1.4 1.4 0 0 0 .7 1.2" /></svg>
            <svg data-on={copied ? "" : undefined} viewBox="0 0 16 16" {...DRAW}><path d="M3.5 8.6l3 3 6-7" /></svg>
          </span>
        </button>
        <span role="status">{copied ? "Lien copié" : "Copier"}</span>
      </div>
      <div className="flex w-20 flex-col items-center gap-3">
        <button type="button" aria-label={playing ? "Mettre en pause" : "Lire"} onClick={() => setPlaying(!playing)} className={BUTTON}>
          <span className="icon-swap" aria-hidden="true">
            <svg data-on={playing ? undefined : ""} viewBox="0 0 16 16" {...DRAW} fill="currentColor"><path d="M5.2 3.4l7 4.6-7 4.6z" /></svg>
            <svg data-on={playing ? "" : undefined} viewBox="0 0 16 16" {...DRAW} strokeWidth={2.2}><path d="M5.5 4v8M10.5 4v8" /></svg>
          </span>
        </button>
        <span aria-hidden="true">{playing ? "Pause" : "Lire"}</span>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Arrivée", 230, 800, 60),
    exit: ms("Départ", 150, 800, 40),
    scale: { kind: "range", label: "Échelle de départ", min: 0, max: 1, step: 0.05, value: 0.5 },
    blur: { kind: "range", label: "Flou", min: 0, max: 8, step: 0.5, value: 3, unit: "px" },
  },
  presets: [
    { label: "Fondu seul", set: { scale: 1, blur: 0 } },
    { label: "Ample", set: { enter: 380, exit: 220, scale: 0.2, blur: 5 } },
  ],
  act: endless(async (hand) => {
    await hand.press("button");
    await hand.wait(1000);
    await hand.press(["button", 1]);
    await hand.wait(1000);
    await hand.press(["button", 1]);
    await hand.wait(700);
  }),
  render: () => <Pair />,
  vars: (v) => ({ "--icon-swap-in": `${v.enter}ms`, "--icon-swap-out": `${v.exit}ms`, "--icon-swap-scale": String(v.scale), "--icon-swap-blur": `${v.blur}px` }),
});
