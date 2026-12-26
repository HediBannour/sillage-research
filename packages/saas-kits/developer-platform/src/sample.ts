import type { Usage } from "./billing";
import { makeKey, partsOf, type ApiKey } from "./keys";
import type { Call, Platform } from "./platform";

// L'API d'expédition fictive « Relais ». À supprimer une fois vos clés, votre usage et votre serveur branchés.
export type Scene = "live" | "empty" | "incident";

export const KEYS: ApiKey[] = [
  { id: "k1", name: "Boutique", scope: "live", start: "relais_live_", end: "7fQz", created: "le 12 mars", lastUsed: "à l’instant", usedBy: "boutique-api, Paris" },
  { id: "k2", name: "Entrepôt", scope: "live", start: "relais_live_", end: "Kw3d", created: "le 2 juin", lastUsed: "il y a 4 min", usedBy: "scanner-quai, Lille" },
  { id: "k3", name: "Essais de Tom", scope: "test", start: "relais_test_", end: "m9Ra", created: "le 18 septembre", lastUsed: "il y a 41 jours", usedBy: "poste local" },
];

/** Du 1er au 21 décembre, puis aujourd'hui, à 14 h. */
export const USAGE: Usage = {
  from: "2026-12-01",
  days: [
    [5210, 3120, 1480], [5480, 3260, 1390], [5390, 3410, 1520], [5720, 3380, 1610], [5910, 3520, 1580], [2240, 2980, 640], [1180, 2710, 520],
    [6020, 3640, 1720], [6230, 3710, 1690], [6410, 3890, 1830], [6390, 3950, 1760], [6880, 4120, 1910], [2610, 3420, 760], [1390, 3150, 610],
    [7120, 4480, 2040], [7390, 4610, 1980], [7650, 4890, 2110], [7480, 5020, 2060], [7910, 5340, 2230], [3020, 4710, 880], [1560, 4230, 690],
    [4870, 3190, 1340],
  ],
};
/** Le même mois, avant le premier appel. */
export const NO_USAGE: Usage = { from: "2026-12-01", days: [] };

export const INCIDENT = { title: "La création d’étiquettes échoue une fois sur deux.", detail: "Un transporteur ne répond plus depuis 14 h 05. Vos appels refusés ne sont pas facturés, prochain point à 14 h 45." };

const CALLS: Pick<Call, "method" | "path" | "status" | "ms" | "endpoint">[] = [
  { method: "POST", path: "/v1/labels", status: 201, ms: 148, endpoint: "Étiquettes" },
  { method: "GET", path: "/v1/tracking/RL48210377", status: 200, ms: 22, endpoint: "Suivi" },
  { method: "GET", path: "/v1/tracking/RL48210377", status: 200, ms: 19, endpoint: "Suivi" },
  { method: "GET", path: "/v1/rates?from=44000&to=59000&weight=2.4", status: 200, ms: 61, endpoint: "Tarifs" },
  { method: "POST", path: "/v1/labels", status: 201, ms: 162, endpoint: "Étiquettes" },
  { method: "POST", path: "/v1/labels", status: 422, ms: 12, endpoint: "Étiquettes" },
  { method: "GET", path: "/v1/tracking/RL48209914", status: 200, ms: 24, endpoint: "Suivi" },
  { method: "GET", path: "/v1/tracking/RL00000000", status: 404, ms: 9, endpoint: "Suivi" },
  { method: "POST", path: "/v1/labels", status: 201, ms: 139, endpoint: "Étiquettes" },
  { method: "GET", path: "/v1/rates?from=44000&to=13002&weight=11", status: 200, ms: 58, endpoint: "Tarifs" },
];
const REASON: Record<number, string> = { 422: "poids manquant", 404: "numéro inconnu", 503: "transporteur injoignable" };
/** Une heure écrite, pas celle de l'horloge : le serveur et le navigateur affichent alors le même journal. */
const STARTED_AT = new Date(2026, 11, 22, 14, 3, 20).getTime();
const EVERY = 900;
/** Appels déjà reçus à l'ouverture de la page. */
const BEFORE = 24;

/** Un appel d'exemple. En incident, la création d'étiquettes échoue une fois sur deux. */
function callAt(i: number, scene: Scene): Call {
  const call = CALLS[i % CALLS.length] as Call;
  const down = scene === "incident" && call.method === "POST" && i % 2 === 0;
  const status = down ? 503 : call.status;
  return { ...call, id: String(i), at: STARTED_AT + (i - BEFORE) * EVERY, status, ms: down ? 5_004 : call.ms + ((i * 7) % 18), reason: REASON[status] };
}
export const callsOf = (scene: Scene) => (scene === "empty" ? [] : Array.from({ length: BEFORE }, (_, i) => callAt(i, scene)));

/** Un serveur d'exemple : il crée des clés, les coupe, et reçoit un appel toutes les 900 ms. */
export function samplePlatform(scene: Scene): Platform {
  const answer = () => new Promise<void>((done) => setTimeout(done, 350));
  let next = BEFORE;
  return {
    async createKey(name, scope) {
      await answer();
      const secret = makeKey(scope);
      return { secret, key: { id: crypto.randomUUID(), name, scope, ...partsOf(secret), created: "aujourd’hui", lastUsed: null } };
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
