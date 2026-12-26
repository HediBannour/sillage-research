/** The inert zone an element sits in, or `null`. Nobody can touch it, but a page may have a piece play there by itself. */
export const inertZone = (node: EventTarget | null): Element | null => (node instanceof Element ? node.closest("[inert]") : null);

/** True if this event concerns this element. Nothing passes from an inert zone to the page, nor from the page to it. */
export const concerns = (event: Event, el: Element | null) => inertZone(event.target) === inertZone(el);
