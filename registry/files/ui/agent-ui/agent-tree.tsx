"use client";

import { useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";

export type AgentStatus = "waiting" | "working" | "blocked" | "done" | "failed";

export interface AgentNode {
  id: string;
  /** Rôle de l'agent : « Relecture », « Tests ». */
  name: string;
  status: AgentStatus;
  /** Ce qu'il fait maintenant, ou ce qu'il a rendu. */
  activity?: string;
  /** Mesure libre alignée à droite : « 41 s », « 12 k jetons ». */
  metric?: string;
  children?: AgentNode[];
}

export interface AgentTreeProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Agent principal et ses délégués, sur autant de niveaux que nécessaire. */
  root: AgentNode;
  /** Agent sélectionné. */
  value?: string;
  /** Appelé au clic ou avec Entrée. */
  onChange?: (id: string) => void;
  /** Nom de l'arbre, pour les lecteurs d'écran. */
  label: string;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  waiting: "En attente",
  working: "Au travail",
  blocked: "Bloqué",
  done: "Terminé",
  failed: "Échec",
  /** Résumé d'une branche repliée ou en cours. */
  progress: (done: number, total: number) => `${done} sur ${total} terminés`,
  attention: (count: number) => (count === 1 ? "1 agent attend une réponse" : `${count} agents attendent une réponse`),
  show: "Voir",
};

interface Row {
  node: AgentNode;
  depth: number;
  parent: string | null;
  last: boolean;
  /** Pour chaque ancêtre, faut-il prolonger son trait ? */
  rails: boolean[];
}

function flatten(node: AgentNode, closed: Set<string>, depth = 0, parent: string | null = null, last = true, rails: boolean[] = []): Row[] {
  const row: Row = { node, depth, parent, last, rails };
  if (closed.has(node.id)) return [row];
  const kids = node.children ?? [];
  const next = depth === 0 ? [] : [...rails, !last];
  return [row, ...kids.flatMap((kid, i) => flatten(kid, closed, depth + 1, node.id, i === kids.length - 1, next))];
}
const everyone = (node: AgentNode): AgentNode[] => [node, ...(node.children ?? []).flatMap(everyone)];

/** Qui travaille, qui attend, qui bloque : la délégation d'un agent, vivante et navigable au clavier. */
export function AgentTree({ root, value, onChange, label, labels, className = "", ...rest }: AgentTreeProps) {
  const text = { ...LABELS, ...labels };
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState(root.id);
  const list = useRef<HTMLUListElement>(null);
  const rows = useMemo(() => flatten(root, closed), [root, closed]);
  const blocked = useMemo(() => everyone(root).filter((n) => n.status === "blocked"), [root]);
  const active = rows.some((r) => r.node.id === cursor) ? cursor : root.id;

  const focus = (id: string) => {
    setCursor(id);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus());
  };
  const toggle = (id: string, close: boolean) =>
    setClosed((all) => {
      const next = new Set(all);
      if (close) next.add(id);
      else next.delete(id);
      return next;
    });
  const reveal = (id: string) => {
    setClosed(new Set());
    focus(id);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const at = rows.findIndex((r) => r.node.id === active);
    const row = rows[at];
    if (!row) return;
    const kids = row.node.children ?? [];
    const rtl = list.current ? getComputedStyle(list.current).direction === "rtl" : false;
    const open = rtl ? "ArrowLeft" : "ArrowRight";
    const close = rtl ? "ArrowRight" : "ArrowLeft";
    let target: string | undefined;
    if (event.key === "ArrowDown") target = rows[at + 1]?.node.id;
    else if (event.key === "ArrowUp") target = rows[at - 1]?.node.id;
    else if (event.key === "Home") target = rows[0]?.node.id;
    else if (event.key === "End") target = rows.at(-1)?.node.id;
    else if (event.key === open && kids.length > 0) {
      if (closed.has(row.node.id)) toggle(row.node.id, false);
      else target = kids[0]?.id;
    } else if (event.key === close) {
      if (kids.length > 0 && !closed.has(row.node.id)) toggle(row.node.id, true);
      else target = row.parent ?? undefined;
    } else if (event.key === "Enter" || event.key === " ") onChange?.(row.node.id);
    else return;
    event.preventDefault();
    if (target) focus(target);
  };

  return (
    <div {...rest} className={`@container text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      {blocked[0] && (
        <div role="status" className="mb-2 flex items-center justify-between gap-4 rounded-(--sr-radius-control) bg-(--sr-warn-wash) px-3 py-2 text-(--sr-warn)">
          <bdi className="font-medium">{text.attention(blocked.length)}</bdi>
          <button
            type="button"
            onClick={() => reveal(blocked[0]?.id ?? root.id)}
            className="min-h-6 rounded-(--sr-radius-inner) font-medium underline underline-offset-3 outline-(--sr-mark) outline-offset-2 focus-visible:outline-2"
          >
            {text.show}
          </button>
        </div>
      )}
      <ul ref={list} role="tree" aria-label={label} onKeyDown={onKeyDown}>
        {rows.map(({ node, depth, last, rails }) => {
          const kids = node.children ?? [];
          const isClosed = closed.has(node.id);
          const team = everyone(node).slice(1);
          return (
            <li
              key={node.id}
              role="treeitem"
              data-id={node.id}
              aria-level={depth + 1}
              aria-expanded={kids.length > 0 ? !isClosed : undefined}
              aria-selected={node.id === value}
              tabIndex={node.id === active ? 0 : -1}
              onClick={() => {
                setCursor(node.id);
                onChange?.(node.id);
              }}
              className="flex min-h-11 cursor-pointer items-stretch rounded-(--sr-radius-control) pe-3 -outline-offset-2 outline-(--sr-mark) hover:bg-(--sr-lift) focus-visible:outline-2 aria-selected:bg-(--sr-mark-wash) forced-colors:aria-selected:outline-2"
            >
              {rails.map((on, i) => (
                <span key={i} aria-hidden="true" className={`ms-[1.1rem] w-3.5 shrink-0 ${on ? "border-s border-(--sr-edge)" : ""}`} />
              ))}
              {depth > 0 && (
                <span aria-hidden="true" className="relative ms-[1.1rem] w-3.5 shrink-0">
                  <span className={`absolute start-0 top-0 border-s border-(--sr-edge) ${last ? "h-1/2" : "h-full"}`} />
                  <span className="absolute start-0 top-1/2 w-2.5 border-t border-(--sr-edge)" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 ps-2.5">
                <Mark status={node.status} />
                <span className="min-w-0 flex-1">
                  <bdi className="font-medium">{node.name}</bdi>
                  <span className="sr-only">, {text[node.status]}</span>
                  <span className={`ms-2 @max-md:ms-0 @max-md:block ${node.status === "failed" ? "text-(--sr-bad)" : node.status === "blocked" ? "text-(--sr-warn)" : "text-(--sr-ink-2)"}`}>
                    <bdi>{node.activity ?? text[node.status]}</bdi>
                  </span>
                </span>
                {team.length > 0 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(node.id, !isClosed);
                    }}
                    className="flex min-h-7 shrink-0 items-center gap-1.5 rounded-(--sr-radius-inner) px-1.5 text-(--sr-ink-3) tabular-nums hover:text-(--sr-ink)"
                  >
                    {/* À l'étroit, la place va à l'activité : les coches des lignes disent déjà l'avancement. */}
                    <bdi className="@max-md:hidden">{text.progress(team.filter((n) => n.status === "done").length, team.length)}</bdi>
                    <svg viewBox="0 0 12 12" className={`size-3 transition-transform duration-(--sr-dur-base) ease-(--sr-ease-enter) ${isClosed ? "rtl:rotate-180" : "rotate-90"}`} fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M4 2l4 4-4 4" />
                    </svg>
                  </button>
                )}
                {node.metric && <span className="shrink-0 text-end whitespace-nowrap text-(--sr-ink-2) tabular-nums @md:w-16"><bdi>{node.metric}</bdi></span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Le SVG entier tourne, pas son arc : la carte graphique s'en charge, sans recalcul de mise en page. */
const SPIN = "animate-spin [animation-duration:1.1s] [animation-play-state:var(--sr-loop)]";

/** Une forme par état : pointillé, arc tournant, barre, coche, croix. */
function Mark({ status }: { status: AgentStatus }) {
  const tone = { waiting: "text-(--sr-ink-3)", working: "text-(--sr-mark)", blocked: "text-(--sr-warn)", done: "text-(--sr-good)", failed: "text-(--sr-bad)" }[status];
  return (
    <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${tone} ${status === "working" ? SPIN : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    </svg>
  );
}
