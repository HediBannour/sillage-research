/** Un total qui change. Shifty donne le nombre du moment : c'est vous qui l'écrivez, avec son unité. */
const TOTALS = [12840, 48210, 31975];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { tween } = await import("shifty");
  const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  host.innerHTML = `<div style="display:grid;gap:1.25rem;justify-items:center;margin:auto">
    <output style="font-size:clamp(2.4rem,9vw,4.2rem);font-weight:500;letter-spacing:-.04em;font-variant-numeric:tabular-nums">${euros.format(TOTALS[0] ?? 0)}</output>
    <div style="display:flex;gap:.5rem">${["Octobre", "Novembre", "Décembre"].map((m, i) => `<button type="button" aria-pressed="${i === 0}" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">${m}</button>`).join("")}</div></div>`;
  const figure = host.querySelector("output") as HTMLOutputElement;
  const buttons = [...host.querySelectorAll("button")];
  let now = TOTALS[0] ?? 0;
  let running: ReturnType<typeof tween> | null = null;
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      running?.stop();
      // On repart du nombre affiché, pas du précédent total : un clic rapide ne fait pas de saut.
      running = tween({
        from: { total: now },
        to: { total: TOTALS[i] ?? 0 },
        duration: still ? 0 : 900,
        easing: "easeOutQuart",
        render: (state) => {
          now = Number(state.total);
          figure.textContent = euros.format(Math.round(now));
        },
      });
    };
  });
  return () => {
    running?.stop();
    host.replaceChildren();
  };
}
