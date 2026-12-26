"use client";

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/sillage/use-reduced-motion";
import { layoutOf, type FlowLayout } from "@/lib/sillage/flow";
import { spring } from "@/lib/sillage/spring";

export type FlowStatus = "waiting" | "working" | "blocked" | "done" | "failed" | "skipped";

export interface FlowNode {
  id: string;
  /** Rôle de l'agent, ou nom de l'étape. */
  name: string;
  /** @default "waiting" */
  status?: FlowStatus;
  /** Ce qu'il fait maintenant, ou ce qu'il a rendu. */
  activity?: string;
  /** Mesure libre : « 41 s », « 12 k jetons ». */
  metric?: string;
}
export interface FlowLink {
  from: string;
  to: string;
  /** Ce qui passe, en deux ou trois mots : « 12 sources ». */
  label?: string;
  /** Vrai pendant que quelque chose passe. Par défaut, déduit : l'étape de départ a fini, celle d'arrivée travaille. */
  live?: boolean;
}

export interface AgentFlowProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Nom du schéma. */
  label: string;
  /** Les étapes, dans n'importe quel ordre : le schéma les range seul. */
  nodes: readonly FlowNode[];
  /** Qui transmet à qui. Un lien qui revient en arrière est une reprise, tracée à part. */
  links: readonly FlowLink[];
  /** Étape choisie. */
  value?: string;
  /** Appelé au clic ou avec Entrée. */
  onChange?: (id: string) => void;
  /**
   * Sens de lecture. « auto » : de côté, ou de haut en bas quand la largeur manque.
   * @default "auto"
   */
  flow?: "auto" | "across" | "down";
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  waiting: "En attente",
  working: "Au travail",
  blocked: "Bloqué",
  done: "Terminé",
  failed: "Échec",
  skipped: "Sauté",
  progress: (done: number, total: number) => `${done} sur ${total} terminés`,
  from: (names: string) => `Reçoit de ${names}`,
  to: (names: string) => `Transmet à ${names}`,
  zoomIn: "Agrandir",
  zoomOut: "Réduire",
  follow: "Suivre le travail",
  empty: "Aucune étape. Le schéma se dessine dès que le travail est réparti.",
};

const [WIDE, TALL] = [184, 60];
/** Marge autour du schéma. */
const PAD = 20;
/** Sous cette échelle, on ne lit plus : mieux vaut montrer une partie du schéma, à une taille lisible, et suivre le travail. */
const [READABLE, CLOSE, MOST] = [0.85, 0.92, 1.6];
/** Arrondi des reprises, et distance à laquelle elles longent une étape. */
const [BEND, SIDE] = [10, 22];

interface Line {
  key: string;
  from: string;
  to: string;
  d: string;
  back: boolean;
  label?: string;
  live?: boolean;
  middle: [number, number];
}
interface Drawing {
  width: number;
  height: number;
  spots: Map<string, [number, number]>;
  lines: Line[];
}

/** Du rangement en étages au dessin en pixels. `mirror` : le schéma se lit de droite à gauche. */
function draw(layout: FlowLayout, links: readonly FlowLink[], across: boolean, mirror: boolean): Drawing {
  const longest = Math.max(0, ...links.map((l) => l.label?.length ?? 0));
  const step = across ? WIDE + Math.max(56, longest * 6.6 + 34) : TALL + (longest ? 58 : 44);
  const lane = across ? TALL + 20 : WIDE + 20;
  const center = (layer: number, at: number): [number, number] => {
    const [main, side] = [layer * step, (at - layout.low) * lane];
    return across ? [main + WIDE / 2, side + TALL / 2] : [side + WIDE / 2, main + TALL / 2];
  };
  const raw = new Map([...layout.places].map(([id, p]) => [id, center(p.layer, p.at)] as const));
  let width = Math.max(0, ...[...raw.values()].map(([x]) => x + WIDE / 2));
  let height = Math.max(0, ...[...raw.values()].map(([, y]) => y + TALL / 2));
  // Les reprises passent au-delà des étapes qu'elles survolent, chacune un peu plus loin que la précédente.
  const returns = layout.routes.filter((r) => r.back).map((route, n) => {
    const [a, b] = [layout.places.get(route.to)?.layer ?? 0, layout.places.get(route.from)?.layer ?? 0];
    const under = [...layout.places].filter(([, p]) => p.layer >= a && p.layer <= b).map(([id]) => raw.get(id)?.[across ? 1 : 0] ?? 0);
    const base = Math.max(...under) + (across ? TALL : WIDE) / 2 + 24 + n * 14;
    if (across) height = Math.max(height, base + 12);
    else width = Math.max(width, base + 12);
    return { route, base };
  });
  const fx = (x: number) => Number((mirror ? width - x : x).toFixed(1));
  const at = (x: number, y: number) => `${fx(x)} ${Number(y.toFixed(1))}`;
  const linkOf = (from: string, to: string) => links.find((l) => l.from === from && l.to === to);

  const lines: Line[] = layout.routes.filter((r) => !r.back).map((route) => {
    const [[x0, y0], [x1, y1]] = [raw.get(route.from) ?? [0, 0], raw.get(route.to) ?? [0, 0]];
    const stops: [number, number][] = across ? [[x0 + WIDE / 2, y0]] : [[x0, y0 + TALL / 2]];
    for (const p of route.through) {
      const [x, y] = center(p.layer, p.at);
      stops.push(across ? [x - WIDE / 2, y] : [x, y - TALL / 2], across ? [x + WIDE / 2, y] : [x, y + TALL / 2]);
    }
    stops.push(across ? [x1 - WIDE / 2 - 1, y1] : [x1, y1 - TALL / 2 - 1]);
    let d = `M${at(...(stops[0] ?? [0, 0]))}`;
    stops.slice(1).forEach(([x, y], i) => {
      const [px, py] = stops[i] ?? [0, 0];
      if (i % 2) d += `L${at(x, y)}`;
      else if (across) d += `C${at((px + x) / 2, py)} ${at((px + x) / 2, y)} ${at(x, y)}`;
      else d += `C${at(px, (py + y) / 2)} ${at(x, (py + y) / 2)} ${at(x, y)}`;
    });
    // Ce qui passe s'écrit dans le dernier intervalle, là où le lien n'est plus partagé.
    const [[ax, ay], [bx, by]] = [stops.at(-2) ?? [0, 0], stops.at(-1) ?? [0, 0]];
    const link = linkOf(route.from, route.to);
    return { key: `${route.from}>${route.to}`, from: route.from, to: route.to, d, back: false, label: link?.label, live: link?.live, middle: [fx((ax + bx) / 2), (ay + by) / 2] };
  });
  for (const { route, base } of returns) {
    // Chaque bout sort par le côté libre. Une étape voisine sur le passage ? La reprise contourne, elle ne passe pas derrière.
    const end = (id: string, out: number) => {
      const [x, y] = raw.get(id) ?? [0, 0];
      const [main, side] = across ? [x, y] : [y, x];
      const layer = layout.places.get(id)?.layer;
      const free = ![...layout.places].some(([other, p]) => p.layer === layer && (raw.get(other)?.[across ? 1 : 0] ?? 0) > side + 1);
      return { main, side, free, out, turn: free ? main : main + out * ((across ? WIDE : TALL) / 2 + SIDE) };
    };
    const [a, b] = [end(route.from, 1), end(route.to, -1)];
    const pt = (main: number, side: number) => (across ? at(main, side) : at(side, main));
    const half = (across ? TALL : WIDE) / 2;
    const edge = (across ? WIDE : TALL) / 2;
    const d = [
      a.free ? `M${pt(a.main, a.side + half)}` : `M${pt(a.main + edge, a.side)}L${pt(a.turn - BEND, a.side)}Q${pt(a.turn, a.side)} ${pt(a.turn, a.side + BEND)}`,
      `L${pt(a.turn, base - BEND)}Q${pt(a.turn, base)} ${pt(a.turn - BEND, base)}L${pt(b.turn + BEND, base)}Q${pt(b.turn, base)} ${pt(b.turn, base - BEND)}`,
      b.free ? `L${pt(b.turn, b.side + half + 1)}` : `L${pt(b.turn, b.side + BEND)}Q${pt(b.turn, b.side)} ${pt(b.turn + BEND, b.side)}L${pt(b.main - edge - 1, b.side)}`,
    ].join("");
    const link = linkOf(route.from, route.to);
    const middle = (a.turn + b.turn) / 2;
    lines.push({ key: `${route.from}>${route.to}`, from: route.from, to: route.to, d, back: true, label: link?.label, live: link?.live, middle: across ? [fx(middle), base] : [fx(base), middle] });
  }
  return { width, height, spots: new Map([...raw].map(([id, [x, y]]) => [id, [fx(x), y]])), lines };
}

interface View {
  x: number;
  y: number;
  scale: number;
}
const between = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Qui travaille avec qui, et ce qui circule entre eux. Le schéma se range seul, et la vue suit le travail. */
export function AgentFlow({ label, nodes, links, value, onChange, flow = "auto", labels, locale = "fr-FR", className = "", ref, ...rest }: AgentFlowProps) {
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const port = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(root);
  const [box, setBox] = useState({ width: 0, height: 0, rtl: false });
  const [followed, setFollowed] = useState(true);
  const [over, setOver] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = port.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, height: el.clientHeight, rtl: getComputedStyle(el).direction === "rtl" });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Un état qui change ne déplace rien : le rangement ne dépend que des noms et des liens.
  const shape = JSON.stringify([nodes.map((n) => n.id), links.map((l) => [l.from, l.to])]);
  const layout = useMemo(() => {
    const [ids, pairs] = JSON.parse(shape) as [string[], [string, string][]];
    return layoutOf(ids, pairs.map(([from, to]) => ({ from, to })));
  }, [shape]);
  const sideways = useMemo(() => draw(layout, links, true, box.rtl), [layout, links, box.rtl]);
  const upright = useMemo(() => draw(layout, links, false, false), [layout, links]);
  const fit = (d: Drawing) => Math.min(1, (box.width - PAD * 2) / (d.width || 1), (box.height - PAD * 2) / (d.height || 1));
  // Le sens où tout se lit d'un coup d'œil. Si aucun n'y suffit, la largeur décide.
  const across = flow === "auto" ? (Math.max(fit(sideways), fit(upright)) >= READABLE ? fit(sideways) >= fit(upright) : box.width === 0 || box.width >= 560) : flow === "across";
  const picture = across ? sideways : upright;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const stateOf = (id: string) => byId.get(id)?.status ?? "waiting";

  // --- La vue ---
  const view = useRef<View>({ x: 0, y: 0, scale: 1 });
  const stop = useRef(() => {});
  const placed = useRef(false);
  const { width: wide, height: high } = picture;
  const hold = useCallback(
    ({ x, y, scale }: View): View => {
      // Plus petit que le cadre, le schéma reste au milieu ; plus grand, il ne peut pas en sortir.
      const keep = (at: number, size: number, room: number) => (size * scale + PAD * 2 <= room ? (room - size * scale) / 2 : between(at, room - size * scale - PAD, PAD));
      return { scale, x: keep(x, wide, box.width), y: keep(y, high, box.height) };
    },
    [wide, high, box.width, box.height],
  );
  const show = useCallback((next: View) => {
    view.current = next;
    if (sheet.current) sheet.current.style.transform = `translate(${next.x.toFixed(2)}px, ${next.y.toFixed(2)}px) scale(${next.scale.toFixed(4)})`;
  }, []);
  const glide = useCallback(
    (next: View) => {
      stop.current();
      const from = view.current;
      if (reduced || !placed.current) {
        placed.current = true;
        return show(next);
      }
      if (Math.abs(from.x - next.x) + Math.abs(from.y - next.y) < 1 && Math.abs(from.scale - next.scale) < 0.001) return;
      stop.current = spring({ from: 0, to: 1000, stiffness: 120, damping: 1, onFrame: (n) => {
        const t = n / 1000;
        show({ x: from.x + (next.x - from.x) * t, y: from.y + (next.y - from.y) * t, scale: from.scale + (next.scale - from.scale) * t });
      } });
    },
    [reduced, show],
  );
  // Là où l'on travaille ; sinon là où l'on en est.
  const busy = nodes.filter((n) => n.status === "working" || n.status === "blocked").map((n) => n.id);
  const focus = JSON.stringify(busy.length ? busy : nodes.filter((n) => n.status === "failed").map((n) => n.id));
  const { spots } = picture;
  useLayoutEffect(() => {
    if (!followed || !box.width || !wide) return;
    const all = Math.min(1, (box.width - PAD * 2) / wide, (box.height - PAD * 2) / high);
    const scale = all >= READABLE ? all : CLOSE;
    const seen = (JSON.parse(focus) as string[]).flatMap((id) => spots.get(id) ?? []);
    const middle = (list: number[], or: number) => (list.length ? (Math.min(...list) + Math.max(...list)) / 2 : or);
    // Rien ne travaille encore : on montre le départ, du côté où l'on commence à lire.
    const cx = middle(seen.filter((_, i) => i % 2 === 0), box.rtl ? wide : 0);
    const cy = middle(seen.filter((_, i) => i % 2 === 1), 0);
    glide(hold({ scale, x: box.width / 2 - cx * scale, y: box.height / 2 - cy * scale }));
  }, [followed, focus, spots, wide, high, box, glide, hold]);
  useEffect(() => () => stop.current(), []);

  const zoom = useCallback(
    (by: number, px = box.width / 2, py = box.height / 2, soft = false) => {
      const { x, y, scale } = view.current;
      const next = between(scale * by, Math.min(READABLE, (box.width - PAD * 2) / (wide || 1), (box.height - PAD * 2) / (high || 1)), MOST);
      const to = hold({ scale: next, x: px - ((px - x) / scale) * next, y: py - ((py - y) / scale) * next });
      setFollowed(false);
      if (soft) glide(to);
      else show(to);
    },
    [box.width, box.height, wide, high, hold, glide, show, setFollowed],
  );
  useEffect(() => {
    const el = port.current;
    if (!el) return;
    // La molette fait défiler la page. Avec Ctrl, ou deux doigts qui s'écartent sur un pavé tactile, elle agrandit le schéma.
    const wheel = (event: WheelEvent) => {
      const at = el.getBoundingClientRect();
      const { x, y, scale } = view.current;
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        stop.current();
        zoom(Math.exp(-event.deltaY / 240), event.clientX - at.left, event.clientY - at.top);
      } else if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        const to = hold({ x: x - event.deltaX, y, scale });
        if (to.x === x) return;
        event.preventDefault();
        stop.current();
        setFollowed(false);
        show(to);
      }
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoom, hold, show]);

  // --- Le doigt et la souris ---
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (touches.current.size === 0) dragged.current = false;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const was = touches.current.get(e.pointerId);
    const el = port.current;
    if (!was || !el) return;
    if (!dragged.current && touches.current.size === 1 && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 5) return;
    if (!dragged.current) {
      dragged.current = true;
      stop.current();
      for (const id of touches.current.keys()) el.setPointerCapture(id);
    }
    const others = [...touches.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    const other = others[0];
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const { x, y, scale } = view.current;
    if (other) {
      // Deux doigts : le point pris entre eux reste entre eux.
      const at = el.getBoundingClientRect();
      const by = Math.hypot(e.clientX - other.x, e.clientY - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y));
      zoom(by, (e.clientX + other.x) / 2 - at.left, (e.clientY + other.y) / 2 - at.top);
      return;
    }
    const to = hold({ scale, x: x + e.clientX - was.x, y: y + e.clientY - was.y });
    if (to.x === x && to.y === y) return;
    setFollowed(false);
    show(to);
  };
  const release = (e: PointerEvent<HTMLDivElement>) => void touches.current.delete(e.pointerId);

  // --- Le clavier ---
  const active = cursor !== null && byId.has(cursor) ? cursor : value !== undefined && byId.has(value) ? value : (busy[0] ?? nodes[0]?.id ?? null);
  const reveal = (id: string) => {
    const spot = picture.spots.get(id);
    if (!spot) return;
    const { x, y, scale } = view.current;
    const slide = (at: number, half: number, off: number, room: number) => between(off, half * scale + 8 - at * scale, room - half * scale - 8 - at * scale);
    const to = hold({ scale, x: slide(spot[0], WIDE / 2, x, box.width), y: slide(spot[1], TALL / 2, y, box.height) });
    if (Math.abs(to.x - x) + Math.abs(to.y - y) < 1) return;
    setFollowed(false);
    glide(to);
  };
  const travel = (event: KeyboardEvent, id: string) => {
    const here = layout.places.get(id);
    if (!here) return;
    const [ahead, behind, before, after] = across ? (box.rtl ? ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"] : ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"]) : ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"];
    const near = (list: string[]) => list.map((i) => ({ i, far: Math.abs((layout.places.get(i)?.at ?? 0) - here.at) })).sort((a, b) => a.far - b.far)[0]?.i;
    const row = [...layout.places].filter(([, p]) => p.layer === here.layer).sort((a, b) => a[1].at - b[1].at).map(([i]) => i);
    const flat = layout.routes.filter((r) => !r.back);
    const order = [...layout.places].sort((a, b) => a[1].layer - b[1].layer || a[1].at - b[1].at).map(([i]) => i);
    const next =
      event.key === ahead ? near(flat.filter((r) => r.from === id).map((r) => r.to)) : event.key === behind ? near(flat.filter((r) => r.to === id).map((r) => r.from)) : event.key === before ? row[row.indexOf(id) - 1] : event.key === after ? row[row.indexOf(id) + 1] : event.key === "Home" ? order[0] : event.key === "End" ? order.at(-1) : undefined;
    if (event.key === "+" || event.key === "=") zoom(1.25, undefined, undefined, true);
    else if (event.key === "-") zoom(0.8, undefined, undefined, true);
    else if (event.key === "0") setFollowed(true);
    else if (![ahead, behind, before, after, "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (!next) return;
    setCursor(next);
    port.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(next)}"]`)?.focus({ preventScroll: true });
  };

  // --- Le chemin d'une étape : tout ce qui l'alimente, tout ce qu'elle alimente ---
  const lit = over ?? value ?? null;
  const path = useMemo(() => {
    if (lit === null) return null;
    const reach = (start: string, forward: boolean) => {
      const seen = new Set([start]);
      for (const id of seen) for (const r of layout.routes) if (!r.back && (forward ? r.from : r.to) === id) seen.add(forward ? r.to : r.from);
      return seen;
    };
    return { up: reach(lit, false), down: reach(lit, true) };
  }, [lit, layout]);
  const onPath = (id: string) => !path || path.up.has(id) || path.down.has(id);
  const lineLit = (line: Line) => !path || (!line.back && ((path.up.has(line.from) && path.up.has(line.to)) || (path.down.has(line.from) && path.down.has(line.to)))) || (line.back && (line.from === lit || line.to === lit));

  const list = new Intl.ListFormat(locale);
  const named = (ids: string[]) => list.format(ids.map((id) => byId.get(id)?.name ?? id));
  const tell = (node: FlowNode) => {
    const [from, to] = [layout.routes.filter((r) => r.to === node.id).map((r) => r.from), layout.routes.filter((r) => r.from === node.id).map((r) => r.to)];
    return [`${node.name}, ${words[node.status ?? "waiting"]}`, node.activity, node.metric, from.length ? words.from(named(from)) : "", to.length ? words.to(named(to)) : ""].filter(Boolean).join(". ");
  };
  const stuck = nodes.filter((n) => n.status === "blocked" || n.status === "failed");
  // Rien de visé : ce qui bloque passe avant l'avancement, et se lit en entier.
  const read = lit === null ? stuck[0] : byId.get(lit);

  return (
    <div {...rest} ref={root} role="group" aria-label={label} className={`flex flex-col text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) [:where(&)]:h-[26rem] [:where(&)]:min-w-0 ${className}`}>
      {/* « both » : la position part de zéro, jamais d'une valeur que le navigateur devinerait. */}
      <style href="sr-flow" precedence="default">{`@keyframes sr-flow { from { stroke-dashoffset: 16; } to { stroke-dashoffset: 0; } }`}</style>
      <div
        ref={port}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={(e) => {
          if (!dragged.current) return;
          dragged.current = false;
          e.stopPropagation();
        }}
        className="relative min-h-0 flex-1 cursor-grab touch-pan-y overflow-clip select-none active:cursor-grabbing"
      >
        {nodes.length === 0 && <p className="absolute inset-0 grid place-items-center p-6 text-center text-balance text-(--sr-ink-2)">{words.empty}</p>}
        <div ref={sheet} className="absolute top-0 left-0 origin-top-left" style={{ width: wide, height: high }}>
          <svg aria-hidden="true" width={wide} height={high} className="absolute inset-0 overflow-visible" fill="none">
            {picture.lines.map((line) => {
              const live = line.live ?? (stateOf(line.from) === "done" && stateOf(line.to) === "working");
              const used = live || (stateOf(line.from) === "done" && !["waiting", "skipped"].includes(stateOf(line.to)));
              return (
                <g key={line.d} className={`transition-opacity duration-(--sr-dur-base) starting:opacity-0 ${lineLit(line) ? "" : "opacity-20"}`}>
                  <path d={line.d} stroke={used ? "var(--sr-ink-2)" : "var(--sr-edge)"} strokeWidth="1.25" strokeDasharray={line.back ? "4 4" : undefined} opacity={live ? 0.4 : used ? 1 : 0.7} />
                  {live && <path d={line.d} stroke="var(--sr-ink)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0.1 15.9" className="[animation:sr-flow_0.7s_linear_infinite] [animation-play-state:var(--sr-loop)]" />}
                </g>
              );
            })}
          </svg>
          {picture.lines.map((line) =>
            line.label ? (
              <span key={line.key} aria-hidden="true" className={`absolute bg-(--flow-ground) px-1.5 text-(length:--sr-text-xs)/[1.4] whitespace-nowrap text-(--sr-ink-2) transition-opacity duration-(--sr-dur-base) [--flow-ground:var(--sr-paper)] ${lineLit(line) ? "" : "opacity-20"}`} style={{ left: line.middle[0], top: line.middle[1], translate: "-50% -50%" }}>
                <bdi>{line.label}</bdi>
              </span>
            ) : null,
          )}
          {nodes.map((node) => {
            const [x, y] = picture.spots.get(node.id) ?? [0, 0];
            const status = node.status ?? "waiting";
            return (
              <button
                key={node.id}
                type="button"
                data-id={node.id}
                tabIndex={node.id === active ? 0 : -1}
                aria-label={tell(node)}
                aria-current={node.id === value ? "true" : undefined}
                onClick={() => {
                  setCursor(node.id);
                  onChange?.(node.id);
                }}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && reveal(node.id)}
                onKeyDown={(e) => travel(e, node.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOver(node.id)}
                onPointerLeave={() => setOver(null)}
                className={`absolute top-0 left-0 flex flex-col justify-center rounded-(--sr-radius-control) border px-3 text-start outline-(--sr-mark) outline-offset-2 transition-[translate,opacity,border-color,background-color] duration-(--sr-dur-slow) ease-(--sr-ease-enter) starting:opacity-0 focus-visible:outline-2 ${EDGE[status]} ${node.id === value ? "outline-2" : ""} ${onPath(node.id) ? "" : "opacity-30"}`}
                style={{ width: WIDE, height: TALL, translate: `${x - WIDE / 2}px ${y - TALL / 2}px` }}
              >
                <span className="flex w-full items-center gap-2">
                  <Mark status={status} />
                  <span className="min-w-0 flex-1 truncate font-medium"><bdi>{node.name}</bdi></span>
                  {node.metric && <span className="shrink-0 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3) tabular-nums"><bdi>{node.metric}</bdi></span>}
                </span>
                <span className={`w-full truncate ps-6 text-(length:--sr-text-xs)/[1.4] ${TONE[status] ?? "text-(--sr-ink-2)"}`}>
                  <bdi>{node.activity ?? words[status]}</bdi>
                </span>
              </button>
            );
          })}
        </div>
        {!followed && (
          <button type="button" onClick={() => setFollowed(true)} className="absolute start-1/2 bottom-3 z-10 min-h-9 -translate-x-1/2 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-paper) px-3 font-medium whitespace-nowrap outline-(--sr-mark) transition-opacity duration-(--sr-dur-base) hover:bg-(--sr-lift) focus-visible:outline-2 pointer-coarse:min-h-11 rtl:translate-x-1/2 starting:opacity-0">
            {words.follow}
          </button>
        )}
      </div>
      <div className="flex min-h-11 items-center gap-3 border-t border-(--sr-rule) pt-2">
        {/* Une étape est petite : ce qu'elle fait se lit en entier ici. */}
        <p aria-hidden="true" className="line-clamp-2 min-w-0 flex-1 text-(--sr-ink-2)">
          {read ? <><bdi className="font-medium text-(--sr-ink)">{read.name}</bdi> <bdi className={`ps-2 ${TONE[read.status ?? "waiting"] ?? ""}`}>{read.activity ?? words[read.status ?? "waiting"]}</bdi></> : <bdi className="tabular-nums">{words.progress(nodes.filter((n) => n.status === "done").length, nodes.length)}</bdi>}
        </p>
        <span role="status" className="sr-only">{stuck.map((n) => `${n.name}\u00a0: ${words[n.status ?? "waiting"]}`).join(". ")}</span>
        <span className="flex shrink-0">
          {([[0.8, words.zoomOut, "M3.5 8h9"], [1.25, words.zoomIn, "M3.5 8h9M8 3.5v9"]] as const).map(([by, name, d]) => (
            <button key={name} type="button" aria-label={name} title={name} onClick={() => zoom(by, undefined, undefined, true)} className="grid size-9 place-items-center rounded-(--sr-radius-control) text-(--sr-ink-2) outline-(--sr-mark) hover:bg-(--sr-lift) hover:text-(--sr-ink) focus-visible:outline-2 pointer-coarse:size-11">
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}

const TONE: Partial<Record<FlowStatus, string>> = { blocked: "text-(--sr-warn)", failed: "text-(--sr-bad)" };
const EDGE: Record<FlowStatus, string> = {
  waiting: "border-(--sr-rule-strong) bg-(--sr-paper)",
  working: "border-(--sr-ink) bg-(--sr-card)",
  blocked: "border-(--sr-warn) bg-(--sr-warn-wash)",
  done: "border-(--sr-rule-strong) bg-(--sr-card)",
  failed: "border-(--sr-bad) bg-(--sr-bad-wash)",
  skipped: "border-dashed border-(--sr-rule-strong) bg-(--sr-paper) text-(--sr-ink-2)",
};

/** Une forme par état : pointillé, arc tournant, barres, coche, croix, tiret. */
function Mark({ status }: { status: FlowStatus }) {
  const tone = { waiting: "text-(--sr-ink-3)", working: "text-(--sr-mark)", blocked: "text-(--sr-warn)", done: "text-(--sr-good)", failed: "text-(--sr-bad)", skipped: "text-(--sr-ink-3)" }[status];
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${tone} ${status === "working" ? "animate-spin [animation-duration:1.1s] [animation-play-state:var(--sr-loop)]" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {status === "waiting" && <circle cx="8" cy="8" r="6" strokeDasharray="2.4 2.3" strokeLinecap="butt" />}
      {status === "working" && (
        <>
          <circle cx="8" cy="8" r="6" opacity="0.25" />
          <path d="M8 2a6 6 0 0 1 6 6" />
        </>
      )}
      {status === "blocked" && (
        <>
          <circle cx="8" cy="8" r="6" />
          <path d="M6.3 6v4M9.7 6v4" />
        </>
      )}
      {status === "done" && <path d="M3 8.5l3.5 3.5L13 4.5" />}
      {status === "failed" && <path d="M4 4l8 8M12 4l-8 8" />}
      {status === "skipped" && <path d="M4 8h8" />}
    </svg>
  );
}
