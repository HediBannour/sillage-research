/** Une boucle dessinée sur un canvas devient un GIF, dans la page, sans serveur. */
const [SIDE, FRAMES] = [240, 48];

function draw(pen: CanvasRenderingContext2D, turn: number): void {
  pen.fillStyle = "#08080a";
  pen.fillRect(0, 0, SIDE, SIDE);
  pen.strokeStyle = "#f5f5f7";
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const beat = 0.5 + 0.5 * Math.sin((turn + i / 9) * Math.PI * 2);
    pen.globalAlpha = 0.25 + beat * 0.75;
    pen.lineWidth = 2 + beat * 3;
    pen.beginPath();
    pen.moveTo(SIDE / 2 + Math.cos(angle) * 34, SIDE / 2 + Math.sin(angle) * 34);
    pen.lineTo(SIDE / 2 + Math.cos(angle) * (52 + beat * 38), SIDE / 2 + Math.sin(angle) * (52 + beat * 38));
    pen.stroke();
  }
  pen.globalAlpha = 1;
}

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  host.innerHTML = `<div style="display:flex;flex-wrap:wrap;justify-content:center;align-items:end;gap:2rem;margin:auto">
    <figure style="display:grid;gap:.6rem"><canvas width="${SIDE}" height="${SIDE}" style="width:11rem;border-radius:12px"></canvas><figcaption style="font-size:.875rem;opacity:.7">Canvas</figcaption></figure>
    <figure style="display:grid;gap:.6rem"><div data-out style="display:grid;place-items:center;width:11rem;height:11rem;border:1px dashed color-mix(in oklab,currentColor 25%,transparent);border-radius:12px;overflow:hidden"><button type="button" style="min-height:2.5rem;padding-inline:1rem;border-radius:8px;background:#f5f5f7;color:#050505;font-size:.875rem;font-weight:500">Encoder</button></div><figcaption style="font-size:.875rem;opacity:.7"><span role="status">GIF</span></figcaption></figure></div>`;
  const canvas = host.querySelector("canvas") as HTMLCanvasElement;
  const pen = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  const out = host.querySelector("[data-out]") as HTMLElement;
  const say = host.querySelector("[role=status]") as HTMLElement;
  let frame = 0;
  let address = "";
  const loop = (time: number) => {
    draw(pen, (time / 1600) % 1);
    frame = requestAnimationFrame(loop);
  };
  if (still) draw(pen, 0.2);
  else frame = requestAnimationFrame(loop);

  (host.querySelector("button") as HTMLButtonElement).onclick = async () => {
    const { GIFEncoder, applyPalette, quantize } = await import("gifenc");
    const page = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
    const ink = page.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    const gif = GIFEncoder();
    draw(ink, 0.25);
    // Une seule palette, prise sur une image représentative : le fichier est plus petit et les couleurs ne scintillent pas.
    const palette = quantize(ink.getImageData(0, 0, SIDE, SIDE).data, 32);
    for (let i = 0; i < FRAMES; i++) {
      draw(ink, i / FRAMES);
      gif.writeFrame(applyPalette(ink.getImageData(0, 0, SIDE, SIDE).data, palette), SIDE, SIDE, { palette: i === 0 ? palette : undefined, delay: 1600 / FRAMES });
      // On rend la main au navigateur : la page ne se fige pas.
      if (i % 8 === 7) {
        say.textContent = `${Math.round(((i + 1) / FRAMES) * 100)} %`;
        await new Promise((next) => setTimeout(next));
      }
    }
    gif.finish();
    const file = new Blob([gif.bytes()], { type: "image/gif" });
    address = URL.createObjectURL(file);
    out.innerHTML = `<img src="${address}" alt="La boucle, encodée en GIF" style="width:100%">`;
    say.innerHTML = `GIF, ${Math.round(file.size / 1024)} Ko. <a href="${address}" download="boucle.gif" style="text-decoration:underline">Télécharger</a>`;
  };
  return () => {
    cancelAnimationFrame(frame);
    if (address) URL.revokeObjectURL(address);
    host.replaceChildren();
  };
}
