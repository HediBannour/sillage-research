import type { ReactNode } from "react";
import { ExplodedView, type ExplodedLayer } from "@/sections/exploded-view";
import { defineDemo, prop, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
/** Une feuille de calque : un fond presque transparent, un bord, et ce que l'on dessine dessus. */
const Sheet = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 400 400" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="1" width="398" height="398" rx="10" className="fill-(--sr-surface) stroke-(--sr-rule-strong)" fillOpacity="0.55" />
    {children}
  </svg>
);
/** Une colline : la même courbe, de plus en plus serrée autour de son sommet. */
const hill = (x: number, y: number, size: number, rings: number) =>
  Array.from({ length: rings }, (_, ring) => {
    const r = size * (1 - ring / rings);
    return `M${Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const k = r * (1 + 0.16 * Math.sin(a * 2 + x) + 0.09 * Math.sin(a * 3 + y));
      return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k * 0.82).toFixed(1)}`;
    }).join("L")}Z`;
  }).join("");
const RIVER = "M-4 262C70 236 96 292 162 268S236 176 300 178 372 148 404 116";
const STREETS = ["M0 96 400 60", "M0 190 400 128", "M40 400 88 0", "M150 400 180 0", "M262 400 268 0", "M352 400 342 0", "M0 340 400 300"];
const BLOCKS = [[100, 28, 60, 40], [196, 20, 54, 40], [286, 16, 44, 36], [100, 106, 58, 50], [192, 96, 60, 46], [284, 84, 46, 30], [68, 312, 62, 60], [176, 300, 66, 62], [280, 210, 52, 74], [282, 316, 50, 54]] as const;
const LAYERS: ExplodedLayer[] = [
  { id: "ground", title: "Le relief", text: "Chaque courbe relie des points à la même altitude. Serrées, la pente est raide.", scene: <Sheet><path d={`${hill(110, 110, 104, 7)}${hill(290, 300, 92, 6)}`} className="stroke-(--sr-ink-3)" /></Sheet> },
  { id: "water", title: "L’eau", text: "Elle suit le relief, jamais l’inverse. C’est elle que les villes ont suivie.", scene: <Sheet><path d={RIVER} className="stroke-(--sr-ice)" strokeWidth="20" strokeOpacity="0.35" /><path d={RIVER} className="stroke-(--sr-ice)" strokeWidth="9" /></Sheet> },
  { id: "streets", title: "Les rues", text: "Les plus anciennes longent la rivière. Les autres les coupent au plus court.", scene: <Sheet><path d={STREETS.join("")} strokeWidth="5" className="stroke-(--sr-ink-2)" /></Sheet> },
  { id: "blocks", title: "Les bâtiments", text: "Ils remplissent ce que les rues laissent. Une place est un vide que l’on a gardé.", scene: <Sheet>{BLOCKS.map(([x, y, w, h]) => <rect key={`${x}${y}`} x={x} y={y} width={w} height={h} rx="2" className="fill-(--sr-ink) stroke-none" fillOpacity="0.85" />)}</Sheet> },
  { id: "names", title: "Les noms", text: "La dernière couche, et la seule que l’on lit. Sans elle, la carte ne sert qu’à celui qui l’a faite.", scene: <Sheet><g className="fill-(--sr-ink) stroke-none font-medium" fontSize="19"><text x="28" y="86">Montjoie</text><text x="196" y="92">Le Préau</text><text x="188" y="336">Rive Basse</text><text transform="rotate(-20 300 170)" x="252" y="168" className="fill-(--sr-ice)">la Verse</text></g><circle cx="224" cy="118" r="6" className="fill-(--sr-ember) stroke-none" /></Sheet> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {
    gap: { kind: "range", label: "Écart des couches", min: 0.08, max: 0.32, step: 0.02, value: 0.2 },
    length: { kind: "range", label: "Défilement par couche", min: 0.3, max: 1, step: 0.05, value: 0.5 },
  },
  act: scrolling([[0.2, 1300, 300], [0.88, 5200, 200], [1, 900, 700]]),
  render: ({ gap, length }, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.3}>
      <ExplodedView title="Une carte, couche par couche" layers={LAYERS} gap={gap} length={length} />
    </Port>
  ),
  usage: ({ gap, length }) => ({ jsx: tag("ExplodedView", ['title="Une carte, couche par couche"', "layers={LAYERS}", prop("gap", gap, 0.2), prop("length", length, 0.5)]) }),
});
