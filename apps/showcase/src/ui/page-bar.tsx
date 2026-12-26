import { useEffect, useState } from "react";
import { BASE } from "~/lib/lang";
import { CopyButton } from "~/ui/code";

/** Vrai pendant que l'on descend : la barre laisse la place. Elle revient quand on remonte, au bout de la page, ou quand la souris s'en approche. */
function useAway(): boolean {
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const follow = () => {
      const end = scrollY + innerHeight > document.documentElement.scrollHeight - 80;
      if (Math.abs(scrollY - last) < 6 && !end) return;
      setAway(scrollY > last && !end);
      last = scrollY;
    };
    const near = (e: PointerEvent) => e.pointerType === "mouse" && e.clientY > innerHeight - 110 && setAway(false);
    addEventListener("scroll", follow, { passive: true });
    addEventListener("pointermove", near, { passive: true });
    return () => {
      removeEventListener("scroll", follow);
      removeEventListener("pointermove", near);
    };
  }, []);
  return away;
}

const ICON = "press grid size-10 shrink-0 place-items-center rounded-control text-ink-2 hover:bg-lift hover:text-ink";
const Arrow = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><path d={d} /></svg>;

interface PageBarProps {
  /** Sa section, telle qu'elle s'écrit dans l'adresse. */
  section: "pages" | "saas";
  name: string;
  /** Toutes les pages de la section : les voisines y sont. */
  list: readonly { name: string; title: string }[];
  copy: (what: "code" | "prompt") => Promise<string>;
}

/**
 * Revenir, passer à la page voisine, copier : posé par le site, la page copiée n'en a pas.
 * Les liens rechargent tout : chaque page a sa feuille de style, et deux ne doivent pas se croiser.
 */
export function PageBar({ section, name, list, copy }: PageBarProps) {
  const away = useAway();
  const at = list.findIndex((p) => p.name === name);
  const [page, before, after] = [list[at], list[(at + list.length - 1) % list.length], list[(at + 1) % list.length]];
  if (!page || !before || !after) return null;
  return (
    <nav
      aria-label="Aperçu de la page"
      data-mode="dark"
      className={`fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center rounded-panel border border-rule-strong bg-surface p-1 font-sans text-sm text-ink transition-[translate,visibility] duration-(--sr-dur-slow) ease-move focus-within:visible focus-within:translate-y-0 motion-reduce:transition-none ${away ? "invisible translate-y-24" : ""}`}
    >
      <a href={`${BASE}/${section}/${name}`} aria-label={`Revenir à la fiche de ${page.title}`} className={ICON}><Arrow d="M10 3.5 5.5 8l4.5 4.5" /></a>
      <span className="truncate px-2 font-medium max-sm:sr-only">{page.title}</span>
      <a href={`${BASE}/preview/${section}/${before.name}`} aria-label={`Page précédente, ${before.title}`} className={ICON}><Arrow d="m4 10 4-4 4 4" /></a>
      <a href={`${BASE}/preview/${section}/${after.name}`} aria-label={`Page suivante, ${after.title}`} className={ICON}><Arrow d="m4 6 4 4 4-4" /></a>
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-rule-strong" />
      <CopyButton look="quiet" label="Copy Code" text={() => copy("code")} className="px-3!" />
      <CopyButton look="primary" label="Copy Prompt" text={() => copy("prompt")} className="px-3!" />
    </nav>
  );
}
