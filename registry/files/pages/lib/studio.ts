import { useEffect, useRef, useState, type RefObject } from "react";
import type { Material, Mesh, Object3D, PerspectiveCamera, Scene, Texture, WebGLRenderer } from "three";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { startLoop, type Surface } from "@/lib/sillage/canvas-surface";
import { BLEED, clamp } from "@/lib/sillage/pages/beats";
import { breathe } from "@/lib/sillage/pages/breathe";

export type Three = typeof import("three");

/** Un panneau lumineux aux bords doux. Le métal et le verre ne montrent rien d'autre que les lampes et les murs. */
export interface Lamp {
  /** Largeur et hauteur. L'objet photographié est à l'origine, et mesure une unité ou deux. */
  size: readonly [number, number];
  at: readonly [number, number, number];
  power: number;
  tint?: string;
  /** Part du panneau qui s'éteint vers ses bords, de 0 à 1. */
  soft?: number;
}
export interface StudioOptions {
  lamps: readonly Lamp[];
  /** Couleur des murs : ce que l'on voit dans un reflet, entre deux lampes. */
  walls?: string;
  /** Angle de la caméra, en degrés, dans la plus petite dimension de l'écran. */
  lens?: number;
  exposure?: number;
  /** `neutral` garde les couleurs exactes ; `filmic` et `agx` retiennent les hautes lumières. */
  tone?: "neutral" | "filmic" | "agx";
  /** Finesse du dessin, plafonnée à 2. */
  maxDpr?: number;
  /** Lit la position de lecture, avec `useBeats`. */
  read?: () => number;
}
export interface Stage {
  THREE: Three;
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
}
export interface Shot {
  /** Taille du cadre où la page compose, en pixels de mise en page, comme les textes. */
  width: number;
  height: number;
  /** Ce que la scène dessine encore sous le cadre, pour la barre d'un navigateur de téléphone. Un shader qui lit `gl_FragCoord` part de là : le bas du cadre est à `below * dpr`. */
  below: number;
  dpr: number;
  /** Largeur sur hauteur : un téléphone tenu droit est sous 1. */
  aspect: number;
  time: number;
  delta: number;
  /** Position de lecture, amortie. En mouvement réduit : la section la plus proche, sans trajet. */
  at: number;
  /** Pointeur amorti, de -1 à 1 depuis le milieu de l'écran. */
  pointer: { x: number; y: number };
  /** Mouvement réduit : la scène ne bouge que si la personne change quelque chose. */
  still: boolean;
}
/** Prépare la scène, puis rend ce qui se joue à chaque image. Renvoyer `false` quand plus rien ne bouge. */
export type Build<T> = (stage: Stage) => Promise<(shot: Shot, input: T) => boolean> | ((shot: Shot, input: T) => boolean);

/** Prolonge l'image sous son cadre, sans rien changer dedans : `share` est la part de l'image ajoutée en bas. */
function extend(camera: PerspectiveCamera, share: number) {
  const m = camera.projectionMatrix.elements;
  for (let i = 0; i < 16; i += 4) m[i + 1] = (m[i + 1] ?? 0) * (1 - share) + (m[i + 3] ?? 0) * share;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Le cadre où la page compose, à l'écran. Le canvas, lui, descend plus bas : un geste ou un texte se mesure ici. */
export const frameOf = ({ domElement }: Pick<WebGLRenderer, "domElement">) => (domElement.parentElement ?? domElement).getBoundingClientRect();

/** Rend au navigateur ce qu'une scène a créé : Three.js ne le fait jamais seul. */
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

/** Le dégradé d'un panneau : plein au centre, éteint au bord. */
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

/** La pièce que reflètent les objets : des murs, et des lampes. */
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
 * Prépare tous les programmes avant la première image, sans figer la page : d'un bloc si le navigateur sait compiler à côté, sinon un par un.
 * Une scène qui change ses matériaux en route l'appelle elle-même, une fois par variante.
 */
export async function warm({ scene, camera, renderer }: Omit<Stage, "THREE">) {
  const woken = new Set<object>();
  // Le premier usage d'un programme bloque : on l'avance, avec une respiration entre deux.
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
 * Un plateau de prise de vue en 3D, dans `host`. Three.js n'est téléchargé que lorsque la scène approche de l'écran.
 * La scène s'arrête hors de l'écran, baisse sa résolution si la machine peine, et se reconstruit si le navigateur reprend sa carte graphique.
 * `unable` : pas de WebGL 2, la page garde son texte et son fond.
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
          // L'angle vaut pour le petit côté : en portrait, l'objet garde sa taille au lieu de sortir du cadre.
          const half = Math.tan((lens * Math.PI) / 360);
          camera.fov = (Math.atan(aspect < 1 ? half / aspect : half) * 360) / Math.PI;
          camera.updateProjectionMatrix();
          const more = play({ width: width / dpr, height: height / dpr, below: below / dpr, dpr, aspect, time, delta, at, pointer, still: reduced }, latest.current.input);
          if (below > 0) extend(camera, below / whole);
          renderer.render(scene, camera);
          // Un geste lit la caméra entre deux images : elle retrouve son cadre.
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

/** Décale le sujet dans l'image, en part d'écran, sans changer sa perspective : le texte garde sa place à côté. À droite et en haut, les valeurs sont positives. */
export function reframe(camera: PerspectiveCamera, x: number, y: number) {
  camera.setViewOffset(camera.aspect, 1, -x * camera.aspect, y, camera.aspect, 1);
}
