/** A tail follows the pointer. Each point has its own inertia: the next one takes longer than the previous one. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { default: Ola } = await import("ola");
  host.innerHTML = `<canvas role="img" aria-label="A tail of points that follows the pointer" style="display:block;width:100%;height:100%;touch-action:pan-y"></canvas>`;
  const canvas = host.firstElementChild as HTMLCanvasElement;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const ratio = Math.min(devicePixelRatio, 2);
  const [w, h] = [host.clientWidth, host.clientHeight];
  [canvas.width, canvas.height] = [w * ratio, h * ratio];
  pen.scale(ratio, ratio);
  const ink = getComputedStyle(host).color;
  // The second number is the catch-up time. It makes all the inertia, without a spring to tune.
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
    // Ola reads the values when they are asked for: setting the target is enough.
    for (const dot of tail) dot.set({ x: e.clientX - box.left, y: e.clientY - box.top });
  };
  return () => {
    cancelAnimationFrame(frame);
    host.replaceChildren();
  };
}
