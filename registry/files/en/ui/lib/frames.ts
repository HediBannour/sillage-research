/**
 * frames: a frame loop for what moves without a canvas.
 * It stops when the element leaves the screen and resumes where it was, without catching up on lost time.
 */

/** Calls `draw` on every frame while `el` is visible: seconds since the last one, then since the start. The returned function stops everything. */
export function whileSeen(el: Element, draw: (delta: number, time: number) => void): () => void {
  let frame = 0;
  let last = 0;
  let time = 0;
  const tick = (now: number) => {
    const delta = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    time += delta;
    frame = requestAnimationFrame(tick);
    draw(delta, time);
  };
  const seen = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (entries.at(-1)?.isIntersecting) frame = requestAnimationFrame(tick);
  });
  seen.observe(el);
  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
  };
}
