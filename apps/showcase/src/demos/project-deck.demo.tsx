import type { ReactNode } from "react";
import { ProjectDeck, type DeckProject } from "@/sections/project-deck";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Un pont au-dessus de l'eau, et son reflet. */
const Bridge = ({ sky, water, children }: { sky: string; water: string; children: ReactNode }) => (
  <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none" strokeLinejoin="round">
    <path d="M0 0h400v190H0z" fill={sky} /><path d="M0 190h400v110H0z" fill={water} />
    <g transform="matrix(1 0 0 -0.6 0 304)" opacity="0.28">{children}</g>{children}
  </svg>
);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const BRIDGES: DeckProject[] = [
  { id: "arch", title: "Le pont en arc", text: "Il pousse sur ses deux rives. Sans elles, il s’ouvre.", scene: <Bridge sky="#f3c9a0" water="#2f6f7e"><path d="M40 190Q200 20 360 190" stroke="#8c2f24" strokeWidth="13" /><path d="M0 134h400" stroke="#5b1f1a" strokeWidth="9" />{range(9).map((i) => <path key={i} d={`M${80 + i * 30} 134V${(190 - 170 * (1 - ((80 + i * 30 - 200) / 160) ** 2) * 0.5).toFixed(0)}`} stroke="#8c2f24" strokeWidth="4" />)}</Bridge> },
  { id: "stayed", title: "Le pont à haubans", text: "Un mât, et des câbles tendus en éventail. Chacun porte son morceau de route.", scene: <Bridge sky="#cfe0e8" water="#1d3f57"><path d="M0 152h400" stroke="#1c2733" strokeWidth="8" /><path d="M200 190V26" stroke="#1c2733" strokeWidth="11" />{range(8).map((i) => <path key={i} d={`M200 ${34 + i * 9}L${20 + i * 20} 150M200 ${34 + i * 9}L${380 - i * 20} 150`} stroke="#1c2733" strokeWidth="1.8" />)}</Bridge> },
  { id: "suspension", title: "Le pont suspendu", text: "Le câble dessine une courbe, la route s’y accroche. C’est lui qui franchit le plus loin.", scene: <Bridge sky="#e4572e" water="#5a1c1c"><path d="M0 150h400" stroke="#2a0f0f" strokeWidth="8" /><path d="M96 190V36M304 190V36" stroke="#2a0f0f" strokeWidth="11" /><path d="M-20 128Q50 110 96 40 200 232 304 40q46 70 116 88" stroke="#2a0f0f" strokeWidth="4" />{range(13).map((i) => <path key={i} d={`M${112 + i * 14.7} 150V${(136 - ((112 + i * 14.7 - 200) / 104) ** 2 * 96).toFixed(0)}`} stroke="#2a0f0f" strokeWidth="1.6" />)}</Bridge> },
  { id: "truss", title: "Le pont en treillis", text: "Des triangles, rien que des triangles\u00a0: c’est la seule forme qui ne se déforme pas.", scene: <Bridge sky="#b9cfa8" water="#31543f"><path d="M0 150h400M40 84h320" stroke="#1d3328" strokeWidth="8" /><path d={`M0 150${range(10).map((i) => `L${i * 40 + 40} ${i % 2 ? 150 : 84}`).join("")}`} stroke="#1d3328" strokeWidth="6" /><path d="M120 150v40M280 150v40" stroke="#1d3328" strokeWidth="13" /></Bridge> },
  { id: "beam", title: "Le pont à poutres", text: "Le plus simple, et le plus courant. Une planche sur deux pierres en est déjà un.", scene: <Bridge sky="#d8cfe6" water="#4a4168"><path d="M0 132h400v20H0z" fill="#2a2440" />{range(4).map((i) => <path key={i} d={`M${38 + i * 100} 152h24l-4 38h-16z`} fill="#2a2440" />)}<path d="M0 122h400" stroke="#2a2440" strokeWidth="2" />{range(21).map((i) => <path key={i} d={`M${i * 20} 122v10`} stroke="#2a2440" strokeWidth="2" />)}</Bridge> },
];
// #endregion

export default defineDemo({
  controls: { depth: { kind: "range", label: "Cartes devinées dessous", min: 1, max: 4, step: 1, value: 3 } },
  act: async (hand) => {
    await hand.wait(600);
    for (const side of [1.35, -0.5, 1.4]) {
      await hand.drag("section > div > div:not([inert])", [side, 0.42], { from: [0.5, 0.45], ms: 420 });
      await hand.wait(1300);
    }
    await hand.press("section > div:last-child button:last-of-type");
    await hand.wait(1200);
    await hand.press("section > div:last-child button:last-of-type");
    await hand.wait(1300);
  },
  render: ({ depth }, mini) => <div className={`grid place-items-center ${mini ? "size-full overflow-hidden pt-2" : "py-6"}`}><ProjectDeck label="Cinq façons de franchir l’eau" projects={BRIDGES} depth={depth} className={mini ? "w-64" : ""} /></div>,
  usage: ({ depth }) => ({ jsx: tag("ProjectDeck", ['label="Cinq façons de franchir l’eau"', "projects={BRIDGES}", prop("depth", depth, 3)]) }),
});
