"use client";

import { useState } from "react";
import { FilterChips } from "@/components/sillage/interactions/filter-chips";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { Clubs } from "./clubs";
import { download, toCsv } from "./csv";
import { Overview } from "./overview";
import { Retention } from "./retention";
import { sampleLoad, type Scene } from "./sample";
import { CHANNELS, MEASURE_IDS, MEASURES, PLANS, type Channel, type Filters, type Load, type Metrics, type Period, type Plan } from "./source";
import { useMetrics } from "./use-metrics";

const PAGES = { overview: "Vue d’ensemble", retention: "Rétention", clubs: "Clubs" };
type Page = keyof typeof PAGES;
const options = <T extends string>(names: Record<T, string>) => Object.entries<string>(names).map(([id, label]) => ({ id, label }));
const LINE = "min-h-10 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-4 text-(length:--sr-text-sm)/[1.45] font-medium transition-colors duration-(--sr-dur-quick) hover:border-(--sr-edge) hover:bg-(--sr-lift)";

/** Une ligne par point de la courbe, une colonne par indicateur. */
const exportOf = ({ points }: Metrics) => toCsv([["À partir du", ...MEASURE_IDS.map((id) => MEASURES[id].label)], ...points.map((p) => [p.label, ...MEASURE_IDS.map((id) => p.values[id])])]);

export interface AppProps {
  /** Votre source. Sans elle, des données d'exemple. L'écran garde la première reçue. */
  load?: Load;
  /** La situation montrée avec les données d'exemple. */
  state?: Scene;
}

/** Tableau de bord d'abonnements. Un seul jeu de filtres pour toutes les pages. */
export function App({ load: given, state = "live" }: AppProps) {
  const [load] = useState(() => given ?? sampleLoad(state));
  const [page, setPage] = useState<Page>("overview");
  const [filters, setFilters] = useState<Filters>({ period: 90, channels: [], plans: [] });
  const { data, error, loading, again } = useMetrics(filters, load);
  const blank = data !== undefined && data.points.length === 0;
  return (
    <div className="grid min-h-dvh bg-(--sr-paper) text-(length:--sr-text-base)/[1.55] text-(--sr-ink) lg:h-dvh lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Pages" className="border-(--sr-rule) bg-(--sr-side) p-3 max-lg:border-b lg:border-e">
        <p className="px-3 pt-2 pb-4 font-medium tracking-tight max-lg:sr-only">Cadence</p>
        <ul className="flex gap-1 lg:grid">
          {(Object.keys(PAGES) as Page[]).map((id) => (
            <li key={id}>
              <button type="button" aria-current={page === id ? "page" : undefined} onClick={() => setPage(id)} className="min-h-10 w-full rounded-(--sr-radius-control) px-3 text-start text-(length:--sr-text-sm)/[1.45] whitespace-nowrap text-(--sr-ink-2) transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) aria-[current=page]:bg-(--sr-lift) aria-[current=page]:text-(--sr-ink)">
                {PAGES[id]}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main className="min-w-0 lg:overflow-y-auto">
        <div className="mx-auto max-w-[80rem] p-5 pb-20 sm:p-8 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-(length:--sr-text-2xl)/[1.08] font-medium tracking-tight">{PAGES[page]}</h1>
            {page === "overview" && data && !blank && <button type="button" onClick={() => download("mesures.csv", exportOf(data))} className={LINE}>Exporter la période</button>}
          </div>
          {page !== "clubs" && (
            <div className="mt-6 mb-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              {page === "overview" && (
                <FluidSegmentedControl
                  label="Période"
                  value={String(filters.period)}
                  onChange={(period) => setFilters({ ...filters, period: Number(period) as Period })}
                  options={[
                    { value: "30", label: "30 jours" },
                    { value: "90", label: "90 jours" },
                    { value: "365", label: "Un an" },
                  ]}
                />
              )}
              <FilterChips label="Formule" options={options(PLANS)} value={filters.plans} onChange={(plans) => setFilters({ ...filters, plans: plans as Plan[] })} />
              <FilterChips label="Origine" options={options(CHANNELS)} value={filters.channels} onChange={(channels) => setFilters({ ...filters, channels: channels as Channel[] })} />
            </div>
          )}
          {page === "clubs" && <p className="mt-2 mb-10 max-w-prose text-(--sr-ink-2)">Dix abonnements collectifs, qui pèsent plus que mille abonnés seuls. Commencez par ceux qui ne courent plus.</p>}
          {error ? (
            <div role="alert" className="rounded-(--sr-radius-panel) bg-(--sr-bad-wash) p-6">
              <p className="font-medium text-(--sr-bad)">{error}</p>
              <p className="mt-1.5 max-w-prose text-(length:--sr-text-sm)/[1.45]">Vos données ne sont pas en cause. {data ? "Les chiffres affichés datent du dernier chargement." : "Réessayez dans une minute, ou consultez l’état du service."}</p>
              <button type="button" onClick={again} className={`${LINE} mt-4`}>Réessayer</button>
            </div>
          ) : blank ? (
            <div className="rounded-(--sr-radius-panel) border border-(--sr-rule) p-8 sm:p-12">
              <h2 className="text-(length:--sr-text-xl)/[1.2] font-medium">Aucune mesure pour l’instant</h2>
              <p className="mt-3 max-w-prose text-(--sr-ink-2)">Les premiers chiffres arrivent dans l’heure qui suit la première visite. Ajoutez cette ligne à votre site, puis ouvrez-le une fois pour vérifier.</p>
              <pre className="mt-6 overflow-x-auto rounded-(--sr-radius-control) border border-(--sr-rule) bg-(--sr-card) p-4 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4]">{'<script async src="https://mesure.example/cadence.js"></script>'}</pre>
            </div>
          ) : !data ? (
            <Waiting />
          ) : null}
          {data && !blank && !(error && !data) && (
            <div aria-busy={loading} className={`transition-opacity duration-(--sr-dur-base) ${loading ? "opacity-50" : ""} ${error ? "mt-10" : ""}`}>
              {page === "overview" ? <Overview data={data} /> : page === "retention" ? <Retention data={data} /> : <Clubs data={data} />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/** La place exacte de ce qui va venir : rien ne saute à l'arrivée des chiffres. */
function Waiting() {
  return (
    <div role="status" className="grid gap-8">
      <span className="sr-only">Chargement des mesures</span>
      <div className="grid gap-px sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-(--sr-radius-control) bg-(--sr-card)" />)}
      </div>
      <div className="h-72 rounded-(--sr-radius-control) bg-(--sr-card)" />
      <div className="grid gap-12 xl:grid-cols-2">
        <div className="h-80 rounded-(--sr-radius-control) bg-(--sr-card)" />
        <div className="h-80 rounded-(--sr-radius-control) bg-(--sr-card)" />
      </div>
    </div>
  );
}

export default App;
