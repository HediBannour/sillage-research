import { useState } from "react";
import { MorphingBreadcrumb, type Crumb } from "@/interactions/morphing-breadcrumb";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
interface Folder extends Crumb {
  inside?: Folder[];
}
const TREE: Folder = {
  id: "workshop",
  label: "Atelier",
  inside: [
    { id: "clients", label: "Clients", inside: [{ id: "quay", label: "Imprimerie du Quai", inside: [{ id: "quotes", label: "Devis", inside: [{ id: "2026", label: "2026" }, { id: "2025", label: "2025" }] }, { id: "mockups", label: "Maquettes" }] }, { id: "mill", label: "Théâtre du Moulin" }] },
    { id: "templates", label: "Documents types", inside: [{ id: "contracts", label: "Contrats" }, { id: "letters", label: "Courriers" }] },
    { id: "archives", label: "Archives" },
  ],
};
/** Le contenu du dossier au bout du chemin. */
const inside = (path: readonly Crumb[]) => path.slice(1).reduce<Folder | undefined>((at, step) => at?.inside?.find((f) => f.id === step.id), TREE)?.inside ?? [];
const START: Crumb[] = [TREE, { id: "clients", label: "Clients" }, { id: "quay", label: "Imprimerie du Quai" }];
// #endregion

function Finder({ max, mini }: { max: number; mini: boolean }) {
  const [path, setPath] = useState<Crumb[]>(START);
  const folders = inside(path);
  return (
    <div className="w-[34rem] max-w-full rounded-panel border border-rule bg-surface">
      <MorphingBreadcrumb contained={mini} path={path} max={max} siblings={(_, depth) => (depth === 0 ? [] : inside(path.slice(0, depth)))} onNavigate={setPath} labels={{ path: "Dossier ouvert" }} className="border-b border-rule p-2" />
      <ul className="grid min-h-44 content-start p-2">
        {folders.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => setPath([...path, f])} className="flex min-h-10 w-full items-center gap-3 rounded-control px-3 text-start text-sm hover:bg-lift">
              <svg viewBox="0 0 16 16" className="size-4 text-ink-2" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M1.7 4.2c0-.8.5-1.2 1.2-1.2h3l1.4 1.6h5.8c.7 0 1.2.5 1.2 1.2v6c0 .8-.5 1.2-1.2 1.2H2.9c-.7 0-1.2-.4-1.2-1.2Z" /></svg>
              {f.label}
            </button>
          </li>
        ))}
        {folders.length === 0 && <li className="p-3 text-sm text-ink-2">Ce dossier est vide.</li>}
      </ul>
    </div>
  );
}

export default defineDemo({
  controls: { max: { kind: "range", label: "Niveaux visibles", min: 3, max: 6, step: 1, value: 4 } },
  render: ({ max }, mini = false) => <Finder max={max} mini={mini} />,
  act: async (hand) => {
    await hand.press(["ul button", 0], [0.3, 0.5]);
    await hand.wait(650);
    await hand.press(["ul button", 1], [0.3, 0.5]);
    await hand.wait(750);
    // Un niveau s'échange contre son voisin, sans remonter.
    await hand.press(["[data-crumb] button[aria-expanded]", -1]);
    await hand.wait(500);
    await hand.press(["[data-crumb] ul button", 0], [0.4, 0.5]);
    await hand.wait(700);
    await hand.press(["[data-crumb] > button", 0]);
    await hand.wait(900);
  },
  usage: ({ max }) => ({
    hooks: "const [path, setPath] = useState<Crumb[]>(START);",
    jsx: `<div className="grid gap-4">\n  ${tag("MorphingBreadcrumb", ["path={path}", "siblings={(_, depth) => (depth === 0 ? [] : inside(path.slice(0, depth)))}", "onNavigate={setPath}", prop("max", max, 4)]).replace(/\n/g, "\n  ")}\n  <ul>\n    {inside(path).map((folder) => (\n      <li key={folder.id}>\n        <button type="button" onClick={() => setPath([...path, folder])}>{folder.label}</button>\n      </li>\n    ))}\n  </ul>\n</div>`,
  }),
});
