import type { Usage } from "./billing";
import { makeKey, partsOf, type ApiKey } from "./keys";
import type { Call, Platform } from "./platform";

// The fictional shipping API “Relais”. Delete it once your keys, your usage and your server are connected.
export type Scene = "live" | "empty" | "incident";

export const KEYS: ApiKey[] = [
  { id: "k1", name: "Shop", scope: "live", start: "relais_live_", end: "7fQz", created: "on March 12", lastUsed: "just now", usedBy: "boutique-api, Paris" },
  { id: "k2", name: "Warehouse", scope: "live", start: "relais_live_", end: "Kw3d", created: "on June 2", lastUsed: "4 min ago", usedBy: "scanner-quai, Lille" },
  { id: "k3", name: "Tom’s tests", scope: "test", start: "relais_test_", end: "m9Ra", created: "on September 18", lastUsed: "41 days ago", usedBy: "local machine" },
];

/** From December 1 to 21, then today, at 2 p.m. */
export const USAGE: Usage = {
  from: "2026-12-01",
  days: [
    [5210, 3120, 1480], [5480, 3260, 1390], [5390, 3410, 1520], [5720, 3380, 1610], [5910, 3520, 1580], [2240, 2980, 640], [1180, 2710, 520],
    [6020, 3640, 1720], [6230, 3710, 1690], [6410, 3890, 1830], [6390, 3950, 1760], [6880, 4120, 1910], [2610, 3420, 760], [1390, 3150, 610],
    [7120, 4480, 2040], [7390, 4610, 1980], [7650, 4890, 2110], [7480, 5020, 2060], [7910, 5340, 2230], [3020, 4710, 880], [1560, 4230, 690],
    [4870, 3190, 1340],
  ],
};
/** The same month, before the first call. */
export const NO_USAGE: Usage = { from: "2026-12-01", days: [] };

export const INCIDENT = { title: "Label creation fails one time out of two.", detail: "A carrier has not responded since 2:05 p.m. Your refused calls are not billed, next update at 2:45 p.m." };

const CALLS: Pick<Call, "method" | "path" | "status" | "ms" | "endpoint">[] = [
  { method: "POST", path: "/v1/labels", status: 201, ms: 148, endpoint: "Tags" },
  { method: "GET", path: "/v1/tracking/RL48210377", status: 200, ms: 22, endpoint: "Tracking" },
  { method: "GET", path: "/v1/tracking/RL48210377", status: 200, ms: 19, endpoint: "Tracking" },
  { method: "GET", path: "/v1/rates?from=44000&to=59000&weight=2.4", status: 200, ms: 61, endpoint: "Pricing" },
  { method: "POST", path: "/v1/labels", status: 201, ms: 162, endpoint: "Tags" },
  { method: "POST", path: "/v1/labels", status: 422, ms: 12, endpoint: "Tags" },
  { method: "GET", path: "/v1/tracking/RL48209914", status: 200, ms: 24, endpoint: "Tracking" },
  { method: "GET", path: "/v1/tracking/RL00000000", status: 404, ms: 9, endpoint: "Tracking" },
  { method: "POST", path: "/v1/labels", status: 201, ms: 139, endpoint: "Tags" },
  { method: "GET", path: "/v1/rates?from=44000&to=13002&weight=11", status: 200, ms: 58, endpoint: "Pricing" },
];
const REASON: Record<number, string> = { 422: "missing weight", 404: "unknown number", 503: "carrier unreachable" };
/** A written time, not the clock's: the server and the browser then show the same log. */
const STARTED_AT = new Date(2026, 11, 22, 14, 3, 20).getTime();
const EVERY = 900;
/** Calls already received when the page opens. */
const BEFORE = 24;

/** A sample call. During the incident, label creation fails one time out of two. */
function callAt(i: number, scene: Scene): Call {
  const call = CALLS[i % CALLS.length] as Call;
  const down = scene === "incident" && call.method === "POST" && i % 2 === 0;
  const status = down ? 503 : call.status;
  return { ...call, id: String(i), at: STARTED_AT + (i - BEFORE) * EVERY, status, ms: down ? 5_004 : call.ms + ((i * 7) % 18), reason: REASON[status] };
}
export const callsOf = (scene: Scene) => (scene === "empty" ? [] : Array.from({ length: BEFORE }, (_, i) => callAt(i, scene)));

/** A sample server: it creates keys, cuts them, and receives a call every 900 ms. */
export function samplePlatform(scene: Scene): Platform {
  const answer = () => new Promise<void>((done) => setTimeout(done, 350));
  let next = BEFORE;
  return {
    async createKey(name, scope) {
      await answer();
      const secret = makeKey(scope);
      return { secret, key: { id: crypto.randomUUID(), name, scope, ...partsOf(secret), created: "today", lastUsed: null } };
    },
    revokeKey: answer,
    choosePlan: answer,
    follow(tell) {
      if (scene === "empty") return () => undefined;
      const timer = setInterval(() => document.hidden || tell(callAt(next++, scene)), EVERY);
      return () => clearInterval(timer);
    },
  };
}
