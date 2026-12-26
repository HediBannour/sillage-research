/** Une scène WebGL écrite en balises : volumes, lumières et caméra se lisent comme du HTML. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { defineElements } = await import("lume");
  defineElements();
  host.innerHTML = `
    <lume-scene webgl perspective="800" background-opacity="0" style="width:100%;height:100%">
      <lume-ambient-light intensity="0.35"></lume-ambient-light>
      <lume-point-light align-point="0.2 0.1" position="0 0 320" intensity="1400" color="#ffe9cf"></lume-point-light>
      <lume-point-light align-point="0.9 0.9" position="0 0 160" intensity="900" color="#7fbde8"></lume-point-light>
      <lume-element3d data-turn align-point="0.5 0.5" size="0 0">
        <lume-box size="110 110 110" mount-point="0.5 0.5 0.5" position="-130 0 0" rotation="20 30 0" color="#d9d9dc" roughness="0.35" metalness="0.1" has="physical-material"></lume-box>
        <lume-sphere size="130 130 130" mount-point="0.5 0.5 0.5" position="30 -10 60" color="#c9cbd2" roughness="0.18" metalness="0.7" has="physical-material"></lume-sphere>
        <lume-torus size="130 130 130" mount-point="0.5 0.5 0.5" position="175 10 -30" rotation="60 20 0" color="#e6e2da" roughness="0.4" has="physical-material"></lume-torus>
      </lume-element3d>
    </lume-scene>`;
  const group = host.querySelector("[data-turn]") as HTMLElement;
  let frame = 0;
  const turn = (time: number) => {
    group.setAttribute("rotation", `0 ${(Math.sin(time / 2600) * 22).toFixed(2)} 0`);
    frame = requestAnimationFrame(turn);
  };
  if (!still) frame = requestAnimationFrame(turn);
  return () => {
    cancelAnimationFrame(frame);
    host.replaceChildren();
  };
}
