/** Les règles du compteur, sans rien de Cloudflare dedans : elles se testent seules. */

/** Mois en temps universel, « 2026-12 ». */
export const monthOf = (date: Date): string => date.toISOString().slice(0, 7);

/** Le mois qui se trouve `back` mois plus tôt. */
export function monthBefore(month: string, back: number): string {
  const [year = 0, index = 1] = month.split("-").map(Number);
  return monthOf(new Date(Date.UTC(year, index - 1 - back, 1)));
}

/** Vrai si l'origine figure mot pour mot dans la liste. Une page sans origine n'est pas une page. */
export function isAllowed(origin: string | null, list: string): boolean {
  if (!origin) return false;
  return list.split(",").some((one) => one.trim().replace(/\/$/, "") === origin);
}

export interface Place {
  country: string;
  city: string;
  lat: number;
  lon: number;
}

interface Located {
  country?: unknown;
  city?: unknown;
  latitude?: unknown;
  longitude?: unknown;
}

/** Ne garde que le pays, la ville et une position au degré près. Tout le reste de `request.cf` est oublié ici. */
export function placeOf(cf: Located | undefined): Place | null {
  const lat = Number(cf?.latitude ?? Number.NaN);
  const lon = Number(cf?.longitude ?? Number.NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const word = (value: unknown, most: number) => (typeof value === "string" ? value.trim().slice(0, most) : "");
  // « + 0 » : un arrondi donne parfois -0, que JSON et SQLite n'écrivent pas pareil.
  return { country: word(cf?.country, 2), city: word(cf?.city, 60), lat: Math.round(lat) + 0, lon: Math.round(lon) + 0 };
}

/** Attente avant de prévenir tout le monde : plus il y a de monde, plus les annonces se regroupent. */
export const announceAfter = (online: number): number => Math.min(5000, 400 + online * 4);
