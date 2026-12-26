/** Un capteur envoie une mesure par seconde. En gris, ce qu'il envoie ; en trait plein, ce qu'on affiche. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { default: Ola } = await import("ola");
  host.innerHTML = `<div style="display:grid;gap:1rem;width:min(32rem,100%);margin:auto">
    <p style="display:flex;align-items:baseline;gap:.6rem"><strong style="font-size:2.6rem;font-weight:500;letter-spacing:-.03em;font-variant-numeric:tabular-nums">21,4 °C</strong><span style="opacity:.65">serre nord</span></p>
    <canvas role="img" aria-label="Température : mesures brutes et valeur lissée" style="display:block;width:100%;height:9rem"></canvas></div>`;
  const canvas = host.querySelector("canvas") as HTMLCanvasElement;
  const figure = host.querySelector("strong") as HTMLElement;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const ratio = Math.min(devicePixelRatio, 2);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  [canvas.width, canvas.height] = [w * ratio, h * ratio];
  pen.scale(ratio, ratio);
  const ink = getComputedStyle(host).color;
  const shown = Ola({ heat: 21.4 }, 900);
  let raw = 21.4;
  const past = Array.from({ length: Math.ceil(w / 2) }, () => ({ raw, soft: raw }));
  const at = (heat: number) => h - ((heat - 19) / 6) * h;
  const line = (read: (p: { raw: number; soft: number }) => number, alpha: number, width: number) => {
    pen.globalAlpha = alpha;
    pen.lineWidth = width;
    pen.beginPath();
    past.forEach((p, i) => pen.lineTo(i * 2, at(read(p))));
    pen.stroke();
  };
  const paint = () => {
    past.push({ raw, soft: shown.heat });
    past.shift();
    pen.clearRect(0, 0, w, h);
    pen.strokeStyle = ink;
    line((p) => p.raw, 0.3, 1);
    line((p) => p.soft, 1, 2);
    figure.textContent = `${shown.heat.toFixed(1).replace(".", ",")} °C`;
  };
  if (still) {
    paint();
    return () => host.replaceChildren();
  }
  const sensor = setInterval(() => {
    raw = Math.min(24.4, Math.max(19.6, raw + (Math.random() - 0.5) * 2.6));
    shown.heat = raw;
  }, 1000);
  let frame = requestAnimationFrame(function loop() {
    paint();
    frame = requestAnimationFrame(loop);
  });
  return () => {
    clearInterval(sensor);
    cancelAnimationFrame(frame);
    host.replaceChildren();
  };
}
