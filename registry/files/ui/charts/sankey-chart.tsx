"use client";

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { INKED, percentIn, writerIn } from "@/lib/sillage/plot";

export interface SankeyLink {
  /** Nom de l'étape de départ. Une étape existe dès qu'un trajet la cite ; deux étapes différentes portent donc deux noms. */
  from: string;
  /** Nom de l'étape d'arrivée. */
  to: string;
  value: number;
}

export interface SankeyChartProps extends Omit<ComponentProps<"figure">, "aria-labelledby" | "children" | "title"> {
  /** Ce qui circule, écrit comme une phrase. */
  title: string;
  /** Les trajets. Ils vont tous dans le même sens : un trajet qui reviendrait en arrière est ignoré. */
  data: readonly SankeyLink[];
  /** L'étape à regarder en arrivant. Ses trajets sont en couleur tant que la personne n'en vise pas une autre. */
  focus?: string;
  /**
   * Hauteur du dessin, en pixels.
   * @default 320
   */
  height?: number;
  /** Écrit les quantités. Par défaut, le nombre comme la langue l'écrit. */
  format?: (value: number) => string;
  /** Origine des données. */
  note?: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  /** @default "fr-FR" */
  locale?: string;
  className?: string;
}

const LABELS = {
  hint: "Visez une étape pour suivre ce qui y entre et ce qui en sort.",
  from: "Vient de",
  to: "Part vers",
  lost: "s’arrêtent ici",
  start: "Départ",
  end: "Arrivée",
  value: "Quantité",
  empty: "Aucun trajet à montrer.",
};

export interface SankeyNode {
  name: string;
  /** Rang de la colonne, depuis le départ. */
  column: number;
  /** Ce qui passe par l'étape : le plus grand de ce qui entre et de ce qui sort. */
  value: number;
  /** Haut et hauteur, en pour cent du dessin. */
  top: number;
  tall: number;
}
export interface SankeyRibbon extends SankeyLink {
  /** Haut du ruban au départ et à l'arrivée, et son épaisseur, en pour cent du dessin. */
  start: number;
  end: number;
  tall: number;
}

/** Place les étapes en colonnes, d'après le plus long chemin qui y mène, puis les rapproche de ce qui les alimente. `gap` : l'écart entre deux étapes, en pour cent. */
export function layoutOf(data: readonly SankeyLink[], gap = 5): { nodes: SankeyNode[]; ribbons: SankeyRibbon[]; columns: number } {
  const real = data.filter((l) => l.value > 0 && l.from !== l.to);
  const names = [...new Set(real.flatMap((l) => [l.from, l.to]))];
  // Un trajet qui ferme une boucle n'a pas de colonne où aller : il est laissé de côté.
  const links: SankeyLink[] = [];
  const after = (name: string, seen = new Set<string>()): Set<string> => {
    if (!seen.has(name)) {
      seen.add(name);
      for (const l of links) if (l.from === name) after(l.to, seen);
    }
    return seen;
  };
  for (const link of real) if (!after(link.to).has(link.from)) links.push(link);
  const depth = new Map<string, number>();
  const columnOf = (name: string): number => {
    const known = depth.get(name);
    if (known !== undefined) return known;
    const found = Math.max(-1, ...links.filter((l) => l.to === name).map((l) => columnOf(l.from))) + 1;
    depth.set(name, found);
    return found;
  };
  const sum = (list: readonly SankeyLink[]) => list.reduce((all, l) => all + l.value, 0);
  const nodes: SankeyNode[] = names
    .filter((name) => links.some((l) => l.from === name || l.to === name))
    .map((name) => ({ name, column: columnOf(name), value: Math.max(sum(links.filter((l) => l.from === name)), sum(links.filter((l) => l.to === name))), top: 0, tall: 0 }));
  const columns = Math.max(0, ...nodes.map((n) => n.column + 1));
  const lanes = Array.from({ length: columns }, (_, c) => nodes.filter((n) => n.column === c));
  // Une seule échelle pour tout le dessin : à quantité égale, épaisseur égale.
  const scale = Math.min(...lanes.map((lane) => (100 - gap * (lane.length - 1)) / (lane.reduce((all, n) => all + n.value, 0) || 1)));
  const byName = new Map(nodes.map((n) => [n.name, n]));
  const middle = (n: SankeyNode) => n.top + n.tall / 2;
  for (const node of nodes) node.tall = node.value * scale;
  const stack = (lane: SankeyNode[]) => {
    let at = 0;
    for (const node of lane) {
      node.top = Math.max(node.top, at);
      at = node.top + node.tall + gap;
    }
    let floor = 100;
    for (const node of [...lane].reverse()) {
      node.top = Math.min(node.top, floor - node.tall);
      floor = node.top - gap;
    }
  };
  lanes.forEach(stack);
  // Quelques allers et retours suffisent : chaque étape se met en face de ses voisines, et les rubans se croisent moins.
  for (let turn = 0; turn < 8; turn++) {
    for (const lane of turn % 2 ? [...lanes].reverse() : lanes) {
      const pulled = new Map(lane.map((node) => {
        const near = links.filter((l) => (turn % 2 ? l.from : l.to) === node.name);
        const weight = sum(near);
        return [node, weight ? near.reduce((all, l) => all + middle(byName.get(turn % 2 ? l.to : l.from) as SankeyNode) * l.value, 0) / weight : middle(node)] as const;
      }));
      lane.sort((a, b) => (pulled.get(a) ?? 0) - (pulled.get(b) ?? 0));
      for (const node of lane) node.top = Math.max(0, (pulled.get(node) ?? 0) - node.tall / 2);
      stack(lane);
    }
  }
  const topOf = (name: string) => byName.get(name)?.top ?? 0;
  const ribbons = links.map((link) => {
    const above = (list: SankeyLink[], other: (l: SankeyLink) => string) => sum(list.filter((l) => topOf(other(l)) < topOf(other(link)))) * scale;
    return {
      ...link,
      tall: link.value * scale,
      start: topOf(link.from) + above(links.filter((l) => l.from === link.from), (l) => l.to),
      end: topOf(link.to) + above(links.filter((l) => l.to === link.to), (l) => l.from),
    };
  });
  return { nodes: lanes.flat(), ribbons, columns };
}

/** Un ruban, large de la quantité qu'il porte. `x0` et `x1` en pour cent. */
function ribbonPath({ start, end, tall }: SankeyRibbon, x0: number, x1: number): string {
  const half = (x0 + x1) / 2;
  const n = (v: number) => v.toFixed(2);
  return `M${n(x0)} ${n(start)}C${n(half)} ${n(start)} ${n(half)} ${n(end)} ${n(x1)} ${n(end)}V${n(end + tall)}C${n(half)} ${n(end + tall)} ${n(half)} ${n(start + tall)} ${n(x0)} ${n(start + tall)}Z`;
}

/** Ce qui circule d'une étape à l'autre. La largeur d'un ruban est sa quantité ; on vise une étape pour suivre les siens. */
export function SankeyChart({ title, data, focus, height = 320, format, note, labels, locale = "fr-FR", className = "", ...rest }: SankeyChartProps) {
  const words = { ...LABELS, ...labels };
  const id = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [aimed, setAimed] = useState<string | null>(null);
  const write = format ?? writerIn(locale);
  const percent = percentIn(locale);
  const { nodes, ribbons, columns } = layoutOf(data);
  const here = nodes.some((n) => n.name === aimed) ? aimed : nodes.some((n) => n.name === focus) ? focus : null;
  const node = nodes.find((n) => n.name === here);
  const into = ribbons.filter((r) => r.to === here).sort((a, b) => b.value - a.value);
  const out = ribbons.filter((r) => r.from === here).sort((a, b) => b.value - a.value);
  const total = nodes.filter((n) => n.column === 0).reduce((sum, n) => sum + n.value, 0);
  const xOf = (column: number) => (columns > 1 ? (column / (columns - 1)) * 100 : 0);
  const flow = (list: SankeyRibbon[], side: "from" | "to") => list.map((r) => `${r[side]} ${write(r.value)}`).join(", ");
  const read = (name: string) => {
    const [from, to] = [ribbons.filter((r) => r.to === name), ribbons.filter((r) => r.from === name)];
    return [`${name}\u00a0: ${write(nodes.find((n) => n.name === name)?.value ?? 0)}`, from.length && `${words.from} ${flow(from, "from")}`, to.length && `${words.to} ${flow(to, "to")}`].filter(Boolean).join(". ");
  };

  /** Haut et bas changent d'étape dans la colonne ; droite et gauche suivent le plus gros ruban. */
  const steer = (event: KeyboardEvent, name: string) => {
    const now = nodes.find((n) => n.name === name);
    if (!now) return;
    const lane = nodes.filter((n) => n.column === now.column);
    const biggest = (list: SankeyRibbon[]) => [...list].sort((a, b) => b.value - a.value)[0];
    const to = {
      ArrowDown: lane[lane.indexOf(now) + 1]?.name,
      ArrowUp: lane[lane.indexOf(now) - 1]?.name,
      ArrowRight: biggest(ribbons.filter((r) => r.from === name))?.to,
      ArrowLeft: biggest(ribbons.filter((r) => r.to === name))?.from,
    }[event.key];
    if (event.key === "Escape") return setAimed(null);
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    if (!to) return;
    setAimed(to);
    plot.current?.querySelectorAll<HTMLElement>("[data-node]")[nodes.findIndex((n) => n.name === to)]?.focus();
  };

  if (nodes.length === 0) {
    return (
      <figure {...rest} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
        <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium">{title}</figcaption>
        <p className="mt-4 border-t border-(--sr-rule) py-6 text-(--sr-ink-2)">{words.empty}</p>
      </figure>
    );
  }
  const stop = here ?? nodes[0]?.name;
  // Ce qui entre et ne ressort pas s'est arrêté là. Une dernière étape n'a rien perdu : c'est l'arrivée.
  const lost = node && out.length ? into.reduce((sum, r) => sum + r.value, 0) - out.reduce((sum, r) => sum + r.value, 0) : 0;
  return (
    <figure {...rest} className={`@container [:where(&)]:w-full text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`} aria-labelledby={id}>
      <figcaption id={id} className="text-(length:--sr-text-base)/[1.55] font-medium text-balance">{title}</figcaption>
      <p aria-hidden="true" className="mt-1 min-h-10 text-pretty text-(--sr-ink-2) @max-lg:hidden">
        {node ? (
          <>
            <bdi className="font-medium text-(--sr-ink)">{node.name}</bdi> <bdi className="text-(--sr-ink) tabular-nums">{write(node.value)}</bdi>, <bdi className="tabular-nums">{percent(node.value / (total || 1))}</bdi>
            {lost > 0 && <>, <bdi className="tabular-nums">{`${write(lost)} ${words.lost}`}</bdi></>}
            <span className="block tabular-nums">{[into.length && `${words.from} ${flow(into, "from")}`, out.length && `${words.to} ${flow(out, "to")}`].filter(Boolean).join(". ")}</span>
          </>
        ) : words.hint}
      </p>
      <div ref={plot} dir="ltr" onPointerLeave={(e) => e.pointerType !== "touch" && setAimed(null)} className="relative mt-3 @max-lg:hidden" style={{ height }}>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-y-0 start-2 h-full w-[calc(100%-1rem)] transition-[clip-path] duration-(--sr-dur-scene) ease-(--sr-ease-move) [clip-path:inset(0)] starting:[clip-path:inset(0_100%_0_0)] ${INKED}`}>
          {ribbons.map((ribbon) => {
            const on = ribbon.from === here || ribbon.to === here;
            const [a, b] = [nodes.find((n) => n.name === ribbon.from)?.column ?? 0, nodes.find((n) => n.name === ribbon.to)?.column ?? 0];
            return <path key={`${ribbon.from}\n${ribbon.to}`} d={ribbonPath(ribbon, xOf(a), xOf(b))} className={`transition-[fill,fill-opacity] duration-(--sr-dur-base) ${on ? "fill-(--sr-series-1) [fill-opacity:0.62]" : `fill-(--sr-series-0) ${here ? "[fill-opacity:0.2]" : "[fill-opacity:0.38]"}`}`} />;
          })}
        </svg>
        {nodes.map((one) => {
          const end = one.column === columns - 1 && columns > 1;
          const near = one.name === here || into.some((r) => r.from === one.name) || out.some((r) => r.to === one.name);
          return (
            <button
              key={one.name}
              type="button"
              data-node=""
              tabIndex={one.name === stop ? 0 : -1}
              aria-label={read(one.name)}
              aria-current={one.name === here ? "true" : undefined}
              onPointerEnter={() => setAimed(one.name)}
              onFocus={() => setAimed(one.name)}
              onClick={() => setAimed(one.name)}
              onKeyDown={(e) => steer(e, one.name)}
              // La cible fait au moins 24 pixels de haut, même quand l'étape est un trait.
              className="group/node absolute z-10 flex min-h-6 -translate-y-1/2 items-center gap-2 rounded-(--sr-radius-inner) outline-(--sr-mark) focus-visible:outline-2"
              style={{ top: `${one.top + one.tall / 2}%`, height: `${one.tall}%`, ...(end ? { right: 0, flexDirection: "row-reverse" } : { left: `calc(${xOf(one.column) / 100} * (100% - 1rem))` }) }}
            >
              <span className={`relative w-2 shrink-0 self-center rounded-[2px] transition-colors duration-(--sr-dur-base) ${one.name === here ? "bg-(--sr-series-1)" : "bg-(--sr-ink)"} ${INKED}`} style={{ height: `${(one.tall / 100) * height}px`, minHeight: 2 }} />
              <span className={`rounded-(--sr-radius-inner) bg-(--sr-paper)/75 px-1 leading-tight whitespace-nowrap transition-colors duration-(--sr-dur-base) ${end ? "text-end" : "text-start"} ${here && !near ? "text-(--sr-ink-2)" : ""}`}>
                <span dir="auto" className="block">{one.name}</span>
                <span className="block text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2) tabular-nums">{write(one.value)}</span>
              </span>
            </button>
          );
        })}
      </div>
      {/* À l'étroit, les rubans se confondraient : les mêmes trajets en tableau. Au large, il reste pour les lecteurs d'écran. */}
      <table className="mt-3 w-full @lg:sr-only">
        <thead>
          <tr className="border-b border-(--sr-rule) text-start text-(--sr-ink-2)">
            <th scope="col" className="py-2 pe-3 text-start font-normal">{words.start}</th>
            <th scope="col" className="py-2 pe-3 text-start font-normal">{words.end}</th>
            <th scope="col" className="py-2 text-end font-normal">{words.value}</th>
          </tr>
        </thead>
        <tbody>
          {ribbons.map((r) => (
            <tr key={`${r.from}\n${r.to}`} className="border-b border-(--sr-rule) align-baseline">
              <td dir="auto" className="py-2 pe-3">{r.from}</td>
              <td dir="auto" className="py-2 pe-3">{r.to}</td>
              <td className="py-2 text-end tabular-nums"><bdi>{write(r.value)}</bdi></td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="mt-4 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{note}</p>}
    </figure>
  );
}
