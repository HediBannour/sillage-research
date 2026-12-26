/**
 * Ouvre une fenêtre par-dessus la page, ou posée dedans (`contained`).
 * Dans une zone inerte, elle se montre et rien d'autre : `show()` y ferait perdre le focus au champ où la personne écrit.
 */
export function openDialog(el: HTMLDialogElement, contained = false) {
  if (el.closest("[inert]")) el.open = true;
  else if (contained) el.show();
  else el.showModal();
}
