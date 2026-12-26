"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountCanvas2d } from "@/lib/sillage/canvas-surface";

export type RingState = "waiting" | "running" | "done" | "error";

export interface OrbitalRing {
  id: string;
  label: string;
  /** Avancement, de 0 à 1. */
  value: number;
  /** @default "running" */
  state?: RingState;
}

export interface OrbitalRingsProps extends Omit<ComponentProps<"div">, "children"> {
  /** De une à cinq tâches, de l'anneau intérieur à l'anneau extérieur. */
  rings: readonly OrbitalRing[];
  /** Ce que l'on suit : « Avancement du build ». Lu avant la liste. */
  label: string;
  /**
   * Écart d'inclinaison entre les anneaux : 0 les pose à plat, 1 les croise.
   * @default 0.6
   */
  spread?: number;
  /**
   * Vitesse de rotation. 0 l'arrête.
   * @default 1
   */
  speed?: number;
  /**
   * Affiche la liste des tâches à côté. Sans elle, l'avancement reste lu par les lecteurs d'écran.
   * @default true
   */
  legend?: boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS: Record<RingState, string> = { waiting: "en attente", running: "en cours", done: "terminé", error: "en erreur" };
const MAX = 5;
/** Une part entre 0 et 1. Un avancement sans total, 0 sur 0, compte zéro. */
const partOf = (value: number) => (value > 0 ? Math.min(1, value) : 0);
/** L'anneau se lit comme un cadran gradué, un trait tous les 7 px. Plus serrés, ils scintillent dès que l'anneau tourne. */
const GAP = 7;
const ticksFor = (radius: number) => Math.min(120, Math.max(30, Math.round((2 * Math.PI * radius) / GAP / 10) * 10));

/** Des anneaux qui tournent dans l'espace, un par tâche. La partie allumée est son avancement. */
export function OrbitalRings({ rings, label, spread = 0.6, speed = 1, legend = true, labels, locale = "fr-FR", className = "", ...rest }: OrbitalRingsProps) {
  const words = { ...LABELS, ...labels };
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const host = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(host);
  const latest = useRef({ rings, spread, speed });
  const wake = useRef<() => void>(undefined);

  useEffect(() => {
    latest.current = { rings, spread, speed };
    wake.current?.();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const shown: number[] = [];
    let angle = 0.4;
    const lean = { x: 0, y: 0 };
    const goal = { x: 0, y: 0 };
    const surface = mountCanvas2d(el, {
      colors: ["--sr-ink", "--sr-bad", "--sr-good"],
      draw: (context, { width, height, dpr, delta, colors }) => {
        const { rings: all, spread: open, speed: pace } = latest.current;
        const list = all.slice(0, MAX);
        const css = (i: number) => `rgb(${(colors[i] ?? [1, 1, 1]).slice(0, 3).map((c) => Math.round(c * 255)).join(" ")})`;
        angle += reduced ? 0 : delta * pace * 0.26;
        const ease = 1 - Math.exp(-delta * 6);
        lean.x += (goal.x - lean.x) * ease;
        lean.y += (goal.y - lean.y) * ease;
        context.clearRect(0, 0, width, height);
        const unit = Math.min(width, height) * 0.5 - 6 * dpr;
        let moving = false;
        list.forEach((ring, index) => {
          const target = partOf(ring.value);
          const from = shown[index] ?? (reduced ? target : 0);
          const value = reduced ? target : from + (target - from) * (1 - Math.exp(-delta * 4));
          shown[index] = Math.abs(target - value) < 0.0005 ? target : value;
          moving ||= shown[index] !== target;
          const radius = unit * 0.94 * (list.length > 1 ? 0.4 + (0.6 * index) / (list.length - 1) : 1);
          const tilt = 0.98 + lean.y * 0.25 + (index - (list.length - 1) / 2) * open * 0.3;
          const roll = -0.38 + lean.x * 0.25 + (index % 2 ? 1 : -1) * open * 0.24;
          const spin = angle * (index % 2 ? -0.7 : 1) * (1 - index * 0.12) + index * 1.9;
          const [ct, st, cr, sr] = [Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];
          /** Un point de l'anneau, à l'échelle `r`, projeté à l'écran. `z` va de -1 (loin) à 1 (près). */
          const at = (turn: number, r: number) => {
            const a = turn * Math.PI * 2 + spin;
            const [x, y0] = [Math.cos(a) * r, Math.sin(a) * r];
            const [y, z] = [y0 * ct, y0 * st];
            const scale = 1 / (1 - z * 0.24);
            return { x: width / 2 + (x * cr - y * sr) * radius * scale, y: height / 2 + (x * sr + y * cr) * radius * scale, z };
          };
          const state = ring.state ?? "running";
          const ticks = ticksFor(radius / dpr);
          for (let tick = 0; tick < ticks; tick++) {
            const turn = tick / ticks;
            const lit = turn < (shown[index] ?? 0) - 1e-6;
            const major = tick % 10 === 0;
            const outer = at(turn, 1);
            const inner = at(turn, 1 - ((lit ? 0.085 : major ? 0.05 : 0.026) * unit) / radius);
            const near = 0.5 + outer.z * 0.5;
            context.strokeStyle = css(lit && state === "error" ? 1 : 0);
            context.globalAlpha = lit ? 0.28 + near * 0.72 : 0.07 + near * (state === "waiting" ? 0.1 : 0.2);
            context.lineWidth = dpr * (lit ? 1 + near * 0.9 : 0.7 + near * 0.4);
            context.beginPath();
            context.moveTo(inner.x, inner.y);
            context.lineTo(outer.x, outer.y);
            context.stroke();
          }
          if (state === "waiting") return;
          // La tête de lecture : là où en est le travail. Un anneau plein pour une tâche finie.
          const head = at(shown[index] ?? 0, 1);
          const near = 0.5 + head.z * 0.5;
          context.globalAlpha = 0.45 + near * 0.55;
          context.fillStyle = css(state === "error" ? 1 : state === "done" ? 2 : 0);
          context.beginPath();
          context.arc(head.x, head.y, dpr * (2 + near * 2.2), 0, Math.PI * 2);
          context.fill();
        });
        context.globalAlpha = 1;
        const leaning = Math.abs(goal.x - lean.x) + Math.abs(goal.y - lean.y) > 0.004;
        const working = pace > 0 && list.some(({ state }) => (state ?? "running") === "running");
        return !reduced && (moving || leaning || working);
      },
    });
    wake.current = () => surface?.invalidate();
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      goal.x = ((e.clientX - box.left) / box.width) * 2 - 1;
      goal.y = ((e.clientY - box.top) / box.height) * 2 - 1;
      surface?.invalidate();
    };
    const leave = () => {
      goal.x = goal.y = 0;
      surface?.invalidate();
    };
    if (!reduced) {
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
    }
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      surface?.destroy();
    };
  }, [reduced]);

  return (
    <div {...rest} className={`flex flex-wrap items-center justify-center gap-x-10 gap-y-6 ${className}`}>
      <div ref={host} aria-hidden="true" className="relative aspect-square w-80 max-w-full" />
      <ul aria-label={label} className={legend ? "grid min-w-44 gap-3" : "sr-only"}>
        {rings.slice(0, MAX).map(({ id, label: name, value, state = "running" }) => (
          <li key={id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 text-(length:--sr-text-sm)/[1.45]">
            <span className={state === "waiting" ? "text-(--sr-ink-2)" : "text-(--sr-ink)"}>{name}</span>
            <bdi className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums">{percent.format(partOf(value))}</bdi>
            <span className={`text-(length:--sr-text-xs)/[1.4] ${state === "error" ? "text-(--sr-bad)" : state === "done" ? "text-(--sr-good)" : "text-(--sr-ink-2)"}`}>{words[state]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
