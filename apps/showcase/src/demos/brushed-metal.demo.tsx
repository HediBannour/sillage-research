import { BrushedMetal } from "@/effects/brushed-metal";
import { defineDemo, prop, tag } from "~/lib/demo";

const RING = "shadow-[inset_0_0_0_1px_var(--sr-rule-strong),0_30px_60px_-20px_rgb(0_0_0/0.8)]";

export default defineDemo({
  controls: {
    brush: { kind: "select", label: "Brossage", options: ["turned", "straight"], value: "turned" },
    tone: { kind: "select", label: "Métal", options: ["steel", "graphite", "brass", "blued"], value: "steel" },
    polish: { kind: "range", label: "Poli", min: 0, max: 1, step: 0.05, value: 0.5 },
    grain: { kind: "range", label: "Rayures", min: 0, max: 1, step: 0.05, value: 0.5 },
  },
  presets: [
    { label: "Acier", set: { brush: "turned", tone: "steel", polish: 0.5, grain: 0.5 } },
    { label: "Graphite", set: { brush: "turned", tone: "graphite", polish: 0.35, grain: 0.7 } },
    { label: "Laiton poli", set: { brush: "turned", tone: "brass", polish: 0.85, grain: 0.3 } },
    { label: "Plaque bleuie", set: { brush: "straight", tone: "blued", polish: 0.4, grain: 0.6 } },
  ],
  render: ({ brush, tone, polish, grain }) => (
    <BrushedMetal brush={brush} tone={tone} polish={polish} grain={grain} className={`${RING} ${brush === "turned" ? "size-[min(22rem,70vw)] rounded-full" : "aspect-[8/5] w-[min(30rem,78vw)] rounded-panel"}`} />
  ),
  usage: ({ brush, tone, polish, grain }) => ({
    jsx: tag("BrushedMetal", [
      prop("brush", brush, "turned"),
      prop("tone", tone, "steel"),
      prop("polish", polish, 0.5),
      prop("grain", grain, 0.5),
      brush === "turned" ? 'className="size-80 rounded-full"' : 'className="aspect-[8/5] w-full max-w-md rounded-(--sr-radius-panel)"',
    ]),
  }),
});
