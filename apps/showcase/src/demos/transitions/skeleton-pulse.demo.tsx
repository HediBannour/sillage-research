import "@craft/transitions/skeleton-pulse/transition.css";
import type { CSSProperties } from "react";
import { defineDemo, ms } from "~/lib/demo";
import { Loop } from "~/ui/loop";

export default defineDemo({
  controls: {
    wait: ms("Silence avant d’afficher", 300, 1000),
    period: ms("Respiration", 1100, 3000, 400),
    low: { kind: "range", label: "Opacité basse", min: 0.2, max: 1, step: 0.05, value: 0.45 },
    late: ms("Délai du message", 6000, 10000, 500),
  },
  presets: [
    { label: "Message rapide", set: { late: 1500 } },
    { label: "Calme", set: { period: 2200, low: 0.7 } },
  ],
  // Dans une carte, le message vient plus tôt, et l'attente se voit de loin.
  render: (_, mini) => (
    <Loop mini={mini} every={5600} label="Recharger" className="w-96">
      {(turn) => (
        <div key={turn} className={`skeleton-pulse grid w-full gap-3 ${mini ? "[--bone:var(--sr-rule-strong)]" : "[--bone:var(--sr-lift)]"}`} style={mini ? ({ "--skeleton-pulse-late": "2.6s", "--skeleton-pulse-low": 0.3 } as CSSProperties) : undefined} aria-busy="true">
          <div className="h-5 w-2/5 rounded-inner bg-(--bone)" />
          {["w-full", "w-11/12", "w-3/4"].map((w) => (
            <div key={w} className="flex items-center gap-3">
              <div className="size-9 shrink-0 rounded-full bg-(--bone)" />
              <div className={`h-3.5 rounded-inner bg-(--bone) ${w}`} />
            </div>
          ))}
          <p data-late role="status" className="pt-2 text-sm text-ink-2">Toujours en cours. Le relevé compte 214 pages.</p>
        </div>
      )}
    </Loop>
  ),
  vars: (v) => ({ "--skeleton-pulse-wait": `${v.wait}ms`, "--skeleton-pulse-period": `${v.period}ms`, "--skeleton-pulse-low": String(v.low), "--skeleton-pulse-late": `${v.late}ms` }),
});
