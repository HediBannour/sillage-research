import "@craft/transitions/parallax-depth/transition.css";
import type { CSSProperties } from "react";
import { defineDemo } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

// Quatre plans d'un même paysage, du plus loin au plus proche.
const PLANES = [
  { depth: 0, fill: "#7fbde8", d: "m0 27 8-7 6 5 11-14 9 11 6-4 9 9 7-5 8 6v32H0z" },
  { depth: 0.35, fill: "#235a87", d: "m0 34 11-9 8 6 10-7 9 8 10-6 16 9v25H0z" },
  { depth: 0.7, fill: "#123049", d: "m0 42 14-7 12 6 13-6 11 6 14-4v23H0z" },
  { depth: 1, fill: "#060d15", d: "m0 51 9-5 10 4 15-7 12 6 18-5v16H0z" },
];

function Tale({ mini = false }: { mini?: boolean }) {
  return (
    <div tabIndex={mini ? -1 : 0} role="region" aria-label="Récit à faire défiler" className={`overflow-y-auto overscroll-contain bg-surface outline-mark focus-visible:outline-2 ${mini ? "size-full" : "h-[28rem] w-[34rem] max-w-full rounded-panel border border-rule"}`}>
      <p className={`px-8 text-2xl font-medium tracking-tight text-balance text-ink ${mini ? "py-10" : "pt-16 pb-24"}`}>On voit d’abord la crête, puis la vallée se lève devant elle.</p>
      <figure className="parallax-depth h-80 bg-[#0b1018]">
        {PLANES.map((p) => (
          <svg key={p.depth} data-plane viewBox="0 0 64 60" preserveAspectRatio="xMidYMid slice" className="h-[calc(100%+2*var(--parallax-depth-travel))] w-full" style={{ "--depth": p.depth } as CSSProperties} aria-hidden="true">
            {p.depth === 0 && <circle cx="47" cy="14" r="3.6" fill="#fff0da" />}
            <path fill={p.fill} d={p.d} />
          </svg>
        ))}
      </figure>
      <p className={`px-8 leading-relaxed text-ink-2 ${mini ? "py-10" : "pt-10 pb-32"}`}>Le chemin part derrière la dernière maison. Comptez deux heures jusqu’au refuge, et gardez le soleil dans le dos.</p>
    </div>
  );
}

export default defineDemo({
  controls: { travel: { kind: "range", label: "Course", min: 0, max: 140, step: 2, value: 48, unit: "px" } },
  presets: [
    { label: "À peine", set: { travel: 20 } },
    { label: "Trop", set: { travel: 130 } },
  ],
  // Elle défile d'un trait : une transition de défilement ne se voit pas à l'arrêt.
  act: endless(async (hand) => {
    await hand.scroll("[role=region]", 1, 3800);
    await hand.wait(300);
    await hand.scroll("[role=region]", 0, 3000);
    await hand.wait(300);
  }, 0),
  render: (_, mini) => <Tale mini={mini} />,
  vars: (v) => ({ "--parallax-depth-travel": `${v.travel}px` }),
});
