import { useEffect, useState } from "react";
import { ParticleText } from "@/effects/particle-text";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless, useBeat } from "~/vignettes/beat";

// #region exemple
const WORDS = ["Bientôt", "Demain", "Ce soir", "Ouvert"];
// #endregion

function Countdown({ playing, ...options }: { playing: boolean; gap: number; reach: number; snap: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % WORDS.length), 3200);
    return () => clearInterval(timer);
  }, [playing]);
  return (
    <div className="grid w-full justify-items-center gap-10 py-10">
      <p className="text-[clamp(4rem,22cqi,10rem)] leading-none font-semibold tracking-tight">
        <ParticleText text={WORDS[at] ?? ""} {...options} />
      </p>
      <button type="button" onClick={() => setAt((n) => (n + 1) % WORDS.length)} className="h-10 rounded-control border border-rule-strong px-4 text-sm font-medium outline-mark outline-offset-2 hover:bg-lift focus-visible:outline-2">
        Mot suivant
      </button>
    </div>
  );
}

export default defineDemo({
  controls: {
    playing: { kind: "toggle", label: "Passe tout seul", value: true },
    gap: { kind: "range", label: "Écart", min: 2, max: 10, step: 0.5, value: 4, unit: "px" },
    reach: { kind: "range", label: "Portée", min: 0, max: 160, step: 4, value: 72, unit: "px" },
    snap: { kind: "range", label: "Raideur", min: 0, max: 1, step: 0.05, value: 0.4 },
  },
  presets: [
    { label: "Sable", set: { gap: 3, reach: 72, snap: 0.2 } },
    { label: "Panneau lumineux", set: { gap: 7, reach: 90, snap: 0.6 } },
    { label: "Billes sur ressort", set: { gap: 5, reach: 110, snap: 1 } },
  ],
  // La main traverse le mot : les points s'écartent, puis reviennent.
  act: endless((hand) => hand.trace("p", [[0.02, 0.6], [0.35, 0.36], [0.65, 0.66], [0.98, 0.42], [0.6, 0.5], [0.2, 0.6]], 5200), 900),
  render: (v, mini, _, seen = false) => <div className="@container w-full max-w-3xl">{mini ? <Mini play={seen} /> : <Countdown {...v} />}</div>,
  usage: ({ gap, reach, snap }) => ({
    hooks: "const [at, setAt] = useState(0);",
    jsx: tag(
      "button",
      ['type="button"', "onClick={() => setAt((n) => (n + 1) % WORDS.length)}", 'className="text-8xl font-semibold tracking-tight"'],
      tag("ParticleText", ['text={WORDS[at] ?? ""}', prop("gap", gap, 4), prop("reach", reach, 72), prop("snap", snap, 0.4)]),
    ),
  }),
});

function Mini({ play }: { play: boolean }) {
  const at = useBeat(play, [3200, 3200, 3200, 3200]);
  return (
    <p className="text-center text-[10rem] leading-none font-semibold tracking-tight">
      <ParticleText text={WORDS[at] ?? ""} gap={4.5} reach={96} />
    </p>
  );
}
