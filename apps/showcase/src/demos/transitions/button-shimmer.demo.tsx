import "@craft/transitions/button-shimmer/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Button } from "~/ui/button";
import { endless, useHover } from "~/vignettes/beat";

// Dans une carte, le reflet passe plus lentement et plus fort : on doit le voir de loin.
const SLOW = { "--button-shimmer-duration": "1.1s", "--button-shimmer-light": "color-mix(in oklab, var(--sr-on-veil) 52%, transparent)" } as CSSProperties;

function Booking({ mini = false }: { mini?: boolean }) {
  const played = useHover();
  return (
    <div className="flex flex-wrap justify-center gap-3" style={mini ? SLOW : undefined}>
      <Button look="primary" className="button-shimmer min-h-12! px-6!" {...(mini ? played : {})}>Réserver ma place</Button>
      <Button className="min-h-12! px-6!">Voir le programme</Button>
    </div>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Durée du passage", 700, 2000, 200),
    angle: { kind: "range", label: "Inclinaison", min: 60, max: 140, step: 1, value: 105, unit: "°" },
  },
  presets: [
    { label: "Vif", set: { duration: 420 } },
    { label: "Vernis", set: { duration: 1200, angle: 125 } },
  ],
  act: endless(async (hand) => {
    await hand.over("button", [0.3, 0.6]);
    await hand.wait(1100);
    await hand.over(["button", 1]);
    await hand.wait(300);
    await hand.over("button", [0.7, 0.5]);
    await hand.wait(1100);
  }, 600),
  render: (_, mini) => <Booking mini={mini} />,
  vars: (v) => ({ "--button-shimmer-duration": `${v.duration}ms`, "--button-shimmer-angle": `${v.angle}deg` }),
});
