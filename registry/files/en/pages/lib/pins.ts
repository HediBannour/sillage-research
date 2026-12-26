import type { Camera, Vector3 } from "three";

/** Pins an HTML label to a point of the scene. Its frame is that of the scene, `h-svh`; `seen`, from 0 to 1, fades it out. */
export function pin(label: HTMLElement | null | undefined, point: Vector3, camera: Camera, seen = 1) {
  if (!label) return;
  camera.updateMatrixWorld();
  const { x, y } = point.clone().project(camera);
  label.style.left = `${(x + 1) * 50}%`;
  label.style.top = `${(1 - y) * 50}%`;
  label.style.opacity = String(seen);
}
