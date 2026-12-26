/** A deck of cards that opens on click. Click during the movement: the spring starts again from its speed, without a jump. */
const CARDS = ["November statement", "Invoice 2026-118", "Supplier credit note", "Signed quote"];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { animate } = await import("motion");
  host.innerHTML = `
    <button type="button" aria-expanded="false" style="position:relative;display:block;width:min(19rem,100%);height:15.5rem;margin:auto;color:inherit;text-align:start">
      ${CARDS.map((name, i) => `<span style="position:absolute;inset:0 0 auto;display:flex;align-items:center;height:3.25rem;padding-inline:1.1rem;border:1px solid color-mix(in oklab,currentColor 18%,transparent);border-radius:10px;background:color-mix(in oklab,currentColor 7%,var(--sr-paper,Canvas));z-index:${CARDS.length - i}">${name}</span>`).join("")}
    </button>`;
  const tray = host.querySelector("button") as HTMLButtonElement;
  const cards = [...tray.querySelectorAll("span")];
  let open = false;

  const settle = (instant: boolean) =>
    cards.forEach((card, i) =>
      animate(
        card,
        open ? { y: i * 62 + 6, scale: 1, rotate: 0 } : { y: 84 + i * 9, scale: 1 - i * 0.045, rotate: i % 2 ? 0.6 : -0.6 },
        // A spring without a duration: Motion keeps the current speed when the target changes.
        instant ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 30, delay: open ? i * 0.025 : 0 },
      ),
    );
  settle(true);
  tray.onclick = () => {
    open = !open;
    tray.setAttribute("aria-expanded", String(open));
    settle(still);
  };
  return () => host.replaceChildren();
}
