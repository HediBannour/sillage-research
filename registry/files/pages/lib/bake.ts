import type { IUniform, Texture } from "three";
import type { Stage } from "@/lib/sillage/pages/studio";

/** Calcule une image une fois pour toutes sur la carte graphique, un relief par exemple, ou sa lumière. La scène n'a plus qu'à la lire. */
export function bake({ THREE, renderer }: Pick<Stage, "THREE" | "renderer">, size: number, fragment: string, uniforms: Record<string, IUniform> = {}): Texture {
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy: 4,
    depthBuffer: false,
  });
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms, depthTest: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fragment }),
  );
  sheet.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(sheet, new THREE.Camera());
  renderer.setRenderTarget(null);
  sheet.geometry.dispose();
  sheet.material.dispose();
  return target.texture;
}
