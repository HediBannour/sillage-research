"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import type { Group, Material, Mesh, Object3D, Texture } from "three";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { startLoop, type Surface } from "@/lib/sillage/canvas-surface";

export interface ModelStageProps extends Omit<ComponentProps<"div">, "children"> {
  /** Address of the `.glb` file, compressed with Draco or not. */
  src: string;
  /** What the model shows. Read by screen readers. */
  label: string;
  /**
   * Turns per minute when nobody touches it. 0 for a still model.
   * @default 3
   */
  turntable?: number;
  /**
   * Strength of the lighting.
   * @default 1
   */
  exposure?: number;
  /**
   * Starting angle, in degrees: around the model, then above it.
   * @default [-28, 24]
   */
  view?: [number, number];
  /**
   * Folder of the Draco decoder, with a trailing slash. By default, the one shipped with Three.js.
   */
  decoderPath?: string;
  /** Image shown during loading, and kept if the browser cannot display 3D. */
  poster?: string;
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  steer: (label: string) => `${label}. Arrow keys to look around it.`,
  failed: "The 3D model could not be loaded. Check your connection.",
  unable: "This browser cannot show 3D.",
  retry: "Retry",
};

type Status = "waiting" | "ready" | "error" | "unable";
interface Orbit {
  yaw: number;
  pitch: number;
  /** Momentum left by the finger, in radians per second. */
  spin: number;
  held: boolean;
}

const RAD = Math.PI / 180;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Asked before any download: without WebGL 2, Three.js would be useless. */
function has3d() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/** Gives back to the browser everything a model has loaded: Three.js never does it on its own. */
function release(root: Object3D) {
  root.traverse((node) => {
    const { geometry, material } = node as Partial<Mesh>;
    geometry?.dispose();
    for (const one of [material ?? []].flat() as Material[]) {
      for (const value of Object.values(one)) if (value && typeof value === "object" && "isTexture" in value) (value as Texture).dispose();
      one.dispose();
    }
  });
}

/** A glTF model on a turntable. Three.js is only downloaded when the scene comes close to the screen. */
export function ModelStage({ src, label, turntable = 3, exposure = 1, view = [-28, 24], decoderPath, poster, labels, className = "", ...rest }: ModelStageProps) {
  const words = { ...LABELS, ...labels };
  const host = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(host);
  const [status, setStatus] = useState<Status>("waiting");
  const [loaded, setLoaded] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const surface = useRef<Surface | null>(null);
  const options = useRef({ turntable, exposure });
  const orbit = useRef<Orbit>({ yaw: 0, pitch: 0, spin: 0, held: false });
  /** Last passage of the finger. The differences are calculated here: not every browser gives them for touch. */
  const last = useRef({ x: 0, y: 0, at: 0 });
  const [yaw, pitch] = view;

  useEffect(() => {
    options.current = { turntable, exposure };
    surface.current?.invalidate();
  });
  useEffect(() => {
    Object.assign(orbit.current, { yaw: yaw * RAD, pitch: pitch * RAD, spin: 0 });
    surface.current?.invalidate();
  }, [yaw, pitch]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false;
    let clean = () => {};

    const start = async () => {
      // Three files, loaded together, and only here: the page never waits for the 3D.
      const [THREE, { GLTFLoader }, { DRACOLoader, DRACO_GLTF_CONFIG }] = await Promise.all([
        import("three"),
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/loaders/DRACOLoader.js"),
      ]);
      const draco = new DRACOLoader().setDecoderPath(decoderPath ?? DRACO_GLTF_CONFIG);
      const { scene: model } = await new GLTFLoader()
        .setDRACOLoader(draco)
        .loadAsync(src, ({ loaded: bytes, total }) => !gone && total > 0 && setLoaded(bytes / total))
        .finally(() => draco.dispose());
      if (gone) return release(model);

      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
      // Context taken back by the browser: the calculated reflections are lost with it, everything is rebuilt in a new canvas.
      canvas.addEventListener("webglcontextlost", () => !gone && setAttempt((n) => n + 1), { once: true });
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      // The studio: a black room and three flat lamps. The metal has nothing else to reflect.
      const studio = new THREE.Scene();
      const lamp = (power: number, size: [number, number], at: [number, number, number]) => {
        const light = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
        light.material.color.setScalar(power);
        light.position.set(...at);
        light.lookAt(0, 0, 0);
        studio.add(light);
      };
      lamp(10, [5.5, 2.8], [-1, 5, 1.5]);
      lamp(5, [0.9, 5], [5, 1.4, 1]);
      lamp(4, [0.8, 4.4], [-4.6, 0.8, -2.2]);
      lamp(0.35, [14, 14], [0, -4, 0]);
      const generator = new THREE.PMREMGenerator(renderer);
      const light = generator.fromScene(studio, 0.03);
      generator.dispose();
      release(studio);

      const scene = new THREE.Scene();
      scene.environment = light.texture;
      const pivot: Group = new THREE.Group();
      pivot.add(model);
      scene.add(pivot);
      // Framing: the model is centered and fits in the image, whatever its unit in Blender.
      const ball = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
      model.position.sub(ball.center);
      const camera = new THREE.PerspectiveCamera(26, 1, ball.radius / 50, ball.radius * 40);

      let [wide, high] = [0, 0];
      surface.current = startLoop(el, canvas, {
        draw: ({ width, height, delta }) => {
          const { turntable: pace, exposure: power } = options.current;
          const turn = orbit.current;
          const idle = !turn.held && !reduced;
          if (idle) {
            turn.spin *= Math.exp(-delta * 3.2);
            turn.yaw += turn.spin * delta + (Math.abs(turn.spin) < 0.2 ? (pace * 6 * RAD * delta) : 0);
          }
          // Changing the size empties the drawing: only when it changes.
          if (width !== wide || height !== high) {
            [wide, high] = [width, height];
            renderer.setSize(width, height, false);
          }
          renderer.toneMappingExposure = power;
          camera.aspect = width / height;
          const fit = ball.radius / Math.sin((camera.fov * RAD) / 2) / Math.min(1, camera.aspect);
          camera.position.setFromSphericalCoords(fit * 0.94, Math.PI / 2 - turn.pitch, turn.yaw);
          camera.lookAt(0, 0, 0);
          camera.updateProjectionMatrix();
          renderer.render(scene, camera);
          return idle && (pace !== 0 || Math.abs(turn.spin) > 0.002);
        },
      });
      clean = () => {
        surface.current?.destroy();
        surface.current = null;
        release(scene);
        light.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
      setStatus("ready");
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        if (has3d()) start().catch(() => !gone && setStatus("error"));
        else setStatus("unable");
      },
      { rootMargin: "300px" },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      clean();
      setStatus("waiting");
      setLoaded(0);
    };
  }, [src, decoderPath, reduced, attempt]);

  const drag = (e: PointerEvent) => {
    const turn = orbit.current;
    if (!turn.held) return;
    const seconds = clamp((e.timeStamp - last.current.at) / 1000, 1 / 240, 1 / 15);
    const by = (last.current.x - e.clientX) * 0.008;
    turn.yaw += by;
    turn.pitch = clamp(turn.pitch + (e.clientY - last.current.y) * 0.006, -0.2, 1.35);
    last.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    turn.spin = clamp(by / seconds, -9, 9);
    surface.current?.invalidate();
  };
  const hold = (held: boolean) => {
    orbit.current.held = held;
    surface.current?.invalidate();
  };
  const steer = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (!by) return;
    e.preventDefault();
    orbit.current.yaw += (by[0] ?? 0) * RAD;
    orbit.current.pitch = clamp(orbit.current.pitch + (by[1] ?? 0) * RAD, -0.2, 1.35);
    surface.current?.invalidate();
  };

  return (
    <div {...rest} className={`[:where(&)]:relative isolate overflow-hidden ${className}`}>
      <div
        ref={host}
        role="img"
        aria-label={status === "ready" ? words.steer(label) : label}
        aria-busy={status === "waiting"}
        tabIndex={status === "ready" ? 0 : undefined}
        onKeyDown={steer}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
          hold(true);
        }}
        onPointerMove={drag}
        onPointerUp={() => hold(false)}
        onPointerCancel={() => hold(false)}
        className="absolute inset-0 cursor-grab touch-pan-y rounded-[inherit] outline-(--sr-mark) -outline-offset-2 select-none focus-visible:outline-2 active:cursor-grabbing"
      />
      {status !== "ready" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {poster && <img src={poster} alt="" className={`absolute inset-0 size-full object-contain ${status === "unable" ? "" : "opacity-50"}`} />}
          {status === "unable" ? (
            !poster && <p className="max-w-64 text-center text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{words.unable}</p>
          ) : status === "error" ? (
            <div role="alert" className="pointer-events-auto relative grid justify-items-center gap-3 text-center text-(length:--sr-text-sm)/[1.45]">
              <p className="max-w-64 text-(--sr-ink-2)">{words.failed}</p>
              <button type="button" onClick={() => { setStatus("waiting"); setAttempt(attempt + 1); }} className="h-9 rounded-(--sr-radius-control) border border-(--sr-rule-strong) px-3 font-medium hover:bg-(--sr-lift)">
                {words.retry}
              </button>
            </div>
          ) : (
            <span className="relative h-px w-32 bg-(--sr-rule-strong)">
              <span className="block h-full origin-left bg-(--sr-mark) transition-transform duration-300" style={{ transform: `scaleX(${loaded})` }} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
