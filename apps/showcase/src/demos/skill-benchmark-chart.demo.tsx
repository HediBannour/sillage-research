import { useState } from "react";
import { SkillBenchmarkChart, type BenchmarkRow, type BenchmarkView } from "@/charts/skill-benchmark-chart";
import { benchRows, benchSource } from "~/lib/bench";
import { defineDemo, tag } from "~/lib/demo";

/** Recopie des essais mesurés dans bench/results : le code copié montre les mêmes chiffres que la page. */
const rows = (list: readonly BenchmarkRow[]) =>
  `const RESULTS: BenchmarkRow[] = [\n${list.map((r) => `  { id: "${r.id}", label: ${JSON.stringify(r.label)}, without: { passed: ${r.without.passed}, total: ${r.without.total} }, with: { passed: ${r.with.passed}, total: ${r.with.total} } },`).join("\n")}\n];`;

function Benchmark({ start }: { start: BenchmarkView }) {
  const [view, setView] = useState<BenchmarkView>(start);
  return (
    <SkillBenchmarkChart className="w-full max-w-3xl" title="Critères satisfaits, par skill" data={benchRows} view={view} onViewChange={setView} note={benchSource} />
  );
}

export default defineDemo({
  controls: { view: { kind: "select", label: "Départ", options: ["without", "with"], value: "without" } },
  presets: [
    { label: "Sans skill", set: { view: "without" } },
    { label: "Avec skill", set: { view: "with" } },
  ],
  render: ({ view }) => <Benchmark key={view} start={view} />,
  usage: ({ view }) => ({
    hooks: `${rows(benchRows)}\nconst [view, setView] = useState<BenchmarkView>("${view}");`,
    jsx: tag("SkillBenchmarkChart", ['title="Critères satisfaits, par skill"', "data={RESULTS}", "view={view}", "onViewChange={setView}", `note=${JSON.stringify(benchSource)}`, 'className="w-full max-w-3xl"']),
  }),
});
