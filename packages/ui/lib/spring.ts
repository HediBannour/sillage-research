/**
 * spring : un ressort calculé image par image, qui part avec l'élan du doigt.
 * Une courbe CSS repart toujours de l'arrêt ; ici, lâcher vite et lâcher lentement donnent deux mouvements.
 */
export interface SpringOptions {
  from: number;
  to: number;
  /** Élan au départ, en unités par seconde. */
  velocity?: number;
  /** Plus il est raide, plus il est rapide. 320 par défaut. */
  stiffness?: number;
  /** 1 : aucun rebond. 0,8 : un léger dépassement. */
  damping?: number;
  onFrame: (value: number) => void;
  onRest?: () => void;
}

/** Lance le ressort. La fonction rendue l'arrête là où il est. */
export function spring({ from, to, velocity = 0, stiffness = 320, damping = 0.86, onFrame, onRest }: SpringOptions): () => void {
  let value = from;
  let speed = velocity;
  let last = 0;
  let frame = 0;
  const drag = 2 * damping * Math.sqrt(stiffness);
  const tick = (now: number) => {
    // Pas courts et fixes : le mouvement est le même à 60 et à 120 images par seconde.
    let left = Math.min(last ? (now - last) / 1000 : 1 / 60, 0.05);
    last = now;
    for (; left > 0; left -= 1 / 240) {
      speed += (stiffness * (to - value) - drag * speed) / 240;
      value += speed / 240;
    }
    if (Math.abs(to - value) < 0.4 && Math.abs(speed) < 12) {
      onFrame(to);
      onRest?.();
      return;
    }
    onFrame(value);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
