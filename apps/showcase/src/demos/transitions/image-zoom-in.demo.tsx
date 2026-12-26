import "@craft/transitions/image-zoom-in/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { endless, useHover } from "~/vignettes/beat";

/** `mini` : le même survol, joué, et une avancée plus franche. */
function Photo({ mini = false }: { mini?: boolean }) {
  const played = useHover();
  return (
    <a href="#caldeira" onClick={(e) => e.preventDefault()} {...(mini ? played : {})} style={{ "--at": "62% 45%", ...(mini && { "--image-zoom-in-scale": 1.16 }) } as CSSProperties} className={`image-zoom-in block outline-mark outline-offset-4 focus-visible:outline-2 ${mini ? "size-full" : "aspect-3/2 w-[34rem] max-w-full rounded-panel"}`}>
      <img src="/plates/caldeira.webp" alt="Une roche noire fendue de lave orange" className="size-full object-cover" />
      <span data-hint className="absolute bottom-4 left-4 rounded-control bg-veil px-4 py-2.5 text-sm font-medium text-on-veil">Voir les 24 photos</span>
    </a>
  );
}

export default defineDemo({
  controls: {
    duration: ms("Aller", 900, 2400, 200),
    back: ms("Retour", 380, 1200, 80),
    scale: { kind: "range", label: "Avancée", min: 1, max: 1.3, step: 0.01, value: 1.06 },
  },
  presets: [
    { label: "À peine", set: { scale: 1.03 } },
    { label: "Cinéma", set: { duration: 2200, scale: 1.16 } },
  ],
  act: endless(async (hand) => {
    await hand.over("a", [0.62, 0.45], 900);
    await hand.wait(1700);
  }, 900),
  render: (_, mini) => <Photo mini={mini} />,
  vars: (v) => ({ "--image-zoom-in-duration": `${v.duration}ms`, "--image-zoom-in-back": `${v.back}ms`, "--image-zoom-in-scale": String(v.scale) }),
});
