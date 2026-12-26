import { useEffect, useReducer } from "react";
import type { LogLine } from "@/components/sillage/agent-ui/log-stream";
import type { Call, Platform } from "./platform";

const KEPT = 300;
interface Traffic {
  calls: readonly Call[];
  /** Appels à facturer reçus depuis l'ouverture de la page, par point d'accès. */
  billed: Readonly<Record<string, number>>;
}
/** Ajoute un appel. Un échec de notre fait se voit dans le journal, mais ne se facture pas. */
export const receive = ({ calls, billed }: Traffic, call: Call): Traffic => ({
  calls: [...calls, call].slice(-KEPT),
  billed: call.status >= 500 ? billed : { ...billed, [call.endpoint]: (billed[call.endpoint] ?? 0) + 1 },
});

const lineOf = ({ id, at, method, path, status, ms, reason }: Call): LogLine => ({
  id,
  time: new Date(at).toLocaleTimeString("fr-FR"),
  level: status >= 500 ? "error" : status >= 400 ? "warn" : "info",
  text: `${method.padEnd(4)} ${path}  ${status} en ${ms} ms${reason ? `  ${reason}` : ""}`,
});

/** Les derniers appels, et tout ce que l'écran en déduit. */
export function useTraffic(platform: Platform, first: readonly Call[]) {
  const [{ calls, billed }, add] = useReducer(receive, { calls: first, billed: {} });
  useEffect(() => platform.follow(add), [platform]);
  const recent = calls.slice(-40);
  return { lines: calls.map(lineOf), billed, failing: Math.round((recent.filter((c) => c.status >= 500).length / Math.max(1, recent.length)) * 100) };
}
