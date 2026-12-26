/** Une animation que l'on tient à la main. `seek` place le tween à un instant : idéal pour régler une courbe. */
const EASINGS = ["linear", "easeOutQuad", "easeInOutQuart", "easeOutBounce"] as const;

export async function mount(host: HTMLElement): Promise<() => void> {
  const { Tweenable } = await import("shifty");
  host.innerHTML = `<div style="display:grid;gap:1.4rem;width:min(32rem,100%);margin:auto">
    ${EASINGS.map((name) => `<div style="display:grid;grid-template-columns:8.5rem 1fr;align-items:center;gap:1rem;font-size:.875rem"><span style="opacity:.7">${name}</span><span style="position:relative;height:14px;border-bottom:1px solid color-mix(in oklab,currentColor 18%,transparent)"><i style="position:absolute;top:0;left:0;width:14px;height:14px;border-radius:9px;background:currentColor"></i></span></div>`).join("")}
    <label style="display:grid;gap:.6rem;font-size:.875rem">Instant <input type="range" min="0" max="1000" value="380" style="width:100%;accent-color:currentColor"></label></div>`;
  const dots = [...host.querySelectorAll("i")];
  const knob = host.querySelector("input") as HTMLInputElement;
  const tweens = EASINGS.map((easing, i) =>
    new Tweenable().setConfig({
      from: { left: 0 },
      to: { left: 100 },
      duration: 1000,
      easing,
      render: ({ left }) => dots[i]?.style.setProperty("left", `calc((100% - 14px) * ${Number(left) / 100})`),
    }),
  );
  const show = () => tweens.forEach((t) => void t.seek(Number(knob.value)));
  knob.oninput = show;
  show();
  return () => {
    tweens.forEach((t) => t.stop());
    host.replaceChildren();
  };
}
