import { Suspense, useState } from "react";
import { catalog, published } from "~/lib/catalog";
import { later } from "~/lib/later";
import { setMcp, useMcp } from "~/lib/mcp";
import { REPO_URL, short, useStars } from "~/lib/stars";
import { FACE, LOOK } from "~/ui/button";
import { Line } from "~/ui/code";
import { ChatGptLogo, ClaudeLogo, GitHubLogo } from "~/ui/logos";

/** Au survol, l'étoile se remplit et tourne d'une branche : elle retombe exactement sur elle-même. */
const Star = () => (
  <svg viewBox="0 0 16 16" className="size-4 shrink-0 origin-[50%_53%] fill-current stroke-current transition-[rotate,fill-opacity] duration-(--sr-dur-slow) ease-enter [fill-opacity:0] group-hover/star:rotate-72 group-hover/star:[fill-opacity:1] group-focus-visible/star:[fill-opacity:1] motion-reduce:rotate-none [[data-motion=reduce]_&]:rotate-none" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
    <path d="m8 1.9 1.91 3.87 4.27.62-3.09 3.01.73 4.25L8 11.64l-3.82 2.01.73-4.25-3.09-3.01 4.27-.62Z" />
  </svg>
);
const UNSET = "depot-sans-adresse";

/**
 * L'étoile du dépôt. Le nombre vient de GitHub ; sans adresse, hors ligne ou à zéro, il n'y a que le mot.
 * `big` : le bouton de l'accueil.
 */
export function GitHubStar({ big = false }: { big?: boolean }) {
  const count = useStars();
  const face = big
    ? `${FACE} ${LOOK.line} min-h-11! group/star`
    : "group/star press flex min-h-9 items-center gap-2 rounded-control border border-rule px-2.5 text-sm font-medium text-ink hover:border-edge hover:bg-lift max-sm:border-transparent max-sm:px-2";
  const said = (
    <>
      <GitHubLogo className="size-4.5" />
      <span className={`flex items-center gap-1.5 ${big ? "" : "max-sm:hidden"}`}>
        {!big && <Star />}
        {big ? "Star on GitHub" : "Star"}
      </span>
      {count !== null && <span className={`border-s border-rule-strong ps-2 tabular-nums text-ink-2 ${big ? "" : "max-sm:hidden"}`}>{short(count)}</span>}
      {big && <Star />}
    </>
  );
  const name = count === null ? (big ? "Star on GitHub" : "Star, dépôt GitHub") : `${big ? "Star on GitHub" : "Star, dépôt GitHub"}, ${count.toLocaleString("fr-FR")} étoiles`;
  if (published) return <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label={name} className={face}>{said}</a>;
  return <button type="button" popoverTarget={UNSET} aria-label={name} className={face}>{said}</button>;
}

/** Une copie du site dont le dépôt n'a pas d'adresse le dit, plutôt que de mener à une page inventée. */
export function UnsetRepo() {
  if (published) return null;
  return (
    <div id={UNSET} popover="auto" className="fixed inset-auto end-4 top-16 m-0 w-[min(26rem,calc(100vw-2rem))] rounded-panel border border-rule-strong bg-card p-5 text-ink shadow-float backdrop:bg-transparent">
      <p className="font-medium">Le dépôt n’a pas encore d’adresse</p>
      <p className="mt-2 mb-4 text-sm text-ink-2">Ce bouton y mènera, avec le vrai nombre d’étoiles. L’adresse se règle à un seul endroit, <code className="text-xs text-ink">githubRepo</code> dans <code className="text-xs text-ink">sillage.config.json</code>.</p>
      <Line text={`pnpm catalog --repo ${catalog.githubRepo.toLowerCase()}`} />
    </div>
  );
}

const McpDialog = later(() => import("~/ui/mcp-dialog").then((m) => m.McpDialog));

/** Le même serveur pour tous les agents : les deux signes disent lesquels, d'un coup d'œil. */
const AGENTS = catalog.agentLogos ? <span className="flex items-center gap-1.5"><ClaudeLogo /><ChatGptLogo /></span> : null;
export function TryMcp({ big = false }: { big?: boolean }) {
  const face = big
    ? `${FACE} ${LOOK.primary} min-h-11!`
    : "press flex min-h-9 items-center gap-2 rounded-control border border-rule px-2.5 text-sm font-medium text-ink hover:border-edge hover:bg-lift";
  return (
    <button type="button" aria-haspopup="dialog" onPointerEnter={() => void McpDialog.ready()} onFocus={() => void McpDialog.ready()} onClick={() => setMcp(true)} className={face}>
      {AGENTS}
      Try MCP
    </button>
  );
}
/** Chargée à la première ouverture, puis gardée : elle se referme en s'effaçant. */
export function McpWindow() {
  const open = useMcp();
  const [asked, setAsked] = useState(false);
  if (open && !asked) setAsked(true);
  return asked ? <Suspense fallback={null}><McpDialog /></Suspense> : null;
}
