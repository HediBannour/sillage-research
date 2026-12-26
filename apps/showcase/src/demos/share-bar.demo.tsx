import { ShareBar } from "@/charts/share-bar";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
// Données d'exemple.
const EXPENSES = [
  { label: "Salaires", value: 20800 },
  { label: "Loyer et charges", value: 8400 },
  { label: "Farine et beurre", value: 6200 },
  { label: "Électricité du four", value: 2900 },
  { label: "Livraison", value: 1700 },
  { label: "Assurance", value: 640 },
  { label: "Banque", value: 210 },
  { label: "Fournitures", value: 150 },
];
const euros = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
// #endregion

export default defineDemo({
  controls: {
    compared: { kind: "toggle", label: "Parts comparées", value: false },
    room: { kind: "range", label: "Nombre de lignes", min: 2, max: 8, step: 1, value: 6 },
  },
  draws: true,
  render: ({ compared, room }, mini) => <ShareBar key={String(compared)} title="Dépenses de la boulangerie, novembre" data={EXPENSES} defaultCompared={compared} room={mini ? 4 : room} format={euros} note={mini ? undefined : "Données d’exemple."} className="w-[34rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(1000);
    await hand.press(["label", 1]);
    await hand.wait(1300);
    for (const rank of [0, 1, 2]) {
      await hand.over(["li", rank], [0.6, 0.5]);
      await hand.wait(350);
    }
    await hand.press(["label", 0]);
    await hand.wait(1500);
  },
  usage: ({ compared, room }) => ({
    jsx: tag("ShareBar", ['title="Dépenses de la boulangerie, novembre"', "data={EXPENSES}", compared ? "defaultCompared" : "", room === 6 ? "" : `room={${room}}`, "format={euros}", 'className="w-[34rem] max-w-full"']),
  }),
});
