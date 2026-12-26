// TweenJS date d'avant les modules : il s'installe sur `window.createjs`. Avec un autre outil que Vite, donnez ici l'adresse du fichier.
import source from "tweenjs/lib/tweenjs.min.js?url";

interface Tween {
  to(props: Record<string, number>, duration?: number, ease?: unknown): Tween;
  wait(duration: number): Tween;
  call(done: () => void): Tween;
}
interface CreateJs {
  Tween: { get(target: object, options?: { loop?: number | boolean; override?: boolean }): Tween; removeAllTweens(): void };
  Ticker: { timingMode: string; framerate: number; RAF: string; TIMEOUT: string; addEventListener(type: "tick", run: () => void): void; removeEventListener(type: "tick", run: () => void): void };
  Ease: Record<string, unknown>;
}

let loading: Promise<CreateJs> | null = null;
const load = () =>
  (loading ??= new Promise((done, fail) => {
    const tag = Object.assign(document.createElement("script"), { src: source, onerror: fail });
    tag.onload = () => done((window as unknown as { createjs: CreateJs }).createjs);
    document.head.append(tag);
  }));

/** Des colis avancent sur un tapis, s'arrêtent au contrôle, repartent. Une file d'étapes écrite comme une phrase. */
export async function mount(host: HTMLElement, { still = false } = {}): Promise<() => void> {
  const { Tween, Ticker, Ease } = await load();
  host.innerHTML = `<canvas role="img" aria-label="Des colis passent au contrôle l'un après l'autre" style="display:block;width:100%;height:100%"></canvas>`;
  const canvas = host.firstElementChild as HTMLCanvasElement;
  const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
  const ratio = Math.min(devicePixelRatio, 2);
  const [w, h] = [host.clientWidth, host.clientHeight];
  [canvas.width, canvas.height] = [w * ratio, h * ratio];
  pen.scale(ratio, ratio);
  const ink = getComputedStyle(host).color;
  const parcels = Array.from({ length: 4 }, (_, i) => ({ x: -60, lift: 0, size: 40 + (i % 3) * 9, light: 0 }));
  const paint = () => {
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = pen.strokeStyle = ink;
    const floor = h * 0.66;
    pen.globalAlpha = 0.3;
    pen.fillRect(0, floor, w, 1);
    pen.strokeRect(w / 2 - 46.5, floor - 118.5, 93, 118);
    for (const p of parcels) {
      pen.globalAlpha = 0.14 + p.light * 0.86;
      pen.fillRect(p.x - p.size / 2, floor - p.size - p.lift, p.size, p.size);
      pen.globalAlpha = 0.8;
      pen.strokeRect(p.x - p.size / 2, floor - p.size - p.lift, p.size, p.size);
    }
  };
  if (still) {
    parcels.forEach((p, i) => (p.x = (w / 4) * (i + 0.5)));
    paint();
    return () => host.replaceChildren();
  }
  parcels.forEach((p, i) => {
    Tween.get(p)
      .wait(i * 1100)
      .call(() => {
        Tween.get(p, { loop: -1 })
          .to({ x: w / 2 }, 1300, Ease.cubicOut)
          .to({ lift: 14, light: 1 }, 220, Ease.quadOut)
          .to({ lift: 0 }, 260, Ease.bounceOut)
          .wait(240)
          .to({ x: w + 60, light: 0.2 }, 1300, Ease.cubicIn)
          .wait(1080);
      });
  });
  Ticker.timingMode = Ticker.RAF;
  Ticker.addEventListener("tick", paint);
  return () => {
    Ticker.removeEventListener("tick", paint);
    Tween.removeAllTweens();
    // L'horloge est commune à toute la page : au ralenti, elle ne coûte plus rien.
    Ticker.timingMode = Ticker.TIMEOUT;
    Ticker.framerate = 10;
    host.replaceChildren();
  };
}
