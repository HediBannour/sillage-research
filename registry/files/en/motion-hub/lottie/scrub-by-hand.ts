import check from "./check.json";

/** The animation follows a slider, frame by frame. The same principle serves scrolling or a gesture. */
export async function mount(host: HTMLElement): Promise<() => void> {
  const { default: lottie } = await import("lottie-web/build/player/lottie_light");
  host.innerHTML = `<div style="display:grid;gap:1.5rem;justify-items:center;width:min(24rem,100%);margin:auto"><div data-icon style="width:9rem;height:9rem"></div>
    <label style="display:grid;gap:.6rem;width:100%;font-size:.875rem"><span style="display:flex;justify-content:space-between">Frame <output style="font-variant-numeric:tabular-nums">66</output></span><input type="range" min="0" max="99" value="66" style="width:100%;accent-color:currentColor"></label></div>`;
  const player = lottie.loadAnimation({ container: host.querySelector("[data-icon]") as HTMLElement, renderer: "svg", loop: false, autoplay: false, animationData: structuredClone(check) });
  const knob = host.querySelector("input") as HTMLInputElement;
  const show = () => {
    player.goToAndStop(Number(knob.value), true);
    (host.querySelector("output") as HTMLOutputElement).value = knob.value;
  };
  knob.oninput = show;
  show();
  return () => {
    player.destroy();
    host.replaceChildren();
  };
}
