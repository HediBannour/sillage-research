import { use, type ComponentType } from "react";
import { mark } from "~/lib/catalog";

/** Un composant chargé à la demande. Une fois arrivé, il s'affiche dans le même rendu, là où `lazy` repasserait par l'attente. */
export function later<P extends object>(load: () => Promise<ComponentType<P>>) {
  let found: Promise<ComponentType<P>> | undefined;
  const ready = () => (found ??= mark(load()));
  function Later(props: P) {
    const Found = use(ready());
    return <Found {...props} />;
  }
  return Object.assign(Later, { ready });
}
