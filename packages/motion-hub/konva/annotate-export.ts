/** Une flèche et une note posées sur une image, puis exportées en PNG à la taille d'origine. */
export async function mount(host: HTMLElement): Promise<() => void> {
  const { default: Konva } = await import("konva");
  host.innerHTML = `<div style="position:absolute;inset:0"></div><button type="button" style="position:absolute;right:1rem;bottom:1rem;min-height:2.5rem;padding-inline:1rem;border-radius:8px;background:#f5f5f7;color:#050505;font-size:.875rem;font-weight:500">Exporter en PNG</button>`;
  host.style.position = "relative";
  const stage = new Konva.Stage({ container: host.firstElementChild as HTMLDivElement, width: host.clientWidth, height: host.clientHeight });
  const [w, h] = [stage.width(), stage.height()];
  const layer = new Konva.Layer();
  stage.add(layer);
  layer.add(
    new Konva.Rect({ width: w, height: h, fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: h }, fillLinearGradientColorStops: [0, "#0b1018", 1, "#235a87"] }),
    new Konva.Line({ points: [0, 0.62, 0.14, 0.38, 0.24, 0.52, 0.42, 0.18, 0.56, 0.5, 0.68, 0.36, 0.84, 0.6, 1, 0.48, 1, 1, 0, 1].map((v, i) => v * (i % 2 ? h : w)), closed: true, fill: "#7fbde8" }),
    new Konva.Line({ points: [0, 0.84, 0.3, 0.6, 0.52, 0.82, 0.74, 0.62, 1, 0.86, 1, 1, 0, 1].map((v, i) => v * (i % 2 ? h : w)), closed: true, fill: "#0f2233" }),
  );
  const note = { x: w * 0.72, y: h * 0.2 };
  const target = { x: w * 0.42, y: h * 0.19 };
  const arrow = new Konva.Arrow({ points: [], stroke: "#fff0da", fill: "#fff0da", strokeWidth: 2, pointerLength: 9, pointerWidth: 8, tension: 0.4 });
  const label = new Konva.Label({ ...note, draggable: true });
  label.add(new Konva.Tag({ fill: "#fff0da", cornerRadius: 6 }), new Konva.Text({ text: "Sommet, 2 847 m", padding: 10, fontSize: 15, fontFamily: getComputedStyle(host).fontFamily, fill: "#0b1018" }));
  const tip = new Konva.Circle({ ...target, radius: 13, stroke: "#fff0da", strokeWidth: 1.5, fill: "rgba(255,240,218,.12)", draggable: true });
  const link = () => {
    const [from, to] = [label.position(), tip.position()];
    arrow.points([from.x - 6, from.y + 18, (from.x + to.x) / 2, Math.min(from.y, to.y) - 8, to.x + 16, to.y - 4]);
  };
  link();
  label.on("dragmove", link);
  tip.on("dragmove", link);
  layer.add(arrow, tip, label);
  const button = host.querySelector("button") as HTMLButtonElement;
  button.onclick = async () => {
    // pixelRatio agrandit le rendu vectoriel : le texte reste net, même sur une image deux fois plus grande.
    const file = (await stage.toBlob({ pixelRatio: 2 })) as Blob;
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "annotation.png" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    button.textContent = `Exporté, ${Math.round(file.size / 1024)} Ko`;
  };
  return () => {
    stage.destroy();
    host.replaceChildren();
  };
}
