/** Des lignes d'eau qui respirent. Chaque sommet est un point que l'on déplace, le moteur redessine. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { default: Two } = await import("two.js");
  const ink = getComputedStyle(host).color;
  const two = new Two({ type: Two.Types.canvas, width: host.clientWidth, height: host.clientHeight, ratio: Math.min(devicePixelRatio, 2) }).appendTo(host);
  const [rows, columns] = [16, 22];
  const lines = Array.from({ length: rows }, (_, r) => {
    const y = (two.height / (rows + 1)) * (r + 1);
    const points = Array.from({ length: columns + 1 }, (_, c) => new Two.Anchor((two.width / columns) * c, y));
    const line = new Two.Path(points, false, true);
    line.noFill();
    line.stroke = ink;
    line.linewidth = 1;
    line.opacity = 0.2 + (r / rows) * 0.7;
    two.add(line);
    return line;
  });
  let pull = two.width / 2;
  const swell = (frame: number) =>
    lines.forEach((line, r) => {
      const base = (two.height / (rows + 1)) * (r + 1);
      line.vertices.forEach((v) => {
        // La houle monte près du pointeur et s'efface sur les bords.
        const near = Math.exp(-(((v.x - pull) / (two.width * 0.22)) ** 2));
        v.y = base - Math.sin(v.x / 46 + frame / 48 + r * 0.42) * (3 + near * 13);
      });
    });
  swell(0);
  two.update();
  host.onpointermove = (e) => {
    pull += (e.clientX - host.getBoundingClientRect().left - pull) * 0.2;
  };
  if (!still) two.bind("update", swell).play();
  return () => {
    two.pause();
    two.unbind("update", swell);
    host.onpointermove = null;
    host.replaceChildren();
  };
}
