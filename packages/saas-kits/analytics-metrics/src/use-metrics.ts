import { useEffect, useState } from "react";
import type { Filters, Load, Metrics } from "./source";

interface Answer {
  data?: Metrics;
  error?: string;
  /** Ce à quoi répond cette réponse. Différent de la demande : on charge. */
  key: string;
}

/** Garde les anciens chiffres à l'écran pendant que les nouveaux arrivent. */
export function useMetrics(filters: Filters, load: Load) {
  const [retry, setRetry] = useState(0);
  const [answer, setAnswer] = useState<Answer>({ key: "" });
  const ask = JSON.stringify([filters, retry]);
  useEffect(() => {
    const [asked] = JSON.parse(ask) as [Filters];
    const stop = new AbortController();
    load(asked, stop.signal).then(
      (data) => {
        if (!stop.signal.aborted) setAnswer({ data, key: ask });
      },
      (error: unknown) => {
        if (!stop.signal.aborted) setAnswer((old) => ({ data: old.data, error: error instanceof Error ? error.message : "Erreur inconnue", key: ask }));
      },
    );
    return () => stop.abort();
  }, [ask, load]);
  return { data: answer.data, error: answer.key === ask ? answer.error : undefined, loading: answer.key !== ask, again: () => setRetry((n) => n + 1) };
}
