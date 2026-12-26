/**
 * The pressed button may leave with what it changed, and the keyboard would fall back to the top of the page.
 * For half a second of frames, a lost focus returns to `target`. If the person put it elsewhere, it stays there.
 * One frame is not enough: after a wait, React may redraw later, and the parent later still.
 */
export function keepFocus(target: () => HTMLElement | null | undefined, frames = 30) {
  requestAnimationFrame(() => {
    if (document.activeElement === document.body) target()?.focus({ preventScroll: true });
    if (frames > 1) keepFocus(target, frames - 1);
  });
}
