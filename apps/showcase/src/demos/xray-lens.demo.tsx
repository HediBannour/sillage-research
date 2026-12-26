import type { ReactNode } from "react";
import { XrayLens } from "@/sections/xray-lens";
import { defineDemo, prop, tag } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

// #region exemple
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const Frame = ({ ground, children }: { ground: string; children: ReactNode }) => <svg viewBox="80 20 640 420" className={`absolute inset-0 size-full p-4 ${ground}`} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
/** Une radio de cuisine, vue de face. */
const Outside = () => (
  <Frame ground="bg-(--sr-surface)">
    <path d="M250 96 330 40h140l80 56" className="stroke-(--sr-edge)" strokeWidth="10" />
    <rect x="110" y="92" width="580" height="318" rx="34" className="fill-(--sr-card) stroke-(--sr-rule-strong)" strokeWidth="2" />
    <rect x="124" y="106" width="552" height="290" rx="24" className="stroke-(--sr-rule)" strokeWidth="2" />
    {range(15).flatMap((r) => range(15).filter((c) => (r - 7) ** 2 + (c - 7) ** 2 < 56).map((c) => <circle key={`${r}-${c}`} cx={160 + c * 15} cy={146 + r * 15} r="3.6" className="fill-(--sr-ink-3)" />))}
    <rect x="412" y="146" width="242" height="86" rx="10" className="fill-(--sr-ink)" />
    {range(21).map((i) => <path key={i} d={`M${433 + i * 10} 200v${i % 5 ? 8 : 16}`} className="stroke-(--sr-paper)" strokeWidth="2" />)}
    <g className="fill-(--sr-paper) font-medium" fontSize="15">{["88", "92", "96", "100", "104"].map((n, i) => <text key={n} x={433 + i * 50} y="184" textAnchor="middle">{n}</text>)}</g>
    <path d="M558 158v62" className="stroke-(--sr-ember)" strokeWidth="4" />
    {[[470, 316, 40], [598, 316, 40]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} className="fill-(--sr-lift) stroke-(--sr-edge)" strokeWidth="2" /><path d={`M${x} ${(y ?? 0) - 30}v14`} className="stroke-(--sr-ink)" strokeWidth="4" /></g>)}
  </Frame>
);
/** La même, sans sa façade : le haut-parleur, la carte, les piles. Tout est à l'aplomb de ce que l'on voit dehors. */
const Inside = () => (
  <Frame ground="bg-(--sr-paper)">
    <path d="M250 96 330 40h140l80 56" className="stroke-(--sr-ice)" strokeWidth="2" />
    <rect x="110" y="92" width="580" height="318" rx="34" className="stroke-(--sr-ice)" strokeWidth="2" />
    <g className="stroke-(--sr-ice)" strokeWidth="2">
      {[108, 96, 60, 30].map((r) => <circle key={r} cx="265" cy="251" r={r} />)}
      {range(12).map((i) => <path key={i} d={`M${(265 + Math.cos(i * 0.524) * 34).toFixed(1)} ${(251 + Math.sin(i * 0.524) * 34).toFixed(1)}L${(265 + Math.cos(i * 0.524) * 92).toFixed(1)} ${(251 + Math.sin(i * 0.524) * 92).toFixed(1)}`} strokeOpacity="0.4" />)}
      <rect x="406" y="130" width="256" height="118" rx="6" />
      <path d="M420 150h60v30h44v-20h40m-144 60h30v14h120v-44h60m-90 70v20m-60-20v34h-40m170-34v34" className="stroke-(--sr-amber)" />
      {[[480, 176], [524, 160], [450, 220], [570, 190], [630, 190]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" className="fill-(--sr-amber) stroke-none" />)}
      <rect x="560" y="146" width="44" height="30" rx="3" className="fill-(--sr-ice) stroke-none" fillOpacity="0.3" />
      {range(5).map((i) => <path key={i} d={`M${566 + i * 8} 146v-7m0 37v7`} />)}
      <circle cx="470" cy="316" r="26" /><circle cx="470" cy="316" r="6" /><circle cx="598" cy="316" r="26" /><circle cx="598" cy="316" r="6" />
      <path d="M470 290v-42M598 290v-42" className="stroke-(--sr-amber)" />
      {range(16).map((i) => <path key={i} d={`M${428 + i * 13} 104v18`} strokeOpacity="0.8" />)}
      <path d="M420 113h226" strokeWidth="8" strokeOpacity="0.3" />
    </g>
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${430 + i * 74} 362)`}><rect width="64" height="30" rx="5" className="stroke-(--sr-ember)" strokeWidth="2" /><path d="M64 10h5v10h-5M10 15h10m24 0h10m-5-5v10" className="stroke-(--sr-ember)" strokeWidth="2" /></g>)}
  </Frame>
);
// #endregion

export default defineDemo({
  fill: true,
  controls: { size: { kind: "range", label: "Diamètre", min: 100, max: 420, step: 10, value: 220, unit: "px" } },
  act: endless((hand) => hand.trace("[role=img]", [[0.3, 0.32], [0.38, 0.66], [0.24, 0.5], [0.5, 0.36], [0.74, 0.36], [0.72, 0.66], [0.56, 0.76]], 7600)),
  render: ({ size }, mini) => <XrayLens alt="Une radio de cuisine : dehors, la grille et le cadran. Dedans, le haut-parleur, la carte et les piles." outside={<Outside />} inside={<Inside />} size={mini ? 170 : size} className={`min-h-80 w-full flex-1 ${mini ? "[&>button]:hidden" : ""}`} />,
  usage: ({ size }) => ({ jsx: tag("XrayLens", ['alt="Une radio de cuisine, vue de face puis ouverte."', "outside={<Outside />}", "inside={<Inside />}", prop("size", size, 220), 'className="aspect-8/5 w-full rounded-(--sr-radius-panel)"']) }),
});
