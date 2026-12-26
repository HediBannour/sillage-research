import { ToggleSwitch } from "@/components/sillage/interactions/toggle-switch";
import type { PageProps } from "./desk";
import { firstName, holders, listOf } from "./people";
import { Button, Heading, Problem, Setting, useAct } from "./ui";

/** Comment on entre dans l'espace, et où le compte est resté ouvert. */
export function SafetyPage({ space, desk, keep, may }: PageProps) {
  const { busy, problem, act } = useAct("safety/devices");
  const without = space.people.filter((p) => !p.twoStep).map((p) => firstName(p.name));
  // Ce que la règle demandera, et à qui : rien à découvrir après l'avoir allumée.
  const many = without.length > 1;
  const hint =
    without.length === 0 ? "Tout le monde l’a déjà."
    : space.twoStep ? `${listOf(without)} ${many ? "l’activeront à leur" : "l’activera à sa"} prochaine entrée.`
    : `${listOf(without)} ${many ? "ne l’ont pas encore. L’espace leur" : "ne l’a pas encore. L’espace lui"} demanderait de l’activer à ${many ? "leur" : "sa"} prochaine entrée.`;
  const shut = (id: string | "others") => void act(() => keep(desk.closeDevice(id), (s) => ({ ...s, devices: s.devices.filter((d) => (id === "others" ? d.here : d.id !== id)) })));
  return (
    <>
      <Heading title="Sécurité">Un compte volé donne accès à tout l’espace. Ces deux réglages l’évitent.</Heading>
      <Setting id="safety/two-step" title="Entrée en deux étapes">
        {may("secure") ? (
          <ToggleSwitch checked={space.twoStep} onChange={(twoStep) => keep(desk.save({ twoStep }), (s) => ({ ...s, twoStep }))} label="L’exiger de tout le monde" hint={hint} />
        ) : (
          <p className="text-(length:--sr-text-sm)/[1.45]">
            {space.twoStep ? "Elle est obligatoire pour tout le monde." : "Elle n’est pas obligatoire."} <span className="text-(--sr-ink-2)">Pour changer cette règle, demandez à {holders(space.people, "secure")}.</span>
          </p>
        )}
      </Setting>
      <Setting id="safety/devices" title="Appareils ouverts" help="Votre compte y est connecté. Un appareil fermé redemande un code.">
        <ul className="divide-y divide-(--sr-rule) border-y border-(--sr-rule) text-(length:--sr-text-sm)/[1.45]">
          {space.devices.map((device) => (
            <li key={device.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 py-2">
              <div>
                <p className="font-medium">{device.name}</p>
                <p className="text-(--sr-ink-2)">{device.here ? "Cet appareil" : device.seen}{device.fresh && <span className="text-(--sr-warn)">. Jamais vu avant.</span>}</p>
              </div>
              {!device.here && <Button look="quiet" className="-me-4 ms-auto" disabled={busy} aria-label={`Fermer ${device.name}`} onClick={() => shut(device.id)}>Fermer</Button>}
            </li>
          ))}
        </ul>
        {space.devices.length > 2 && <Button className="mt-4" disabled={busy} onClick={() => shut("others")}>Fermer tous les autres</Button>}
        <Problem>{problem}</Problem>
      </Setting>
    </>
  );
}
