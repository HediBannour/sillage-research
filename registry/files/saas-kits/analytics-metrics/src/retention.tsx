import { ActivityHeatmap } from "@/components/sillage/charts/activity-heatmap";
import { CohortRetentionChart } from "@/components/sillage/charts/cohort-retention-chart";
import type { Metrics } from "./source";

/** Qui reste, et à quel moment les autres partent. */
export function Retention({ data }: { data: Metrics }) {
  return (
    <div className="grid gap-16">
      <CohortRetentionChart title="Abonnés encore là, selon leur mois d’arrivée (en %)" data={data.cohorts} />
      <ActivityHeatmap title="Premières sorties enregistrées" data={data.runs} unit={["sortie", "sorties"]} note="Une première sortie dans la semaine de l’essai annonce un abonnement plus sûrement qu’une visite des tarifs." />
    </div>
  );
}
