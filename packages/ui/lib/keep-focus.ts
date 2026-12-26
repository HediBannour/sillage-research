/**
 * Le bouton pressé peut partir avec ce qu'il a changé, et le clavier retomberait en haut de la page.
 * Pendant une demi-seconde d'images, un focus perdu revient à `target`. Posé ailleurs par la personne, il y reste.
 * Une seule image ne suffit pas : après une attente, React peut redessiner plus tard, et le parent plus tard encore.
 */
export function keepFocus(target: () => HTMLElement | null | undefined, frames = 30) {
  requestAnimationFrame(() => {
    if (document.activeElement === document.body) target()?.focus({ preventScroll: true });
    if (frames > 1) keepFocus(target, frames - 1);
  });
}
