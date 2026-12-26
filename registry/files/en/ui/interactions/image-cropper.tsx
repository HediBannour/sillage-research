"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { spring } from "@/lib/sillage/spring";

/** The crop, in pixels of the original photo once rotated: enough to do it again elsewhere, at full size. */
export interface Crop {
  /** Quarter turns to the right, from 0 to 3. To be done before cropping. */
  turn: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ImageCropperProps extends Omit<ComponentProps<"div">, "children"> {
  /** The photo: an address, or the file that was just chosen. */
  src: string | Blob;
  /** What is being framed, for someone who does not see the page: “Profile photo”. */
  label: string;
  /** Receives the cropped photo, and the crop itself. Return a promise: if it fails, the framing stays. */
  onDone: (photo: Blob, crop: Crop) => unknown;
  /** Closes without returning anything. When absent, the “Cancel” button is not shown. */
  onCancel?: () => void;
  /**
   * Width divided by height.
   * @default 1
   */
  ratio?: number;
  /**
   * Shows a circle. The returned photo is still a rectangle: the rounding is done when it is displayed.
   * @default false
   */
  round?: boolean;
  /**
   * Width of the returned photo, in pixels. A smaller photo is never enlarged.
   * @default 512
   */
  size?: number;
  /**
   * The format returned. Safari does not write WebP: there the photo leaves as JPEG, or as PNG if it has transparency. Read `photo.type`.
   * @default "image/webp"
   */
  type?: "image/webp" | "image/jpeg" | "image/png";
  /** The widths it will be seen at, in pixels. Each one gives a preview, at its real size. */
  seen?: readonly number[];
  /** Interface texts. */
  labels?: Partial<typeof LABELS>;
  /** @default "en-US" */
  locale?: string;
  className?: string;
}

const LABELS = {
  stage: (label: string) => `Frame: ${label}`,
  hint: "Drag the photo, or move it with the arrow keys.",
  zoom: "Zoom",
  times: (zoom: string) => `${zoom} times`,
  turn: "Rotate a quarter turn",
  small: (has: string, asked: string) => `Only ${has} pixels wide out of the ${asked} asked for. The photo will look a little soft.`,
  broken: "This photo will not open. Try another one.",
  done: "Use this photo",
  working: "Preparing…",
  cancel: "Cancel",
  failed: "The photo was not sent. Your framing is still here.",
};

/** The center of the frame, as shares of the photo, and its zoom: 1 when it just fills the frame. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
const START: View = { x: 0.5, y: 0.5, zoom: 1 };
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** The share of the photo the frame shows, in width and in height. `fit`: the shape of the photo over the shape of the frame. */
export function shareOf(fit: number, zoom: number): [number, number] {
  return [Math.min(1, 1 / fit) / zoom, Math.min(1, fit) / zoom];
}
/** The frame is always full: the photo stops when its edge reaches it. */
export function heldIn(view: View, fit: number, most: number): View {
  const zoom = clamp(view.zoom, 1, most);
  const [w, h] = shareOf(fit, zoom);
  return { x: clamp(view.x, w / 2, 1 - w / 2), y: clamp(view.y, h / 2, 1 - h / 2), zoom };
}
/** Zooms around a point of the frame, counted from its center: what it shows does not move. */
export function zoomAt(view: View, fit: number, zoom: number, [x, y]: readonly [number, number]): View {
  const [w, h] = shareOf(fit, view.zoom);
  const [nextW, nextH] = shareOf(fit, zoom);
  return { x: view.x + x * (w - nextW), y: view.y + y * (h - nextH), zoom };
}
/** The crop in whole pixels, never larger than the photo. */
export function cropOf(view: View, fit: number, width: number, height: number, turn: number): Crop {
  const [w, h] = shareOf(fit, view.zoom);
  const left = Math.max(0, Math.round((view.x - w / 2) * width));
  const top = Math.max(0, Math.round((view.y - h / 2) * height));
  return { turn, left, top, width: Math.min(Math.round(w * width), width - left), height: Math.min(Math.round(h * height), height - top) };
}
/** Past the edge, the photo resists under the hand instead of locking. */
function soft(view: View, fit: number, most: number): View {
  const give = (v: number, low: number, high: number) => (low > high ? 0.5 : v < low ? low - (low - v) * 0.35 : v > high ? high + (v - high) * 0.35 : v);
  const zoom = give(view.zoom, 1, most);
  const [w, h] = shareOf(fit, zoom);
  return { x: give(view.x, w / 2, 1 - w / 2), y: give(view.y, h / 2, 1 - h / 2), zoom };
}

interface LayerProps extends ComponentProps<"img"> {
  view: View;
  fit: number;
  turn: number;
  /** Width over height, once rotated. */
  shape: number;
}
/** The photo behind its frame, all in percentages: the same one serves the stage and the previews. */
function Layer({ view, fit, turn, shape, className = "", ...rest }: LayerProps) {
  const [w, h] = shareOf(fit, 1);
  const odd = turn % 2 === 1;
  return (
    <span className="pointer-events-none absolute top-1/2 left-1/2 block origin-top-left" style={{ width: `${100 / w}%`, height: `${100 / h}%`, transform: `scale(${view.zoom}) translate(${-view.x * 100}%, ${-view.y * 100}%)` }}>
      <img
        {...rest}
        alt=""
        draggable={false}
        crossOrigin="anonymous"
        className={`absolute top-1/2 left-1/2 max-w-none ${className}`}
        style={{ width: `${odd ? 100 / shape : 100}%`, height: `${odd ? 100 * shape : 100}%`, transform: `translate(-50%, -50%) rotate(${turn * 90}deg)` }}
      />
    </span>
  );
}

function write(pen: CanvasRenderingContext2D, type: string): Promise<Blob> {
  const { canvas } = pen;
  if (type === "image/jpeg") {
    // JPEG has no transparency: without this background it would come out black.
    pen.resetTransform();
    pen.globalCompositeOperation = "destination-over";
    pen.fillStyle = "white";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), type, 0.9));
}
/** True when the whole photo is solid. The edge does not count: rounding can leave a half-covered pixel there. */
function solid(pen: CanvasRenderingContext2D): boolean {
  const { width, height } = pen.canvas;
  if (width < 3 || height < 3) return true;
  const { data } = pen.getImageData(1, 1, width - 2, height - 2);
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 250) return false;
  return true;
}

/** Redraws the crop on a canvas. Only pixels come out: no place, no time, no device. */
async function cut(image: HTMLImageElement, view: View, fit: number, turn: number, width: number, height: number, type: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("canvas");
  const [w, h] = turn % 2 ? [image.naturalHeight, image.naturalWidth] : [image.naturalWidth, image.naturalHeight];
  const scale = width / (shareOf(fit, view.zoom)[0] * w);
  pen.imageSmoothingQuality = "high";
  pen.translate(width / 2, height / 2);
  pen.scale(scale, scale);
  pen.translate((0.5 - view.x) * w, (0.5 - view.y) * h);
  pen.rotate((turn * Math.PI) / 2);
  pen.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
  const photo = await write(pen, type);
  // A format the browser cannot write comes back as PNG, five to eight times heavier for a photo.
  return photo.type === type || !solid(pen) ? photo : write(pen, "image/jpeg");
}

const BUTTON = "inline-flex min-h-10 items-center rounded-(--sr-radius-control) px-4 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:min-h-11";
const TOOL = "grid size-9 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-50 pointer-coarse:size-11";

/** Framing a photo in a set shape: drag it, zoom it, rotate it, and see what it looks like at its real size. */
export function ImageCropper({ src, label, onDone, onCancel, ratio = 1, round = false, size = 512, type = "image/webp", seen = [], labels, locale = "en-US", className = "", ref, ...rest }: ImageCropperProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion(root);
  const [file, setFile] = useState<{ of: Blob; url: string } | null>(null);
  const [photo, setPhoto] = useState<{ url: string; width: number; height: number } | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [view, setView] = useState(START);
  const [moving, setMoving] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  /** Where the photo is going: the framing that will be returned, even if a spring is still taking it there. */
  const goal = useRef(START);
  const hands = useRef(new Map<number, readonly [number, number]>());
  const stop = useRef(() => {});
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop.current();
    };
  }, []);

  useEffect(() => {
    if (typeof src === "string") return;
    const url = URL.createObjectURL(src);
    const show = requestAnimationFrame(() => setFile({ of: src, url }));
    return () => {
      cancelAnimationFrame(show);
      URL.revokeObjectURL(url);
    };
  }, [src]);
  const url = typeof src === "string" ? src : file?.of === src ? file.url : undefined;
  const ready = photo !== null && photo.url === url;
  const [width, height] = !ready ? [1, 1] : turn % 2 ? [photo.height, photo.width] : [photo.width, photo.height];
  const fit = width / height / ratio;
  const whole = shareOf(fit, 1)[0] * width;
  // Zooming goes on until one pixel of the photo makes one of the crop, and always at least four times.
  const most = Math.max(4, whole / size);
  const measure = (el: HTMLImageElement) => {
    if (!url || !el.naturalWidth) return;
    stop.current();
    goal.current = START;
    setPhoto({ url, width: el.naturalWidth, height: el.naturalHeight });
    setTurn(0);
    setView(START);
    setState("idle");
  };
  useEffect(() => {
    // A photo served with the page is sometimes read before React listens to it.
    const el = picture.current;
    if (el?.complete && el.naturalWidth && !ready) measure(el);
  });

  const settle = (to: View) => {
    stop.current();
    const from = view;
    goal.current = to;
    setState((now) => (now === "failed" ? "idle" : now));
    if (reduced || (from.x === to.x && from.y === to.y && from.zoom === to.zoom)) return setView(to);
    stop.current = spring({ from: 0, to: 100, stiffness: 260, damping: 1, onFrame: (n) => {
      const [a, b] = [1 - n / 100, n / 100];
      setView({ x: from.x * a + to.x * b, y: from.y * a + to.y * b, zoom: from.zoom * a + to.zoom * b });
    } });
  };
  /** Sets the photo down without momentum: the zoom slider and the wheel already provide the motion. */
  const put = (to: View) => {
    stop.current();
    goal.current = heldIn(to, fit, most);
    setView(goal.current);
  };
  const spot = (x: number, y: number): readonly [number, number] => {
    const box = frame.current?.getBoundingClientRect();
    return box ? [(x - box.left) / box.width - 0.5, (y - box.top) / box.height - 0.5] : [0, 0];
  };
  /** The middle of the fingers, and how far apart they are. */
  const grip = () => {
    const [a = [0, 0] as const, b = a] = [...hands.current.values()];
    return { at: spot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), apart: Math.hypot(a[0] - b[0], a[1] - b[1]) };
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !ready || hands.current.size > 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    stop.current();
    goal.current = view;
    hands.current.set(event.pointerId, [event.clientX, event.clientY]);
    setMoving(true);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    if (!hands.current.has(event.pointerId)) return;
    const before = grip();
    hands.current.set(event.pointerId, [event.clientX, event.clientY]);
    const after = grip();
    const zoom = before.apart > 0 ? clamp((goal.current.zoom * after.apart) / before.apart, 0.5, most * 1.6) : goal.current.zoom;
    const next = zoomAt(goal.current, fit, zoom, before.at);
    const [w, h] = shareOf(fit, zoom);
    goal.current = { x: next.x - (after.at[0] - before.at[0]) * w, y: next.y - (after.at[1] - before.at[1]) * h, zoom };
    setView(soft(goal.current, fit, most));
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    if (!hands.current.delete(event.pointerId) || hands.current.size > 0) return;
    setMoving(false);
    settle(heldIn(goal.current, fit, most));
  };
  const keys = (event: KeyboardEvent) => {
    if (!ready || event.ctrlKey || event.metaKey || event.altKey) return;
    const by = event.shiftKey ? 0.2 : 0.04;
    const way = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[event.key];
    const now = goal.current;
    if (way) {
      event.preventDefault();
      const [w, h] = shareOf(fit, now.zoom);
      // The arrow pushes the photo, as a hand would.
      return settle(heldIn({ ...now, x: now.x - (way[0] ?? 0) * w, y: now.y - (way[1] ?? 0) * h }, fit, most));
    }
    const grow = { "+": 1.15, "=": 1.15, "-": 1 / 1.15 }[event.key];
    if (!grow) return;
    event.preventDefault();
    settle(heldIn(zoomAt(now, fit, clamp(now.zoom * grow, 1, most), [0, 0]), fit, most));
  };
  useEffect(() => {
    const el = stage.current;
    if (!el || !ready) return;
    const wheel = (event: WheelEvent) => {
      // Until the photo is touched, the wheel scrolls the page. A trackpad pinch, for its part, arrives with Control.
      if (!event.ctrlKey && !el.matches(":focus")) return;
      event.preventDefault();
      const zoom = clamp(goal.current.zoom * Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002)), 1, most);
      put(zoomAt(goal.current, fit, zoom, spot(event.clientX, event.clientY)));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  const rotate = () => {
    const next = (turn + 1) % 4;
    const { x, y, zoom } = goal.current;
    const turned = height / width / ratio;
    stop.current();
    // The point you were looking at stays in the center.
    goal.current = heldIn({ x: 1 - y, y: x, zoom }, turned, Math.max(4, (shareOf(turned, 1)[0] * height) / size));
    setTurn(next);
    setView(goal.current);
  };

  const crop = cropOf(view, fit, width, height, turn);
  const count = new Intl.NumberFormat(locale);
  const short = ready && crop.width < size;
  const finish = async () => {
    const el = picture.current;
    if (!el || !ready || state === "busy") return;
    setState("busy");
    const last = heldIn(goal.current, fit, most);
    const wide = Math.max(1, Math.min(size, Math.round(shareOf(fit, last.zoom)[0] * width)));
    try {
      const blob = await cut(el, last, fit, turn, wide, Math.max(1, Math.round(wide / ratio)), type);
      await onDone(blob, cropOf(last, fit, width, height, turn));
      if (alive.current) setState("idle");
    } catch {
      if (alive.current) setState("failed");
    }
  };

  const layer = { src: url, view, fit, turn, shape: width / height, className: ready ? "" : "opacity-0" };
  const lost = url !== undefined && broken === url;
  return (
    <div {...rest} ref={root} role="group" aria-label={label} className={`[:where(&)]:w-full [:where(&)]:max-w-sm text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      <div
        ref={stage}
        role="application"
        aria-label={words.stage(label)}
        aria-describedby={`${id}-hint`}
        aria-busy={(!ready && !lost) || undefined}
        tabIndex={ready ? 0 : -1}
        // Left and right are those of the photo, in every language.
        dir="ltr"
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={keys}
        onDoubleClick={(e) => ready && settle(heldIn(zoomAt(goal.current, fit, goal.current.zoom > 1.05 ? 1 : 2, spot(e.clientX, e.clientY)), fit, most))}
        className={`relative w-full touch-none overflow-hidden rounded-(--sr-radius-panel) bg-(--sr-lift) outline-(--sr-mark) outline-offset-2 select-none focus-visible:outline-2 ${ready ? (moving ? "cursor-grabbing" : "cursor-grab") : ""}`}
        style={{ aspectRatio: ratio }}
      >
        <div ref={frame} className="absolute inset-[7%]">
          {url && !lost && <Layer {...layer} ref={picture} onLoad={(e) => measure(e.currentTarget)} onError={() => setBroken(url)} />}
          {ready && (
            <>
              {/* Everything that falls outside stays visible under the veil: you see what you leave out. */}
              <span aria-hidden="true" className={`pointer-events-none absolute inset-0 shadow-[0_0_0_100vmax_var(--sr-veil)] outline outline-(--sr-on-veil)/80 ${round ? "rounded-full" : "rounded-[2px]"}`} />
              <span aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-(--sr-dur-quick) ${round ? "rounded-full" : ""} ${moving ? "opacity-100" : "opacity-0"}`}>
                <span className="absolute inset-y-0 left-1/3 w-1/3 border-x border-(--sr-on-veil)/50" />
                <span className="absolute inset-x-0 top-1/3 h-1/3 border-y border-(--sr-on-veil)/50" />
              </span>
            </>
          )}
        </div>
        {lost && <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-(--sr-ink-2)">{words.broken}</p>}
      </div>
      <p id={`${id}-hint`} className="mt-2 text-(--sr-ink-2)">{words.hint}</p>
      <div className="mt-2 flex items-center gap-3">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M2.5 3.5h11v9h-11Zm0 7 3-3 2.4 2.4L10 8l3.5 3" /></svg>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          disabled={!ready}
          aria-label={words.zoom}
          aria-valuetext={words.times(new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(view.zoom))}
          // Each notch zooms by as much, from the first to the last.
          value={Math.round((Math.log(clamp(view.zoom, 1, most)) / Math.log(most)) * 100)}
          onChange={(e) => put(zoomAt(goal.current, fit, most ** (Number(e.target.value) / 100), [0, 0]))}
          className="h-6 min-w-0 flex-1 accent-(--sr-mark) outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:h-11"
        />
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5 shrink-0 text-(--sr-ink-2)" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round"><path d="M2.5 3.5h11v9h-11Zm0 7 3-3 2.4 2.4L10 8l3.5 3" /></svg>
        <button type="button" disabled={!ready} aria-label={words.turn} title={words.turn} onClick={rotate} className={TOOL}>
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M13 3v3.4H9.6M12.8 6.2A5.2 5.2 0 1 0 13 9.4" /></svg>
        </button>
      </div>
      <p role="status" className={`mt-1 ${state === "failed" ? "text-(--sr-bad)" : "text-(--sr-warn)"} empty:sr-only`}>{state === "failed" ? words.failed : short ? words.small(count.format(crop.width), count.format(size)) : ""}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {seen.map((wide) => (
          <span key={wide} aria-hidden="true" dir="ltr" className={`relative block shrink-0 overflow-hidden bg-(--sr-lift) ${round ? "rounded-full" : "rounded-(--sr-radius-inner)"}`} style={{ width: wide, aspectRatio: ratio }}>
            {ready && <Layer {...layer} />}
          </span>
        ))}
        <div className="ms-auto flex flex-wrap justify-end gap-2">
          {onCancel && <button type="button" onClick={onCancel} className={`${BUTTON} hover:bg-(--sr-lift)`}>{words.cancel}</button>}
          <button type="button" disabled={!ready} aria-disabled={state === "busy" || undefined} onClick={() => void finish()} className={`${BUTTON} bg-(--sr-mark) text-(--sr-on-mark) hover:bg-(--sr-mark-hover) disabled:opacity-50 aria-disabled:opacity-70`}>{state === "busy" ? words.working : words.done}</button>
        </div>
      </div>
    </div>
  );
}
