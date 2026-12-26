/** La zone inerte où se trouve un élément, ou `null`. Personne n'y touche, mais une page peut y faire jouer une pièce toute seule. */
export const inertZone = (node: EventTarget | null): Element | null => (node instanceof Element ? node.closest("[inert]") : null);

/** Vrai si cet évènement regarde cet élément. Rien ne passe d'une zone inerte à la page, ni de la page à elle. */
export const concerns = (event: Event, el: Element | null) => inertZone(event.target) === inertZone(el);
