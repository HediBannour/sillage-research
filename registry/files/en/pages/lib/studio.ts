import { useEffect, useRef, useState, type RefObject } from "react";
import type { Material, Mesh, Object3D, PerspectiveCamera, Scene, Texture, WebGLRenderer } from "three";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { startLoop, type Surface } from "@/lib/sillage/canvas-surface";
import { BLEED, clamp } from "@/lib/sillage/pages/beats";
import { breathe } from "@/lib/sillage/pages/breathe";

export type Three = typeof import("three");

/** A light panel with soft edges. Metal and glass show nothing but the lamps and the walls. */
export interface Lamp {
  /** Width and height. The object being shot is at the origin, and measures one or two units. */
  size: readonly [number, number];
  at: readonly [number, number, number];
  power: number;
  tint?: string;
  /** Share of the panel that fades toward its edges, from 0 to 1. */
  soft?: number;
}
export interface StudioOptions {
  lamps: readonly Lamp[];
  /** Wall color: what shows in a reflection, between two lamps. */
  walls?: string;
  /** Camera angle, in degrees, along the shortest side of the screen. */
  lens?: number;
  exposure?: number;
  /** `neutral` keeps colors exact; `filmic` and `agx` hold back the highlights. */
  tone?: "neutral" | "filmic" | "agx";
  /** Drawing density, capped at 2. */
  maxDpr?: number;
  /** Reads the reading position, with `useBeats`. */
  read?: () => number;
}
export interface Stage {
  THREE: Three;
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
}
export interface Shot {
  /** Size of the frame the page composes in, in layout pixels, like the texts. */
  width: number;
  height: number;
  /** What the scene still draws below the frame, for the bar of a phone browser. A shader that reads `gl_FragCoord` starts from there: the bottom of the frame is at `below * dpr`. */
  below: number;
  dpr: number;
  /** Width over height: a phone held upright is below 1. */
  aspect: number;
  time: number;
  delta: number;
  /** Reading position, damped. With reduced motion: the closest section, with no path. */
  at: number;
  /** Damped pointer, from -1 to 1 from the middle of the screen. */
  pointer: { x: number; y: number };
  /** Reduced motion: the scene only moves if the person changes something. */
  still: boolean;
}
/** Prepares the scene, then returns what plays on every frame. Return `false` when nothing moves anymore. */
export type Build<T> = (stage: Stage) => Promise<(shot: Shot, input: T) => boolean> | ((shot: Shot, input: T) => boolean);

/** Extends the picture below its frame, without changing anything inside: `share` is the part of the picture added at the bottom. */
function extend(camera: PerspectiveCamera, share: number) {
  const m = camera.projectionMatrix.elements;
  for (let i = 0; i < 16; i += 4) m[i + 1] = (m[i + 1] ?? 0) * (1 - share) + (m[i + 3] ?? 0) * share;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** The frame the page composes in, on the screen. The canvas itself reaches further down: a gesture or a text is measured here. */
export const frameOf = ({ domElement }: Pick<WebGLRenderer, "domElement">) => (domElement.parentElement ?? domElement).getBoundingClientRect();

/** Gives back to the browser what a scene created: Three.js never does it by itself. */
function freeAll(root: Object3D) {
  root.traverse((node) => {
    const { geometry, material } = node as Partial<Mesh>;
    geometry?.dispose();
    for (const one of [material ?? []].flat() as Material[]) {
      for (const value of Object.values(one)) if (value && typeof value === "object" && "isTexture" in value) (value as Texture).dispose();
      one.dispose();
    }
  });
}

/** The falloff of a panel: full in the center, off at the edge. */
function glow(THREE: Three, soft: number) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const edge = (i: number) => clamp((1 - Math.abs((i + 0.5) / size - 0.5) * 2) / Math.max(soft, 0.02));
  for (let i = 0; i < size * size; i++) {
    const value = 255 * edge(i % size) ** 1.6 * edge(Math.floor(i / size)) ** 1.6;
    data.set([value, value, value, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The room the objects reflect: walls, and lamps. */
export function environment({ THREE, renderer }: Pick<Stage, "THREE" | "renderer">, lamps: readonly Lamp[], walls = "#1a1a1a") {
  const room = new THREE.Scene();
  room.background = new THREE.Color(walls);
  for (const { size, at, power, tint = "#ffffff", soft = 0.5 } of lamps) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ map: glow(THREE, soft), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    );
    panel.material.color.set(tint).multiplyScalar(power);
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.012, 0.1, 100, { size: 512 });
  generator.dispose();
  freeAll(room);
  return target;
}

/**
 * Prepares every program before the first frame, without freezing the page: all at once if the browser can compile aside, otherwise one by one.
 * A scene that changes its materials along the way calls it itself, once per variant.
 */
export async function warm({ scene, camera, renderer }: Omit<Stage, "THREE">) {
  const woken = new Set<object>();
  // The first use of a program blocks: it is done early, with a pause between two of them.
  const wake = async () => {
    for (const program of renderer.info.programs ?? []) {
      if (woken.has(program)) continue;
      woken.add(program);
      program.getUniforms();
      await breathe();
    }
  };
  if (!renderer.extensions.has("KHR_parallel_shader_compile")) {
    const parts: Object3D[] = [];
    scene.traverse((one) => void ("material" in one && parts.push(one)));
    for (const one of parts) {
      renderer.compile(one, camera, scene);
      await wake();
    }
  }
  await renderer.compileAsync(scene, camera);
  await wake();
}

/**
 * A 3D shooting stage, in `host`. Three.js is downloaded only when the scene comes near the screen.
 * The scene stops off screen, lowers its resolution if the machine struggles, and rebuilds itself if the browser takes the graphics card back.
 * `unable`: no WebGL 2, the page keeps its text and its background.
 */
export function useStudio<T = undefined>(host: RefObject<HTMLElement | null>, options: StudioOptions, build: Build<T>, input: T): "waiting" | "ready" | "unable" {
  const reduced = useReducedMotion(host);
  const [status, setStatus] = useState<"waiting" | "ready" | "unable">("waiting");
  const [attempt, setAttempt] = useState(0);
  const surface = useRef<Surface | null>(null);
  const latest = useRef({ options, build, input });
  useEffect(() => {
    latest.current = { options, build, input };
    surface.current?.invalidate();
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false;
    let clean = () => {};
    const start = async () => {
      const THREE = await import("three");
      if (gone) return;
      const { lamps, walls, lens = 28, exposure = 1, tone = "neutral", maxDpr, read } = latest.current.options;
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      canvas.addEventListener("webglcontextlost", () => !gone && setAttempt((n) => n + 1), { once: true });
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.toneMapping = { neutral: THREE.NeutralToneMapping, filmic: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping }[tone];
      renderer.toneMappingExposure = exposure;
      renderer.shadowMap.enabled = true;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(lens, 1, 0.05, 120);
      const light = environment({ THREE, renderer }, lamps, walls);
      scene.environment = light.texture;
      const free = () => {
        surface.current?.destroy();
        surface.current = null;
        freeAll(scene);
        light.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
      clean = free;
      await breathe();
      if (gone) return;
      const play = await latest.current.build({ THREE, scene, camera, renderer });
      await warm({ scene, camera, renderer });
      if (gone) return free();

      const goal = { x: 0, y: 0 };
      const pointer = { x: 0, y: 0 };
      let at = read?.() ?? 0;
      let [wide, high] = [0, 0];
      let shown = false;
      const loop = startLoop(el, canvas, {
        maxDpr,
        floor: 40,
        bleed: BLEED,
        draw: ({ width, height: whole, below, dpr, delta, time }) => {
          if (width !== wide || whole !== high) {
            [wide, high] = [width, whole];
            renderer.setSize(width, whole, false);
          }
          const height = whole - below;
          const aim = read?.() ?? 0;
          const ease = reduced ? 1 : 1 - Math.exp(-delta * 7);
          at += ((reduced ? Math.round(aim) : aim) - at) * ease;
          pointer.x += (goal.x - pointer.x) * ease;
          pointer.y += (goal.y - pointer.y) * ease;
          const aspect = width / height;
          camera.aspect = aspect;
          // The angle applies to the short side: in portrait, the object keeps its size instead of leaving the frame.
          const half = Math.tan((lens * Math.PI) / 360);
          camera.fov = (Math.atan(aspect < 1 ? half / aspect : half) * 360) / Math.PI;
          camera.updateProjectionMatrix();
          const more = play({ width: width / dpr, height: height / dpr, below: below / dpr, dpr, aspect, time, delta, at, pointer, still: reduced }, latest.current.input);
          if (below > 0) extend(camera, below / whole);
          renderer.render(scene, camera);
          // A gesture reads the camera between two frames: it gets its own framing back.
          if (below > 0) camera.updateProjectionMatrix();
          if (!shown) {
            shown = true;
            setStatus("ready");
          }
          const moving = Math.abs(aim - at) > 0.0005 || Math.hypot(goal.x - pointer.x, goal.y - pointer.y) > 0.002;
          return !reduced && (more || moving);
        },
      });
      surface.current = loop;
      const point = (e: globalThis.PointerEvent) => {
        if (e.pointerType === "touch") return;
        goal.x = (e.clientX / innerWidth) * 2 - 1;
        goal.y = 1 - (e.clientY / innerHeight) * 2;
        loop.invalidate();
      };
      if (!reduced) addEventListener("pointermove", point, { passive: true });
      document.addEventListener("scroll", loop.invalidate, { passive: true, capture: true });
      clean = () => {
        removeEventListener("pointermove", point);
        document.removeEventListener("scroll", loop.invalidate, { capture: true });
        free();
      };
    };
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        start().catch(() => !gone && setStatus("unable"));
      },
      { rootMargin: "300px" },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      clean();
      setStatus("waiting");
    };
  }, [host, reduced, attempt]);

  return status;
}

/** Shifts the subject in the picture, as a share of the screen, without changing its perspective: the text keeps its place beside it. Right and up are positive. */
export function reframe(camera: PerspectiveCamera, x: number, y: number) {
  camera.setViewOffset(camera.aspect, 1, -x * camera.aspect, y, camera.aspect, 1);
}
