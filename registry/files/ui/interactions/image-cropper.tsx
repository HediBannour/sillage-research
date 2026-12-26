"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { spring } from "@/lib/sillage/spring";

/** La découpe, en pixels de la photo d'origine une fois tournée : de quoi la refaire ailleurs, en pleine taille. */
export interface Crop {
  /** Quarts de tour vers la droite, de 0 à 3. À faire avant de découper. */
  turn: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ImageCropperProps extends Omit<ComponentProps<"div">, "children"> {
  /** La photo : une adresse, ou le fichier que l'on vient de choisir. */
  src: string | Blob;
  /** Ce que l'on cadre, pour qui ne voit pas la page : « Photo de profil ». */
  label: string;
  /** Reçoit la photo découpée, et la découpe elle-même. Rendez une promesse : si elle échoue, le cadrage reste. */
  onDone: (photo: Blob, crop: Crop) => unknown;
  /** Referme sans rien rendre. Absent, le bouton « Annuler » n'est pas affiché. */
  onCancel?: () => void;
  /**
   * Largeur divisée par hauteur.
   * @default 1
   */
  ratio?: number;
  /**
   * Montre un rond. La photo rendue reste un rectangle : l'arrondi se fait à l'affichage.
   * @default false
   */
  round?: boolean;
  /**
   * Largeur de la photo rendue, en pixels. Une photo plus petite n'est jamais agrandie.
   * @default 512
   */
  size?: number;
  /**
   * Format rendu. Safari n'écrit pas le WebP : la photo y part en JPEG, ou en PNG si elle a du transparent. Lisez `photo.type`.
   * @default "image/webp"
   */
  type?: "image/webp" | "image/jpeg" | "image/png";
  /** Les largeurs où elle sera vue, en pixels. Chacune donne un aperçu, à sa vraie taille. */
  seen?: readonly number[];
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  stage: (label: string) => `Cadrer\u00a0: ${label}`,
  hint: "Glissez la photo, ou déplacez-la avec les flèches.",
  zoom: "Grossissement",
  times: (zoom: string) => `${zoom} fois`,
  turn: "Tourner d’un quart de tour",
  small: (has: string, asked: string) => `Il reste ${has} pixels de large sur les ${asked} demandés. La photo sera un peu floue.`,
  broken: "Cette photo ne s’ouvre pas. Essayez-en une autre.",
  done: "Utiliser cette photo",
  working: "Préparation…",
  cancel: "Annuler",
  failed: "La photo n’est pas partie. Votre cadrage est toujours là.",
};

/** Le centre du cadre, en parts de la photo, et son grossissement : 1 quand elle remplit juste le cadre. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}
const START: View = { x: 0.5, y: 0.5, zoom: 1 };
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** La part de la photo que montre le cadre, en largeur et en hauteur. `fit` : la forme de la photo sur celle du cadre. */
export function shareOf(fit: number, zoom: number): [number, number] {
  return [Math.min(1, 1 / fit) / zoom, Math.min(1, fit) / zoom];
}
/** Le cadre est toujours plein : la photo s'arrête quand son bord l'atteint. */
export function heldIn(view: View, fit: number, most: number): View {
  const zoom = clamp(view.zoom, 1, most);
  const [w, h] = shareOf(fit, zoom);
  return { x: clamp(view.x, w / 2, 1 - w / 2), y: clamp(view.y, h / 2, 1 - h / 2), zoom };
}
/** Grossit autour d'un point du cadre, compté depuis son centre : ce qu'il montre ne bouge pas. */
export function zoomAt(view: View, fit: number, zoom: number, [x, y]: readonly [number, number]): View {
  const [w, h] = shareOf(fit, view.zoom);
  const [nextW, nextH] = shareOf(fit, zoom);
  return { x: view.x + x * (w - nextW), y: view.y + y * (h - nextH), zoom };
}
/** La découpe en pixels entiers, jamais plus grande que la photo. */
export function cropOf(view: View, fit: number, width: number, height: number, turn: number): Crop {
  const [w, h] = shareOf(fit, view.zoom);
  const left = Math.max(0, Math.round((view.x - w / 2) * width));
  const top = Math.max(0, Math.round((view.y - h / 2) * height));
  return { turn, left, top, width: Math.min(Math.round(w * width), width - left), height: Math.min(Math.round(h * height), height - top) };
}
/** Au-delà du bord, la photo résiste sous la main au lieu de se bloquer. */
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
  /** Largeur sur hauteur, une fois tournée. */
  shape: number;
}
/** La photo derrière son cadre, tout en pourcentages : la même sert à la scène et aux aperçus. */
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
    // Le JPEG n'a pas de transparence : sans ce fond, elle sortirait noire.
    pen.resetTransform();
    pen.globalCompositeOperation = "destination-over";
    pen.fillStyle = "white";
    pen.fillRect(0, 0, canvas.width, canvas.height);
  }
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), type, 0.9));
}
/** Vrai si toute la photo est pleine. Le bord ne compte pas : un arrondi peut y laisser un pixel à moitié couvert. */
function solid(pen: CanvasRenderingContext2D): boolean {
  const { width, height } = pen.canvas;
  if (width < 3 || height < 3) return true;
  const { data } = pen.getImageData(1, 1, width - 2, height - 2);
  for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 255) < 250) return false;
  return true;
}

/** Redessine la découpe dans une toile. Il n'en sort que des pixels : ni le lieu, ni l'heure, ni l'appareil. */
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
  // Un format que le navigateur ne sait pas écrire revient en PNG, cinq à huit fois plus lourd pour une photo.
  return photo.type === type || !solid(pen) ? photo : write(pen, "image/jpeg");
}

const BUTTON = "inline-flex min-h-10 items-center rounded-(--sr-radius-control) px-4 font-medium outline-(--sr-mark) outline-offset-2 focus-visible:outline-2 pointer-coarse:min-h-11";
const TOOL = "grid size-9 shrink-0 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) outline-offset-2 hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-50 pointer-coarse:size-11";

/** Cadrer une photo dans une forme imposée : la glisser, la grossir, la tourner, et voir ce qu'elle donne à sa vraie taille. */
export function ImageCropper({ src, label, onDone, onCancel, ratio = 1, round = false, size = 512, type = "image/webp", seen = [], labels, locale = "fr-FR", className = "", ref, ...rest }: ImageCropperProps) {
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
  /** Où va la photo : le cadrage que l'on rendra, même si un ressort l'y amène encore. */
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
  // On grossit jusqu'à ce qu'un pixel de la photo en fasse un de la découpe, et toujours au moins quatre fois.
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
    // Une photo servie avec la page est parfois lue avant que React ne l'écoute.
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
  /** Pose la photo sans élan : le curseur de grossissement et la molette donnent déjà le mouvement. */
  const put = (to: View) => {
    stop.current();
    goal.current = heldIn(to, fit, most);
    setView(goal.current);
  };
  const spot = (x: number, y: number): readonly [number, number] => {
    const box = frame.current?.getBoundingClientRect();
    return box ? [(x - box.left) / box.width - 0.5, (y - box.top) / box.height - 0.5] : [0, 0];
  };
  /** Le milieu des doigts, et leur écart. */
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
      // La flèche pousse la photo, comme le ferait la main.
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
      // Tant qu'on n'a pas touché la photo, la molette fait défiler la page. Un pincement du pavé, lui, arrive avec Contrôle.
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
    // Le point que l'on regardait reste au centre.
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
        // Gauche et droite sont celles de la photo, dans toutes les langues.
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
              {/* Tout ce qui dépasse reste visible sous le voile : on voit ce que l'on laisse. */}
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
          // Chaque cran grossit d'autant, du premier au dernier.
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
