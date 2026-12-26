import { useState } from "react";
import { FileTree, treeOf } from "@/interactions/file-tree";
import { defineDemo, tag } from "~/lib/demo";

// #region exemple
const PATHS = ["livre/interieur/chapitre-1.md", "livre/interieur/chapitre-2.md", "livre/interieur/notes.md", "livre/couverture/couverture.svg", "livre/couverture/dos.svg", "livre/reglages.json", "LISEZ-MOI.md"];
// #endregion

function Files({ all, mini }: { all: boolean; mini?: boolean }) {
  const [file, setFile] = useState("livre/couverture/dos.svg");
  return <FileTree label="Fichiers du livre" nodes={treeOf(PATHS)} value={file} onChange={setFile} defaultOpen={all ? undefined : ["livre"]} className={`${mini ? "h-80" : "h-72"} w-72 max-w-full`} />;
}

export default defineDemo({
  controls: { all: { kind: "toggle", label: "Tout déplié", value: true } },
  render: ({ all }, mini) => <Files key={String(all)} all={all} mini={mini} />,
  act: async (hand) => {
    await hand.press(["[role=treeitem]", 1], [0.4, 0.5]);
    await hand.wait(700);
    await hand.press(["[role=treeitem]", 3], [0.5, 0.5]);
    await hand.wait(500);
    await hand.press(["[role=treeitem]", 4], [0.5, 0.5]);
    await hand.wait(500);
    await hand.press(["[role=treeitem]", 2], [0.4, 0.5]);
    await hand.wait(700);
    await hand.press(["[role=treeitem]", 1], [0.4, 0.5]);
    await hand.wait(900);
  },
  usage: ({ all }) => ({
    hooks: 'const [file, setFile] = useState("livre/couverture/dos.svg");',
    jsx: tag("FileTree", ['label="Fichiers du livre"', "nodes={treeOf(PATHS)}", "value={file}", "onChange={setFile}", all ? "" : 'defaultOpen={["livre"]}', 'className="w-72"']),
  }),
});
