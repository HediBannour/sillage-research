import { useEffect, useRef, useState } from "react";
import { renderOf } from "~/lib/lang";
import { ARRIVED } from "~/ui/waiting";

/** Les largeurs photographiées par scripts/make-films.mjs, la plus grande d'abord. Un site SaaS se lit en petit : il en a deux. */
const SHOTS = { page: [1600, 800, 400], saas: [960, 480] };

interface PosterProps {
  /** Une page futuriste, ou un site SaaS. */
  of?: keyof typeof SHOTS;
  name: string;
  /** Sa largeur à l'écran, comme l'attribut du même nom : le navigateur prend le plus petit fichier qui suffit. */
  sizes: string;
  /** Vue dès l'arrivée : elle passe devant les autres images. */
  eager?: boolean;
  /** Son nom, quand rien ne l'écrit à côté. */
  alt?: string;
  className?: string;
}

/** L'affiche d'une page entière. */
export function Poster({ of = "page", name, sizes, eager = false, alt = "", className = "" }: PosterProps) {
  const [full = 0] = SHOTS[of];
  const file = (width: number) => renderOf(`${of}-${name}${width === full ? "" : `-${width}`}.webp`);
  return (
    <img
      src={file(full)}
      srcSet={SHOTS[of].toReversed().map((width) => `${file(width)} ${width}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      width={full}
      height={full * 0.625}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      // Une affiche qui manque laisse voir la couleur de la page, pas l'icône d'une image cassée.
      onError={(e) => (e.currentTarget.style.visibility = "hidden")}
      className={className}
    />
  );
}

/** La largeur sur laquelle les pages sont composées : en dessous, elles passent à leur mise en page de tablette. */
const DESK = 1360;

interface ReelProps {
  /** L'adresse de la page, seule dans son cadre. */
  src: string;
  /** Où aller, de 0, le haut de la page, à 1, son pied. */
  goal: { readonly current: number };
  /** Où elle en est. Appelé quand la place change, pas à chaque image. */
  onMove?: (at: number) => void;
}

/** La vraie page dans un cadre, à la largeur d'un ordinateur. Elle défile vers `goal` sans à-coup, et ne prend ni la souris ni le clavier. */
export function Reel({ src, goal, onMove }: ReelProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState<{ scale: number; width: number; height: number }>();
  const [arrived, setArrived] = useState(false);
  const say = useRef(onMove);
  useEffect(() => {
    say.current = onMove;
  });
  useEffect(() => {
    const el = frame.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let turn = 0;
    let at = 0;
    let told = 0;
    const follow = () => {
      const view = el.contentWindow;
      const long = (view?.document.documentElement.scrollHeight ?? 0) - (view?.innerHeight ?? 0);
      at += (goal.current * long - at) * 0.06;
      view?.scrollTo({ top: at, behavior: "instant" });
      const part = long > 0 ? at / long : 0;
      if (Math.abs(part - told) > 0.002) say.current?.((told = part));
      turn = requestAnimationFrame(follow);
    };
    const hear = (e: MessageEvent) => {
      if (e.source !== el.contentWindow || e.data !== ARRIVED) return;
      setArrived(true);
      cancelAnimationFrame(turn);
      follow();
    };
    addEventListener("message", hear);
    // Une fenêtre plus large que la page la montre à sa vraie taille : agrandie, elle serait floue.
    const watch = new ResizeObserver(() => {
      const { width, height } = box.getBoundingClientRect();
      const wide = Math.max(DESK, Math.round(width));
      if (width) setSize({ scale: width / wide, width: wide, height: (height * wide) / width });
    });
    watch.observe(box);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(turn);
      removeEventListener("message", hear);
    };
  }, [goal]);
  return (
    <iframe
      ref={frame}
      src={size && src}
      title=""
      aria-hidden="true"
      tabIndex={-1}
      className={`pointer-events-none absolute top-0 left-0 max-w-none origin-top-left transition-opacity delay-300 duration-(--sr-dur-slow) ${arrived ? "" : "opacity-0"}`}
      style={{ width: size?.width, height: size?.height, transform: `scale(${size?.scale ?? 1})` }}
    />
  );
}
