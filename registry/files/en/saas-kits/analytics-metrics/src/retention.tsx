import { ActivityHeatmap } from "@/components/sillage/charts/activity-heatmap";
import { CohortRetentionChart } from "@/components/sillage/charts/cohort-retention-chart";
import type { Metrics } from "./source";

/** Who stays, and when the others leave. */
export function Retention({ data }: { data: Metrics }) {
  return (
    <div className="grid gap-16">
      <CohortRetentionChart title="Subscribers still here, by month of arrival (in %)" data={data.cohorts} />
      <ActivityHeatmap title="First runs recorded" data={data.runs} unit={["run", "runs"]} note="A first run during the trial week predicts a subscription more surely than a visit to the pricing page." />
    </div>
  );
}
