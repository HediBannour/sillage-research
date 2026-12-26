import type { ApiKey } from "./keys";

/** A call received by your API. */
export interface Call {
  id: string;
  /** Moment of reception, in milliseconds. */
  at: number;
  method: string;
  path: string;
  status: number;
  ms: number;
  /** What made it fail, in a few words. */
  reason?: string;
  /** The endpoint, as `ENDPOINTS` names it in `billing.ts`: that is what makes it count in the usage. */
  endpoint: string;
}

/** The door to your server. A rejected promise shows with its message, and nothing changes on screen. */
export interface Platform {
  /** Generates the key on the server and keeps only its hash. `secret` travels only once, here. */
  createKey: (name: string, scope: ApiKey["scope"]) => Promise<{ key: ApiKey; secret: string }>;
  /** Cuts the key right away. */
  revokeKey: (id: string) => Promise<void>;
  choosePlan: (plan: string) => Promise<void>;
  /** Gives every call received (SSE, WebSocket). Returns the function that stops listening. */
  follow: (tell: (call: Call) => void) => () => void;
}

export const said = (error: unknown) => (error instanceof Error ? error.message : "The server did not answer. Nothing has changed, try again.");
