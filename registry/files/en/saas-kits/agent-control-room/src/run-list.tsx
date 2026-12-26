import type { Run, RunStatus } from "./engine";
import { duration, sortRuns } from "./runs";

export const STATUS: Record<RunStatus, { label: string; tone: string }> = {
  waiting: { label: "waiting for your approval", tone: "text-(--sr-warn)" },
  failed: { label: "failed", tone: "text-(--sr-bad)" },
  running: { label: "running", tone: "text-(--sr-ink)" },
  queued: { label: "queued", tone: "text-(--sr-ink-2)" },
  done: { label: "finished", tone: "text-(--sr-ink-2)" },
  refused: { label: "refused", tone: "text-(--sr-ink-2)" },
  stopped: { label: "stopped", tone: "text-(--sr-ink-2)" },
};

export interface RunListProps {
  runs: readonly Run[];
  selected: string | null;
  onSelect: (id: string) => void;
}

/** The tasks, with what is waiting for someone at the top. */
export function RunList({ runs, selected, onSelect }: RunListProps) {
  return (
    <ul className="grid gap-0.5 p-2">
      {sortRuns(runs).map(({ id, title, status, waited, now }) => (
        <li key={id}>
          <button
            type="button"
            aria-current={selected === id || undefined}
            onClick={() => onSelect(id)}
            className="grid w-full gap-0.5 rounded-(--sr-radius-control) px-3 py-2.5 text-start text-(length:--sr-text-sm)/[1.45] transition-colors duration-(--sr-dur-quick) hover:bg-(--sr-lift) aria-[current=true]:bg-(--sr-lift)"
          >
            <span className="truncate font-medium">{title}</span>
            <span className="flex justify-between gap-3 text-(--sr-ink-2)">
              <span className={`truncate ${STATUS[status].tone}`}>{STATUS[status].label}</span>
              {status !== "queued" && <span className="shrink-0 tabular-nums">{duration(waited ?? now)}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
