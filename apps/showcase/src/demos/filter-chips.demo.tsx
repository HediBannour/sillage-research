import { useState } from "react";
import { FilterChips, type FilterChip } from "@/interactions/filter-chips";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const PLACES = [
  { name: "La Verrière", has: ["step-free", "morning", "children"] },
  { name: "Atelier du Quai", has: ["evening", "supplies"] },
  { name: "Le Hangar", has: ["step-free", "evening", "supplies", "group"] },
  { name: "Chez Odile", has: ["morning", "children", "supplies"] },
  { name: "La Forge", has: ["evening", "group"] },
  { name: "Le Préau", has: ["step-free", "morning", "group", "children"] },
];
const FILTERS = [["step-free", "Accès de plain-pied"], ["morning", "Le matin"], ["evening", "Le soir"], ["supplies", "Matériel fourni"], ["children", "Avec des enfants"], ["group", "Plus de dix personnes"]] as const;
const found = (filters: readonly string[]) => PLACES.filter((p) => filters.every((f) => p.has.includes(f)));
/** Le chiffre d'une puce dit ce qu'il resterait en l'ajoutant. */
const chips = (filters: readonly string[]): FilterChip[] => FILTERS.map(([id, label]) => ({ id, label, count: found([...new Set([...filters, id])]).length }));
// #endregion

function Search({ pull, gather }: { pull: number; gather: boolean }) {
  const [filters, setFilters] = useState<string[]>(["morning"]);
  const places = found(filters);
  return (
    <div className="grid w-[34rem] max-w-full gap-5">
      <FilterChips label="Filtrer les ateliers" options={chips(filters)} value={filters} onChange={setFilters} pull={pull} gather={gather} />
      <p aria-live="polite" className="min-h-12 text-sm text-ink-2">{places.length === 0 ? "Aucun atelier ne réunit tout cela. Retirez un filtre." : places.map((p) => p.name).join(", ")}</p>
    </div>
  );
}

export default defineDemo({
  controls: {
    pull: { kind: "range", label: "Attraction", min: 0, max: 12, step: 1, value: 4, unit: "px" },
    gather: { kind: "toggle", label: "Rassembler en tête", value: true },
  },
  render: (v) => <Search {...v} />,
  act: async (hand) => {
    await hand.press(["[role=group] button", 4]);
    await hand.wait(700);
    await hand.press(["[role=group] button", 2]);
    await hand.wait(900);
    await hand.press(["[role=group] button", 0]);
    await hand.wait(800);
    await hand.press(["[role=group] button", -1]);
    await hand.wait(700);
  },
  usage: ({ pull, gather }) => ({
    hooks: 'const [filters, setFilters] = useState<string[]>(["morning"]);',
    jsx: `<div className="grid w-[34rem] max-w-full gap-5">\n  ${tag("FilterChips", ['label="Filtrer les ateliers"', "options={chips(filters)}", "value={filters}", "onChange={setFilters}", prop("pull", pull, 4), gather ? "" : "gather={false}"]).replace(/\n/g, "\n  ")}\n  <p aria-live="polite" className="text-sm">{found(filters).map((p) => p.name).join(", ") || "Aucun atelier ne réunit tout cela. Retirez un filtre."}</p>\n</div>`,
  }),
});
