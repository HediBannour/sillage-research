import { useState } from "react";
import { PageNav } from "@/interactions/page-nav";
import { defineDemo, prop, tag } from "~/lib/demo";

const COUNT = 1196;
function Orders({ pages, room }: { pages: number; room: 7 | 9 | 11 }) {
  const [page, setPage] = useState(Math.min(57, pages));
  const count = Math.min(COUNT, pages * 10);
  const show = new Intl.NumberFormat("fr-FR").format;
  return (
    <div className="grid w-full max-w-xl gap-4 text-center text-sm">
      <p dir="auto" className="text-(--sr-ink-2) tabular-nums">Commandes <bdi>{show((page - 1) * 10 + 1)} à {show(Math.min(count, page * 10))}</bdi>, sur <bdi>{show(count)}</bdi></p>
      <PageNav label="Pages des commandes" page={page} pages={pages} onChange={setPage} room={room} />
    </div>
  );
}

export default defineDemo({
  controls: {
    pages: { kind: "range", label: "Pages", min: 3, max: 1200, step: 1, value: 120 },
    room: { kind: "select", label: "Cases", options: ["7", "9", "11"], value: "7" },
  },
  presets: [
    { label: "120 pages", set: { pages: 120 } },
    { label: "5 pages", set: { pages: 5 } },
    { label: "1 200 pages", set: { pages: 1200 } },
  ],
  render: ({ pages, room }) => <Orders key={pages} pages={pages} room={Number(room) as 7 | 9 | 11} />,
  act: async (hand) => {
    await hand.press("nav > div > button:last-child");
    await hand.wait(300);
    await hand.press("nav > div > button:last-child");
    await hand.wait(600);
    await hand.type(["input", -1], "104", 190);
    await hand.wait(250);
    await hand.key(["input", -1], "Enter");
    await hand.wait(900);
    await hand.press(["nav button", 1]);
    await hand.wait(900);
  },
  usage: ({ pages, room }) => ({
    hooks: `const [page, setPage] = useState(${Math.min(57, pages)});`,
    jsx: tag("PageNav", ['label="Pages des commandes"', "page={page}", `pages={${pages}}`, "onChange={setPage}", prop("room", Number(room), 7)]),
  }),
});
