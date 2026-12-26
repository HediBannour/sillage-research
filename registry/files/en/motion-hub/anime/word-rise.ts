/** A title split into words, without touching the original HTML: `revert` gives it back as it was. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { animate, splitText, stagger } = await import("animejs");
  host.innerHTML = `<div style="display:grid;gap:1.75rem;justify-items:start;width:min(32rem,100%);margin:auto">
    <h3 style="font-size:clamp(1.8rem,6vw,2.9rem);line-height:1.1;font-weight:500;letter-spacing:-.035em;text-wrap:balance">We kept the door, the oven and the baker’s name.</h3>
    <button type="button" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">Replay</button></div>`;
  const title = host.querySelector("h3") as HTMLElement;
  // `wrap: "clip"` puts each word behind an edge: it rises without showing where it comes from.
  const split = splitText(title, { words: { wrap: "clip" } });
  const play = () => animate(split.words, { y: still ? 0 : ["110%", "0%"], opacity: [0, 1], duration: still ? 120 : 680, ease: "outExpo", delay: still ? 0 : stagger(38) });
  play();
  (host.querySelector("button") as HTMLButtonElement).onclick = play;
  return () => {
    split.revert();
    host.replaceChildren();
  };
}
