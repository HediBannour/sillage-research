import { useState } from "react";
import { ReorderList } from "@/interactions/reorder-list";
import { defineDemo } from "~/lib/demo";

// #region exemple
const CHAPTERS = [
  { id: "marsh", title: "Le marais avant les digues", pages: 24 },
  { id: "salt", title: "La route du sel", pages: 38 },
  { id: "lighthouse", title: "Le phare que l’on a déplacé", pages: 17 },
  { id: "storm", title: "La nuit de la grande tempête", pages: 31 },
];
// #endregion

function Contents() {
  const [chapters, setChapters] = useState(CHAPTERS);
  return (
    <ReorderList label="Chapitres" items={chapters} onChange={setChapters} nameOf={(c) => c.title} className="w-[25rem] max-w-full">
      {(c, i) => (
        <span className="flex justify-between gap-6">
          <span className="truncate font-medium">{c.title}</span>
          <span className="shrink-0 text-ink-2 tabular-nums">p. {1 + chapters.slice(0, i).reduce((sum, x) => sum + x.pages, 0)}</span>
        </span>
      )}
    </ReorderList>
  );
}

export default defineDemo({
  controls: {},
  render: () => <Contents />,
  act: async (hand) => {
    await hand.drag(["[data-handle]", 2], [0.5, -1.35], { ms: 900 });
    await hand.wait(700);
    await hand.drag(["[data-handle]", 1], [0.6, 2.4], { ms: 1100 });
    await hand.wait(900);
  },
  usage: () => ({
    hooks: "const [chapters, setChapters] = useState(CHAPTERS);",
    jsx: `<ReorderList\n  label="Chapitres"\n  items={chapters}\n  onChange={setChapters}\n  nameOf={(c) => c.title}\n  className="w-[25rem] max-w-full"\n>\n  {(c) => (\n    <span className="flex justify-between gap-6">\n      <span className="font-medium">{c.title}</span>\n      <span className="text-(--sr-ink-2)">{c.pages} pages</span>\n    </span>\n  )}\n</ReorderList>`,
  }),
});
