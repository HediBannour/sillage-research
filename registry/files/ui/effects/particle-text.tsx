"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d } from "@/lib/sillage/canvas-surface";
import { measureLetters } from "@/lib/sillage/letters";

export interface ParticleTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** Le texte, court et grand : un titre, un nom, un chiffre. Le changer envoie les points dessiner le suivant. */
  text: string;
  /**
   * Écart entre deux points, en pixels. Plus il est petit, plus le mot est net.
   * @default 4
   */
  gap?: number;
  /**
   * Rayon que le pointeur écarte, en pixels. 0 : les points ne réagissent pas.
   * @default 72
   */
  reach?: number;
  /**
   * Raideur du retour, de 0 (les points flottent) à 1 (ils claquent).
   * @default 0.4
   */
  snap?: number;
  /**
   * Un souffle traverse le mot, une seule fois, quand il apparaît à l'écran.
   * @default true
   */
  sweep?: boolean;
  className?: string;
}

/** Ce que l'on retient d'un point : place, vitesse, but, taille, taille voulue. */
const STRIDE = 8;
/** Au-delà, le mot coûterait plus qu'il ne montre : ses points s'écartent un peu. */
const MOST = 9000;
/** Pas de calcul, en secondes : le même à 60 et à 120 images par seconde. */
const STEP = 1 / 120;
const SWEEP = 1.1;

/**
 * Donne un but à chaque point. `goals` : trois nombres par place à prendre, x, y et taille.
 * Trop de points : deux visent la même place, et le second s'y efface. Pas assez : les nouveaux naissent sur ceux qui existent.
 */
export function retarget(points: Float32Array, goals: Float32Array): Float32Array<ArrayBuffer> {
  const [had, want] = [points.length / STRIDE, goals.length / 3];
  const count = want && Math.max(had, want);
  const next = new Float32Array(count * STRIDE);
  for (let i = 0; i < count; i++) {
    // Les deux listes vont de gauche à droite : chacun prend la place de même rang, les trajets ne se croisent presque pas.
    const from = Math.floor((i * had) / count) * STRIDE;
    const to = Math.floor((i * want) / count) * 3;
    const twin = i > 0 && to === Math.floor(((i - 1) * want) / count) * 3;
    const [x, y, size] = [goals[to] ?? 0, goals[to + 1] ?? 0, goals[to + 2] ?? 0];
    next.set(had ? points.subarray(from, from + 4) : [x, y, 0, 0], i * STRIDE);
    next.set([x, y, had ? (points[from + 6] ?? 0) : size, twin ? 0 : size], i * STRIDE + 4);
  }
  return next;
}

/** Lit le mot tel que le navigateur le dessine, et rend un point par case : x, y et taille, de gauche à droite. */
function sample(words: HTMLElement, host: HTMLElement, gap: number): Float32Array {
  const style = getComputedStyle(words);
  const size = Number.parseFloat(style.fontSize) || 16;
  const pad = Math.ceil(size * 0.4);
  // Quatre mesures par case : un point à cheval sur le bord d'une lettre est plus petit, et la courbe reste ronde.
  const fine = 4 / gap;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((host.offsetWidth + pad * 2) * fine);
  canvas.height = Math.ceil((host.offsetHeight + pad * 2) * fine);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context || !canvas.width || !canvas.height) return new Float32Array();
  context.setTransform(fine, 0, 0, fine, pad * fine, pad * fine);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const upper = style.textTransform === "uppercase";
  for (const letter of measureLetters(words, host)) {
    const text = upper ? letter.text.toLocaleUpperCase() : letter.text;
    const { fontBoundingBoxAscent: rise, fontBoundingBoxDescent: drop } = context.measureText(text);
    context.fillText(text, letter.left, letter.top + (letter.height + rise - drop) / 2);
  }
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const found: number[] = [];
  for (let x = 0; x + 4 <= width; x += 4) {
    for (let y = 0; y + 4 <= height; y += 4) {
      let ink = 0;
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) ink += data[((y + row) * width + x + col) * 4 + 3] ?? 0;
      const share = ink / 4080;
      if (share > 0.14) found.push((x + 2) / fine - pad, (y + 2) / fine - pad, gap * 0.42 * Math.sqrt(share));
    }
  }
  const count = found.length / 3;
  return count > MOST ? sample(words, host, gap * Math.sqrt(count / MOST) * 1.02) : Float32Array.from(found);
}

/** Un mot fait de points. Le pointeur les écarte, ils reviennent ; le mot change, ils vont dessiner le suivant. */
export function ParticleText({ text, gap = 4, reach = 72, snap = 0.4, sweep = true, className = "", ref, ...rest }: ParticleTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const real = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(root);
  const options = useRef({ gap, reach, snap });
  const build = useRef<() => void>(undefined);

  useEffect(() => {
    options.current = { gap, reach, snap };
  }, [gap, reach, snap]);

  useEffect(() => {
    const [host, words, over] = [root.current, real.current, stage.current];
    if (!host || !words || !over) return;
    let points = new Float32Array();
    let gone = false;
    let ready = false;
    let started = -1;
    let left = 0;
    let top = 0;
    let place = { x: host.offsetLeft, y: host.offsetTop };
    const hand = { x: 0, y: 0, vx: 0, vy: 0, on: 0, over: false };

    /** Écarte, retient, ramène. Rend vrai tant que quelque chose bouge encore. */
    const move = (delta: number) => {
      const far = options.current.reach;
      const pull = 50 + 330 * Math.max(0, Math.min(1, options.current.snap)) ** 1.4;
      const drag = 1.2 * Math.sqrt(pull);
      hand.on += ((hand.over || started >= 0 ? 1 : 0) - hand.on) * Math.min(1, delta * 16);
      let restless = false;
      for (let i = 0, n = 0; i < points.length; i += STRIDE, n++) {
        let x = points[i] ?? 0;
        let y = points[i + 1] ?? 0;
        let vx = points[i + 2] ?? 0;
        let vy = points[i + 3] ?? 0;
        const tx = points[i + 4] ?? 0;
        const ty = points[i + 5] ?? 0;
        const full = points[i + 7] ?? 0;
        // Chaque point a sa souplesse : ils n'arrivent pas tous ensemble, comme du sable.
        const own = pull * (0.6 + 0.8 * ((n * 0.618034) % 1));
        for (let time = delta; time > 0; time -= STEP) {
          let ax = (tx - x) * own - vx * drag;
          let ay = (ty - y) * own - vy * drag;
          const dx = x - hand.x;
          const dy = y - hand.y;
          const away = Math.sqrt(dx * dx + dy * dy) || 1;
          if (hand.on > 0.01 && away < far) {
            const push = (1 - away / far) ** 2 * hand.on;
            const force = (push * pull * far * 1.1) / away;
            // Le pointeur écarte, et entraîne un peu dans son sens : on sent la main passer.
            ax += dx * force + hand.vx * push * 26;
            ay += dy * force + hand.vy * push * 26;
          }
          vx += ax * STEP;
          vy += ay * STEP;
          x += vx * STEP;
          y += vy * STEP;
        }
        const size = (points[i + 6] ?? 0) + (full - (points[i + 6] ?? 0)) * Math.min(1, delta * 9);
        restless ||= Math.abs(tx - x) + Math.abs(ty - y) > 0.08 || Math.abs(vx) + Math.abs(vy) > 1.5 || Math.abs(full - size) > 0.02;
        points[i] = x;
        points[i + 1] = y;
        points[i + 2] = vx;
        points[i + 3] = vy;
        points[i + 6] = size;
      }
      hand.vx *= 0.8;
      hand.vy *= 0.8;
      return restless || hand.over || started >= 0 || hand.on > 0.02;
    };

    // Le cadre dépasse du mot pour laisser partir les points, mais jamais de la page : elle ne doit pas se mettre à défiler.
    const surround = () => {
      const box = host.getBoundingClientRect();
      const room = Math.ceil(Math.min(options.current.reach, box.height * 0.6));
      const side = (free: number) => Math.max(0, Math.min(room, Math.floor(free)));
      [left, top] = [side(box.left), room];
      over.style.inset = `${-room}px ${-side(document.documentElement.clientWidth - box.right)}px ${-room}px ${-left}px`;
    };
    surround();
    const surface = mountCanvas2d(over, {
      // La couleur du texte lui-même : elle suit la classe posée sur le mot.
      colors: ["--sr-point"],
      draw: (context, { width, height, dpr, delta, colors }) => {
        if (!ready || !points.length) return false;
        words.style.color = "transparent";
        if (started >= 0) {
          started += delta;
          const span = host.offsetWidth + options.current.reach * 2;
          hand.vx = span / SWEEP;
          Object.assign(hand, { x: (started / SWEEP) * span - options.current.reach, y: host.offsetHeight / 2 });
          if (started > SWEEP) started = -1;
        }
        const more = !reduced && move(delta);
        const [r, g, b, a] = colors[0] ?? [1, 1, 1, 1];
        context.fillStyle = `rgb(${[r, g, b].map((c) => Math.round(c * 255)).join(" ")})`;
        const soft = 14 * dpr;
        for (let i = 0; i < points.length; i += STRIDE) {
          const [x, y, size] = [((points[i] ?? 0) + left) * dpr, ((points[i + 1] ?? 0) + top) * dpr, (points[i + 6] ?? 0) * dpr];
          // Un point projeté hors du cadre s'efface avant d'en toucher le bord.
          const edge = Math.min(x, y, width - x, height - y) / soft;
          if (edge <= 0 || size < 0.15) continue;
          context.globalAlpha = Math.min(1, edge) * a;
          if (size < 1.1) context.fillRect(x - size, y - size, size * 2, size * 2);
          else {
            context.beginPath();
            context.arc(x, y, size, 0, Math.PI * 2);
            context.fill();
          }
        }
        // Arrivés, les points en trop ne servent plus : le prochain mot repart du juste compte.
        if (!more) points = points.filter((_, n) => (points[n - (n % STRIDE) + 7] ?? 0) > 0);
        return more;
      },
    });
    if (!surface) return;

    const measure = () => {
      if (gone) return;
      surround();
      // Centré, le mot se déplace quand il change de longueur : ses points partent de là où on les voit.
      const now = { x: host.offsetLeft, y: host.offsetTop };
      for (let i = 0; i < points.length; i += STRIDE) {
        points[i] = (points[i] ?? 0) + place.x - now.x;
        points[i + 1] = (points[i + 1] ?? 0) + place.y - now.y;
      }
      place = now;
      points = retarget(points, sample(words, host, Math.max(2, options.current.gap)));
      // En mouvement réduit, chacun est déjà arrivé.
      for (let i = 0; reduced && i < points.length; i += STRIDE) {
        const [x = 0, y = 0, , full = 0] = points.subarray(i + 4, i + 8);
        points.set([x, y, 0, 0, x, y, full, full], i);
      }
      ready = true;
      if (!points.length) words.style.removeProperty("color");
      surface.invalidate();
    };
    // Mesuré avant l'arrivée de la police, le mot serait dessiné dans une autre.
    build.current = () => void document.fonts.ready.then(measure);

    const resize = new ResizeObserver(() => ready && measure());
    resize.observe(host);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        void document.fonts.ready.then(() => {
          if (gone || hand.over) return;
          started = 0;
          surface.invalidate();
        });
      },
      { threshold: 0.6 },
    );
    if (sweep && !reduced) seen.observe(host);

    const listen = new AbortController();
    const { signal } = listen;
    const touch = (e: PointerEvent) => {
      if (options.current.reach <= 0) return;
      const box = host.getBoundingClientRect();
      const scale = box.width / (host.offsetWidth || 1) || 1;
      const to = { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
      if (hand.over) Object.assign(hand, { vx: (to.x - hand.x) * 30, vy: (to.y - hand.y) * 30 });
      Object.assign(hand, to, { over: true });
      started = -1;
      surface.invalidate();
    };
    const leave = () => (hand.over = false);
    if (!reduced) {
      host.addEventListener("pointermove", touch, { signal });
      host.addEventListener("pointerdown", touch, { signal });
      host.addEventListener("pointerleave", leave, { signal });
      host.addEventListener("pointercancel", leave, { signal });
      // Une souris qui relâche survole encore ; un doigt levé n'est plus là.
      host.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && leave(), { signal });
    }
    return () => {
      gone = true;
      listen.abort();
      resize.disconnect();
      seen.disconnect();
      surface.destroy();
      build.current = undefined;
      words.style.removeProperty("color");
    };
  }, [reduced, sweep]);

  useEffect(() => build.current?.(), [text, gap, reach, reduced, sweep]);

  return (
    <span {...rest} ref={root} className={`[:where(&)]:relative inline-block ${className}`}>
      <span ref={real}>{text}</span>
      <span ref={stage} aria-hidden="true" className="pointer-events-none absolute inset-0 [--sr-point:currentColor] forced-colors:hidden" />
    </span>
  );
}
