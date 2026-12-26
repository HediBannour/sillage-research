import { useState } from "react";
import { ChoiceCards, type ChoiceCard } from "@/interactions/choice-cards";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const FIELD = "min-h-11 w-full rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-paper) px-3 outline-(--sr-mark) focus-visible:outline-2 pointer-coarse:text-base";
const WAYS: ChoiceCard[] = [
  {
    value: "atelier",
    label: "Retrait à l’atelier",
    hint: "12, quai de la Fosse, Nantes",
    note: "Gratuit",
    more: (
      <select aria-label="Jour du retrait" className={FIELD}>
        <option>Jeudi, de 10 h à 19 h</option>
        <option>Vendredi, de 10 h à 19 h</option>
        <option>Samedi, de 9 h à 13 h</option>
      </select>
    ),
  },
  {
    value: "velo",
    label: "Coursier à vélo",
    hint: "Aujourd’hui, dans Nantes",
    note: "9 €",
    more: <input aria-label="Adresse de livraison" placeholder="Rue et numéro" autoComplete="street-address" className={FIELD} />,
  },
  { value: "poste", label: "Colissimo", hint: "Deux à trois jours", note: "7,40 €" },
];
// #endregion

function Pick({ start, disabled }: { start: string; disabled: boolean }) {
  const [way, setWay] = useState<string | null>(start === "aucun" ? null : start);
  return <ChoiceCards label="Comment récupérer votre commande" options={WAYS} value={way} onChange={setWay} disabled={disabled} className="max-w-96" />;
}

export default defineDemo({
  controls: {
    start: { kind: "select", label: "Choix de départ", options: ["velo", "atelier", "poste", "aucun"], value: "velo" },
    disabled: { kind: "toggle", label: "Désactivées", value: false },
  },
  render: ({ start, disabled }) => <Pick key={start} start={start} disabled={disabled} />,
  act: async (hand) => {
    await hand.type("input:not([type=radio])", "8, rue Crébillon", 60);
    await hand.wait(500);
    await hand.press(["label", 0], [0.6, 0.5]);
    await hand.wait(1000);
    await hand.press(["label", 2], [0.6, 0.5]);
    await hand.wait(900);
    // Ce qui a été écrit est toujours là.
    await hand.press(["label", 1], [0.6, 0.5]);
    await hand.wait(1100);
  },
  usage: ({ start, disabled }) => ({
    hooks: `const [way, setWay] = useState<string | null>(${start === "aucun" ? "null" : JSON.stringify(start)});`,
    jsx: tag("ChoiceCards", ['label="Comment récupérer votre commande"', "options={WAYS}", "value={way}", "onChange={setWay}", prop("disabled", disabled, false), 'className="max-w-96"']),
  }),
});
