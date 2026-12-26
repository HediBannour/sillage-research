/**
 * spring: a spring calculated frame by frame, which starts with the momentum of the finger.
 * A CSS curve always starts from a standstill; here, letting go fast and letting go slowly give two different movements.
 */
export interface SpringOptions {
  from: number;
  to: number;
  /** Momentum at the start, in units per second. */
  velocity?: number;
  /** The stiffer it is, the faster it goes. 320 by default. */
  stiffness?: number;
  /** 1: no bounce. 0.8: a slight overshoot. */
  damping?: number;
  onFrame: (value: number) => void;
  onRest?: () => void;
}

/** Launches the spring. The function returned stops it where it is. */
export function spring({ from, to, velocity = 0, stiffness = 320, damping = 0.86, onFrame, onRest }: SpringOptions): () => void {
  let value = from;
  let speed = velocity;
  let last = 0;
  let frame = 0;
  const drag = 2 * damping * Math.sqrt(stiffness);
  const tick = (now: number) => {
    // Short, fixed steps: the movement is the same at 60 and at 120 frames per second.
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
