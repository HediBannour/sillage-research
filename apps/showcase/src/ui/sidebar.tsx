import { Suspense, use, useDeferredValue, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Link, useLocation } from "wouter";
import { catalog, published } from "~/lib/catalog";
import { BASE, TWIN, twinOf } from "~/lib/lang";
import { SHORTCUT } from "~/lib/route";
import { loadSearch, tree, type Branch, type Leaf } from "~/lib/tree";
import { setView, useView } from "~/lib/view";
import { BrandDot, PANEL } from "~/ui/brand-panel";
import { ItemLink } from "~/ui/link";
import { Safe } from "~/ui/waiting";

/** Les ondes d'une source qui avance aussi vite qu'elles : elles se touchent devant et s'étirent derrière. C'est un sillage. */
export const Sign = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`fill-none stroke-current ${className}`} strokeWidth="1.5" aria-hidden="true">
    <circle cx="12" cy="12" r="10.5" />
    <circle cx="15" cy="12" r="7.5" />
    <circle cx="18" cy="12" r="4.5" />
  </svg>
);
/** `short` : sur un téléphone étroit, le signe seul. Le nom reste celui que lit un lecteur d'écran. */
export function Brand({ short = false }: { short?: boolean }) {
  return (
    <Link href="/" className="press flex min-h-9 items-center gap-2.5 font-medium tracking-tight whitespace-nowrap">
      <Sign />
      <span className={short ? "max-[26rem]:sr-only" : ""}>Sillage Research</span>
    </Link>
  );
}

/** La même page dans l'autre langue. En développement, une seule langue est servie : le lien ne mènerait nulle part. */
export function Twin() {
  const [path] = useLocation();
  if (import.meta.env.DEV) return null;
  // Les réglages et la recherche en cours suivent.
  return <a href={twinOf(path)} onClick={(e) => (e.currentTarget.href = twinOf(path) + location.search + location.hash)} hrefLang={TWIN.lang} lang={TWIN.lang} className="press flex min-h-8 items-center rounded-control px-2.5 text-xs text-ink-2 hover:bg-lift hover:text-ink pointer-coarse:min-h-11">{TWIN.label}</a>;
}

const sectionOf = (path: string) => (["/", "/mcp", "/principles", "/selection", "/legal"].includes(path) || path.startsWith("/guides") ? "overview" : (path.split("/")[1] ?? ""));
/** Au-delà, un mot de plus trie mieux qu'une liste plus longue. */
const MOST = 40;
const typing = (el: Element | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/** La navigation : chaque section avec son compte exact. Dès que l'on cherche, les réponses prennent sa place, la plus proche d'abord. */
export function Sidebar({ shortcuts = false }: { shortcuts?: boolean }) {
  const [path, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const asked = useDeferredValue(query);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLElement>(null);
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const here = sectionOf(path);
  const asking = asked.trim() !== "";

  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !typing(document.activeElement);
      const command = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if ((!slash && !command) || !field.current?.checkVisibility()) return;
      e.preventDefault();
      field.current.focus();
      field.current.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcuts]);
  // La page ouverte reste en vue dans la liste, même tout en bas.
  useEffect(() => {
    list.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [path]);

  const walk = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const links = [...(list.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLElement);
    const next = at + (e.key === "ArrowDown" ? 1 : -1);
    e.preventDefault();
    if (next < 0) field.current?.focus();
    else links[Math.min(next, links.length - 1)]?.focus();
  };
  const flip = (id: string) =>
    setFlipped((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <div className="group/side flex h-full min-h-0 flex-col">
      <div className="flex min-h-14 shrink-0 items-center justify-between ps-4 pe-3 max-lg:hidden"><Brand /><Twin /></div>
      <div className="shrink-0 px-3 pb-3" onKeyDown={walk}>
        <div className="relative">
          <input
            ref={field}
            type="search"
            value={query}
            onFocus={() => void loadSearch()}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query) {
                // La liste affichée peut avoir une frappe de retard : on cherche ce qui est écrit, pas ce qui est montré.
                void loadSearch().then((search) => {
                  const [best] = search(query).hits;
                  if (best) navigate(best.href);
                }, () => undefined);
              }
              if (e.key === "Escape") {
                if (query) e.stopPropagation();
                setQuery("");
              }
            }}
            placeholder="Chercher"
            enterKeyHint="go"
            aria-label="Chercher dans le catalogue"
            aria-keyshortcuts="/ Control+K Meta+K"
            className="h-9 w-full rounded-control border border-rule bg-transparent ps-3 pe-16 text-sm text-ink outline-mark placeholder:text-ink-2 hover:border-rule-strong focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-base [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd aria-hidden="true" className="label pointer-events-none absolute inset-y-0 end-2.5 flex items-center max-lg:hidden">{SHORTCUT}</kbd>
        </div>
      </div>
      <nav ref={list} aria-label="Catalogue" onKeyDown={walk} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-6 [scrollbar-gutter:stable] [scrollbar-width:thin]">
        <Safe resetKey={asked}>
          {/* La liste des sections reste en place le temps que la première réponse arrive. */}
          <Suspense>
            {asking ? (
              <Answers asked={asked} path={path} />
            ) : (
              <ul>
                {tree.map((branch) => (
                  <Section key={branch.id} branch={branch} path={path} current={here === branch.id} open={(here === branch.id) !== flipped.has(branch.id)} onFlip={() => flip(branch.id)} />
                ))}
              </ul>
            )}
          </Suspense>
          <p className="sr-only" role="status"><Suspense>{asking && <Count asked={asked} />}</Suspense></p>
        </Safe>
      </nav>
      <Foot />
    </div>
  );
}

function Count({ asked }: { asked: string }) {
  const { length } = use(loadSearch())(asked).hits;
  return `${String(length)} ${length > 1 ? "résultats" : "résultat"}`;
}

/** Les réponses, de la plus proche à la plus lointaine. La première est celle qu'ouvre Entrée : elle se voit tant que l'on écrit. */
function Answers({ asked, path }: { asked: string; path: string }) {
  const { hits, corrected, missed } = use(loadSearch())(asked);
  if (hits.length === 0)
    return (
      <p className="px-2.5 py-2 text-sm text-ink-2">
        Rien pour «&nbsp;<bdi>{asked.trim()}</bdi>&nbsp;». La recherche comprend le français et l’anglais&nbsp;: essayez un geste, un objet ou un métier, comme glisser, tableau ou facture.
      </p>
    );
  return (
    <>
      {missed.length > 0 && <p className="px-2.5 pb-2 text-sm text-ink-2">Rien pour «&nbsp;{missed.join(" ")}&nbsp;». Pour le reste de la demande&nbsp;:</p>}
      {corrected.length > 0 && <p className="px-2.5 pb-2 text-sm text-ink-2">Résultats pour «&nbsp;{corrected.join(" ")}&nbsp;»</p>}
      <ul>
        {hits.slice(0, MOST).map((leaf) => (
          <li key={leaf.href} className="group/answer">
            <ItemLink
              href={leaf.href}
              aria-current={path === leaf.href ? "page" : undefined}
              className="block rounded-control px-2.5 py-2 -outline-offset-2 transition-colors duration-(--sr-dur-quick) group-first/answer:group-has-[input:focus]/side:bg-lift hover:bg-lift"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium">{leaf.label}</span>
                <span className="shrink-0 text-xs text-ink-3">{leaf.place}</span>
              </span>
              {leaf.line && <span className="block truncate text-sm text-ink-2">{leaf.line}</span>}
            </ItemLink>
          </li>
        ))}
      </ul>
      {hits.length > MOST && <p className="px-2.5 pt-2 text-sm text-ink-3">Et {hits.length - MOST} autres. Un mot de plus les trie.</p>}
    </>
  );
}

function Section({ branch, path, current, open, onFlip }: { branch: Branch; path: string; current: boolean; open: boolean; onFlip: () => void }) {
  const { label, href, count, leaves } = branch;
  // Le menu existe deux fois sur un téléphone : à gauche, caché, et dans le tiroir.
  const list = useId();
  const groups = [...new Set(leaves.map((l) => l.group))];
  return (
    <li>
      <div className="flex items-center">
        <Link
          href={href}
          aria-current={path === href ? "page" : undefined}
          className={`flex min-h-8 min-w-0 flex-1 items-center justify-between gap-2 rounded-control px-2.5 text-sm font-medium -outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:text-ink pointer-coarse:min-h-11 ${current ? "text-ink" : "text-ink-2"}`}
        >
          <span className="truncate">{label}</span>
          {count !== undefined && <span className="label tabular-nums">{count}</span>}
        </Link>
        {leaves.length > 0 ? (
          <button type="button" onClick={onFlip} aria-expanded={open} aria-controls={open ? list : undefined} aria-label={`${open ? "Replier" : "Déplier"} ${label}`} className="grid size-8 shrink-0 place-items-center rounded-control text-ink-3 -outline-offset-2 hover:text-ink pointer-coarse:size-11">
            <svg viewBox="0 0 16 16" className={`size-3.5 fill-none stroke-current transition-[rotate] duration-(--sr-dur-quick) ${open ? "rotate-90" : ""}`} strokeWidth="1.5" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5" /></svg>
          </button>
        ) : (
          <span className="size-8 shrink-0" />
        )}
      </div>
      {open && leaves.length > 0 && (
        <div id={list} className="ms-2.5 mb-3 border-s border-rule">
          {groups.map((group) => (
            <div key={group ?? ""}>
              {group && <p className="px-3 pt-2.5 pb-1 text-xs text-ink-3">{group}</p>}
              <ul>{leaves.filter((l) => l.group === group).map((l) => <Row key={l.href} leaf={l} current={path === l.href} />)}</ul>
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

function Row({ leaf, current }: { leaf: Leaf; current: boolean }) {
  return (
    <li>
      <ItemLink
        href={leaf.href}
        aria-current={current ? "page" : undefined}
        className={`-ms-px flex min-h-7.5 items-center border-s px-3 py-1 text-sm leading-snug text-pretty -outline-offset-2 transition-colors duration-(--sr-dur-quick) hover:text-ink pointer-coarse:min-h-11 ${current ? "border-ink text-ink" : "border-transparent text-ink-2 hover:border-edge"}`}
      >
        {leaf.label}
      </ItemLink>
    </li>
  );
}

function Foot() {
  const { mode, motion } = useView();
  const face = "press flex min-h-8 items-center rounded-control px-2.5 text-xs text-ink-2 hover:bg-lift hover:text-ink";
  return (
    <div className="shrink-0 border-t border-rule px-2 py-2.5">
      <button type="button" popoverTarget={PANEL} className={`${face} w-full gap-2 text-sm!`}>
        <BrandDot />
        Votre marque
      </button>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setView({ mode: mode === "dark" ? "light" : "dark" })} aria-label={mode === "dark" ? "Dark, passer en clair" : "Light, passer en sombre"} className={`${face} gap-2`}>
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <circle cx="8" cy="8" r="6" className="fill-none stroke-current" strokeWidth="1.5" />
            <path d="M8 2a6 6 0 0 1 0 12Z" className="fill-current" />
          </svg>
          {mode === "dark" ? "Dark" : "Light"}
        </button>
        <button type="button" aria-pressed={motion === "reduce"} onClick={() => setView({ motion: motion === "reduce" ? "full" : "reduce" })} className={`${face} gap-2 aria-pressed:text-ink`}>
          <span aria-hidden="true" className={`size-1.5 rounded-full ${motion === "reduce" ? "bg-ink" : "border border-edge"}`} />
          Reduced Motion
        </button>
      </div>
      <p className="flex flex-wrap items-center text-xs text-ink-2">
        {published && <a href={`https://github.com/${catalog.githubRepo}`} className={face}>GitHub</a>}
        <a href="/LICENSE.txt" className={face}>Licence MIT</a>
        <a href="/THIRD_PARTY_LICENSES.txt" className={face}>Projets tiers</a>
        <a href={`${BASE}/llms.txt`} className={face}>llms.txt</a>
      </p>
    </div>
  );
}

