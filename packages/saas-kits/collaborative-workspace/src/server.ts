import type { Change } from "./pages";

/** Un changement fait par quelqu'un d'autre. */
export interface News {
  change: Change;
  /** Une phrase à montrer : « Inès a terminé une tâche ». Sans elle, la page change en silence. */
  title?: string;
  detail?: string;
  /** Ce qui l'annule d'ici, si c'est possible. */
  undo?: { label: string; change: Change };
}

/** La porte vers votre serveur. Les changements ont la même forme dans les deux sens : voir `Change`, dans `pages.ts`. */
export interface Server {
  /**
   * Reçoit ce que la personne vient de changer, dans l'ordre, un envoi à la fois.
   * Une promesse rejetée garde les changements : ils repartiront avec les suivants.
   */
  send: (changes: readonly Change[]) => Promise<void>;
  /** Donne les changements des autres (SSE, WebSocket), jamais ceux que l'on vient d'envoyer. Rend la fonction qui arrête d'écouter. */
  listen: (tell: (news: News) => void) => () => void;
}
