import type { ApiKey } from "./keys";

/** Un appel reçu par votre API. */
export interface Call {
  id: string;
  /** Instant de réception, en millisecondes. */
  at: number;
  method: string;
  path: string;
  status: number;
  ms: number;
  /** Ce qui l'a fait échouer, en quelques mots. */
  reason?: string;
  /** Le point d'accès, tel que `ENDPOINTS` le nomme dans `billing.ts` : c'est ce qui le fait compter dans l'usage. */
  endpoint: string;
}

/** La porte vers votre serveur. Une promesse rejetée s'affiche avec son message, et rien ne change à l'écran. */
export interface Platform {
  /** Tire la clé côté serveur et n'en garde que l'empreinte. `secret` ne voyage qu'une fois, ici. */
  createKey: (name: string, scope: ApiKey["scope"]) => Promise<{ key: ApiKey; secret: string }>;
  /** Coupe la clé tout de suite. */
  revokeKey: (id: string) => Promise<void>;
  choosePlan: (plan: string) => Promise<void>;
  /** Donne chaque appel reçu (SSE, WebSocket). Rend la fonction qui arrête d'écouter. */
  follow: (tell: (call: Call) => void) => () => void;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "Le serveur n’a pas répondu. Rien n’a changé, réessayez.");
