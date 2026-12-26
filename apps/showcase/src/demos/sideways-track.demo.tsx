import { SidewaysTrack, type SidewaysPanel } from "@/sections/sideways-track";
import { defineDemo, tag } from "~/lib/demo";
import { Port, scrolling } from "~/ui/port";

// #region exemple
/** La Lune à un moment de son mois : `lit` est la part éclairée, `waxing` le côté d'où vient la lumière. */
function Moon({ lit, waxing }: { lit: number; waxing: boolean }) {
  const bend = Math.abs(1 - 2 * lit) * 100;
  const day = `M200 60A100 100 0 0 1 200 260A${bend} 100 0 0 ${lit > 0.5 ? 1 : 0} 200 60Z`;
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" className="size-full bg-(--sr-card) scheme-dark" aria-hidden="true">
      <circle cx="200" cy="160" r="100" className="fill-(--sr-lift)" />
      <g transform={waxing ? undefined : "matrix(-1 0 0 1 400 0)"}>
        <path d={day} className="fill-(--sr-day)" />
      </g>
      {/* Les mers restent au même endroit toute l'année : la Lune nous montre toujours la même face. */}
      <g className="fill-(--sr-paper)" opacity="0.16">
        <circle cx="168" cy="122" r="26" /><circle cx="208" cy="112" r="17" /><circle cx="240" cy="136" r="14" /><ellipse cx="160" cy="176" rx="30" ry="24" /><circle cx="214" cy="214" r="9" /><circle cx="252" cy="176" r="8" />
      </g>
    </svg>
  );
}
const PHASES: SidewaysPanel[] = [
  { id: "waxing-crescent", title: "Premier croissant", text: "Il se couche peu après le Soleil. On le cherche à l’ouest, dans la lumière qui baisse.", scene: <Moon lit={0.14} waxing /> },
  { id: "first-quarter", title: "Premier quartier", text: "Haute au coucher du Soleil, elle disparaît vers minuit.", scene: <Moon lit={0.5} waxing /> },
  { id: "waxing-gibbous", title: "Gibbeuse croissante", text: "Elle se lève l’après-midi. On la voit souvent en plein jour sans y penser.", scene: <Moon lit={0.82} waxing /> },
  { id: "full", title: "Pleine lune", text: "Elle se lève quand le Soleil se couche, et reste toute la nuit.", scene: <Moon lit={1} waxing /> },
  { id: "last-quarter", title: "Dernier quartier", text: "Elle se lève vers minuit. C’est la lune des lève-tôt.", scene: <Moon lit={0.5} waxing={false} /> },
  { id: "waning-crescent", title: "Dernier croissant", text: "À l’est, juste avant l’aube. Deux jours plus tard, on ne la voit plus.", scene: <Moon lit={0.14} waxing={false} /> },
];
// #endregion

export default defineDemo({
  fill: true,
  controls: {},
  act: scrolling([[0.5, 2600, 500], [1, 2600, 900]]),
  render: (_, mini, live) => (
    <Port label="Section à faire défiler" mini={mini} live={live} at={0.34}>
      <SidewaysTrack title="Un mois de Lune" text="Six rendez-vous, et l’heure où lever les yeux." panels={PHASES} />
    </Port>
  ),
  usage: () => ({ jsx: tag("SidewaysTrack", ['title="Un mois de Lune"', 'text="Six rendez-vous, et l’heure où lever les yeux."', "panels={PHASES}"]) }),
});
