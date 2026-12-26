// Trois paquets sont publiés sans types. Voici ceux des seules fonctions employées par les recettes.
declare module "ola" {
  type Values = Record<string, number>;
  type Tracked<T extends Values> = T & { set(next: Partial<T>, time?: number): void };
  export default function Ola<T extends Values>(initial: T, time?: number): Tracked<T>;
}
declare module "gifenc" {
  type Palette = number[][];
  interface Frame {
    palette?: Palette;
    delay?: number;
    transparent?: boolean;
    transparentIndex?: number;
    repeat?: number;
  }
  export function quantize(rgba: Uint8ClampedArray, colors: number, options?: { format?: "rgb565" | "rgb444" | "rgba4444"; oneBitAlpha?: boolean | number }): Palette;
  export function applyPalette(rgba: Uint8ClampedArray, palette: Palette, format?: "rgb565" | "rgb444" | "rgba4444"): Uint8Array;
  export function GIFEncoder(): { writeFrame(index: Uint8Array, width: number, height: number, frame?: Frame): void; finish(): void; bytes(): Uint8Array<ArrayBuffer> };
}
declare module "tweenjs/lib/tweenjs.min.js?url" {
  const url: string;
  export default url;
}
