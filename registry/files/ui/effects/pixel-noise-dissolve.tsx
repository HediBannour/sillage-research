"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface PixelNoiseDissolveProps extends Omit<ComponentProps<"div">, "children"> {
  /** Ce qui identifie l'état affiché. Quand il change, l'ancien contenu se dissout dans le nouveau. */
  state: string;
  children: ReactNode;
  /**
   * Taille d'un grain, en pixels.
   * @default 6
   */
  grain?: number;
  /**
   * Durée, en millisecondes.
   * @default 620
   */
  duration?: number;
  /**
   * Regroupement des grains, de 0 (sable) à 1 (nuages).
   * @default 0.5
   */
  cluster?: number;
  /** Appelé quand il ne reste plus rien de l'ancien état. */
  onDone?: () => void;
  className?: string;
}

/** Étapes de la dissolution : assez pour être fluide, assez peu pour garder le grain net. */
const STEPS = 14;
const SIDE = 48;

/** Bruit lissé qui se répète sans couture tous les `SIDE` grains. */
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

/** Une planche de masques empilés : à l'étape n, il reste les grains dont le rang dépasse n. */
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
  // Le rang, et non la valeur : chaque étape retire le même nombre de grains.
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

/** Remplace un contenu par un autre, grain par grain. Fonctionne avec du texte, une image ou une interface entière. */
export function PixelNoiseDissolve({ state, children, grain = 6, duration = 620, cluster = 0.5, onDone, className = "", ref, ...rest }: PixelNoiseDissolveProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const ghost = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(host);
  const [now, setNow] = useState<{ state: string; children: ReactNode }>({ state, children });
  const [old, setOld] = useState<ReactNode>(null);
  const done = useRef(onDone);

  // Changement d'état pendant le rendu : l'ancien contenu est gardé, le nouveau prend sa place sans image vide.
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
    // Une grande surface prend des grains plus gros : la planche garde une taille raisonnable.
    // La taille de l'élément, et non celle qu'on lui voit : le masque se compte avant la réduction d'un parent.
    const { offsetWidth: width, offsetHeight: height } = el;
    const side = Math.max(grain, 1, Math.sqrt((width * height * STEPS) / 1.5e6));
    const [cols, rows] = [Math.max(1, Math.ceil(width / side)), Math.max(1, Math.ceil(height / side))];
    const strip = new Image();
    strip.src = maskStrip(cols, rows, Math.max(0, Math.min(1, cluster)));
    // La planche est décodée avant d'être posée : sinon l'ancien contenu disparaîtrait d'un coup.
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
