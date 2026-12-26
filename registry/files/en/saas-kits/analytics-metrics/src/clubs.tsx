import { useState } from "react";
import { DataGrid, type GridColumn } from "@/components/sillage/charts/data-grid";
import { FilterChips } from "@/components/sillage/interactions/filter-chips";
import { download, toCsv } from "./csv";
import { money, type Club, type Metrics } from "./source";

const quiet = (club: Club) => club.last > 14;
const TREND = { up: "rising", flat: "stable", down: "falling" } as const;
const COLUMNS: GridColumn<Club>[] = [
  { id: "name", label: "Club", value: (c) => c.name },
  { id: "city", label: "City", value: (c) => c.city },
  { id: "trend", label: "Activity", value: (c) => TREND[c.trend], show: (c) => <span className={c.trend === "down" ? "text-(--sr-bad)" : c.trend === "up" ? "text-(--sr-good)" : "text-(--sr-ink-2)"}>{TREND[c.trend]}</span> },
  { id: "last", label: "Last run", value: (c) => c.last, format: (v) => (v === 1 ? "yesterday" : `${v} d`) },
  { id: "members", label: "Members", value: (c) => c.members, sum: true },
  { id: "revenue", label: "Per month", value: (c) => c.revenue, format: money, bar: true, sum: true },
];

const HEAD = ["Club", "City", "Members", "Euros per month", "Days without a run", "Activity", "Customer since"];

/** The customers that matter, and those drifting away. */
export function Clubs({ data }: { data: Metrics }) {
  const [kinds, setKinds] = useState<string[]>([]);
  const rows = data.clubs.filter((c) => (!kinds.includes("quiet") || quiet(c)) && (!kinds.includes("big") || c.members >= 100));
  const save = () => download("clubs.csv", toCsv([HEAD, ...rows.map((c) => [c.name, c.city, c.members, c.revenue, c.last, TREND[c.trend], c.since])]));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterChips
          label="Only keep"
          value={kinds}
          onChange={setKinds}
          options={[
            { id: "quiet", label: "No run for two weeks", count: data.clubs.filter(quiet).length },
            { id: "big", label: "One hundred members and more", count: data.clubs.filter((c) => c.members >= 100).length },
          ]}
        />
        <button type="button" onClick={save} disabled={rows.length === 0} className="min-h-10 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-4 text-(length:--sr-text-sm)/[1.45] font-medium transition-colors duration-(--sr-dur-quick) hover:border-(--sr-edge) hover:bg-(--sr-lift) disabled:opacity-50">
          Export {rows.length} {rows.length > 1 ? "rows" : "row"}
        </button>
      </div>
      <DataGrid label="Clubs" columns={COLUMNS} rows={rows} defaultSort={{ column: "revenue", down: true }} labels={{ empty: "No club meets both criteria at once." }} />
    </div>
  );
}
