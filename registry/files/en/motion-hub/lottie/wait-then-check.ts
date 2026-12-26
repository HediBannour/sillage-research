import check from "./check.json";

/** A single file, two moments: a loop for as long as the wait lasts, then the check mark when it is really finished. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  // The “light” version only contains the SVG renderer: that is enough, and half the weight of the full player.
  const { default: lottie } = await import("lottie-web/build/player/lottie_light");
  host.innerHTML = `<div style="display:grid;gap:1.25rem;justify-items:center;margin:auto"><div data-icon style="width:7.5rem;height:7.5rem"></div><p role="status">Sending the file…</p><button type="button" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">The server answers</button></div>`;
  const player = lottie.loadAnimation({ container: host.querySelector("[data-icon]") as HTMLElement, renderer: "svg", loop: true, autoplay: false, animationData: structuredClone(check) });
  const say = host.querySelector("p") as HTMLElement;
  const button = host.querySelector("button") as HTMLButtonElement;
  const wait = () => {
    player.loop = true;
    say.textContent = "Sending the file…";
    button.textContent = "The server answers";
    if (still) player.goToAndStop(0, true);
    else player.playSegments([0, 50], true);
  };
  const finish = () => {
    player.loop = false;
    say.textContent = "File received.";
    button.textContent = "Start over";
    // Without “true”, the segment waits for the current turn to end: the ring does not jump.
    if (still) player.goToAndStop(99, true);
    else player.playSegments([50, 99], false);
  };
  let done = false;
  button.onclick = () => {
    done = !done;
    if (done) finish();
    else wait();
  };
  wait();
  return () => {
    player.destroy();
    host.replaceChildren();
  };
}
