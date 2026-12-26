import { useState } from "react";
import { ColorPicker, type NamedColor } from "@/interactions/color-picker";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PAGES: NamedColor[] = [
  { label: "la page blanche", color: "#ffffff" },
  { label: "un encadré gris", color: "#e9e9ee" },
];
const NIGHT: NamedColor[] = [{ label: "la page noire", color: "#000000" }];
const SWATCHES: NamedColor[] = [
  { label: "Cobalt", color: "#1f5fd6" },
  { label: "Pin", color: "#1c7a4d" },
  { label: "Brique", color: "#b4442c" },
  { label: "Safran", color: "#e0a019" },
  { label: "Prune", color: "#7b3fa0" },
  { label: "Ardoise", color: "#4b5563" },
];
// #endregion

function Choice({ start, ground, ratio, inline }: { start: string; ground: string; ratio: number; inline: boolean }) {
  const [color, setColor] = useState(start);
  const against = ground === "clair" ? PAGES : NIGHT;
  return (
    <div className="@container w-full max-w-xl">
      <div className="grid items-start gap-x-10 gap-y-6 @lg:grid-cols-[minmax(0,20rem)_1fr]">
        <ColorPicker contained label="Couleur des liens" value={color} onChange={setColor} against={against} ratio={ratio} swatches={SWATCHES} inline={inline} />
        <div className="rounded-panel border border-rule p-5 text-sm leading-6" style={{ background: against[0]?.color, color: ground === "clair" ? "#3a3a40" : "#c9c9cf" }}>
          Votre colis est parti ce matin. <span className="font-medium underline underline-offset-4" style={{ color }}>Suivre la livraison</span>
        </div>
      </div>
    </div>
  );
}

export default defineDemo({
  controls: {
    ground: { kind: "select", label: "Page", options: ["clair", "sombre"], value: "clair" },
    ratio: { kind: "select", label: "Contraste demandé", options: ["3", "4.5", "7"], value: "4.5" },
    inline: { kind: "toggle", label: "Toujours ouvert", value: true },
  },
  presets: [
    { label: "Page claire", set: { ground: "clair", ratio: "4.5" } },
    { label: "Page sombre", set: { ground: "sombre", ratio: "4.5" } },
  ],
  render: ({ ground, ratio, inline }) => <Choice key={ground} start={ground === "clair" ? "#e0a019" : "#1f5fd6"} ground={ground} ratio={Number(ratio)} inline={inline} />,
  act: async (hand) => {
    await hand.drag("[role=slider]", [[0.55, 0.3], [0.94, 0.12]], { from: [0.88, 0.14], ms: 900 });
    await hand.wait(250);
    await hand.slide("input[type=range]", 212, 1500);
    await hand.wait(500);
    await hand.press(["[role=group] button", 4]);
    await hand.wait(700);
    await hand.press(["[role=group] button", 3]);
    await hand.wait(600);
    // L'orange pâlit sur la page : la pièce propose le plus proche qui se lise.
    await hand.press(["button", -1]);
    await hand.wait(1300);
  },
  usage: ({ ground, ratio, inline }) => ({
    hooks: `const [color, setColor] = useState("${ground === "clair" ? "#e0a019" : "#1f5fd6"}");`,
    jsx: tag("ColorPicker", ['label="Couleur des liens"', "value={color}", "onChange={setColor}", `against={${ground === "clair" ? "PAGES" : "NIGHT"}}`, prop("ratio", Number(ratio), 4.5), "swatches={SWATCHES}", prop("inline", inline, false), 'className="max-w-80"']),
  }),
});
