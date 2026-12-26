/**
 * frames : une boucle d'images pour ce qui bouge sans canvas.
 * Elle s'arrête quand l'élément sort de l'écran et reprend où elle en était, sans rattraper le temps perdu.
 */

/** Appelle `draw` à chaque image tant que `el` est visible : secondes écoulées depuis la dernière, puis depuis le début. La fonction rendue arrête tout. */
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
