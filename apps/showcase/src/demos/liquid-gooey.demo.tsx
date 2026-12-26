import { LiquidGooey } from "@/effects/liquid-gooey";
import { defineDemo, prop, tag } from "~/lib/demo";

export default defineDemo({
  fill: true,
  controls: {
    finish: { kind: "select", label: "Matière", options: ["molten", "obsidian"], value: "molten" },
    tone: { kind: "select", label: "Lumière", options: ["ember", "ice", "day"], value: "ember" },
    drops: { kind: "range", label: "Gouttes", min: 2, max: 10, step: 1, value: 6 },
    cohesion: { kind: "range", label: "Tension", min: 0, max: 1, step: 0.05, value: 0.5 },
    flow: { kind: "range", label: "Dérive", min: 0, max: 3, step: 0.1, value: 1 },
  },
  presets: [
    { label: "Lave", set: { finish: "molten", tone: "ember", drops: 6, cohesion: 0.5, flow: 1 } },
    { label: "Obsidienne", set: { finish: "obsidian", tone: "ember", drops: 5, cohesion: 0.7, flow: 0.8 } },
    { label: "Mercure", set: { finish: "obsidian", tone: "day", drops: 9, cohesion: 0.25, flow: 1.4 } },
    { label: "Glace", set: { finish: "molten", tone: "ice", drops: 7, cohesion: 0.6, flow: 0.6 } },
  ],
  render: ({ finish, tone, drops, cohesion, flow }) => <LiquidGooey finish={finish} tone={tone} drops={drops} cohesion={cohesion} flow={flow} className="min-h-80 w-full flex-1" />,
  usage: ({ finish, tone, drops, cohesion, flow }) => ({
    jsx: tag("LiquidGooey", [
      prop("finish", finish, "molten"),
      prop("tone", tone, "ember"),
      prop("drops", drops, 6),
      prop("cohesion", cohesion, 0.5),
      prop("flow", flow, 1),
      'className="h-[70vh] w-full"',
    ]),
  }),
});
