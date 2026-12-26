/** A ripple starts from the touched point and crosses the grid. The delay of each point is its distance from the start. */
const [COLUMNS, ROWS] = [19, 11];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { animate, stagger } = await import("animejs");
  host.innerHTML = `<div role="img" aria-label="A grid of points, crossed by a ripple" style="display:grid;grid-template-columns:repeat(${COLUMNS},1fr);place-items:center;width:min(34rem,100%);aspect-ratio:${COLUMNS}/${ROWS};margin:auto;cursor:pointer">
    ${"<i style='display:grid;place-items:center;width:100%;height:100%'><b style='width:5px;height:5px;border-radius:9px;background:currentColor;opacity:.35'></b></i>".repeat(COLUMNS * ROWS)}</div>`;
  const grid = host.firstElementChild as HTMLElement;
  const dots = [...grid.querySelectorAll("b")];
  const ripple = (from: number) =>
    animate(dots, {
      scale: [{ to: 3.2, duration: 160, ease: "outQuad" }, { to: 1, duration: 620, ease: "outExpo" }],
      opacity: [{ to: 1, duration: 160 }, { to: 0.35, duration: 620 }],
      delay: stagger(42, { grid: [COLUMNS, ROWS], from }),
    });
  grid.onpointerdown = (e) => {
    const cell = (e.target as Element).closest("i");
    if (cell && !still) ripple([...grid.children].indexOf(cell));
  };
  const first = still ? null : ripple(Math.floor(dots.length / 2));
  return () => {
    first?.cancel();
    host.replaceChildren();
  };
}
