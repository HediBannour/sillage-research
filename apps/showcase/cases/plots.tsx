import { useState } from "react";
import { SankeyChart, type SankeyLink } from "@/charts/sankey-chart";
import { UptimeStrip, type UptimeDay } from "@/charts/uptime-strip";
import { GaugeMeter } from "@/charts/gauge-meter";
import { ScatterChart } from "@/charts/scatter-chart";
import { ShareBar } from "@/charts/share-bar";
import { SpreadChart } from "@/charts/spread-chart";
import { tell, Value, type Scenes } from "./kit";

function Load({ values }: { values: readonly number[] }) {
  const [step, setStep] = useState(0);
  return (
    <>
      <button id="next" type="button" onClick={() => setStep((n) => n + 1)}>
        Mesurer
      </button>
      <GaugeMeter label="Charge" value={values[step % values.length] ?? 0} warn={70} bad={90} />
    </>
  );
}
function Limited({ data, start }: { data: readonly number[]; start: number }) {
  const [limit, setLimit] = useState(start);
  return (
    <>
      <SpreadChart title="Durées" data={data} noun="appels" limit={limit} onLimitChange={setLimit} />
      <Value>{limit}</Value>
    </>
  );
}
const ONE_TO_THOUSAND = Array.from({ length: 1000 }, (_, i) => i + 1);
const SPOTS = [
  { label: "Bas prix", x: 10, y: 10 },
  { label: "Battu", x: 60, y: 20 },
  { label: "Milieu", x: 50, y: 50 },
  { label: "Cher", x: 100, y: 90 },
  { label: "Trop cher", x: 100, y: 40 },
];

const DAYS: UptimeDay[] = Array.from({ length: 10 }, (_, i) => ({ date: `2026-03-${String(i + 1).padStart(2, "0")}`, ...({ 0: { unknown: true }, 4: { down: 90, note: "La banque ne répondait plus." }, 6: { slow: 20 } } as Record<number, Partial<UptimeDay>>)[i] }));
const FLOWS: SankeyLink[] = [
  { from: "Recherche", to: "Site", value: 600 },
  { from: "Lettre", to: "Site", value: 200 },
  { from: "Lettre", to: "Téléphone", value: 50 },
  { from: "Site", to: "Payées", value: 500 },
  { from: "Téléphone", to: "Payées", value: 40 },
  // Un retour en arrière : il est laissé de côté, le dessin tient quand même.
  { from: "Payées", to: "Site", value: 10 },
];

export const plots: Scenes = {
  share: () => (
    <ShareBar
      title="Temps"
      data={[
        { label: "Marche", value: 1000 },
        { label: "Train", value: 1000 },
        { label: "Vélo", value: 1000 },
        { label: "Bus", value: 2 },
      ]}
    />
  ),
  "share-many": () => <ShareBar title="Postes" room={4} data={["un", "deux", "trois", "quatre", "cinq", "six"].map((label, i) => ({ label, value: 60 - i * 9 }))} />,
  gauge: () => <Load values={[40, 80, 50, 95]} />,
  "gauge-reserve": () => <GaugeMeter label="Batterie" value={12} warn={30} bad={15} betterWhen="higher" seen={{ low: 8, high: 100 }} />,
  spread: () => <Limited data={ONE_TO_THOUSAND} start={900} />,
  "spread-giant": () => <SpreadChart title="Durées" data={[...ONE_TO_THOUSAND.slice(0, 990).map((v) => v / 10), ...Array.from({ length: 10 }, () => 50_000)]} noun="appels" />,
  scatter: () => (
    <>
      <ScatterChart title="Casques" data={SPOTS} x={{ label: "Prix", betterWhen: "lower" }} y={{ label: "Note", betterWhen: "higher" }} defaultFrontier onChange={tell} className="w-[600px]" />
    </>
  ),
  "plots-empty": () => (
    <div className="grid gap-6">
      <ShareBar title="Parts" data={[{ label: "Rien", value: 0 }]} />
      <SpreadChart title="Durées" data={[Number.NaN]} />
      <ScatterChart title="Points" data={[]} x={{ label: "x" }} y={{ label: "y" }} />
      <SankeyChart title="Trajets" data={[{ from: "a", to: "b", value: 0 }]} />
      <UptimeStrip label="Service" days={[{ date: "2026-03-01", unknown: true }]} />
    </div>
  ),
  uptime: () => <UptimeStrip label="Paiements" state="slow" days={DAYS} target={0.99} className="w-[600px]" />,
  "uptime-broken": () => <UptimeStrip label="Paiements" days={DAYS} target={0.9999} className="w-[600px]" />,
  flows: () => <SankeyChart title="Commandes" data={FLOWS} />,
  "flows-narrow": () => <div className="w-72"><SankeyChart title="Commandes" data={FLOWS} /></div>,
};
