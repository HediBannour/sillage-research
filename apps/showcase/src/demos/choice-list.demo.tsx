import { useState } from "react";
import { ChoiceList, type Choice } from "@/interactions/choice-list";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const WORKS: Choice[] = [
  { value: "cover", label: "Couverture", hint: "Papier crème, 300 g", note: "18 €" },
  { value: "binding", label: "Reliure cousue", hint: "Fil de lin", note: "42 €" },
  { value: "gilding", label: "Dorure du titre", hint: "À chaud", note: "25 €" },
  { value: "headband", label: "Tranchefile brodée", hint: "Deux couleurs", note: "14 €" },
  { value: "slipcase", label: "Étui rigide", hint: "Sur mesure", note: "36 €" },
  { value: "ribbon", label: "Signet en soie", note: "4 €" },
];
// #endregion

const START = ["binding", "gilding", "headband"];
function Pick({ max, disabled, blank }: { max: number; disabled: boolean; blank: boolean }) {
  const [value, setValue] = useState(blank ? [] : max ? START.slice(0, max) : START);
  return <ChoiceList label="Travaux de reliure" options={WORKS} value={value} onChange={setValue} max={max || undefined} disabled={disabled} className="max-w-96" />;
}

export default defineDemo({
  controls: {
    max: { kind: "range", label: "Choix permis (0\u00a0: sans limite)", min: 0, max: 5, step: 1, value: 0 },
    disabled: { kind: "toggle", label: "Désactivée", value: false },
  },
  presets: [
    { label: "Sans limite", set: { max: 0 } },
    { label: "Trois au plus", set: { max: 3 } },
  ],
  render: ({ max, disabled }, _, live = false) => <Pick key={max} max={max} disabled={disabled} blank={live} />,
  act: async (hand) => {
    // Quatre cases d'un trait, puis toutes, puis aucune.
    await hand.drag(["[data-row]", 0], [0.09, 0.5], { from: [0.09, 0.5], on: ["[data-row]", 3], ms: 1100 });
    await hand.wait(700);
    await hand.press(["label", 0], [0.09, 0.5]);
    await hand.wait(900);
    await hand.press(["label", 0], [0.09, 0.5]);
    await hand.wait(700);
  },
  usage: ({ max, disabled }) => ({
    hooks: `const [works, setWorks] = useState(${JSON.stringify(max ? START.slice(0, max) : START)});`,
    jsx: tag("ChoiceList", ['label="Travaux de reliure"', "options={WORKS}", "value={works}", "onChange={setWorks}", max ? `max={${max}}` : "", prop("disabled", disabled, false), 'className="max-w-96"']),
  }),
});
