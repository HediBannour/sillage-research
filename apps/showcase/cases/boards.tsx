import { useState } from "react";
import { AgentFlow, type FlowNode } from "@/agent-ui/agent-flow";
import { KanbanBoard, type BoardColumn } from "@/interactions/kanban-board";
import { PageNav } from "@/interactions/page-nav";
import { tell, Value, type Scenes } from "./kit";

const COLUMNS: BoardColumn[] = [
  { id: "a", title: "Reçues" },
  { id: "b", title: "En cours", limit: 2 },
  { id: "c", title: "Prêtes" },
];
const CARDS = ["a1", "a2", "a3", "b1", "b2", "c1"].map((id) => ({ id, column: id[0] ?? "a" }));
function Board({ limit = 2 }: { limit?: number }) {
  const [cards, setCards] = useState(CARDS);
  return (
    <>
      <KanbanBoard
        label="Commandes"
        columns={COLUMNS.map((c) => (c.limit ? { ...c, limit } : c))}
        items={cards}
        onChange={(next, move) => {
          setCards(next);
          tell(`${move.id} ${move.column} ${move.index}`);
        }}
        nameOf={(card) => card.id}
      >
        {(card) => <p>{card.id}</p>}
      </KanbanBoard>
      <Value>{COLUMNS.map((c) => cards.filter((card) => card.column === c.id).map((card) => card.id).join("")).join(" ")}</Value>
    </>
  );
}
function Pages({ start = 57, link = false }: { start?: number; link?: boolean }) {
  const [page, setPage] = useState(start);
  return (
    <>
      <PageNav label="Pages" page={page} pages={120} onChange={setPage} href={link ? (n) => `?page=${n}` : undefined} />
      <Value>{page}</Value>
    </>
  );
}

/** Sept étages : trop large pour le cadre, la vue doit suivre le travail. */
const STEPS = ["a", "b", "c", "d", "e", "f", "g"];
const CHAIN = STEPS.slice(1).map((to, i) => ({ from: STEPS[i] ?? "", to }));
function Flow({ wide = 700, fork = false }: { wide?: number; fork?: boolean }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string>();
  const nodes: FlowNode[] = fork
    ? [{ id: "x", name: "Départ", status: "done" }, { id: "y", name: "Haut", status: "working", activity: "Compare" }, { id: "z", name: "Bas", status: "blocked", activity: "Faut-il continuer\u00a0?" }, { id: "w", name: "Fin" }]
    : STEPS.map((id, i) => ({ id, name: `Étape ${id}`, status: i < at ? "done" : i === at ? "working" : "waiting" }));
  return (
    <>
      <button id="next" type="button" onClick={() => setAt((n) => n + 1)}>
        Avancer
      </button>
      <div style={{ width: wide }}>
        <AgentFlow label="Schéma" nodes={nodes} links={fork ? [{ from: "x", to: "y" }, { from: "x", to: "z" }, { from: "y", to: "w" }, { from: "z", to: "w" }, { from: "w", to: "y", label: "à reprendre" }] : CHAIN} value={picked} onChange={(id) => { setPicked(id); tell(id); }} className="h-80" />
      </div>
      <Value>{picked ?? "rien"}</Value>
    </>
  );
}

export const boards: Scenes = {
  flow: () => <Flow />,
  "flow-fork": () => <Flow fork wide={820} />,
  "flow-narrow": () => <Flow fork wide={300} />,
  "flow-none": () => <AgentFlow label="Schéma" nodes={[]} links={[]} />,
  board: () => <Board />,
  "board-room": () => <Board limit={3} />,
  pages: () => <Pages />,
  "pages-end": () => <Pages start={119} />,
  "pages-links": () => <Pages link />,
};
