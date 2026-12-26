import { ActivityHeatmap } from "@/charts/activity-heatmap";
import { AreaChart } from "@/charts/area-chart";
import { BarChart } from "@/charts/bar-chart";
import { BulletChart } from "@/charts/bullet-chart";
import { CohortRetentionChart } from "@/charts/cohort-retention-chart";
import { DataGrid } from "@/charts/data-grid";
import { DeltaBarChart } from "@/charts/delta-bar-chart";
import { ForecastChart } from "@/charts/forecast-chart";
import { FunnelChart } from "@/charts/funnel-chart";
import { LineChart, type LineDatum } from "@/charts/line-chart";
import { RadarChart } from "@/charts/radar-chart";
import { SparklineMetric } from "@/charts/sparkline-metric";
import { StackedBarChart } from "@/charts/stacked-bar-chart";
import { StatStrip } from "@/charts/stat-strip";
import type { Scenes } from "./kit";

/** Des valeurs sous des repères S1, S2… */
const plain = (...values: number[]) => values.map((value, i) => ({ label: `S${i + 1}`, value }));
const line = (...values: (number | null)[]): LineDatum[] => values.map((value, i) => ({ label: `S${i + 1}`, values: [value] }));
const CITIES = [
  { id: "a", city: "Lyon", orders: 12 as number | null },
  { id: "b", city: "Nantes", orders: null },
  { id: "c", city: "Lille", orders: 40 },
];

export const charts: Scenes = {
  // Un stock qui baisse vers son plancher : le seuil se franchit en descendant.
  "forecast-falling": () => (
    <ForecastChart
      title="Stock"
      target={{ value: 30, label: "Stock minimum" }}
      data={[
        { label: "déc.", value: 120 },
        { label: "janv.", value: 80, low: 60, high: 100 },
        { label: "févr.", value: 55, low: 35, high: 75 },
        { label: "mars", value: 30, low: 15, high: 50 },
        { label: "avr.", value: 10, low: 0, high: 25 },
      ]}
    />
  ),
  "line-close": () => <LineChart title="Commandes" series={["Lyon"]} data={line(1050, 1400, 1600, 1900)} />,
  "line-flat": () => <LineChart title="Commandes" series={["Lyon"]} data={line(12_000, 12_030, 12_050, 12_080)} />,
  "line-holes": () => <LineChart title="Commandes" series={["Lyon"]} data={line(10, null, 14, null, 12)} />,
  "line-many": () => <LineChart title="Commandes" series={["Lyon", "Nantes", "Lille", "Brest"]} data={[0, 1, 2].map((i) => ({ label: `S${i + 1}`, values: [i, i + 1, i + 2, i + 3] }))} />,
  "bar-small": () => <BarChart title="Taux" data={plain(0.2, 0.5, 1)} />,
  "area-negative": () => <AreaChart title="Trésorerie" data={plain(100, 40, -80, 20)} />,
  "delta-zero": () => (
    <DeltaBarChart
      title="Canaux"
      mode="percent"
      betterWhen="higher"
      data={[
        { label: "Nouveau canal", before: 0, after: 500 },
        { label: "Autre", before: 100, after: 130 },
      ]}
    />
  ),
  "cohort-empty": () => (
    <CohortRetentionChart
      title="Rétention"
      lastIsPartial={false}
      data={[
        { label: "janv.", size: 100, active: [100, 60, 50] },
        { label: "févr.", size: 0, active: [0, 0, 0] },
        { label: "mars", size: 80, active: [80, 40, 30] },
      ]}
    />
  ),
  funnel: () => <FunnelChart title="Parcours" defaultBase="start" data={[{ label: "Visites", value: 10_000 }, { label: "Inscrits", value: 4_000 }, { label: "Payants", value: 1_000 }]} />,
  bullet: () => <BulletChart title="Objectifs" data={[{ label: "Ventes", value: 100, target: 150, zones: [40, 70], max: 100 }]} />,
  "spark-flat": () => <SparklineMetric title="Clients" data={plain(500, 500, 500)} previous={[500, 500, 500]} />,
  "stack-many": () => <StackedBarChart title="Origines" series={["Recherche", "Bouche-à-oreille", "Publicité", "Partenaires", "Salons", "Presse"]} data={[{ label: "S1", values: [10, 8, 6, 4, 2, 1] }, { label: "S2", values: [12, 8, 5, 5, 3, 2] }]} />,
  grid: () => (
    <DataGrid
      label="Villes"
      rows={CITIES}
      defaultSort={{ column: "orders", down: true }}
      columns={[
        { id: "city", label: "Ville", value: (row) => row.city },
        { id: "orders", label: "Commandes", value: (row) => row.orders, bar: true },
      ]}
    />
  ),
  "charts-empty": () => (
    <div className="grid gap-6">
      <LineChart title="Ligne" series={[]} data={[]} />
      <BarChart title="Barres" data={[]} />
      <AreaChart title="Aire" data={[]} />
      <ForecastChart title="Prévision" data={[]} />
      <FunnelChart title="Entonnoir" data={[]} />
      <BulletChart title="Objectifs" data={[]} />
      <DeltaBarChart title="Écarts" betterWhen="higher" data={[]} />
      <CohortRetentionChart title="Cohortes" data={[]} />
      <RadarChart title="Radar" series={[]} data={[]} />
      <SparklineMetric title="Mesure" data={[]} />
      <StackedBarChart title="Piles" series={[]} data={[]} />
      <ActivityHeatmap title="Activité" unit={["envoi", "envois"]} data={[]} />
      <StatStrip period="Ce mois-ci" data={[]} />
      <DataGrid label="Table" rows={CITIES.slice(0, 0)} columns={[{ id: "city", label: "Ville", value: (row) => row.city }]} />
    </div>
  ),
};
