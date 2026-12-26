"use client";

import { useEffect, useImperativeHandle, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { measureLetters } from "@/lib/sillage/letters";

export interface WeightWaveProps extends Omit<ComponentProps<"span">, "children"> {
  /** Le texte. Une ligne courte : un titre, un nom. */
  text: string;
  /**
   * Graisse au repos, de 1 à 1000.
   * @default 300
   */
  light?: number;
  /**
   * Graisse sous le pointeur.
   * @default 900
   */
  heavy?: number;
  /**
   * Portée, en hauteurs de lettre.
   * @default 1.4
   */
  reach?: number;
  /**
   * Une vague traverse le texte, une seule fois, quand il apparaît à l'écran.
   * @default true
   */
  sweep?: boolean;
  className?: string;
}

/** Place restante et vitesse d'approche : l'encre suit le pointeur avec un léger retard, comme une matière. */
const FOLLOW = 0.2;
const SWEEP = 1100;

/** La graisse suit le pointeur. Chaque lettre garde sa largeur exacte : elle s'épaissit sur place, la ligne ne bouge pas d'un pixel. */
export function WeightWave({ text, light = 300, heavy = 900, reach = 1.4, sweep = true, className = "", style, ref, ...rest }: WeightWaveProps) {
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const real = useRef<HTMLSpanElement>(null);
  const stage = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(root);

  useEffect(() => {
    const [host, words, over] = [root.current, real.current, stage.current];
    if (!host || !words || !over || reduced) return;
    let cells: { el: HTMLElement; x: number; y: number; grow: number; weight: number }[] = [];
    let size = 16;
    let frame = 0;
    let started = 0;
    const aim = { x: 0, y: 0, on: false };
    const ink = { x: 0, y: 0, force: 0 };

    /** Des copies des lettres, posées exactement sur les vraies, et combien chacune s'élargirait en gras. */
    const build = () => {
      size = Number.parseFloat(getComputedStyle(host).fontSize) || 16;
      const letters = measureLetters(words, host);
      const ruler = document.createElement("span");
      ruler.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
      const kinds = [...new Set(letters.map((l) => l.text))];
      const probes = kinds.map((kind) => [light, heavy].map((weight) => {
        const probe = document.createElement("span");
        probe.textContent = kind;
        probe.style.cssText = `display:inline-block;font-weight:${weight}`;
        ruler.append(probe);
        return probe;
      }));
      over.replaceChildren(ruler);
      const grow = new Map(kinds.map((kind, i) => [kind, (probes[i]?.[1]?.getBoundingClientRect().width ?? 1) / (probes[i]?.[0]?.getBoundingClientRect().width || 1)]));
      cells = letters.map((l) => {
        const el = document.createElement("span");
        el.textContent = l.text;
        el.style.cssText = `position:absolute;white-space:pre;left:${l.left}px;top:${l.top}px;line-height:${l.height}px;transform-origin:0 50%`;
        return { el, x: l.left + l.width / 2, y: l.top + l.height / 2, grow: grow.get(l.text) ?? 1, weight: light };
      });
      over.replaceChildren(...cells.map((c) => c.el));
      words.style.color = "transparent";
    };
    const rest = () => {
      cells = [];
      over.replaceChildren();
      words.style.removeProperty("color");
    };
    const paint = (forceOf: (cell: (typeof cells)[number], rank: number) => number) => {
      cells.forEach((cell, i) => {
        const force = forceOf(cell, i);
        const weight = Math.round(light + (heavy - light) * force);
        if (Math.abs(weight - cell.weight) < 3 && weight !== light) return;
        cell.weight = weight;
        cell.el.style.fontWeight = String(weight);
        // Plus grasse, la lettre serait plus large : on la resserre d'autant.
        cell.el.style.transform = `scaleX(${(1 / (1 + (cell.grow - 1) * force)).toFixed(4)})`;
      });
    };
    const near = (cell: { x: number; y: number }) => ink.force * Math.exp(-((Math.hypot(cell.x - ink.x, (cell.y - ink.y) * 1.3) / (reach * size)) ** 2));
    const run = (now: number) => {
      if (started) {
        const t = (now - started) / SWEEP;
        const wide = Math.max(3, cells.length * 0.12);
        if (t >= 1) started = 0;
        else {
          const head = -2 * wide + (cells.length + 4 * wide) * t;
          paint((_, i) => Math.exp(-(((i - head) / wide) ** 2)));
        }
      } else {
        ink.x += (aim.x - ink.x) * FOLLOW;
        ink.y += (aim.y - ink.y) * FOLLOW;
        ink.force += ((aim.on ? 1 : 0) - ink.force) * (aim.on ? 0.16 : 0.1);
        paint(near);
        if (!aim.on && ink.force < 0.01) {
          frame = 0;
          ink.force = 0;
          return rest();
        }
      }
      frame = requestAnimationFrame(run);
    };
    const start = () => {
      if (frame) return;
      build();
      frame = requestAnimationFrame(run);
    };

    const move = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const scale = box.width / (host.offsetWidth || 1) || 1;
      aim.x = (e.clientX - box.left) / scale;
      aim.y = (e.clientY - box.top) / scale;
      // L'encre naît sous le pointeur, elle n'arrive pas de l'autre bout de la ligne.
      if (ink.force < 0.05) Object.assign(ink, { x: aim.x, y: aim.y });
      aim.on = true;
      start();
    };
    const leave = () => void (aim.on = false);
    const gone = new AbortController();
    const { signal } = gone;
    host.addEventListener("pointermove", move, { signal });
    host.addEventListener("pointerdown", move, { signal });
    host.addEventListener("pointerleave", leave, { signal });
    host.addEventListener("pointercancel", leave, { signal });
    // Une souris qui relâche survole encore ; un doigt levé n'est plus là.
    host.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && leave(), { signal });
    // Un texte qui change de largeur change de lignes : les copies ne seraient plus au bon endroit.
    let wide = host.offsetWidth;
    const resize = new ResizeObserver(() => {
      if (host.offsetWidth === wide) return;
      wide = host.offsetWidth;
      if (cells.length) build();
    });
    resize.observe(host);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        void document.fonts.ready.then(() => {
          if (!host.isConnected || aim.on) return;
          started = performance.now();
          start();
        });
      },
      { threshold: 0.6 },
    );
    if (sweep) seen.observe(host);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      gone.abort();
      rest();
    };
  }, [text, light, heavy, reach, sweep, reduced]);

  return (
    <span {...rest} ref={root} className={`[:where(&)]:relative inline-block ${className}`} style={{ fontWeight: light, ...style }}>
      <span ref={real}>{text}</span>
      <span ref={stage} aria-hidden="true" className="pointer-events-none absolute inset-0 select-none" />
    </span>
  );
}
