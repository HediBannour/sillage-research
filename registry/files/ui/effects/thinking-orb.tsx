"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

export type OrbState = "idle" | "listening" | "thinking" | "responding" | "done" | "error";

export interface ThinkingOrbProps extends Omit<ComponentProps<"span">, "children"> {
  /**
   * État de l'agent. Le relief dérive en `thinking` ; ses courbes viennent au centre en `listening`, en partent en `responding` ;
   * il se range en cercles en `done` et se fracture en `error`.
   * @default "idle"
   */
  state?: OrbState;
  /**
   * Diamètre en pixels. Le nombre de lignes de niveau s'y adapte.
   * @default 96
   */
  size?: number;
  /**
   * Affiche le libellé d'état à côté de l'orbe. Sinon, il reste lu par les lecteurs d'écran.
   * @default false
   */
  showLabel?: boolean;
  /** Textes d'état, à préciser au besoin (« Lit 14 fichiers »). */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS: Record<OrbState, string> = {
  idle: "En attente",
  listening: "Écoute",
  thinking: "Réfléchit",
  responding: "Répond",
  done: "Terminé",
  error: "Interrompu",
};

interface Pose {
  /** Dérive du relief. */
  flow: number;
  /** Rangement en cercles, de 0 à 1. */
  order: number;
  /** Décalage des deux plaques. */
  fault: number;
  /** Chaleur du remplissage. */
  heat: number;
  /** Courbes par seconde, vers le bord (positif) ou vers le centre. */
  wave: number;
}
const POSE: Record<OrbState, Pose> = {
  idle: { flow: 0, order: 0, fault: 0, heat: 0.12, wave: 0 },
  listening: { flow: 0.35, order: 0.72, fault: 0, heat: 0.6, wave: -0.9 },
  thinking: { flow: 1, order: 0, fault: 0, heat: 1, wave: 0 },
  responding: { flow: 0.5, order: 0.62, fault: 0, heat: 1, wave: 1.6 },
  done: { flow: 0, order: 1, fault: 0, heat: 0.55, wave: 0 },
  error: { flow: 0, order: 0, fault: 1, heat: 0.7, wave: 0 },
};
const BUSY = new Set<OrbState>(["listening", "thinking", "responding"]);

/** Chaque état a sa température : la plus basse, puis la plus haute. */
const HEAT: Record<OrbState, [string, string]> = {
  idle: ["--sr-ink-3", "--sr-ink-2"],
  listening: ["--sr-depth-3", "--sr-ice"],
  thinking: ["--sr-ember", "--sr-amber"],
  responding: ["--sr-amber", "--sr-day"],
  done: ["--sr-good", "--sr-good"],
  error: ["--sr-bad", "--sr-bad"],
};

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr, uTime, uLines, uPhase, uOrder, uFault, uHeat;
uniform vec4 uInk, uLow, uHigh;
out vec4 color;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

// Altitude au point q du disque, en nombre de courbes. Le relief est porté par une sphère qui tourne.
float altitude(vec2 q) {
  float r = length(q);
  float z = sqrt(max(1.0 - r * r, 0.0));
  float a = uTime * 0.32;
  vec3 n = vec3(q.x * cos(a) + z * sin(a), q.y, z * cos(a) - q.x * sin(a));
  float relief = noise(n * 1.55 + vec3(3.1, 7.7, uTime * 0.22)) * 0.74 + noise(n * 2.7 + 11.0) * 0.26;
  return mix(relief * 1.5, 1.0 - r, uOrder) * uLines + uPhase;
}

void main() {
  float radius = 0.5 * min(uRes.x, uRes.y);
  float px = 1.0 / radius;
  // En erreur, le disque rétrécit pour que les deux plaques restent dans le cadre.
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px * (1.0 + 0.1 * uFault);

  // Faille : deux plaques glissent l'une contre l'autre.
  vec2 along = normalize(vec2(0.38, 0.925));
  float across = dot(p, vec2(along.y, -along.x)) + 0.05 * sin(dot(p, along) * 7.0) * uFault;
  vec2 q = (p + along * sign(across) * 0.12 * uFault) / 0.95;

  float r = length(q);
  float disc = 1.0 - smoothstep(1.0 - 1.5 * px, 1.0, r);
  if (disc <= 0.0) { color = vec4(0.0); return; }

  // Ligne de niveau d'épaisseur constante : distance divisée par la pente, mesurée par pixel
  // (fwidth travaille par blocs de 2 x 2 et crénelle les courbes lentes).
  float level = altitude(q);
  float slope = max(length(vec2(altitude(q + vec2(px, 0.0)) - level, altitude(q + vec2(0.0, px)) - level)), 1e-4);
  float dist = abs(fract(level - 0.5) - 0.5) / slope;
  float index = 1.0 - step(0.5, mod(floor(level + 0.5), 4.0)); // une courbe maîtresse sur quatre
  float width = mix(0.5, 0.9, index) * uDpr;
  float line = 1.0 - smoothstep(width - 0.5, width + 0.6, dist);
  line *= 1.0 - smoothstep(0.3, 0.75, slope); // là où elles se touchent, les courbes s'effacent
  line *= mix(0.6, 1.0, max(index, uOrder));

  // Teinte hypsométrique : un palier par courbe, du plus froid au plus chaud, assombri vers le bord.
  float band = (floor(level) + 0.5 - uPhase) / (uLines * mix(1.5, 1.0, uOrder));
  float heat = smoothstep(mix(0.3, 0.05, uOrder), mix(0.72, 0.95, uOrder), band);
  float z = sqrt(max(1.0 - r * r, 0.0));
  float gap = mix(1.0, smoothstep(1.2 * px, 3.2 * px, abs(across)), uFault);
  float fill = heat * heat * uHeat * (0.25 + 0.75 * z) * disc * gap;

  // Contour du disque, et joint de faille laissé vide.
  float rim = 1.0 - smoothstep(0.6 * uDpr, 0.6 * uDpr + 1.0, abs(r - 1.0 + 1.5 * px) / px);
  float stroke = max(line * mix(0.55, 1.0, heat), rim * 0.5) * disc * gap;
  vec3 warm = mix(uLow.rgb, uHigh.rgb, heat);
  vec3 trace = mix(uInk.rgb, uHigh.rgb, clamp(uHeat * (0.3 + heat), 0.0, 1.0));
  color = vec4(trace * stroke + warm * fill * (1.0 - stroke), stroke + fill * (1.0 - stroke));
}`;

/** État d'un agent, lisible d'un coup d'œil : un relief qui travaille, se range ou se rompt. */
export function ThinkingOrb({ state = "idle", size = 96, showLabel = false, labels, className = "", ...rest }: ThinkingOrbProps) {
  const host = useRef<HTMLSpanElement>(null);
  const surface = useRef<Surface | null>(null);
  const target = useRef(state);
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const label = labels?.[state] ?? LABELS[state];

  useEffect(() => {
    target.current = state;
    surface.current?.invalidate();
  }, [state]);

  useEffect(() => {
    if (reduced || !host.current) return;
    const now = { ...POSE[target.current] };
    let phase = 0;
    let drift = 0;
    const handle = mountGlSurface(host.current, {
      fragment: FRAGMENT,
      colors: ["--sr-ink-3", "--orb-low", "--orb-high"],
      onLive: setLive,
      draw: ({ gl, width, height, dpr, delta, colors, uniform }) => {
        const goal = POSE[target.current];
        const ease = 1 - Math.exp(-delta * 6);
        let moving = false;
        for (const key of ["flow", "order", "fault", "heat", "wave"] as const) {
          const gap = goal[key] - now[key];
          const settled = Math.abs(gap) < 0.002;
          now[key] = settled ? goal[key] : now[key] + gap * ease;
          if (!settled) moving = true;
        }
        // L'horloge du relief ralentit avec lui : aucun saut quand l'état change.
        drift += delta * now.flow;
        phase = (phase + now.wave * delta + 4) % 4;
        const [ink, low, high] = colors;
        const none = [0, 0, 0, 1];
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform1f(uniform("uDpr"), dpr);
        gl.uniform1f(uniform("uTime"), drift);
        gl.uniform1f(uniform("uLines"), Math.min(9, Math.max(2.4, width / dpr / 15)));
        gl.uniform1f(uniform("uPhase"), phase);
        gl.uniform1f(uniform("uHeat"), now.heat);
        gl.uniform1f(uniform("uOrder"), now.order);
        gl.uniform1f(uniform("uFault"), now.fault);
        gl.uniform4fv(uniform("uInk"), ink ?? none);
        gl.uniform4fv(uniform("uLow"), low ?? none);
        gl.uniform4fv(uniform("uHigh"), high ?? none);
        return moving || BUSY.has(target.current);
      },
    });
    surface.current = handle;
    return () => {
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [reduced]);

  return (
    <span {...rest} className={`inline-flex items-center gap-3 ${className}`} data-state={state}>
      <span
        ref={host}
        className="relative inline-block shrink-0"
        style={{ width: size, height: size, ["--orb-low" as string]: `var(${HEAT[state][0]})`, ["--orb-high" as string]: `var(${HEAT[state][1]})` }}
      >
        {!live && <StaticOrb state={state} />}
      </span>
      <span role="status" className={showLabel ? "text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)" : "sr-only"}>
        {label}
      </span>
    </span>
  );
}

/** Repli sans WebGL ou en mouvement réduit : même code visuel, image fixe. */
function StaticOrb({ state }: { state: OrbState }) {
  const id = useId();
  const round = POSE[state].order > 0.5;
  const rings = round ? [44, 33, 22, 11] : [44, 34, 25, 15];
  const wobble = round ? "" : "translate(3 -4)";
  const half = (shift: number, clip: string) => (
    <g clipPath={`url(#${id}${clip})`} transform={`translate(${shift * 0.38} ${shift * -0.925})`}>
      {rings.map((r, i) => (
        <ellipse
          key={r}
          cx={50}
          cy={50}
          rx={r}
          ry={i === 0 || round ? r : r * 0.8}
          transform={i === 0 ? undefined : wobble}
          stroke={i % 2 === 0 || state === "idle" ? "var(--orb-high)" : "var(--orb-low)"}
          fill={state === "idle" ? "none" : "var(--orb-low)"}
          fillOpacity={0.1}
        />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" fill="none" strokeWidth={1.6} aria-hidden="true">
      {state === "error" ? (
        <>
          <clipPath id={`${id}left`}>
            <path d="M0 0H68L30 100H0Z" />
          </clipPath>
          <clipPath id={`${id}right`}>
            <path d="M71 0H100V100H33Z" />
          </clipPath>
          {half(-5, "left")}
          {half(5, "right")}
        </>
      ) : (
        <>
          <clipPath id={`${id}full`}>
            <path d="M0 0H100V100H0Z" />
          </clipPath>
          {half(0, "full")}
        </>
      )}
    </svg>
  );
}
