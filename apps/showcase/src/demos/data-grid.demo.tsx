import { DataGrid, type GridColumn } from "@/charts/data-grid";
import { defineDemo } from "~/lib/demo";

// #region exemple
interface Invoice {
  id: string;
  client: string;
  amount: number;
  days: number;
  state: "réglée" | "envoyée" | "en retard";
}
// Données d'exemple.
const INVOICES: Invoice[] = [
  { id: "118", client: "Imprimerie du Quai", amount: 1140, days: 4, state: "envoyée" },
  { id: "117", client: "Le Préau", amount: 860, days: 36, state: "en retard" },
  { id: "116", client: "Atelier Odile", amount: 412.5, days: 12, state: "réglée" },
  { id: "115", client: "La Verrière", amount: 2380, days: 21, state: "réglée" },
  { id: "114", client: "Librairie du Canal", amount: 95, days: 48, state: "en retard" },
  { id: "113", client: "Musée de l’Estuaire", amount: 3120, days: 9, state: "envoyée" },
];
const COLUMNS: GridColumn<Invoice>[] = [
  { id: "client", label: "Client", value: (r) => r.client },
  { id: "state", label: "État", value: (r) => r.state, show: (r) => <span className={r.state === "en retard" ? "text-(--sr-bad)" : r.state === "réglée" ? "text-(--sr-ink-2)" : ""}>{r.state}</span> },
  { id: "days", label: "Âge", value: (r) => r.days, format: (v) => `${v} j` },
  { id: "amount", label: "Montant", value: (r) => r.amount, format: (v) => `${v.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €`, bar: true, sum: true },
];
// #endregion

export default defineDemo({
  controls: { selected: { kind: "toggle", label: "Lignes choisies", value: true } },
  draws: true,
  render: ({ selected }, mini, live) => <DataGrid key={String(selected)} label="Factures" columns={COLUMNS} rows={mini ? INVOICES.slice(0, 4) : INVOICES} defaultSort={{ column: "amount", down: true }} defaultSelected={selected && !live ? ["117", "114"] : []} className="w-[44rem] max-w-full" />,
  act: async (hand) => {
    await hand.wait(900);
    await hand.press(["button", 2]);
    await hand.wait(900);
    await hand.press(["button", 3]);
    await hand.wait(700);
    // Des lignes choisies, et leur somme au pied du tableau.
    for (const rank of [0, 1, 3]) {
      await hand.press(["tbody label", rank]);
      await hand.wait(350);
    }
    await hand.wait(1300);
  },
  usage: ({ selected }) => ({ jsx: `<DataGrid\n  label="Factures"\n  columns={COLUMNS}\n  rows={INVOICES}\n  defaultSort={{ column: "amount", down: true }}${selected ? '\n  defaultSelected={["117", "114"]}' : ""}\n  className="w-[44rem] max-w-full"\n/>` }),
});
