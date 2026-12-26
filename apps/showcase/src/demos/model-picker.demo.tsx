import { useState } from "react";
import { ModelPicker, type ModelChoice } from "@/agent-ui/model-picker";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
/** Noms et prix inventés pour l’exemple. */
const MODELS: ModelChoice[] = [
  { id: "quick", name: "Vif", fit: "Trier, reformuler, extraire. Des centaines de fois par jour.", depth: 2, speed: 5, price: [0.8, 4] },
  { id: "standard", name: "Courant", fit: "Écrire du code ou un texte, avec un relecteur derrière.", depth: 3, speed: 4, price: [3, 15] },
  { id: "deep", name: "Profond", fit: "Un problème difficile, où une erreur coûterait une journée.", depth: 5, speed: 2, price: [5, 25] },
];
// #endregion

function Pick({ size }: { size: number }) {
  const [model, setModel] = useState("standard");
  return <ModelPicker label="Modèle pour cette demande" models={MODELS} value={model} onChange={setModel} estimate={[size * 1000, size * 150]} className="w-[28rem] max-w-full" />;
}

export default defineDemo({
  controls: { size: { kind: "range", label: "Taille de la demande", min: 2, max: 180, step: 2, value: 42, unit: "k jetons" } },
  render: ({ size }) => <Pick size={size} />,
  act: async (hand) => {
    for (const rank of [2, 0, 1]) {
      await hand.press(["label", rank]);
      await hand.wait(1000);
    }
  },
  usage: ({ size }) => ({
    hooks: 'const [model, setModel] = useState("standard");',
    jsx: tag("ModelPicker", ['label="Modèle pour cette demande"', "models={MODELS}", "value={model}", "onChange={setModel}", `estimate={[${size * 1000}, ${size * 150}]}`, 'className="w-[28rem] max-w-full"']),
  }),
});
