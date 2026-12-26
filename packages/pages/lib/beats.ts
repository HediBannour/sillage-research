import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/**
 * Ce que la barre du navigateur d'un téléphone cache, puis découvre en se repliant. Zéro partout ailleurs.
 * Le texte et la scène sont composés pour l'écran barre ouverte, `svh` ; la scène se prolonge dessous de cette longueur.
 */
export const BLEED = "100lvh - 100svh";

/** Une règle de la hauteur du cadre. `innerHeight` change quand la barre se replie : s'y fier ferait sauter la scène pendant la lecture. */
function ruler(page: HTMLElement): HTMLElement {
  const stick = document.createElement("i");
  stick.setAttribute("aria-hidden", "true");
  stick.style.cssText = "position:absolute;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  page.append(stick);
  return stick;
}

/**
 * Où en est la lecture : 0 quand le milieu de la première section passe au milieu du cadre, 1 pour la deuxième.
 * Entre les deux, la valeur suit le doigt : une scène s'en sert comme d'une molette.
 */
export function beatOf(sections: readonly HTMLElement[], high: number): number {
  const middle = high / 2;
  let before = 0;
  for (const [i, section] of sections.entries()) {
    const box = section.getBoundingClientRect();
    const center = box.top + box.height / 2;
    if (center >= middle) return i === 0 ? 0 : i - 1 + (middle - before) / (center - before);
    before = center;
  }
  return Math.max(0, sections.length - 1);
}

/** Suit les sections `data-beat` d'une page. `step` : la plus proche, pour le texte. `read` : la position exacte, à lire dans une image. `high` : la hauteur du cadre. */
export function useBeats(root: RefObject<HTMLElement | null>): { step: number; read: () => number; high: () => number } {
  const sections = useRef<HTMLElement[]>([]);
  const frame = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const high = useCallback(() => frame.current?.offsetHeight ?? innerHeight, []);
  const read = useCallback(() => beatOf(sections.current, high()), [high]);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const stick = (frame.current = ruler(page));
    sections.current = [...page.querySelectorAll<HTMLElement>("[data-beat]")];
    const follow = () => setStep(Math.round(read()));
    const first = requestAnimationFrame(follow);
    // En capture : la page peut défiler dans un cadre qui n'est pas la fenêtre.
    document.addEventListener("scroll", follow, { passive: true, capture: true });
    addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(first);
      document.removeEventListener("scroll", follow, { capture: true });
      removeEventListener("resize", follow);
      stick.remove();
    };
  }, [root, read]);
  return { step, read, high };
}

/** Une bande de l'écran, en pixels depuis le haut. */
export interface FreeBand {
  top: number;
  bottom: number;
}
/**
 * La plus grande bande que le texte de chaque section laisse libre, quand cette section est au milieu de l'écran.
 * Un objet qui s'y loge ne passe pas derrière les mots, dans aucune langue. Une barre posée en haut se marque `data-bar`.
 */
export function useFreeBands(root: RefObject<HTMLElement | null>): readonly FreeBand[] {
  const [bands, setBands] = useState<readonly FreeBand[]>([]);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const stick = ruler(page);
    const bar = page.querySelector<HTMLElement>("[data-bar]");
    const frames = [...page.querySelectorAll("[data-beat]")].map((beat) => [...beat.children].find((one) => getComputedStyle(one).position === "sticky") ?? beat);
    const measure = () => {
      const tall = stick.offsetHeight;
      const next = frames.map((frame, i): FreeBand => {
        const box = frame.getBoundingClientRect();
        // Une section plus haute que l'écran en dépasse autant en haut qu'en bas. Plus courte, elle laisse la fin de l'écran à la suivante.
        const [start, high] = [box.top + Math.max(0, box.height - tall) / 2, Math.min(box.height, tall)];
        const texts = [...frame.children].filter((one) => one.textContent?.trim()).map((one) => one.getBoundingClientRect()).filter(({ height }) => height > 1);
        // Une barre qui prend sa place dans la page pousse le premier écran, et ne recouvre que les suivants.
        const pushed = i === 0 ? box.top - page.getBoundingClientRect().top : 0;
        let from = Math.max(0, (bar?.offsetHeight ?? 0) - Math.round(pushed));
        let best = { top: from, bottom: from };
        for (const { top, bottom } of [...texts.sort((a, b) => a.top - b.top), { top: start + high, bottom: 0 }]) {
          const to = Math.round(Math.min(top - start, high));
          if (to - from > best.bottom - best.top) best = { top: from, bottom: to };
          from = Math.max(from, Math.round(bottom - start));
        }
        return best;
      });
      setBands((last) => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    };
    // Une police arrivée en retard change la hauteur d'un texte, pas celle de sa section.
    const watch = new ResizeObserver(measure);
    for (const one of [bar, ...frames.flatMap((frame) => [frame, ...frame.children])]) if (one) watch.observe(one);
    addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      removeEventListener("resize", measure);
      stick.remove();
    };
  }, [root]);
  return bands;
}

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** Passe de 0 à 1 entre deux bornes, sans angle au départ ni à l'arrivée. */
export const ramp = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** La valeur d'un plan à l'autre : un repère par section, un repos sur chacune, un trajet entre deux. */
export function between(stops: readonly number[], at: number): number {
  const i = clamp(Math.floor(at), 0, stops.length - 1);
  const from = stops[i] ?? 0;
  return from + ((stops[i + 1] ?? from) - from) * ramp(0.08, 0.92, at - i);
}
/** Le même trajet pour une position. */
export const along = (stops: readonly (readonly [number, number, number])[], at: number): [number, number, number] => [
  between(stops.map((s) => s[0]), at),
  between(stops.map((s) => s[1]), at),
  between(stops.map((s) => s[2]), at),
];
/** L'air laissé entre un objet et le texte, en pixels. */
const AIR = 12;
/**
 * Loge un objet dans la bande libre. `y` : la hauteur de son centre, en pixels depuis le haut. `fit` : la part de sa taille qu'il garde.
 * `spans` : à chaque section, ce qu'il occupe au-dessus et au-dessous de ce centre, en largeurs d'écran. Trop grand même réduit à `least`, il déborde vers le haut : le texte est dessous.
 */
export function fitBand(bands: readonly FreeBand[], at: number, width: number, spans: readonly (readonly [above: number, below: number])[], least = 0.66): { y: number; fit: number } {
  const seats = bands.map(({ top, bottom }, i) => {
    const [above, below] = spans[i] ?? [0, 0];
    const [room, size] = [bottom - top - AIR * 2, (above + below) * width];
    const fit = clamp(room / Math.max(size, 1), least, 1);
    return { y: bottom - AIR - Math.max(0, room - size * fit) / 2 - below * width * fit, fit };
  });
  return { y: between(seats.map((seat) => seat.y), at), fit: seats.length ? between(seats.map((seat) => seat.fit), at) : 1 };
}
/** Le recul d'un écran couché peu large : l'objet garde sa part de la largeur et ne mord pas sur le texte. Sur un téléphone, le texte prend plus de place. */
export const stepBack = (aspect: number, lying = false) => Math.max(1, (lying ? 2.1 : 1.6) / Math.max(aspect, 1));
/** Un téléphone couché est trop court pour empiler le texte et l'objet : ils se tiennent côte à côte. En pixels de mise en page, pas en points de l'écran. */
export const isLying = (width: number, height: number) => width > height && width < 1024;
