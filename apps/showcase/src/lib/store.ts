import { useSyncExternalStore } from "react";

export interface Kept<T> {
  get: () => T;
  set: (next: T) => void;
  /** La valeur, dans un composant : il se redessine quand elle change. */
  use: () => T;
}
interface Shape<T> {
  /** Reçoit ce qui était rangé, ou `null`. Rien n'entre sans passer par ici : ni un vieux stockage, ni un autre onglet. */
  read: (saved: unknown) => T;
  /** Ce qui se range. `null` quand il n'y a rien à garder. */
  write: (value: T) => unknown;
  /** Joué au départ, puis à chaque changement, avant que la page se redessine. */
  apply?: (value: T) => void;
}

/** Faux quand scripts/ lit ce code dans Node : ni stockage, ni page à régler. */
const inPage = typeof window !== "undefined";

/** Une valeur gardée sur l'appareil, la même dans tous les onglets du site. */
export function kept<T>(key: string, { read, write, apply }: Shape<T>): Kept<T> {
  const first = read(null);
  const load = () => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      return first;
    }
  };
  const listeners = new Set<() => void>();
  let value = inPage ? load() : first;
  const change = (next: T) => {
    value = next;
    apply?.(value);
    listeners.forEach((notify) => notify());
  };
  const subscribe = (notify: () => void) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  };
  if (inPage) {
    window.addEventListener("storage", (e) => e.key === key && change(load()));
    apply?.(value);
  }
  return {
    get: () => value,
    set: (next) => {
      try {
        const saved = write(next);
        if (saved === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(saved));
      } catch {
        // Stockage refusé (navigation privée) : la valeur vaut pour la session.
      }
      change(next);
    },
    use: () => useSyncExternalStore(subscribe, () => value, () => first),
  };
}
