import { CohortRetentionChart, type Cohort } from "@/charts/cohort-retention-chart";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const COHORTS: Cohort[] = [
  { label: "Mai", size: 214, active: [214, 141, 113, 101, 94, 90, 88, 52] },
  { label: "Juin", size: 268, active: [268, 182, 147, 131, 124, 119, 71] },
  { label: "Juillet", size: 187, active: [187, 116, 91, 80, 75, 41] },
  { label: "Août", size: 142, active: [142, 81, 62, 55, 30] },
  { label: "Septembre", size: 391, active: [391, 285, 243, 139] },
  { label: "Octobre", size: 436, active: [436, 331, 190] },
  { label: "Novembre", size: 402, active: [402, 214] },
];
// #endregion

export default defineDemo({
  controls: { lastIsPartial: { kind: "toggle", label: "Dernier mois inachevé", value: true } },
  presets: [
    { label: "Dernier mois inachevé", set: { lastIsPartial: true } },
    { label: "Tous les mois finis", set: { lastIsPartial: false } },
  ],
  render: ({ lastIsPartial }) => (
    <CohortRetentionChart
      className="w-full max-w-2xl"
      title="Clients encore actifs, selon leur mois d’arrivée (en %)"
      data={COHORTS}
      lastIsPartial={lastIsPartial}
      note="Données d’exemple."
    />
  ),
  usage: ({ lastIsPartial }) => ({
    jsx: tag("CohortRetentionChart", ['title="Clients encore actifs, selon leur mois d’arrivée (en %)"', "data={COHORTS}", prop("lastIsPartial", lastIsPartial, true), 'className="w-full max-w-2xl"']),
  }),
});
