import { useEffect, useState } from "react";
import { LiveGlobe, type GlobePlace, type GlobePulse } from "@/charts/live-globe";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
const CITIES: GlobePlace[] = [
  { id: "paris", label: "Paris", lat: 48.9, lon: 2.4, value: 42 },
  { id: "dakar", label: "Dakar", lat: 14.7, lon: -17.4, value: 18 },
  { id: "montreal", label: "Montréal", lat: 45.5, lon: -73.6, value: 23 },
  { id: "tunis", label: "Tunis", lat: 36.8, lon: 10.2, value: 15 },
  { id: "saopaulo", label: "São Paulo", lat: -23.5, lon: -46.6, value: 12 },
  { id: "tokyo", label: "Tokyo", lat: 35.7, lon: 139.7, value: 20 },
  { id: "mumbai", label: "Mumbai", lat: 19.1, lon: 72.9, value: 27 },
  { id: "sydney", label: "Sydney", lat: -33.9, lon: 151.2, value: 9 },
];
// #endregion

function Orders({ spin, hour, rate }: { spin: number; hour: number; rate: number }) {
  const [last, setLast] = useState<GlobePulse | null>(null);
  useEffect(() => {
    if (rate === 0) return;
    let count = 0;
    const timer = setInterval(() => {
      const city = CITIES[(count * 5) % CITIES.length];
      count += 1;
      if (city) setLast({ id: String(count), lat: city.lat, lon: city.lon });
    }, 60_000 / rate);
    return () => clearInterval(timer);
  }, [rate]);
  const [now] = useState(() => new Date());
  const at = hour < 0 ? now : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour));
  return <LiveGlobe label="Commandes en cours, données d’exemple" data={CITIES} pulse={last} unit={["commande", "commandes"]} spin={spin} at={at} className="size-full min-h-80" />;
}

export default defineDemo({
  fill: true,
  controls: {
    spin: { kind: "range", label: "Rotation", min: 0, max: 20, step: 1, value: 3, unit: "°/s" },
    rate: { kind: "range", label: "Évènements", min: 0, max: 120, step: 10, value: 40, unit: "/min" },
    hour: { kind: "range", label: "Heure UTC (-1\u00a0: maintenant)", min: -1, max: 23, step: 1, value: -1, unit: "h" },
  },
  presets: [
    { label: "Maintenant", set: { hour: -1 } },
    { label: "Midi à Greenwich", set: { hour: 12 } },
    { label: "Minuit à Greenwich", set: { hour: 0 } },
  ],
  render: ({ spin, hour, rate }, mini, _, seen) => <Orders spin={spin} hour={hour} rate={mini && !seen ? 0 : rate} />,
  usage: ({ spin, hour }) => ({
    hooks: "const [last, setLast] = useState<GlobePulse | null>(null);",
    jsx: `<div className="w-full">\n  ${tag("LiveGlobe", ['label="Commandes en cours"', "data={CITIES}", "pulse={last}", 'unit={["commande", "commandes"]}', prop("spin", spin, 3), hour < 0 ? "" : `at={new Date(Date.UTC(2026, 11, 21, ${hour}))}`, 'className="h-96 w-full"']).replace(/\n/g, "\n  ")}\n  <button type="button" onClick={() => setLast({ id: crypto.randomUUID(), lat: 45.8, lon: 4.8 })} className="mx-auto mt-4 block min-h-10 rounded-(--sr-radius-control) border border-(--sr-edge) px-4 text-sm font-medium">\n    Une commande arrive de Lyon\n  </button>\n</div>`,
  }),
});
