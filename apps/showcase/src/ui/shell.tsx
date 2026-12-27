import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "wouter";
import { catalog, published } from "~/lib/catalog";
import { applyHead, headOf } from "~/lib/head";
import { BASE, LANG } from "~/lib/lang";
import { BrandPanel } from "~/ui/brand-panel";
import { GitHubStar, McpWindow, TryMcp, UnsetRepo } from "~/ui/head-actions";
import { SelectionBar } from "~/ui/selection-bar";
import { Brand, Sidebar, Twin } from "~/ui/sidebar";

const { contact, xHandle } = catalog.publisher;
const QUIET = "underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink";

/** Le cadre du site : la navigation à gauche, la page à droite. Sur un petit écran, la navigation devient un tiroir. */
export function Shell({ children }: { children: ReactNode }) {
  const [path] = useLocation();
  useEffect(() => applyHead(path), [path]);
  // La page se dessine après l'arrivée : sans cela, un lien reçu vers /#live resterait en haut.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink">
      <a href="#content" className="absolute start-4 top-2 z-50 -translate-y-20 rounded-control bg-mark px-4 py-2 text-sm font-medium text-on-mark focus:translate-y-0">
        Aller au contenu
      </a>
      <aside aria-label="Navigation" className="site-side fixed inset-y-0 start-0 z-30 w-65 border-e border-rule bg-side max-lg:hidden">
        <Sidebar shortcuts />
      </aside>
      <BrandPanel />
      <SelectionBar />
      <McpWindow />
      <UnsetRepo />
      <div className="flex min-h-dvh flex-col lg:ps-65">
        <Head />
        <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <footer className="border-t border-rule">
          <div className="mx-auto flex max-w-[96rem] flex-wrap items-baseline justify-between gap-x-10 gap-y-3 px-5 py-8 text-sm text-ink-2 sm:px-8">
            <p>Sillage Research. Licence MIT, tout est à vous.</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {published && <li><a href={`https://github.com/${catalog.githubRepo}`} className={QUIET}>GitHub</a></li>}
              {xHandle && <li><a href={`https://x.com/${xHandle}`} rel="me" className={QUIET}>X</a></li>}
              {contact.includes("@") && <li><a href={`mailto:${contact}`} className={QUIET}>Contact</a></li>}
              <li><Link href="/principles" className={QUIET}>Principes</Link></li>
              <li><Link href="/legal" className={QUIET}>Mentions et données</Link></li>
              <li><a href={`${BASE}/llms-full.txt`} className={QUIET}>llms-full.txt</a></li>
              <li><a href={LANG === "en" ? "/registry/index.en.json" : "/registry/index.json"} className={QUIET}>registry/index.json</a></li>
            </ul>
          </div>
        </footer>
      </div>
    </div>
  );
}

const ICON = "press grid size-11 place-items-center rounded-control text-ink-2 hover:text-ink";

/** En haut de toutes les pages. À gauche, où l'on est une fois le titre passé ; à droite, le dépôt et le serveur MCP. */
function Head() {
  return (
    <header className="site-head sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-rule ps-4 pe-1.5 sm:ps-5 lg:ps-8 lg:pe-8">
      <span className="lg:hidden"><Brand short /></span>
      <Where />
      <div className="flex items-center gap-1 sm:gap-2">
        <GitHubStar />
        <TryMcp />
        <Drawer />
      </div>
    </header>
  );
}

/** Le nom de la page, quand son titre est sorti par le haut. Répété à l'œil seulement : le titre reste le repère de lecture. */
function Where() {
  const [path] = useLocation();
  const [past, setPast] = useState(false);
  useEffect(() => {
    let title: Element | null = null;
    // Le titre peut arriver après la page : on le cherche jusqu'à l'avoir.
    const watch = new IntersectionObserver(([entry]) => setPast(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0)), { rootMargin: "-56px 0px 0px" });
    const find = () => {
      const next = document.querySelector("#content h1");
      if (next === title) return;
      if (title) watch.unobserve(title);
      title = next;
      if (title) watch.observe(title);
      else setPast(false);
    };
    const changes = new MutationObserver(find);
    const main = document.getElementById("content");
    if (main) changes.observe(main, { childList: true, subtree: true });
    find();
    return () => {
      changes.disconnect();
      watch.disconnect();
    };
  }, []);
  const { name, within } = headOf(path);
  return (
    <p aria-hidden="true" className={`min-w-0 flex-1 truncate text-sm transition-[opacity,translate] duration-(--sr-dur-base) ease-enter max-lg:hidden motion-reduce:translate-y-0 ${past ? "" : "translate-y-1 opacity-0"}`}>
      {within && <span className="text-ink-2">{within.label} / </span>}
      {name}
    </p>
  );
}

function Drawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [path] = useLocation();
  useEffect(() => dialog.current?.close(), [path]);
  // Dessiné à la première ouverture : fermé, il doublerait dans chaque page les liens du menu de gauche.
  const [used, setUsed] = useState(false);
  // Le menu s'ouvre sans clavier à l'écran. La loupe, elle, mène droit au champ.
  const open = (search: boolean) => {
    flushSync(() => setUsed(true));
    dialog.current?.showModal();
    (search ? dialog.current?.querySelector<HTMLInputElement>("input[type=search]") : close.current)?.focus();
  };
  return (
    <div className="flex items-center lg:hidden">
        <button type="button" onClick={() => open(true)} aria-label="Chercher" className={ICON}>
          <svg viewBox="0 0 20 20" className="size-5 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><circle cx="9" cy="9" r="5.25" /><path d="m13 13 4 4" /></svg>
        </button>
        <button type="button" onClick={() => open(false)} aria-label="Ouvrir le menu" className={ICON}>
          <svg viewBox="0 0 20 20" className="size-5 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><path d="M3 7h14M3 13h14" /></svg>
        </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        // À côté du menu, ou sur un lien : une ancre de la page ouverte ne change pas d'adresse, le menu se ferme quand même. Le panneau de marque prend sa place.
        onClick={(e) => (e.target === e.currentTarget || (e.target as Element).closest("a, [popovertarget]")) && dialog.current?.close()}
        className="drawer m-0 h-dvh max-h-none w-[min(20rem,86vw)] border-e border-rule bg-side p-0 text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-14 shrink-0 items-center justify-between ps-5 pe-1.5">
            <Brand />
            <div className="flex items-center">
              <Twin />
              <button ref={close} type="button" onClick={() => dialog.current?.close()} aria-label="Fermer le menu" className={ICON}>
                <svg viewBox="0 0 20 20" className="size-5 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1">{used && <Sidebar />}</div>
        </div>
      </dialog>
    </div>
  );
}
