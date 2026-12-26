import { useEffect, useState } from "react";
import type { Filters, Load, Metrics } from "./source";

interface Answer {
  data?: Metrics;
  error?: string;
  /** What this answer answers. Different from the request: loading. */
  key: string;
}

/** Keeps the old figures on screen while the new ones arrive. */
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
        if (!stop.signal.aborted) setAnswer((old) => ({ data: old.data, error: error instanceof Error ? error.message : "Unknown error", key: ask }));
      },
    );
    return () => stop.abort();
  }, [ask, load]);
  return { data: answer.data, error: answer.key === ask ? answer.error : undefined, loading: answer.key !== ask, again: () => setRetry((n) => n + 1) };
}
