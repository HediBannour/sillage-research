import { useState } from "react";
import { AreaChart } from "@/components/sillage/charts/area-chart";
import { BarChart } from "@/components/sillage/charts/bar-chart";
import { FunnelChart } from "@/components/sillage/charts/funnel-chart";
import { StatStrip } from "@/components/sillage/charts/stat-strip";
import { MEASURE_IDS, MEASURES, type MeasureId, type Metrics } from "./source";

/** Les mesures en une bande. Celle que l'on choisit s'ouvre en grand juste dessous. */
export function Overview({ data }: { data: Metrics }) {
  const [open, setOpen] = useState<MeasureId>("revenue");
  const { label, format, measure } = MEASURES[open];
  const top = data.byChannel.reduce((best, c) => (c.value > best.value ? c : best), { label: "", value: -1 });
  return (
    <div className="grid gap-14">
      <div className="grid gap-8">
        <StatStrip
          period={data.covers}
          value={open}
          onChange={(id) => setOpen(id as MeasureId)}
          data={MEASURE_IDS.map((id) => ({
            id,
            label: MEASURES[id].label,
            value: data.now[id],
            previous: data.before[id],
            betterWhen: MEASURES[id].betterWhen,
            format: MEASURES[id].format,
            trend: data.points.map((p) => p.values[id]),
          }))}
        />
        <AreaChart key={`${open}-${data.points.length}`} title={label} data={data.points.map((p) => ({ label: p.label, value: p.values[open] }))} format={format} measure={measure} height={260} note="Tirez sur la courbe pour ne garder qu’une partie de la période." />
      </div>
      <div className="grid gap-x-12 gap-y-14 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <FunnelChart title="De la visite à l’abonnement" data={data.funnel} />
        <BarChart title="Nouveaux abonnés par origine" data={data.byChannel} highlight={top.label} format={MEASURES.paid.format} height={300} />
      </div>
    </div>
  );
}
