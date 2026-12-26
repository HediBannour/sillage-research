import "@craft/transitions/indicator-stretch/transition.css";
import { useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const OPTIONS = ["Jour", "Semaine", "Mois", "Année"];

function Period() {
  const [state, setState] = useState({ index: 1, direction: "forward" });
  const pick = (index: number) => setState((s) => ({ index, direction: index < s.index ? "back" : "forward" }));
  const cells = "grid auto-cols-fr grid-flow-col text-sm font-medium *:flex *:min-h-10 *:items-center *:justify-center *:px-5";
  return (
    <div
      className="indicator-stretch rounded-control bg-card"
      data-direction={state.direction}
      style={{ ["--index" as string]: state.index, ["--count" as string]: OPTIONS.length }}
    >
      <div role="radiogroup" aria-label="Période" className={`${cells} text-ink-2`}>
        {OPTIONS.map((option, i) => (
          <button key={option} type="button" role="radio" aria-checked={i === state.index} onClick={() => pick(i)}>
            {option}
          </button>
        ))}
      </div>
      <div data-overlay aria-hidden="true" className={`${cells} bg-ink text-paper`}>
        {OPTIONS.map((option) => (
          <span key={option}>{option}</span>
        ))}
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    lead: ms("Bord d\u2019attaque", 180, 800, 60),
    trail: ms("Bord qui suit", 330, 1200, 60),
    radius: { kind: "range", label: "Rayon", min: 0, max: 20, step: 1, value: 5, unit: "px" },
  },
  presets: [
    { label: "Élastique", set: { lead: 160, trail: 620 } },
    { label: "Rigide", set: { lead: 220, trail: 220 } },
  ],
  act: endless(async (hand) => {
    for (const rank of [3, 0, 2, 1]) {
      await hand.press(["button", rank]);
      await hand.wait(620);
    }
  }),
  render: () => <Period />,
  vars: (v) => ({ "--indicator-lead": `${v.lead}ms`, "--indicator-trail": `${v.trail}ms`, "--indicator-radius": `${v.radius}px` }),
});
