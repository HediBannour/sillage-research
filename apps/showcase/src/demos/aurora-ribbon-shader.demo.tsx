import { AuroraRibbonShader } from "@/effects/aurora-ribbon-shader";
import { defineDemo, prop, tag } from "~/lib/demo";
import { useBeat } from "~/vignettes/beat";

/** Dans une carte, le ruban se montre plus fort et plus vif, une lumière après l'autre. */
const LIGHTS = ["ember", "ice", "day"] as const;
function Lights({ seen }: { seen: boolean }) {
  const at = useBeat(seen, [4200, 4200, 4200]);
  return <AuroraRibbonShader opacity={0.75} spread={0.8} folds={2.5} speed={seen ? 2.6 : 1} tone={LIGHTS[at] ?? "ember"} className="min-h-80 w-full flex-1" />;
}

export default defineDemo({
  fill: true,
  controls: {
    opacity: { kind: "range", label: "Intensité", min: 0.05, max: 1, step: 0.05, value: 0.3 },
    spread: { kind: "range", label: "Largeur", min: 0, max: 1, step: 0.05, value: 0.6 },
    folds: { kind: "range", label: "Plis", min: 1, max: 5, step: 0.5, value: 2 },
    speed: { kind: "range", label: "Vitesse", min: 0, max: 4, step: 0.1, value: 1 },
    tone: { kind: "select", label: "Lumière", options: ["day", "ember", "ice"], value: "day" },
  },
  presets: [
    { label: "Presque rien", set: { opacity: 0.15, spread: 0.7, tone: "day" } },
    { label: "Soie", set: { opacity: 0.35, spread: 0.9, folds: 3, tone: "day" } },
    { label: "Braise", set: { opacity: 0.45, spread: 0.5, folds: 1.5, tone: "ember" } },
    { label: "Givre", set: { opacity: 0.4, spread: 0.65, folds: 2, tone: "ice" } },
  ],
  render: (v, mini, _live, seen = false) => mini ? <Lights seen={seen} /> : (
    <AuroraRibbonShader {...v} className="min-h-80 w-full flex-1">
      <div className="grid h-full place-items-center p-8 text-center">
        <p className="max-w-lg text-2xl font-medium tracking-tight text-balance text-ink">Le bureau est fermé. Les agents, eux, continuent.</p>
      </div>
    </AuroraRibbonShader>
  ),
  usage: ({ opacity, spread, folds, speed, tone }) => ({
    jsx: tag(
      "AuroraRibbonShader",
      [prop("opacity", opacity, 0.3), prop("spread", spread, 0.6), prop("folds", folds, 2), prop("speed", speed, 1), prop("tone", tone, "day"), 'className="h-[32rem] w-full"'],
      '<div className="grid h-full place-items-center p-8 text-center">\n  <p className="max-w-lg text-4xl font-medium tracking-tight text-balance">Le bureau est fermé. Les agents, eux, continuent.</p>\n</div>',
    ),
  }),
});
