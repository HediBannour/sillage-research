"use client";

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";

export interface MorphingTab {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface MorphingTabsProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** Les onglets et leurs panneaux. */
  tabs: readonly MorphingTab[];
  /** Nom du groupe d'onglets, lu par les lecteurs d'écran. */
  label: string;
  /** Onglet ouvert. À fournir avec `onChange` pour le piloter ; sinon le composant s'en charge. */
  value?: string;
  /** Onglet ouvert au premier affichage. Le premier de la liste par défaut. */
  defaultValue?: string;
  /** Appelé avec l'identifiant de l'onglet choisi. */
  onChange?: (id: string) => void;
  /** Zone libre au bout de la rangée : un bouton Copier, un compteur. */
  aside?: ReactNode;
  className?: string;
}

const TAB = 44;
const CORNER = 14;
const BEND = 9;
/** Ce qui reste visible de l'onglet voisin quand la rangée défile, et la largeur du fondu qui annonce la suite. */
const PEEK = 28;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** Contour d'un seul trait : le panneau, et l'onglet ouvert de `from` à `to`. Sorti de la rangée en défilant, l'onglet se referme à plat. */
export function outline(w: number, h: number, from: number, to: number): string {
  const n = (v: number) => v.toFixed(2);
  const open = Math.min(1, (to - from) / (2 * BEND));
  const inset = CORNER * (1 - open);
  const a = clamp(from, inset, w - inset);
  const b = clamp(to, a, w - inset);
  const crest = TAB * (1 - open);
  const [left, right] = [Math.max(0, a), Math.max(0, w - b)];
  // Contre un bord, l'arrondi du panneau et le raccord de l'onglet s'effacent ensemble.
  const [bendL, bendR] = [Math.min(BEND * open, left / 2), Math.min(BEND * open, right / 2)];
  const [cornerL, cornerR] = [Math.min(CORNER, left - bendL), Math.min(CORNER, right - bendR)];
  const top = Math.min(BEND, (b - a) / 2);
  return [
    `M0 ${n(TAB + cornerL)}Q0 ${TAB} ${n(cornerL)} ${TAB}H${n(a - bendL)}Q${n(a)} ${TAB} ${n(a)} ${n(TAB - bendL)}`,
    `V${n(crest + top)}Q${n(a)} ${n(crest)} ${n(a + top)} ${n(crest)}H${n(b - top)}Q${n(b)} ${n(crest)} ${n(b)} ${n(crest + top)}`,
    `V${n(TAB - bendR)}Q${n(b)} ${TAB} ${n(b + bendR)} ${TAB}H${n(w - cornerR)}Q${n(w)} ${TAB} ${n(w)} ${n(TAB + cornerR)}`,
    `V${n(h - CORNER)}Q${n(w)} ${n(h)} ${n(w - CORNER)} ${n(h)}H${CORNER}Q0 ${n(h)} 0 ${n(h - CORNER)}Z`,
  ].join("");
}

/** Fait défiler la rangée juste assez pour voir l'onglet entier, et un bout du suivant. */
function reveal(strip: HTMLElement, tab: HTMLElement, smooth: boolean): void {
  const [s, t] = [strip.getBoundingClientRect(), tab.getBoundingClientRect()];
  const left = t.left - PEEK < s.left ? t.left - PEEK - s.left : t.right + PEEK > s.right ? Math.min(t.right + PEEK - s.right, t.left - PEEK - s.left) : 0;
  if (left) void strip.scrollBy({ left, behavior: smooth ? "smooth" : "instant" });
}

/** Onglets dont le contour du panneau s'ouvre autour du choix. Un seul trait, qui glisse et s'étire. */
export function MorphingTabs({ tabs, label, value, defaultValue, onChange, aside, className = "", ref, ...rest }: MorphingTabsProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement, []);
  const row = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const edges = useRef<{ a: number; b: number } | null>(null);
  const reduced = useReducedMotion(box);
  const [own, setOwn] = useState(defaultValue ?? tabs[0]?.id ?? "");
  const [height, setHeight] = useState<number>();
  const at = Math.max(0, tabs.findIndex((t) => t.id === (value ?? own)));
  const shown = tabs[at];

  // L'onglet visé bouge avec la largeur de la page et le défilement de la rangée : on le remesure à chaque image du trajet.
  useLayoutEffect(() => {
    const strip = list.current;
    let frame = 0;
    let last = 0;
    const goal = () => {
      const tab = strip?.querySelectorAll<HTMLElement>('[role="tab"]')[at];
      if (!strip || !tab) return null;
      const place = (x: number) => clamp(x - strip.scrollLeft, strip.offsetLeft, strip.offsetLeft + strip.clientWidth);
      return { a: place(tab.offsetLeft), b: place(tab.offsetLeft + tab.offsetWidth) };
    };
    /** Un fondu, du seul côté où il reste des onglets. */
    const hint = () => {
      if (!strip) return;
      const start = Math.abs(strip.scrollLeft);
      const sides = [start, strip.scrollWidth - strip.clientWidth - start].map((v) => `${clamp(v, 0, PEEK)}px`);
      if (getComputedStyle(strip).direction === "rtl") sides.reverse();
      strip.style.setProperty("--fade-left", sides[0] ?? "");
      strip.style.setProperty("--fade-right", sides[1] ?? "");
    };
    const paint = () => {
      if (edges.current && box.current) path.current?.setAttribute("d", outline(box.current.offsetWidth, box.current.offsetHeight, edges.current.a, edges.current.b));
    };
    const step = (now: number) => {
      const to = goal();
      const from = edges.current;
      if (!to || !from) return;
      const delta = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      // Le bord qui mène part vite, l'autre le rattrape : le trait s'étire dans le sens du trajet.
      const right = to.a > from.a;
      const ease = (rate: number) => 1 - Math.exp(-delta * rate);
      from.a += (to.a - from.a) * ease(right ? 11 : 24);
      from.b += (to.b - from.b) * ease(right ? 24 : 11);
      const done = Math.abs(to.a - from.a) + Math.abs(to.b - from.b) < 0.3;
      if (done) edges.current = to;
      paint();
      frame = done ? 0 : requestAnimationFrame(step);
    };
    const settle = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      edges.current = goal();
      paint();
      hint();
    };
    const tab = strip?.querySelectorAll<HTMLElement>('[role="tab"]')[at];
    const glides = edges.current !== null && !reduced;
    if (strip && tab) reveal(strip, tab, glides);
    if (glides) frame = requestAnimationFrame(step);
    else settle();
    paint();
    // Sous le doigt, le contour ne traîne pas : il tient à son onglet.
    const slide = () => (frame ? hint() : settle());
    strip?.addEventListener("scroll", slide, { passive: true });
    const observer = new ResizeObserver(settle);
    if (row.current) observer.observe(row.current);
    // La hauteur, elle, suit le contenu : le trait se redessine sans déplacer l'onglet.
    const tall = new ResizeObserver(paint);
    if (box.current) tall.observe(box.current);
    return () => {
      cancelAnimationFrame(frame);
      strip?.removeEventListener("scroll", slide);
      observer.disconnect();
      tall.disconnect();
    };
  }, [at, tabs.length, reduced]);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pick = (index: number) => {
    const tab = tabs[index];
    if (!tab || tab.disabled) return;
    setOwn(tab.id);
    if (index !== at) onChange?.(tab.id);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const open = tabs.flatMap((t, i) => (t.disabled ? [] : [i]));
    const here = open.indexOf(at);
    const next = {
      ArrowRight: open[(here + (rtl ? open.length - 1 : 1)) % open.length],
      ArrowLeft: open[(here + (rtl ? 1 : open.length - 1)) % open.length],
      Home: open[0],
      End: open.at(-1),
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    pick(next);
    // Le défilement de la rangée est à nous : celui du navigateur sauterait.
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus({ preventScroll: true });
  };

  return (
    <div {...rest} ref={box} className={`[:where(&)]:relative ${className}`}>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <path ref={path} className="fill-(--sr-surface) stroke-(--sr-rule-strong)" />
      </svg>
      <div ref={row} className="relative flex h-11 items-stretch">
        <div
          ref={list}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className="flex min-w-0 overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-left,0px),#000_calc(100%-var(--fade-right,0px)),transparent)] [scrollbar-width:none]"
        >
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${id}-${tab.id}`}
              aria-selected={i === at}
              aria-controls={`${id}-panel`}
              tabIndex={i === at ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => pick(i)}
              className="max-w-full shrink-0 truncate rounded-(--sr-radius-control) px-4 text-(length:--sr-text-sm)/[1.45] font-medium text-(--sr-ink-2) outline-(--sr-mark) -outline-offset-4 transition-colors duration-(--sr-dur-quick) hover:text-(--sr-ink) focus-visible:outline-2 disabled:opacity-40 aria-selected:text-(--sr-ink) sm:px-5"
            >
              {tab.label}
            </button>
          ))}
        </div>
        {aside && <div className="ms-auto flex shrink-0 items-center ps-2">{aside}</div>}
      </div>
      <div className="relative overflow-hidden transition-[height] duration-(--sr-dur-slow) ease-(--sr-ease-enter) motion-reduce:transition-none" style={{ height }}>
        <div ref={inner} role="tabpanel" id={`${id}-panel`} aria-labelledby={shown ? `${id}-${shown.id}` : undefined} tabIndex={0} className="rounded-(--sr-radius-panel) outline-(--sr-mark) -outline-offset-2 focus-visible:outline-2">
          {shown?.content}
        </div>
      </div>
    </div>
  );
}
