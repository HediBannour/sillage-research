import { useState } from "react";
import { KanbanBoard, type BoardColumn } from "@/interactions/kanban-board";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
interface Order {
  id: string;
  column: string;
  title: string;
  detail: string;
}
const COLUMNS: BoardColumn[] = [
  { id: "received", title: "Reçues" },
  { id: "printing", title: "Sous presse", limit: 3 },
  { id: "finishing", title: "Finition", limit: 2 },
  { id: "ready", title: "Prêtes" },
];
const ORDERS: Order[] = [
  { id: "a", column: "received", title: "Menus du Préau", detail: "250 exemplaires, jeudi" },
  { id: "b", column: "received", title: "Affiche du festival", detail: "40 × 60, à relire" },
  { id: "c", column: "received", title: "Cartes d’Odile", detail: "Deux couleurs" },
  { id: "d", column: "printing", title: "Catalogue du musée", detail: "96 pages, 300 exemplaires" },
  { id: "e", column: "printing", title: "Étiquettes de cidre", detail: "Papier vergé" },
  { id: "f", column: "finishing", title: "Carnets du Moulin", detail: "Couture à faire" },
  { id: "g", column: "finishing", title: "Faire-part Le Goff", detail: "Dorure à chaud" },
  { id: "h", column: "ready", title: "Programme du théâtre", detail: "À expédier" },
];
// #endregion

function Board({ mini }: { mini?: boolean }) {
  const [orders, setOrders] = useState(ORDERS);
  return (
    <KanbanBoard contained={mini} label="Commandes de l’imprimerie" columns={COLUMNS} items={orders} onChange={setOrders} nameOf={(o) => o.title}>
      {(o) => (
        <>
          <p className="font-medium">{o.title}</p>
          <p className="text-(--sr-ink-2)"><bdi>{o.detail}</bdi></p>
        </>
      )}
    </KanbanBoard>
  );
}

export default defineDemo({
  controls: {},
  render: (_, mini) => <Board mini={mini} />,
  act: async (hand) => {
    const list = (rank: number) => ["[data-list]", rank] as const;
    await hand.drag(["[data-card]", 1], [0.45, 0.42], { from: [0.45, 0.5], on: list(1), ms: 1000 });
    await hand.wait(700);
    // La finition est pleine : elle le dit avant que l'on lâche.
    await hand.drag(["[data-card]", 0], [[0.5, 0.4], [0.5, 0.45]], { from: [0.45, 0.5], on: list(2), ms: 900 });
    await hand.wait(1300);
  },
  usage: () => ({
    hooks: "const [orders, setOrders] = useState(ORDERS);",
    jsx: tag(
      "KanbanBoard",
      ['label="Commandes de l’imprimerie"', "columns={COLUMNS}", "items={orders}", "onChange={setOrders}", "nameOf={(o) => o.title}"],
      '{(o) => (\n  <>\n    <p className="font-medium">{o.title}</p>\n    <p className="text-(--sr-ink-2)"><bdi>{o.detail}</bdi></p>\n  </>\n)}',
    ),
  }),
});
