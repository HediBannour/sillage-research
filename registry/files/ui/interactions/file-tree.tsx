"use client";

import { useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";

export interface FileNode {
  name: string;
  /** Présent pour un dossier, même vide. */
  children?: readonly FileNode[];
  /** Précision à droite : une taille, un état. */
  note?: string;
}

export interface FileTreeProps extends Omit<ComponentProps<"div">, "aria-label" | "children" | "onChange" | "role"> {
  /** Les fichiers et les dossiers de la racine. */
  nodes: readonly FileNode[];
  /** Chemin du fichier ouvert, « src/app.tsx ». */
  value?: string;
  /** Appelé avec le chemin du fichier choisi. */
  onChange?: (path: string) => void;
  /** Dossiers ouverts au départ. Par défaut, tous, même ceux qui arrivent plus tard. */
  defaultOpen?: readonly string[];
  /** Nom de l'arborescence. */
  label: string;
  className?: string;
}

interface Row {
  node: FileNode;
  path: string;
  level: number;
  open: boolean;
  position: number;
  size: number;
}

/** Range des chemins en arborescence : dossiers d'abord, puis fichiers, par ordre alphabétique. */
export function treeOf(paths: readonly string[]): FileNode[] {
  const root = new Map<string, string[]>();
  for (const path of paths) {
    const [head = "", ...rest] = path.split("/");
    root.set(head, [...(root.get(head) ?? []), ...(rest.length ? [rest.join("/")] : [])]);
  }
  return [...root]
    .map(([name, inside]) => (inside.length ? { name, children: treeOf(inside) } : { name }))
    .sort((a, b) => Number("children" in b) - Number("children" in a) || a.name.localeCompare(b.name));
}

/** Une arborescence de fichiers. Replier un dossier garde la ligne ouverte en vue, sur le dossier qui la contient. */
export function FileTree({ nodes, value, onChange, defaultOpen, label, className = "", ref, ...rest }: FileTreeProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  /** Ce que la personne a ouvert ou fermé elle-même. Le reste suit le réglage de départ. */
  const [touched, setTouched] = useState<Readonly<Record<string, boolean>>>({});
  const isOpen = (path: string) => touched[path] ?? defaultOpen?.includes(path) ?? true;
  const [focus, setFocus] = useState<string | null>(null);

  const list = (level: number, inside: readonly FileNode[], base: string): Row[] =>
    inside.flatMap((node, i) => {
      const path = base + node.name;
      const shown = node.children !== undefined && isOpen(path);
      return [{ node, path, level, open: shown, position: i + 1, size: inside.length }, ...(shown ? list(level + 1, node.children ?? [], `${path}/`) : [])];
    });
  const rows = list(1, nodes, "");
  // Un fichier ouvert dans un dossier replié : le dossier visible le plus proche le signale.
  const marked = value && (rows.findLast((r) => value === r.path || value.startsWith(`${r.path}/`))?.path ?? null);
  const stop = rows.some((r) => r.path === focus) ? focus : (marked ?? rows[0]?.path);

  const toggle = (path: string) => setTouched((all) => ({ ...all, [path]: !isOpen(path) }));
  const act = (row: Row) => (row.node.children ? toggle(row.path) : onChange?.(row.path));
  const go = (path: string | undefined) => {
    if (!path) return;
    setFocus(path);
    root.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)?.focus();
  };
  const keys = (e: KeyboardEvent, row: Row, at: number) => {
    const folder = row.node.children !== undefined;
    const parent = row.path.slice(0, Math.max(0, row.path.lastIndexOf("/")));
    // En arabe, le dossier s'ouvre vers la gauche : les deux flèches échangent leur rôle.
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const [inward, outward] = rtl ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
    if (e.key === "ArrowDown") go(rows[at + 1]?.path);
    else if (e.key === "ArrowUp") go(rows[at - 1]?.path);
    else if (e.key === "Home") go(rows[0]?.path);
    else if (e.key === "End") go(rows.at(-1)?.path);
    else if (e.key === inward && folder) {
      if (row.open) go(rows[at + 1]?.path);
      else toggle(row.path);
    } else if (e.key === outward) {
      if (row.open) toggle(row.path);
      else go(parent || undefined);
    } else if (e.key === "Enter" || e.key === " ") act(row);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) go([...rows.slice(at + 1), ...rows.slice(0, at)].find((r) => r.node.name.toLowerCase().startsWith(e.key.toLowerCase()))?.path);
    else return;
    e.preventDefault();
  };

  return (
    <div {...rest} ref={root} role="tree" aria-label={label} className={`text-(length:--sr-text-sm)/[1.45] text-(--sr-ink) ${className}`}>
      {rows.map((row, at) => (
        <div
          key={row.path}
          role="treeitem"
          data-path={row.path}
          aria-level={row.level}
          aria-posinset={row.position}
          aria-setsize={row.size}
          aria-expanded={row.node.children ? row.open : undefined}
          aria-selected={row.path === value}
          tabIndex={row.path === stop ? 0 : -1}
          onClick={() => {
            setFocus(row.path);
            act(row);
          }}
          onKeyDown={(e) => keys(e, row, at)}
          className={`relative flex min-h-8 cursor-pointer items-center gap-2 rounded-(--sr-radius-control) pe-2.5 outline-(--sr-mark) -outline-offset-2 select-none hover:bg-(--sr-lift) focus-visible:outline-2 ${row.path === marked ? "bg-(--sr-lift) text-(--sr-ink) forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]" : "text-(--sr-ink-2)"}`}
          style={{ paddingInlineStart: `${row.level * 16 - 6}px` }}
        >
          {/* Un filet par niveau : l'œil retrouve le dossier parent sans compter les espaces. */}
          {Array.from({ length: row.level - 1 }, (_, i) => <span key={i} aria-hidden="true" className="absolute inset-y-0 w-px bg-(--sr-rule)" style={{ insetInlineStart: `${i * 16 + 18}px` }} />)}
          <Glyph folder={row.node.children !== undefined} open={row.open} />
          <bdi className={`min-w-0 flex-1 truncate ${row.node.children ? "text-(--sr-ink)" : ""}`}>{row.node.name}</bdi>
          {row.node.note && <span className="shrink-0 text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-3)">{row.node.note}</span>}
        </div>
      ))}
    </div>
  );
}

const Glyph = ({ folder, open }: { folder: boolean; open: boolean }): ReactNode => (
  <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-(--sr-ink-3)" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {folder ? <path d="M6 3.5 10.5 8 6 12.5" className={`origin-center transition-[rotate] duration-(--sr-dur-quick) ease-(--sr-ease-enter) ${open ? "rotate-90" : "rtl:rotate-180"}`} /> : <path d="M4 2.5h5L12 5.5v8H4zM9 2.5v3h3" />}
  </svg>
);
