import "@craft/transitions/reorder-flip/transition.css";
import { useState, type CSSProperties } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { defineDemo, ms } from "~/lib/demo";
import { endless } from "~/vignettes/beat";

const CITIES = [
  { name: "Lille", sold: 214, late: 3 },
  { name: "Lyon", sold: 402, late: 9 },
  { name: "Marseille", sold: 318, late: 1 },
  { name: "Nantes", sold: 176, late: 12 },
  { name: "Rennes", sold: 251, late: 6 },
];
const SORTS = [
  { value: "name", label: "Nom" },
  { value: "sold", label: "Ventes" },
  { value: "late", label: "Retards" },
] as const;
type Sort = (typeof SORTS)[number]["value"];
const order = (by: Sort) => CITIES.toSorted((a, b) => (by === "name" ? a.name.localeCompare(b.name) : b[by] - a[by])).map((c) => c.name);

function Ranking() {
  const [[by, before, step], setSort] = useState<[Sort, Sort, number]>(["name", "name", 0]);
  const old = order(before);
  return (
    <div className="w-96 max-w-full">
      <div className="mb-5"><FluidSegmentedControl label="Trier par" options={SORTS} value={by} onChange={(next) => next !== by && setSort([next, by, step + 1])} /></div>
      <ol className="reorder-flip border-t border-rule text-sm" data-turn={step === 0 ? undefined : step % 2 ? "a" : "b"}>
        {order(by).map((name, to) => {
          const city = CITIES.find((c) => c.name === name);
          return (
            <li key={name} style={{ "--from": old.indexOf(name), "--to": to } as CSSProperties} className="grid h-11 grid-cols-[1fr_5rem_6rem] items-center border-b border-rule bg-surface px-3 tabular-nums">
              <span className={by === "name" ? "font-medium text-ink" : "text-ink-2"}>{name}</span>
              <span className={`text-end ${by === "sold" ? "font-medium text-ink" : "text-ink-2"}`}>{city?.sold}</span>
              <span className={`text-end ${by === "late" ? "font-medium text-ink" : "text-ink-2"}`}>{city?.late} en retard</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default defineDemo({
  controls: { duration: ms("Durée", 380, 1500, 80) },
  presets: [
    { label: "Net", set: { duration: 220 } },
    { label: "Lisible", set: { duration: 700 } },
  ],
  act: endless(async (hand) => {
    for (const rank of [1, 2, 0]) {
      await hand.press(["[role=radio]", rank]);
      await hand.wait(1300);
    }
  }),
  render: () => <Ranking />,
  vars: (v) => ({ "--reorder-flip-duration": `${v.duration}ms` }),
});
