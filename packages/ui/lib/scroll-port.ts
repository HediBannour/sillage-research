/**
 * Le cadre qui défile autour d'un élément. `null` : c'est la page.
 * Un `overflow` posé sur html ou body vaut pour la page entière, sauf si les deux en portent un.
 */
export function scrollPort(el: HTMLElement): HTMLElement | null {
  const { body, documentElement: html } = document;
  for (let port = el.parentElement; port && port !== html; port = port.parentElement) {
    if (port === body && getComputedStyle(html).overflowY === "visible") return null;
    if (/(auto|scroll)/.test(getComputedStyle(port).overflowY) && (port !== body || port.scrollHeight > port.clientHeight + 1)) return port;
  }
  return null;
}
