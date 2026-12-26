/**
 * The frame that scrolls around an element. `null`: it is the page.
 * An `overflow` set on html or body counts for the whole page, unless both carry one.
 */
export function scrollPort(el: HTMLElement): HTMLElement | null {
  const { body, documentElement: html } = document;
  for (let port = el.parentElement; port && port !== html; port = port.parentElement) {
    if (port === body && getComputedStyle(html).overflowY === "visible") return null;
    if (/(auto|scroll)/.test(getComputedStyle(port).overflowY) && (port !== body || port.scrollHeight > port.clientHeight + 1)) return port;
  }
  return null;
}
