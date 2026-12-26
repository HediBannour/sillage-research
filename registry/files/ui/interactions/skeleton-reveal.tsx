"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";

export interface SkeletonRevealProps extends Omit<ComponentProps<"div">, "aria-busy" | "children"> {
  /** Vrai quand le contenu réel est arrivé. */
  ready: boolean;
  /**
   * Le composant réel, rempli de données d'exemple de la bonne longueur tant que `ready` est faux.
   * Chaque ligne de texte, image, icône et champ devient une barre de même place et de même taille.
   */
  children: ReactNode;
  /**
   * Attente avant de montrer les barres, en millisecondes. Une réponse plus rapide ne clignote pas.
   * @default 180
   */
  delay?: number;
  /**
   * Durée minimale des barres une fois montrées, en millisecondes.
   * @default 420
   */
  hold?: number;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = { loading: "Chargement" };

/** Ce qui se remplace d'un bloc. `data-bar` force un bloc là où l'on veut une seule barre. */
const WHOLE = "img, svg, video, canvas, picture, input, textarea, select, button, [data-bar]";

/** Le contour de chaque ligne de texte et de chaque image, à sa place exacte, en un seul tracé. `soft` : l'arrondi d'une ligne. */
function barsOf(root: HTMLElement, soft: string): string {
  const base = root.getBoundingClientRect();
  const scale = base.width / root.offsetWidth || 1;
  const bars: string[] = [];
  const add = (box: DOMRect, radius: string, inset: number) => {
    // Un texte réservé aux lecteurs d'écran n'occupe qu'un pixel : il n'a pas de barre.
    if (box.width < 3 || box.height < 3) return;
    const [w, h] = [box.width / scale, (box.height * (1 - inset * 2)) / scale];
    const given = Number.parseFloat(radius) || 0;
    const r = Math.min(radius.includes("%") ? (given * w) / 100 : given, w / 2, h / 2);
    const turn = (x: number, y: number) => `a${r} ${r} 0 0 1 ${x} ${y}`;
    bars.push(`M${(box.x - base.x) / scale + r} ${(box.y - base.y + box.height * inset) / scale}h${w - 2 * r}${turn(r, r)}v${h - 2 * r}${turn(-r, r)}h${2 * r - w}${turn(-r, -r)}v${2 * r - h}${turn(r, -r)}z`);
  };
  const range = document.createRange();
  const read = (node: Node) => {
    if (node instanceof Text) {
      if (!node.data.trim()) return;
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) add(line, soft, 0.16);
    } else if (node instanceof Element) {
      if (node.matches(WHOLE)) add(node.getBoundingClientRect(), getComputedStyle(node).borderRadius, 0);
      else node.childNodes.forEach(read);
    }
  };
  root.childNodes.forEach(read);
  return bars.join("");
}

/** Un chargement dont rien ne bouge à l'arrivée : les barres occupent la place exacte du texte réel, déjà posé dessous. */
export function SkeletonReveal({ ready, children, delay = 180, hold = 420, labels, className = "", ...rest }: SkeletonRevealProps) {
  const words = { ...LABELS, ...labels };
  const stage = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const cover = useRef<HTMLDivElement>(null);
  const since = useRef(0);

  useEffect(() => {
    if (!ready) {
      const timer = setTimeout(() => {
        since.current = Date.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(timer);
    }
    const left = since.current === 0 ? 0 : Math.max(0, hold - (Date.now() - since.current));
    const timer = setTimeout(() => {
      since.current = 0;
      setShown(false);
    }, left);
    return () => clearTimeout(timer);
  }, [ready, delay, hold]);

  const waiting = !ready || shown;
  useLayoutEffect(() => {
    const [el, over] = [stage.current, cover.current];
    if (!waiting || !el || !over) return;
    const observer = new ResizeObserver(() => (over.style.clipPath = `path("${barsOf(el, getComputedStyle(over).borderTopLeftRadius)}")`));
    observer.observe(el);
    return () => observer.disconnect();
  }, [waiting, children]);

  // Le texte d'exemple n'est jamais visible, dans aucune balise : on pourrait le prendre pour un vrai montant.
  const veil = "forced-color-adjust-none text-transparent select-none [&_*]:text-transparent! [&_:is(img,svg,video,canvas,picture,input,textarea,select,button)]:opacity-0";
  return (
    <div {...rest} className={`[:where(&)]:relative ${className}`} aria-busy={waiting}>
      <style href="sr-skeleton" precedence="default">{`@keyframes sr-skeleton { from { transform: translateX(-100%); } to { transform: translateX(200%); } }`}</style>
      <span role="status" className="sr-only">{shown ? words.loading : ""}</span>
      <div ref={stage} inert={waiting} aria-hidden={waiting || undefined} className={waiting ? veil : "[&_*]:[transition:color_var(--sr-dur-slow)]"}>
        {children}
      </div>
      {waiting && (
        // Une seule lueur passe derrière la découpe de toutes les barres. Elle glisse même quand la page est occupée à charger.
        <div ref={cover} aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded-(--sr-radius-inner) bg-(--sr-lift) transition-opacity duration-(--sr-dur-base) [clip-path:inset(50%)] forced-colors:bg-[GrayText] ${shown ? "" : "opacity-0"}`}>
          <span className="absolute inset-y-0 left-0 w-1/2 animate-[sr-skeleton_1.6s_linear_infinite] bg-[linear-gradient(100deg,transparent,var(--sr-rule-strong),transparent)] [animation-play-state:var(--sr-loop)]" />
        </div>
      )}
    </div>
  );
}
