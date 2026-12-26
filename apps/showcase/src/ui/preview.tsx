import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { Button, FACE, LOOK } from "~/ui/button";
import { ARRIVED } from "~/ui/waiting";

const SIZES = { wide: 1360, tablet: 820, phone: 390 };
type Size = keyof typeof SIZES;

interface PreviewProps {
  src: string;
  title: string;
  /** Ce qui se voit le temps que la page se dessine. */
  poster?: ReactNode;
  /** Ce qui joue sur l'affiche, quand la page ne s'ouvre pas ici. */
  film?: ReactNode;
  /** Des commandes propres à cet aperçu, au début de la barre, et à sa fin. */
  lead?: ReactNode;
  tail?: ReactNode;
  /** Ce qui se tient sous la page, quand elle s'ouvre ici. */
  foot?: ReactNode;
  /** Le cadre, pour qui veut suivre ou conduire la page, et le moment où elle y est dessinée. */
  frame?: RefObject<HTMLIFrameElement | null>;
  onArrive?: () => void;
  /** Une page longue, dans une autre, retient le doigt : sur un téléphone, son film joue et le plein écran prend le relais. */
  long?: boolean;
}

/** Une page du dépôt dans sa propre fenêtre : ses largeurs, son défilement et son clavier sont ceux d'une vraie page. */
export function Preview({ src, title, poster, film, lead, tail, foot, frame, onArrive, long = false }: PreviewProps) {
  const [size, setSize] = useState<Size>("wide");
  const [take, setTake] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const [arrived, setArrived] = useState(false);
  const say = useRef(onArrive);
  useEffect(() => {
    say.current = onArrive;
  });
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data !== ARRIVED) return;
      setArrived(true);
      say.current?.();
    };
    addEventListener("message", hear);
    // Une page qui échoue doit montrer son erreur, pas une belle photo.
    const late = setTimeout(() => setArrived(true), 8000);
    return () => {
      removeEventListener("message", hear);
      clearTimeout(late);
    };
  }, []);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setRoom(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // Une fenêtre étroite montre la page à sa largeur, sans la réduire.
  const width = size === "wide" ? (room < 640 ? room : Math.max(SIZES.wide, room)) : Math.min(SIZES[size], room);
  const scale = room > 0 ? Math.min(1, room / width) : 1;
  const framed = room > 0 && !(long && room < 640);
  return (
    <section aria-label="Aperçu" className="overflow-hidden rounded-panel border border-rule bg-surface">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-rule p-3">
        {lead}
        <div className="ms-auto flex items-center gap-1">
          <FluidSegmentedControl
            className="me-2 max-md:hidden"
            label="Largeur"
            value={size}
            onChange={setSize}
            options={[
              { value: "wide", label: "Ordinateur" },
              { value: "tablet", label: "Tablette" },
              { value: "phone", label: "Téléphone" },
            ]}
          />
          <Button look="quiet" className={`min-h-9! px-3! ${long ? "max-sm:hidden" : ""}`} onClick={() => setTake(take + 1)}>Recommencer</Button>
          <a href={src} target={long ? undefined : "_blank"} rel="noreferrer" className={`${FACE} ${long ? LOOK.line : LOOK.quiet} min-h-9! px-3!`}>Plein écran</a>
          {tail}
        </div>
      </div>
      <div ref={stage} className={`relative overflow-hidden ${long ? "h-[clamp(20rem,56vw,54rem)] sm:h-[clamp(34rem,78vh,54rem)]" : "h-[clamp(34rem,78vh,54rem)]"}`}>
        {(!arrived || !framed) && poster}
        {room > 0 && !framed && film}
        {framed && (
          <iframe
            ref={frame}
            key={`${src}-${take}`}
            src={src}
            title={`${title}, aperçu`}
            className={`absolute top-0 left-1/2 transition-opacity duration-(--sr-dur-quick) ${arrived ? "" : "opacity-0"} ${size === "wide" ? "" : "outline outline-rule"}`}
            style={{ width, height: `${100 / scale}%`, transformOrigin: "0 0", transform: `scale(${scale}) translateX(-50%)` }}
          />
        )}
      </div>
      {framed && foot}
    </section>
  );
}
