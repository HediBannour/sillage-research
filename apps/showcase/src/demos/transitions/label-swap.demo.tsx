import "@craft/transitions/label-swap/transition.css";
import { useEffect, useState } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";
import { Button } from "~/ui/button";

const LABELS = ["Enregistrer", "Enregistrement", "Enregistré"];

function Save() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step === 0) return;
    const timer = setTimeout(() => setStep((s) => (s + 1) % 3), step === 1 ? 1100 : 1800);
    return () => clearTimeout(timer);
  }, [step]);
  return (
    <Button look="primary" aria-disabled={step !== 0} onClick={() => step === 0 && setStep(1)}>
      <span className="label-swap">
        {LABELS.map((label, i) => (
          <span key={label} data-on={i === step ? "" : undefined}>{label}</span>
        ))}
      </span>
    </Button>
  );
}

export default defineDemo({
  controls: {
    enter: ms("Arrivée", 230, 800, 60),
    exit: ms("Départ", 150, 800, 40),
    shift: { kind: "range", label: "Distance", min: 0, max: 24, step: 1, value: 8, unit: "px" },
  },
  presets: [
    { label: "Fondu seul", set: { shift: 0 } },
    { label: "Rouleau", set: { enter: 320, exit: 260, shift: 22 } },
  ],
  act: endless(async (hand) => {
    await hand.press("button");
    await hand.wait(3200);
  }, 300),
  render: () => <Save />,
  vars: (v) => ({ "--label-swap-in": `${v.enter}ms`, "--label-swap-out": `${v.exit}ms`, "--label-swap-shift": `${v.shift}px` }),
});
