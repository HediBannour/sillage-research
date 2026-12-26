/** An emblem drawn by a rule, not by hand. A name always gives the same one, exportable as SVG. */
const NAMES = ["Studio Odile", "The Courtyard", "Quayside Press", "The Glasshouse"];

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { default: Two } = await import("two.js");
  host.innerHTML = `<div data-stage style="flex:1;min-height:0;width:100%"></div><div style="display:flex;gap:.5rem;align-items:center"><button type="button" style="min-height:2.5rem;padding-inline:1rem;border:1px solid color-mix(in oklab,currentColor 25%,transparent);border-radius:8px;font-size:.875rem;font-weight:500;color:inherit">Next name</button><span style="font-size:.875rem;opacity:.7"></span></div>`;
  Object.assign(host.style, { display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" });
  const stage = host.querySelector("[data-stage]") as HTMLElement;
  const ink = getComputedStyle(host).color;
  const two = new Two({ type: Two.Types.svg, width: stage.clientWidth, height: stage.clientHeight }).appendTo(stage);
  const mark = two.makeGroup();
  mark.position.set(two.width / 2, two.height / 2);
  let turn = 0;
  const draw = () => {
    const name = NAMES[turn % NAMES.length] ?? "";
    // Three numbers drawn from the name: petals, hollows and layers.
    const seed = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
    const [petals, dip, layers] = [5 + (seed % 7), 0.35 + ((seed >> 3) % 5) / 10, 4 + ((seed >> 5) % 4)];
    const size = Math.min(two.width, two.height) * 0.42;
    // Without an argument, `remove` would remove the group itself.
    if (mark.children.length) mark.remove(...mark.children);
    for (let l = 0; l < layers; l++) {
      const reach = size * (1 - l / (layers + 1));
      const points = Array.from({ length: petals * 2 }, (_, i) => {
        const angle = (i / (petals * 2)) * Math.PI * 2;
        const r = i % 2 ? reach * dip : reach;
        return new Two.Anchor(Math.cos(angle) * r, Math.sin(angle) * r);
      });
      const petal = new Two.Path(points, true, true);
      petal.noFill();
      petal.stroke = ink;
      petal.linewidth = 1.25;
      petal.opacity = 1 - l * 0.13;
      petal.rotation = (l * Math.PI) / petals / 2;
      mark.add(petal);
    }
    (host.querySelector("span") as HTMLElement).textContent = name;
    two.update();
  };
  draw();
  (host.querySelector("button") as HTMLButtonElement).onclick = () => {
    turn += 1;
    draw();
  };
  const spin = () => mark.children.forEach((petal, l) => (petal.rotation += 0.0012 * (l % 2 ? -1 : 1)));
  if (!still) two.bind("update", spin).play();
  return () => {
    two.pause();
    two.unbind("update", spin);
    host.replaceChildren();
    host.removeAttribute("style");
  };
}
