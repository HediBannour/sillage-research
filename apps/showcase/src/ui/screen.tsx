import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { Clip } from "~/ui/clip";
import { Reel } from "~/ui/reel";

/** Le temps que la souris doit rester avant qu'une page s'ouvre : traverser la galerie n'en charge aucune. */
const INTENT = 260;

interface ScreenProps {
  /** L'adresse de la page, seule dans son cadre. */
  src: string;
  poster: ReactNode;
  /** Son film, dans « renders ». */
  film: string;
  /** Sa couleur de fond, le temps que l'affiche arrive. */
  back: string;
  /** Une seule page vit à la fois : la galerie dit laquelle. */
  live: boolean;
  onLive: (on: boolean) => void;
  /** Les proportions du cadre. */
  shape?: string;
  /** Le nom et ce qui l'accompagne, sous le cadre : la souris y tient la page ouverte. */
  children: ReactNode;
}

/** Une page entière dans une galerie : son affiche, son film, puis la vraie page dès que la souris s'arrête dessus. Elle défile alors de gauche à droite. */
export function Screen({ src, poster, film, back, live, onLive, shape = "aspect-[16/10]", children }: ScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(box);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Où est la souris sur la carte, de gauche à droite : c'est là que va le défilement. */
  const goal = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  const aim = (e: PointerEvent<HTMLElement>) => {
    const frame = box.current?.getBoundingClientRect();
    if (frame) goal.current = Math.max(0, Math.min(1, (e.clientX - frame.left) / frame.width));
  };
  const enter = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduced) return;
    aim(e);
    wait.current = setTimeout(() => onLive(true), INTENT);
  };
  const leave = () => {
    clearTimeout(wait.current);
    if (live) onLive(false);
  };
  return (
    <div className="group/page relative" onPointerEnter={enter} onPointerMove={aim} onPointerLeave={leave}>
      <div ref={box} style={{ background: back }} className={`relative overflow-hidden rounded-panel border border-rule transition-colors duration-(--sr-dur-quick) group-hover/page:border-rule-strong group-has-[a:focus-visible]/page:border-ink ${shape}`}>
        {poster}
        <Clip file={film} />
        {live && <Reel src={src} goal={goal} />}
      </div>
      {children}
    </div>
  );
}
