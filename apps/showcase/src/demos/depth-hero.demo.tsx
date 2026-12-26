import type { ReactNode } from "react";
import { DepthHero, type DepthLayer } from "@/sections/depth-hero";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port } from "~/ui/port";

// #region exemple
/** Une ligne de crête calculée : quelques sinus, jamais deux fois la même. */
const ridge = (base: number, size: number, seed: number, step = 20) =>
  `M0 600V${base}${Array.from({ length: 1200 / step + 1 }, (_, i) => {
    const x = i * step;
    return `L${x} ${(base - size * (0.5 * Math.sin(x * 0.006 + seed) + 0.3 * Math.sin(x * 0.017 + seed * 2.1) + 0.2 * Math.abs(Math.sin(x * 0.041 + seed * 3.7)))).toFixed(1)}`;
  }).join("")}V600Z`;
/** Des sapins, serrés, sur la dernière crête. */
const firs = Array.from({ length: 74 }, (_, i) => {
  const [x, tall] = [i * 16.6, 26 + 30 * Math.abs(Math.sin(i * 12.9))];
  const y = 512 - 30 * Math.sin(x * 0.006 + 5) + 14;
  return `M${x.toFixed(0)} ${(y - tall).toFixed(0)}l${(tall * 0.24).toFixed(1)} ${(tall + 8).toFixed(1)}h-${(tall * 0.48).toFixed(1)}z`;
}).join("");
const Plane = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">{children}</svg>;
const LAYERS: DepthLayer[] = [
  { id: "sky", far: 0.95, scene: <Plane><path d="M0 0h1200v600H0z" fill="#101c30" /><circle cx="1000" cy="330" r="300" fill="#f2a35e" opacity="0.10" /><circle cx="1000" cy="330" r="190" fill="#f2a35e" opacity="0.16" /><circle cx="1000" cy="330" r="62" fill="#ffe2b8" /></Plane> },
  { id: "far", far: 0.75, scene: <Plane><path d={ridge(330, 90, 1.2)} fill="#3a4968" /></Plane> },
  { id: "middle", far: 0.45, scene: <Plane><path d={ridge(420, 90, 3.1)} fill="#1f2b43" /></Plane> },
  { id: "near", far: 0, scene: <Plane><path d={`${ridge(520, 30, 5, 40)}${firs}`} fill="#070b13" /></Plane> },
];
// #endregion

const Words = () => (
  <div className="flex flex-col items-center px-6 pt-[13cqh] text-center text-[#fff4e4] [container-type:normal]">
    <h2 className="max-w-3xl text-[clamp(2.4rem,8cqw,5.5rem)] leading-[0.98] font-medium tracking-tighter text-balance">Le refuge ouvre au premier soleil</h2>
    <a href="#nuits" className="mt-7 inline-flex min-h-11 items-center rounded-(--sr-radius-control) bg-[#fff4e4] px-5 text-sm font-medium text-[#101c30] outline-offset-2 outline-[#fff4e4] focus-visible:outline-2">Voir les nuits libres</a>
  </div>
);

export default defineDemo({
  fill: true,
  controls: {
    travel: { kind: "range", label: "Course", min: 0, max: 60, step: 2, value: 40, unit: "px" },
    behind: { kind: "range", label: "Plans derrière le titre", min: 1, max: 4, step: 1, value: 3 },
  },
  act: async (hand) => {
    await hand.trace("[role=region]", [[0.2, 0.4], [0.5, 0.25], [0.82, 0.5], [0.5, 0.7], [0.24, 0.45]], 5200);
    await hand.scroll("[role=region]", 0.7, 1700);
    await hand.wait(500);
    await hand.scroll("[role=region]", 0, 1500);
    await hand.wait(600);
  },
  render: ({ travel, behind }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live}>
      <DepthHero layers={LAYERS} behind={behind} travel={mini ? 34 : travel} className="h-(--story-view) min-h-0 [container-type:size]">
        <Words />
      </DepthHero>
      <p className="mx-auto max-w-xl px-6 py-24 text-lg text-ink-2">La suite de la page. Remontez&nbsp;: les plans se rangent.</p>
    </Port>
  ),
  usage: ({ travel, behind }) => ({
    jsx: tag(
      "DepthHero",
      ["layers={LAYERS}", prop("behind", behind, 2), prop("travel", travel, 40)],
      `<div className="flex flex-col items-center px-6 pt-32 text-center text-[#fff4e4]">
  <h1 className="max-w-3xl text-6xl leading-none font-medium tracking-tighter text-balance">Le refuge ouvre au premier soleil</h1>
  <a href="#nuits" className="mt-8 rounded-lg bg-[#fff4e4] px-5 py-3 text-sm font-medium text-[#101c30]">Voir les nuits libres</a>
</div>`,
    ),
  }),
});
