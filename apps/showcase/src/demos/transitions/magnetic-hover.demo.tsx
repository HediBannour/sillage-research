import "@craft/transitions/magnetic-hover/transition.css";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

/** `mini` : une main dessinée ne survole pas pour le navigateur. La zone où elle passe se calcule donc, et le bouton se penche davantage. */
function Compose({ mini = false }: { mini?: boolean }) {
  const [lean, setLean] = useState({ x: 0, y: 0 });
  const third = (share: number) => (share < 1 / 3 ? -1 : share > 2 / 3 ? 1 : 0);
  const follow = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    setLean({ x: third((e.clientX - box.left) / box.width), y: third((e.clientY - box.top) / box.height) });
  };
  const played = {
    onPointerMove: follow,
    onPointerLeave: () => setLean({ x: 0, y: 0 }),
    style: { "--x": lean.x, "--y": lean.y, "--magnetic-hover-travel": "9px", "--magnetic-hover-reach": "30px" } as CSSProperties,
  };
  return (
    <button type="button" className="magnetic-hover group/magnet rounded-panel font-medium outline-none" {...(mini ? played : {})}>
      {Array.from({ length: 9 }, (_, i) => <i key={i} />)}
      <span className="flex min-h-14 items-center rounded-full border border-rule-strong bg-card px-8 text-ink group-focus-visible/magnet:outline-2 group-focus-visible/magnet:outline-offset-3 group-focus-visible/magnet:outline-mark"><span>Composer un message</span></span>
    </button>
  );
}

export default defineDemo({
  controls: {
    travel: { kind: "range", label: "Déplacement", min: 0, max: 16, step: 1, value: 4, unit: "px" },
    reach: { kind: "range", label: "Portée", min: 0, max: 60, step: 1, value: 18, unit: "px" },
    duration: ms("Durée", 420, 1200, 80),
  },
  presets: [
    { label: "À peine", set: { travel: 2, reach: 10 } },
    { label: "Aimant fort", set: { travel: 10, reach: 44, duration: 620 } },
  ],
  act: endless((hand) => hand.trace("button", [[0.04, 0.2], [0.5, 0.06], [0.95, 0.16], [0.97, 0.8], [0.5, 0.95], [0.05, 0.84], [0.1, 0.3], [0.5, 0.5]], 5200), 700),
  render: (_, mini) => <Compose mini={mini} />,
  vars: (v) => ({ "--magnetic-hover-travel": `${v.travel}px`, "--magnetic-hover-reach": `${v.reach}px`, "--magnetic-hover-duration": `${v.duration}ms` }),
});
