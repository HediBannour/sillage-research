/** Un titre découpé en mots, sans toucher au HTML d'origine : `revert` le rend tel qu'il était. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { animate, splitText, stagger } = await import("animejs");
  host.innerHTML = `<div style="display:grid;gap:1.75rem;justify-items:start;width:min(32rem,100%);margin:auto">
    <h3 style="font-size:clamp(1.8rem,6vw,2.9rem);line-height:1.1;font-weight:500;letter-spacing:-.035em;text-wrap:balance">On a gardé la porte, le four et le nom du boulanger.</h3>
    <button type="button" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">Rejouer</button></div>`;
  const title = host.querySelector("h3") as HTMLElement;
  // `wrap: "clip"` place chaque mot derrière un bord : il monte sans qu'on voie d'où il vient.
  const split = splitText(title, { words: { wrap: "clip" } });
  const play = () => animate(split.words, { y: still ? 0 : ["110%", "0%"], opacity: [0, 1], duration: still ? 120 : 680, ease: "outExpo", delay: still ? 0 : stagger(38) });
  play();
  (host.querySelector("button") as HTMLButtonElement).onclick = play;
  return () => {
    split.revert();
    host.replaceChildren();
  };
}
