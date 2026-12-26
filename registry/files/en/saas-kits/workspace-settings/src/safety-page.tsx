import { ToggleSwitch } from "@/components/sillage/interactions/toggle-switch";
import type { PageProps } from "./desk";
import { firstName, holders, listOf } from "./people";
import { Button, Heading, Problem, Setting, useAct } from "./ui";

/** How people get into the workspace, and where the account was left open. */
export function SafetyPage({ space, desk, keep, may }: PageProps) {
  const { busy, problem, act } = useAct("safety/devices");
  const without = space.people.filter((p) => !p.twoStep).map((p) => firstName(p.name));
  // What the rule will ask, and of whom: nothing to discover after turning it on.
  const many = without.length > 1;
  const hint =
    without.length === 0 ? "Everyone already has it."
    : space.twoStep ? `${listOf(without)} will turn it on the next time they sign in.`
    : `${listOf(without)} ${many ? "do" : "does"} not have it yet. The workspace would ask them to turn it on the next time they sign in.`;
  const shut = (id: string | "others") => void act(() => keep(desk.closeDevice(id), (s) => ({ ...s, devices: s.devices.filter((d) => (id === "others" ? d.here : d.id !== id)) })));
  return (
    <>
      <Heading title="Security">A stolen account opens the whole workspace. These two settings prevent it.</Heading>
      <Setting id="safety/two-step" title="Two-step sign-in">
        {may("secure") ? (
          <ToggleSwitch checked={space.twoStep} onChange={(twoStep) => keep(desk.save({ twoStep }), (s) => ({ ...s, twoStep }))} label="Require it for everyone" hint={hint} />
        ) : (
          <p className="text-(length:--sr-text-sm)/[1.45]">
            {space.twoStep ? "It is required for everyone." : "It is not required."} <span className="text-(--sr-ink-2)">To change this rule, ask {holders(space.people, "secure")}.</span>
          </p>
        )}
      </Setting>
      <Setting id="safety/devices" title="Open devices" help="Your account is signed in there. A closed device asks for a code again.">
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {space.devices.map((device) => (
            <li key={device.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-2">
              <div>
                <p className="font-medium">{device.name}</p>
                <p className="text-(--sr-ink-2)">{device.here ? "This device" : device.seen}{device.fresh && <span className="text-(--sr-warn)">. Never seen before.</span>}</p>
              </div>
              {!device.here && <Button look="quiet" className="-me-4 ms-auto" disabled={busy} aria-label={`Close ${device.name}`} onClick={() => shut(device.id)}>Close</Button>}
            </li>
          ))}
        </ul>
        {space.devices.length > 2 && <Button className="mt-4" disabled={busy} onClick={() => shut("others")}>Close all the others</Button>}
        <Problem>{problem}</Problem>
      </Setting>
    </>
  );
}
