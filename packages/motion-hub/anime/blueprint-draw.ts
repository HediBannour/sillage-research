/** Un plan se dessine trait par trait, puis ses cotes apparaissent. Une seule chronologie, que l'on peut rejouer. */
const PLAN = ["M20 20h200v120H20z", "M120 20v70", "M120 110v30", "M20 90h60", "M100 90h20", "M150 140a26 26 0 0 1 26-26v26", "M80 90a20 20 0 0 1 20-20v20"];
const NOTES = [
  { x: 70, y: 58, text: "Atelier 24 m²" },
  { x: 62, y: 120, text: "Réserve" },
  { x: 172, y: 78, text: "Accueil 31 m²" },
  { x: 120, y: 160, text: "10,40 m" },
];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { createTimeline, stagger, svg } = await import("animejs");
  host.innerHTML = `
    <button type="button" aria-label="Redessiner le plan" style="display:grid;place-items:center;width:100%;height:100%;color:inherit">
      <svg viewBox="0 0 240 172" style="width:min(30rem,100%);height:auto" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" role="img" aria-label="Plan d'un atelier : une réserve, un accueil, un atelier">
        ${PLAN.map((d) => `<path d="${d}"/>`).join("")}
        <path data-dim d="M20 150h200M20 146v8M220 146v8" stroke-width=".8" opacity=".6"/>
        <g fill="currentColor" stroke="none" font-size="8" text-anchor="middle">${NOTES.map((n) => `<text x="${n.x}" y="${n.y}">${n.text}</text>`).join("")}</g>
      </svg>
    </button>`;
  const button = host.firstElementChild as HTMLButtonElement;
  if (still) return () => host.replaceChildren();
  // createDrawable normalise chaque tracé : « 0 0 » est vide, « 0 1 » est entier, quelle que soit sa longueur.
  const timeline = createTimeline({ defaults: { ease: "inOutQuad" } })
    .add(svg.createDrawable(button.querySelectorAll("path")), { draw: ["0 0", "0 1"], duration: 700 }, stagger(110))
    // Sur un texte SVG, « y » serait son attribut : la cote perdrait sa place.
    .add(button.querySelectorAll("text"), { opacity: [0, 1], translateY: [4, 0], duration: 320, ease: "outQuad" }, stagger(70, { start: "-=260" }));
  button.onclick = () => timeline.restart();
  return () => {
    timeline.revert();
    host.replaceChildren();
  };
}
