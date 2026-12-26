/** Ce que le Worker dit au navigateur. Le navigateur, lui, ne dit rien d'autre que « ping ». */

export interface PulsePlace {
  country: string;
  city: string;
  /** Arrondies au degré, soit une centaine de kilomètres. */
  lat: number;
  lon: number;
  visitors: number;
}

export interface PulseCounts {
  /** Onglets ouverts et visibles en ce moment. */
  online: number;
  /** Navigateurs différents depuis le début du mois. */
  month: number;
  /** Somme des mois depuis le lancement. */
  total: number;
}

export interface PulseTotals extends PulseCounts {
  /** Premier mois compté, « 2026-12 ». Null tant que personne n'est venu. */
  since: string | null;
  places: PulsePlace[];
}

export interface PulseHit {
  id: string;
  lat: number;
  lon: number;
}

export type PulseMessage = ({ type: "totals" } & PulseTotals) | ({ type: "beat"; hit?: PulseHit } & PulseCounts);
