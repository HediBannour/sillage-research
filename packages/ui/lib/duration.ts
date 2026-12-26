/**
 * Une durée lisible : « 340 ms », « 4,2 s », « 2 min 05 s », « 1 h 04 min ».
 * Elle est arrondie avant d'être découpée : 119,7 s donne « 2 min 00 s », jamais « 1 min 60 s ».
 */
export function formatDuration(ms: number, locale: string, digits = 1): string {
  const whole = Math.max(0, ms);
  if (whole > 0 && Math.round(whole) < 1000) return `${Math.round(whole)} ms`;
  const seconds = Number((whole / 1000).toFixed(digits));
  if (seconds < 60) return `${seconds.toLocaleString(locale, { maximumFractionDigits: digits })} s`;
  const two = (n: number) => String(n).padStart(2, "0");
  const all = Math.round(whole / 1000);
  if (all < 3600) return `${Math.floor(all / 60)} min ${two(all % 60)} s`;
  const minutes = Math.round(whole / 60_000);
  return `${Math.floor(minutes / 60)} h ${two(minutes % 60)} min`;
}
