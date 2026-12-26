/**
 * Opens a dialog above the page, or set inside it (`contained`).
 * In an inert zone, it shows and nothing else: `show()` there would take the focus away from the field the person is typing in.
 */
export function openDialog(el: HTMLDialogElement, contained = false) {
  if (el.closest("[inert]")) el.open = true;
  else if (contained) el.show();
  else el.showModal();
}
