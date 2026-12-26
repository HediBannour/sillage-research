"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { mountGlSurface, type Surface } from "@/lib/sillage/canvas-surface";

export type GooeyFinish = "molten" | "obsidian";
export type GooeyTone = "ember" | "ice" | "day";

export interface LiquidGooeyProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Matière : `molten` rougeoie là où elle est épaisse, `obsidian` est noire et ne renvoie que la lumière.
   * @default "molten"
   */
  finish?: GooeyFinish;
  /**
   * Température de la lumière.
   * @default "ember"
   */
  tone?: GooeyTone;
  /**
   * Nombre de gouttes, de 2 à 10.
   * @default 6
   */
  drops?: number;
  /**
   * Tension entre les gouttes, de 0 (elles se séparent net) à 1 (elles filent).
   * @default 0.5
   */
  cohesion?: number;
  /**
   * Vitesse de dérive. 0 : la matière ne bouge que sous le pointeur.
   * @default 1
   */
  flow?: number;
  /** Contenu posé par-dessus. */
  children?: ReactNode;
  className?: string;
}

const TONES: Record<GooeyTone, [string, string]> = {
  ember: ["--sr-ember", "--sr-amber"],
  ice: ["--sr-depth-4", "--sr-ice"],
  day: ["--sr-ink-3", "--sr-day"],
};
const MOST = 12;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uDrop[${MOST}];
uniform int uCount;
uniform float uTension, uMolten;
uniform vec2 uLight;
uniform vec4 uBody, uLow, uHigh, uDay;
out vec4 color;

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }

void main() {
  float unit = 0.5 * min(uRes.x, uRes.y);
  float px = 1.0 / unit;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) * px;

  // Chaque goutte est une calotte de sphère : h² = r² - d². Leur union lisse (somme d'exponentielles)
  // ne dépend pas de leur ordre et sa pente s'écrit exactement : ni raccord, ni pointe, ni différence finie.
  float sum = 0.0;
  vec2 slope = vec2(0.0);
  for (int i = 0; i < uCount; i++) {
    vec2 to = p - uDrop[i].xy;
    float w = exp((uDrop[i].z * uDrop[i].z - dot(to, to)) / uTension);
    sum += w;
    slope += w * to;
  }
  slope /= max(sum, 1e-30);
  float h2 = log(max(sum, 1e-30)) * uTension;
  float cover = smoothstep(-px, px, h2 / max(2.0 * length(slope), 1e-3));
  if (cover <= 0.0) { color = vec4(0.0); return; }
  float h = sqrt(max(h2, 0.0));
  vec3 n = normalize(vec3(slope, h + 1e-4));
  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);

  // Studio : une grande boîte à lumière qui suit le pointeur, une barre nette en face.
  vec3 key = normalize(vec3(uLight, 0.75));
  float soft = pow(max(dot(r, key), 0.0), 5.0);
  float spark = pow(max(dot(r, key), 0.0), 90.0);
  // Lampe de contour : un croissant qui longe le bord opposé, franc dehors, fondu dedans.
  float tilt = length(n.xy);
  float facing = dot(n.xy / max(tilt, 1e-3), -normalize(uLight + 1e-4));
  float bar = smoothstep(0.5, 0.9, tilt) * (1.0 - smoothstep(0.93, 0.965, tilt)) * smoothstep(0.35, 0.98, facing);
  float rim = pow(1.0 - n.z, 3.0);

  vec3 glass = uBody.rgb * (0.55 + 0.45 * n.z) + uLow.rgb * soft * 0.55 + uHigh.rgb * (bar * 0.95 + rim * 0.35 * max(0.0, 0.4 + dot(n.xy, key.xy))) + uDay.rgb * spark;
  // Matière chaude : la température suit l'épaisseur, la peau refroidit au bord.
  float heat = clamp(h / 0.56, 0.0, 1.0) * n.z;
  vec3 lava = mix(uLow.rgb * 0.16, uLow.rgb * 0.92, smoothstep(0.0, 0.34, heat));
  lava = mix(lava, uHigh.rgb, smoothstep(0.26, 0.78, heat));
  lava = mix(lava, uDay.rgb, smoothstep(0.74, 1.05, heat) * 0.9);
  lava += uDay.rgb * (spark * 0.6 + bar * 0.16) + uHigh.rgb * soft * 0.1;

  vec3 lit = mix(glass, lava, uMolten) + grain(gl_FragCoord.xy) / 255.0;
  color = vec4(clamp(lit, 0.0, 1.0) * cover, cover);
}`;

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** Position de repos d'une goutte : une masse au centre, les autres sur des orbites sans période commune. */
export function restOf(i: number, count: number, time: number): { x: number; y: number; r: number } {
  if (i === 0) return { x: Math.sin(time * 0.21) * 0.05, y: Math.cos(time * 0.17) * 0.05, r: 0.44 };
  const share = i / Math.max(1, count - 1);
  const turn = share * Math.PI * 2 + time * (0.16 + share * 0.13) * (i % 2 ? 1 : -1);
  const reach = 0.58 + 0.17 * Math.sin(time * 0.31 + i * 1.7);
  return { x: Math.cos(turn) * reach * 1.12, y: Math.sin(turn) * reach, r: 0.25 - share * 0.13 };
}

/** Une masse de liquide : les gouttes s'attirent, se fondent et se déchirent. Le pointeur en emporte une. */
export function LiquidGooey({ finish = "molten", tone = "ember", drops = 6, cohesion = 0.5, flow = 1, children, className = "", ref, style, ...rest }: LiquidGooeyProps) {
  const host = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => host.current as HTMLDivElement, []);
  const surface = useRef<Surface | null>(null);
  const [live, setLive] = useState(false);
  const reduced = useReducedMotion(host);
  const count = Math.max(2, Math.min(10, Math.round(drops)));
  const settings = useRef({ finish, count, cohesion, flow });
  const [low, high] = TONES[tone];

  useEffect(() => {
    settings.current = { finish, count, cohesion, flow };
    surface.current?.invalidate();
  }, [finish, count, cohesion, flow]);

  useEffect(() => {
    const el = host.current;
    if (reduced || !el) return;
    const pool: Drop[] = [];
    const pointer = { x: 0, y: 0, on: false };
    const guest: Drop = { x: 0, y: 0, vx: 0, vy: 0, r: 0 };
    const light = { x: -0.55, y: 0.7 };
    const packed = new Float32Array(MOST * 3);
    let clock = 3;
    let molten = settings.current.finish === "molten" ? 1 : 0;

    const locate = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const unit = Math.min(box.width, box.height) / 2;
      return { x: (event.clientX - box.left - box.width / 2) / unit, y: -(event.clientY - box.top - box.height / 2) / unit };
    };
    const move = (event: PointerEvent) => {
      const at = locate(event);
      if (!pointer.on) Object.assign(guest, { x: at.x, y: at.y, vx: 0, vy: 0 });
      Object.assign(pointer, at, { on: true });
      surface.current?.invalidate();
    };
    const leave = () => {
      pointer.on = false;
      surface.current?.invalidate();
    };
    // Un appui repousse la matière : l'impulsion décroît avec la distance.
    const press = (event: PointerEvent) => {
      const at = locate(event);
      for (const drop of pool) {
        const dx = drop.x - at.x;
        const dy = drop.y - at.y;
        const gap = Math.hypot(dx, dy) + 0.12;
        drop.vx += (dx / gap) * Math.min(5, 0.9 / gap);
        drop.vy += (dy / gap) * Math.min(5, 0.9 / gap);
      }
      surface.current?.invalidate();
    };

    const handle = mountGlSurface(el, {
      fragment: FRAGMENT,
      colors: ["--sr-card", "--gooey-low", "--gooey-high", "--sr-day"],
      onLive: setLive,
      draw: ({ gl, width, height, delta, colors, uniform }) => {
        const now = settings.current;
        clock += delta * now.flow;
        let rush = 0;
        // Les premières gouttes remplacent le dessin fixe : déjà formées. Celles qu'on ajoute ensuite grossissent.
        const born = pool.length === 0 ? 1 : 0;
        for (let i = 0; i < now.count; i++) {
          const home = restOf(i, now.count, clock);
          const drop = (pool[i] ??= { ...home, vx: 0, vy: 0, r: home.r * born });
          let ax = (home.x - drop.x) * 16;
          let ay = (home.y - drop.y) * 16;
          if (pointer.on) {
            const dx = guest.x - drop.x;
            const dy = guest.y - drop.y;
            const pull = 5 * Math.exp(-(dx * dx + dy * dy) * 2.4);
            ax += dx * pull * 3;
            ay += dy * pull * 3;
          }
          drop.vx = (drop.vx + ax * delta) * Math.exp(-delta * 4.6);
          drop.vy = (drop.vy + ay * delta) * Math.exp(-delta * 4.6);
          drop.x += drop.vx * delta;
          drop.y += drop.vy * delta;
          drop.r += (home.r - drop.r) * (1 - Math.exp(-delta * 5));
          rush += Math.abs(drop.vx) + Math.abs(drop.vy);
          packed.set([drop.x, drop.y, drop.r], i * 3);
        }
        pool.length = now.count;
        // La goutte du pointeur naît dans la masse, puis suit la main avec un temps de retard.
        const grip = 1 - Math.exp(-delta * 13);
        guest.x += (pointer.x - guest.x) * grip;
        guest.y += (pointer.y - guest.y) * grip;
        guest.r += ((pointer.on ? 0.15 : 0) - guest.r) * (1 - Math.exp(-delta * 7));
        const extra = guest.r > 0.004 ? 1 : 0;
        if (extra) packed.set([guest.x, guest.y, guest.r], now.count * 3);
        const aim = pointer.on ? { x: Math.max(-1.1, Math.min(1.1, pointer.x)), y: Math.max(-1.1, Math.min(1.1, pointer.y)) } : { x: -0.55, y: 0.7 };
        light.x += (aim.x - light.x) * (1 - Math.exp(-delta * 4));
        light.y += (aim.y - light.y) * (1 - Math.exp(-delta * 4));
        molten += ((now.finish === "molten" ? 1 : 0) - molten) * (1 - Math.exp(-delta * 6));

        const [body, cold, hot, day] = colors;
        const none = [0, 0, 0, 1];
        gl.uniform2f(uniform("uRes"), width, height);
        gl.uniform3fv(uniform("uDrop"), packed);
        gl.uniform1i(uniform("uCount"), now.count + extra);
        gl.uniform1f(uniform("uTension"), 0.012 + Math.max(0, Math.min(1, now.cohesion)) * 0.075);
        gl.uniform1f(uniform("uMolten"), molten);
        gl.uniform2f(uniform("uLight"), light.x, light.y);
        gl.uniform4fv(uniform("uBody"), body ?? none);
        gl.uniform4fv(uniform("uLow"), cold ?? none);
        gl.uniform4fv(uniform("uHigh"), hot ?? none);
        gl.uniform4fv(uniform("uDay"), day ?? none);
        const settling = Math.abs(molten - (now.finish === "molten" ? 1 : 0)) > 0.004;
        return now.flow > 0 || pointer.on || rush > 0.004 || extra === 1 || settling;
      },
    });
    surface.current = handle;
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerdown", press);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerdown", press);
      handle?.destroy();
      surface.current = null;
      setLive(false);
    };
  }, [reduced]);

  return (
    <div {...rest} ref={host} className={`[:where(&)]:relative flex touch-pan-y overflow-hidden ${className}`} style={{ ["--gooey-low" as string]: `var(${low})`, ["--gooey-high" as string]: `var(${high})`, ...style }}>
      {!live && <StillLiquid finish={finish} />}
      {children && <div className="relative z-10 min-w-0 flex-1">{children}</div>}
    </div>
  );
}

/** Repli sans WebGL ou en mouvement réduit : la même masse, dessinée une fois. */
function StillLiquid({ finish }: { finish: GooeyFinish }) {
  const molten = finish === "molten";
  return (
    <svg viewBox="-100 -100 200 200" className="absolute inset-0 size-full" aria-hidden="true">
      <path
        d="M-32 -30C-18 -46 14 -44 26 -34C38 -24 48 -44 62 -36C76 -28 70 -8 56 -8C44 -8 40 4 36 14C30 30 34 40 26 50C18 60 0 58 -2 46C-4 36 -20 36 -32 24C-42 14 -52 22 -60 16C-70 8 -64 -8 -52 -8C-42 -8 -42 -18 -32 -30Z"
        fill={molten ? "var(--gooey-low)" : "var(--sr-card)"}
        stroke="var(--gooey-high)"
        strokeWidth={molten ? 0 : 0.8}
      />
      {molten && <path d="M-22 -20C-10 -32 10 -30 18 -20C28 -8 24 10 12 18C0 26 -18 20 -24 8C-28 -2 -28 -12 -22 -20Z" fill="var(--gooey-high)" />}
    </svg>
  );
}
