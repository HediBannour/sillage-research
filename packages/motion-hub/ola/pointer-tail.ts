/** Une traîne suit le pointeur. Chaque point a sa propre inertie : le suivant met plus de temps que le précédent. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { default: Ola } = await import("ola");
  host.innerHTML = `<canvas role="img" aria-label="Une traîne de points qui suit le pointeur" style="display:block;width:100%;height:100%;touch-action:pan-y"></canvas>`;
  const canvas = host.firstElementChild as HTMLCanvasElement;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const ratio = Math.min(devicePixelRatio, 2);
  const [w, h] = [host.clientWidth, host.clientHeight];
  [canvas.width, canvas.height] = [w * ratio, h * ratio];
  pen.scale(ratio, ratio);
  const ink = getComputedStyle(host).color;
  // Le second nombre est la durée de rattrapage. Il fait toute l'inertie, sans ressort à régler.
  const tail = Array.from({ length: 14 }, (_, i) => Ola({ x: w / 2 + i * 14 - 90, y: h / 2 + Math.sin(i / 2) * 26 }, 90 + i * 55));
  const paint = () => {
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = pen.strokeStyle = ink;
    tail.forEach((dot, i) => {
      const next = tail[i + 1];
      pen.globalAlpha = 1 - i / tail.length;
      pen.beginPath();
      pen.arc(dot.x, dot.y, 9 - i * 0.55, 0, 7);
      pen.fill();
      if (!next) return;
      pen.globalAlpha *= 0.4;
      pen.beginPath();
      pen.moveTo(dot.x, dot.y);
      pen.lineTo(next.x, next.y);
      pen.stroke();
    });
  };
  let frame = 0;
  const loop = () => {
    paint();
    frame = requestAnimationFrame(loop);
  };
  if (still) paint();
  else loop();
  canvas.onpointermove = (e) => {
    if (still) return;
    const box = canvas.getBoundingClientRect();
    // Ola lit les valeurs au moment où on les demande : il suffit de poser la cible.
    for (const dot of tail) dot.set({ x: e.clientX - box.left, y: e.clientY - box.top });
  };
  return () => {
    cancelAnimationFrame(frame);
    host.replaceChildren();
  };
}
