import { useState } from "react";
import { ToggleSwitch } from "@/components/sillage/interactions/toggle-switch";
import { said, type PageProps, type Way } from "./desk";
import { Heading, Problem, Setting } from "./ui";

const WAYS: Record<Way, string> = { mail: "Mail", app: "App" };
const ways = Object.keys(WAYS) as Way[];

/** What to be told about, and where. Each box saves on its own. */
export function AlertsPage({ space, desk, keep }: PageProps) {
  const [problem, setProblem] = useState("");
  const flip = async (id: string, way: Way, on: boolean) => {
    setProblem("");
    try {
      await keep(desk.setAlert(id, way, on), (s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, [way]: on } : a)) }));
    } catch (error) {
      setProblem(said(error));
    }
  };
  return (
    <>
      <Heading title="Alerts">These choices are only for you.</Heading>
      <Setting id="alerts/events" title="What to tell you about" wide>
        <table className="w-full text-(length:--sr-text-sm)/[1.45]">
          <thead>
            <tr className="border-b border-(--sr-rule) text-(--sr-ink-2)">
              <td />
              {ways.map((way) => <th key={way} scope="col" className="w-24 pb-2 text-center font-normal">{WAYS[way]}</th>)}
            </tr>
          </thead>
          <tbody>
            {space.alerts.map((alert) => (
              <tr key={alert.id} className="border-b border-(--sr-rule)">
                <th scope="row" className="py-1 pe-4 text-start font-normal text-pretty">{alert.label}</th>
                {ways.map((way) => (
                  <td key={way} className="p-0 text-center">
                    <Box label={`${alert.label}, ${WAYS[way].toLowerCase()}`} on={alert[way]} onFlip={(on) => flip(alert.id, way, on)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Problem>{problem}</Problem>
      </Setting>
      <Setting id="alerts/quiet" title="At night">
        <ToggleSwitch checked={space.quiet} onChange={(quiet) => keep(desk.save({ quiet }), (s) => ({ ...s, quiet }))} label="Send nothing between 7 pm and 8 am" hint="What comes in at night goes out at 8 am, in a single message. An outage tells you right away." />
      </Setting>
    </>
  );
}

/** One box, which shows the choice at once, paler until the server answers. The others do not wait. */
function Box({ label, on, onFlip }: { label: string; on: boolean; onFlip: (on: boolean) => Promise<void> }) {
  const [wanted, setWanted] = useState<boolean | null>(null);
  const flip = async () => {
    if (wanted !== null) return;
    setWanted(!on);
    await onFlip(!on);
    setWanted(null);
  };
  return (
    <label className="inline-grid size-11 cursor-pointer place-items-center rounded-(--sr-radius-control) hover:bg-(--sr-lift)">
      <input type="checkbox" checked={wanted ?? on} aria-label={label} onChange={() => void flip()} className={`size-5 accent-(--sr-mark) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 ${wanted === null ? "" : "opacity-50"}`} />
    </label>
  );
}
