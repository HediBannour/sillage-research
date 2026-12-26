import type { Camera, Vector3 } from "three";

/** Accroche une étiquette HTML à un point de la scène. Son cadre est celui de la scène, `h-svh` ; `seen`, de 0 à 1, l'efface. */
export function pin(label: HTMLElement | null | undefined, point: Vector3, camera: Camera, seen = 1) {
  if (!label) return;
  camera.updateMatrixWorld();
  const { x, y } = point.clone().project(camera);
  label.style.left = `${(x + 1) * 50}%`;
  label.style.top = `${(1 - y) * 50}%`;
  label.style.opacity = String(seen);
}
