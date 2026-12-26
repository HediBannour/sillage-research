/** Le chemin d'un élément depuis l'hôte : son rang à chaque étage. */
function pathOf(host: Element, el: Element): number[] {
  const path: number[] = [];
  for (let at = el; at !== host; ) {
    const parent = at.parentElement;
    if (!parent) return [];
    path.unshift([...parent.children].indexOf(at));
    at = parent;
  }
  return path;
}

/** Au clavier, la place est gardée. Ce qui était déjà tapé dans la recherche n'est pas perdu. */
function refocus(host: Element, active: Element, path: number[], typed: string) {
  const same = path.reduce<Element | undefined>((at, rank) => at?.children[rank], host);
  if (!(same instanceof HTMLElement) || same.tagName !== active.tagName) return;
  same.focus({ preventScroll: true });
  if (!typed || !(same instanceof HTMLInputElement)) return;
  // React ne voit une valeur posée par un script que si elle passe par le vrai champ.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(same, typed);
  same.dispatchEvent(new Event("input", { bubbles: true }));
}

/** L'application va remplacer la page écrite d'avance, qui montre la même chose. À appeler avant ; la fonction rendue, juste après. */
export function takeOver(host: HTMLElement): () => void {
  const active = document.activeElement;
  const inside = active && active !== host && host.contains(active) ? active : null;
  const path = inside ? pathOf(host, inside) : [];
  const typed = inside instanceof HTMLInputElement ? inside.value : "";
  return () => {
    // Ce qui était déjà à l'écran n'y entre pas une seconde fois.
    if (host.dataset.page) {
      delete host.dataset.page;
      for (const animation of host.getAnimations({ subtree: true })) if (animation instanceof CSSAnimation && animation.animationName === "appear") animation.finish();
    }
    if (inside) refocus(host, inside, path, typed);
  };
}
