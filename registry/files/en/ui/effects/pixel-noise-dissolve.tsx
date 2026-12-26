"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface PixelNoiseDissolveProps extends Omit<ComponentProps<"div">, "children"> {
  /** What identifies the state shown. When it changes, the old content dissolves into the new. */
  state: string;
  children: ReactNode;
  /**
   * Size of a grain, in pixels.
   * @default 6
   */
  grain?: number;
  /**
   * Duration, in milliseconds.
   * @default 620
   */
  duration?: number;
  /**
   * Grouping of the grains, from 0 (sand) to 1 (clouds).
   * @default 0.5
   */
  cluster?: number;
  /** Called when nothing is left of the old state. */
  onDone?: () => void;
  className?: string;
}

/** Steps of the dissolve: enough to be smooth, few enough to keep the grain sharp. */
const STEPS = 14;
const SIDE = 48;

/** Smoothed noise that repeats without a seam every `SIDE` grains. */
function smooth(x: number, y: number, cell: number, seed: Float32Array): number {
  const count = SIDE / cell;
  const at = (cx: number, cy: number) => seed[((cy + count) % count) * SIDE + ((cx + count) % count)] ?? 0;
  const [ix, iy] = [Math.floor(x / cell), Math.floor(y / cell)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [fx, fy] = [ease((x / cell) % 1), ease((y / cell) % 1)];
  const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
  const low = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
  return top * (1 - fy) + low * fy;
}

/** A strip of stacked masks: at step n, the grains whose rank is above n remain. */
function maskStrip(cols: number, rows: number, cluster: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows * STEPS;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const seed = Float32Array.from({ length: SIDE * SIDE }, () => Math.random());
  const value = Array.from({ length: SIDE * SIDE }, (_, i) => {
    const [x, y] = [i % SIDE, Math.floor(i / SIDE)];
    return (seed[i] ?? 0) * (1 - cluster * 0.86) + (smooth(x, y, 12, seed) * 0.7 + smooth(x, y, 6, seed) * 0.3) * cluster * 0.86;
  });
  // The rank, and not the value: each step removes the same number of grains.
  const until = new Uint8Array(SIDE * SIDE);
  value
    .map((_, i) => i)
    .sort((a, b) => (value[a] ?? 0) - (value[b] ?? 0))
    .forEach((cell, rank) => (until[cell] = Math.ceil((rank / value.length) * STEPS)));
  const image = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const last = until[(y % SIDE) * SIDE + (x % SIDE)] ?? 0;
      for (let step = 0; step < last; step++) image.data[((step * rows + y) * cols + x) * 4 + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Replaces one content with another, grain by grain. Works with text, an image or a whole interface. */
export function PixelNoiseDissolve({ state, children, grain = 6, duration = 620, cluster = 0.5, onDone, className = "", ref, ...rest }: PixelNoiseDissolveProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const ghost = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(host);
  const [now, setNow] = useState<{ state: string; children: ReactNode }>({ state, children });
  const [old, setOld] = useState<ReactNode>(null);
  const done = useRef(onDone);

  // State change during rendering: the old content is kept, the new one takes its place without an empty frame.
  if (now.state !== state) {
    setOld(now.children);
    setNow({ state, children });
  } else if (now.children !== children) {
    setNow({ state, children });
  }

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const el = ghost.current;
    if (!el || old === null) return;
    const finish = () => {
      setOld(null);
      done.current?.();
    };
    if (reduced) {
      finish();
      return;
    }
    let run: Animation | undefined;
    let stopped = false;
    // A large surface gets bigger grains: the sheet keeps a reasonable size.
    // The size of the element, not the one it appears to have: the mask is measured before a parent scales it down.
    const { offsetWidth: width, offsetHeight: height } = el;
    const side = Math.max(grain, 1, Math.sqrt((width * height * STEPS) / 1.5e6));
    const [cols, rows] = [Math.max(1, Math.ceil(width / side)), Math.max(1, Math.ceil(height / side))];
    const strip = new Image();
    strip.src = maskStrip(cols, rows, Math.max(0, Math.min(1, cluster)));
    // The strip is decoded before being set: otherwise the old content would disappear all at once.
    strip.decode().then(() => {
      if (stopped) return;
      Object.assign(el.style, { maskImage: `url(${strip.src})`, maskSize: `${cols * side}px ${rows * side * STEPS}px`, maskRepeat: "no-repeat", imageRendering: "pixelated" });
      run = el.animate({ maskPosition: ["0 0", `0 ${-rows * side * (STEPS - 1)}px`] }, { duration, easing: `steps(${STEPS}, jump-none)`, fill: "both" });
      run.finished.then(finish, () => undefined);
    }, finish);
    return () => {
      stopped = true;
      run?.cancel();
    };
  }, [old, state, reduced, grain, duration, cluster]);

  return (
    <div {...rest} ref={host} className={`[:where(&)]:relative grid ${className}`}>
      <div className="col-start-1 row-start-1 min-w-0">{children}</div>
      {old !== null && (
        <div ref={ghost} aria-hidden="true" inert className="pointer-events-none col-start-1 row-start-1 min-w-0">
          {old}
        </div>
      )}
    </div>
  );
}
