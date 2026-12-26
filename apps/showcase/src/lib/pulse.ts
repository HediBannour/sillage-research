import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { GlobePlace, GlobePulse } from "@/charts/live-globe";
import { bare } from "~/lib/lang";
import { connectPulse, type PulseState } from "@sillage/telemetry/client";

const address = (import.meta.env.VITE_TELEMETRY_URL ?? "").trim();

/** Vrai tant qu'aucun Worker n'est branché : tout ce qui s'affiche est alors un exemple, et le dit. */
export const demoMode = address === "";

let state: PulseState = { status: "waiting", totals: null, hit: null };
const listeners = new Set<() => void>();

/** Une seule connexion pour tout le site, ouverte une fois la page au repos. Les aperçus isolés n'en ouvrent pas. */
export function startPulse(): void {
  if (demoMode || bare(location.pathname).startsWith("/preview")) return;
  const begin = () =>
    connectPulse(address, (next) => {
      state = next;
      listeners.forEach((tell) => tell());
    });
  if ("requestIdleCallback" in window) requestIdleCallback(begin, { timeout: 2500 });
  else setTimeout(begin, 1500);
}
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

const SAMPLES: GlobePlace[] = [
  { id: "a", label: "Lyon", lat: 46, lon: 5, value: 31 },
  { id: "b", label: "Dakar", lat: 15, lon: -17, value: 12 },
  { id: "c", label: "Montréal", lat: 46, lon: -74, value: 19 },
  { id: "d", label: "Tunis", lat: 37, lon: 10, value: 14 },
  { id: "e", label: "Berlin", lat: 53, lon: 13, value: 22 },
  { id: "f", label: "São Paulo", lat: -24, lon: -47, value: 9 },
  { id: "g", label: "Osaka", lat: 35, lon: 136, value: 11 },
  { id: "h", label: "Nairobi", lat: -1, lon: 37, value: 8 },
];
const SAMPLE_COUNTS = { online: SAMPLES.length, month: SAMPLES.reduce((sum, p) => sum + p.value, 0), total: 412 };

export interface Pulse {
  status: PulseState["status"] | "demo";
  counts: { online: number; month: number; total: number } | null;
  since: string | null;
  places: GlobePlace[];
  hit: GlobePulse | null;
}

/** Le compteur du site. Sans Worker, des exemples ; `seen` évite de les faire battre hors de l'écran. */
export function usePulse(seen: boolean): Pulse {
  const { status, totals, hit } = useSyncExternalStore(subscribe, () => state, () => state);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!demoMode || !seen) return;
    const timer = setInterval(() => setBeat((n) => n + 1), 2600);
    return () => clearInterval(timer);
  }, [seen]);
  const places = useMemo(
    () => totals?.places.map((p) => ({ id: `${p.country}-${p.city}`, label: p.city || p.country, lat: p.lat, lon: p.lon, value: p.visitors })) ?? [],
    [totals?.places],
  );
  if (!demoMode) return { status, counts: totals, since: totals?.since ?? null, places, hit };
  const at = SAMPLES[(beat * 3) % SAMPLES.length];
  return { status: "demo", counts: SAMPLE_COUNTS, since: null, places: SAMPLES, hit: at && beat > 0 ? { id: String(beat), lat: at.lat, lon: at.lon } : null };
}
