/** Un autocollant à fond transparent. Le GIF n'a qu'un seul niveau de transparence : le contour est donc dessiné net. */
const SIDE = 200;

export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { GIFEncoder, applyPalette, quantize } = await import("gifenc");
  const canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
  const pen = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  const gif = GIFEncoder();
  const frames = 24;
  for (let i = 0; i < frames; i++) {
    const wave = Math.sin((i / frames) * Math.PI * 2);
    pen.clearRect(0, 0, SIDE, SIDE);
    pen.save();
    pen.translate(SIDE / 2, SIDE / 2 + 12);
    pen.rotate(wave * 0.16);
    // Une étiquette et son trou, balancés au bout d'un fil.
    pen.fillStyle = "#ffb14a";
    pen.beginPath();
    pen.roundRect(-52, -46, 104, 104, 16);
    pen.fill();
    pen.fillStyle = "#2a1410";
    pen.beginPath();
    pen.arc(0, -28, 8, 0, 7);
    pen.fill();
    pen.font = "600 40px system-ui, sans-serif";
    pen.textAlign = "center";
    pen.fillText("−20", 0, 32);
    pen.restore();
    const { data } = pen.getImageData(0, 0, SIDE, SIDE);
    const palette = quantize(data, 24, { format: "rgba4444", oneBitAlpha: true });
    const hole = palette.findIndex((c) => c[3] === 0);
    gif.writeFrame(applyPalette(data, palette, "rgba4444"), SIDE, SIDE, { palette, delay: 50, transparent: hole >= 0, transparentIndex: Math.max(0, hole) });
  }
  gif.finish();
  const file = new Blob([gif.bytes()], { type: "image/gif" });
  const address = URL.createObjectURL(file);
  // Un GIF ne sait pas s'arrêter : en mouvement réduit, on montre sa dernière image.
  const shown = still ? canvas.toDataURL() : address;
  host.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;gap:1.5rem;margin:auto">
    ${["#0b0b0d", "#235a87", "#f5f5f7"].map((back) => `<div style="border-radius:14px;background:${back};border:1px solid color-mix(in oklab,currentColor 15%,transparent)"><img src="${shown}" alt="" style="width:min(9rem,24vw)"></div>`).join("")}</div>
    <p style="margin-top:1rem;text-align:center;font-size:.875rem;opacity:.7">${frames} images, ${Math.round(file.size / 1024)} Ko, le même fichier sur trois fonds.${still ? " Arrêté, car votre système demande moins de mouvement." : ""}</p>`;
  return () => {
    URL.revokeObjectURL(address);
    host.replaceChildren();
  };
}
