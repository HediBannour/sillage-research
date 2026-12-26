import { useEffect } from "react";
import { catalog, published } from "~/lib/catalog";
import { LANG } from "~/lib/lang";
import { kept } from "~/lib/store";

/** Le nombre d'étoiles vient de GitHub. Chaque appareil le demande au plus une fois par demi-heure. */
const TTL = 30 * 60_000;
/** GitHub ne répond pas : on redemande plus tôt, sans insister. */
const AGAIN = 5 * 60_000;

interface Stars {
  /** `null` : inconnu. Rien ne s'affiche alors à la place. */
  count: number | null;
  /** Quand le relire. */
  until: number;
}
const NONE: Stars = { count: null, until: 0 };
const stars = kept<Stars>("sillage-stars", {
  read: (saved) => {
    const { count, until } = (saved ?? {}) as Partial<Record<keyof Stars, unknown>>;
    // Un nombre périmé, ou une date impossible, ne se montre pas.
    if (typeof until !== "number" || until < Date.now() || until > Date.now() + TTL) return NONE;
    return { count: typeof count === "number" && count >= 0 ? Math.floor(count) : null, until };
  },
  write: (value) => value,
});

let asking = false;
async function ask(): Promise<void> {
  if (asking || stars.get().until > Date.now()) return;
  asking = true;
  try {
    const answer = await fetch(`https://api.github.com/repos/${catalog.githubRepo}`, { headers: { Accept: "application/vnd.github+json" }, credentials: "omit", signal: AbortSignal.timeout(6000) });
    const { stargazers_count: count } = (answer.ok ? await answer.json() : {}) as { stargazers_count?: unknown };
    if (typeof count !== "number") throw new Error("GitHub ne donne pas de nombre");
    stars.set({ count, until: Date.now() + TTL });
  } catch {
    stars.set({ count: null, until: Date.now() + AGAIN });
  } finally {
    asking = false;
  }
}

/** Le nombre d'étoiles du dépôt, ou `null` : dépôt sans adresse, GitHub muet, ou aucune étoile encore. */
export function useStars(): number | null {
  const { count } = stars.use();
  useEffect(() => {
    if (!published) return;
    // Après tout le reste : ce nombre ne retarde aucune page.
    if (!("requestIdleCallback" in window)) return void setTimeout(() => void ask(), 1200);
    const idle = requestIdleCallback(() => void ask(), { timeout: 3000 });
    return () => cancelIdleCallback(idle);
  }, []);
  return count || null;
}

/** « 1,2 k » : la place est petite. Le nombre entier reste dans le nom du lien. */
export const short = (count: number) => new Intl.NumberFormat(LANG === "en" ? "en-US" : "fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(count);
export const REPO_URL = `https://github.com/${catalog.githubRepo}`;
