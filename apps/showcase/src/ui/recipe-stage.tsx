import { useEffect, useRef, useState, type ComponentType } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Recipe } from "~/lib/catalog";
import { renderOf } from "~/lib/lang";
import { loadRecipe } from "~/lib/recipes";
import { useScreening } from "~/ui/clip";

type State = { is: "waiting" } | { is: "live"; View?: ComponentType } | { is: "failed"; why: string };

/** Une recette qui tourne pour de vrai. Hors de l'écran, elle est retirée : c'est aussi la preuve qu'elle se range bien. */
export function RecipeStage({ recipe, className = "min-h-[min(34rem,62svh)]" }: { recipe: Pick<Recipe, "id" | "path">; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const still = useReducedMotion(box);
  const [near, setNear] = useState(false);
  const [state, setState] = useState<State>({ is: "waiting" });

  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([e]) => setNear(e?.isIntersecting ?? false), { rootMargin: "120px 0px" });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let gone = false;
    let clean: (() => void) | undefined;
    loadRecipe(recipe.path)
      .then(async (module) => {
        if (gone || !host.current) return;
        if (module.mount) {
          const undo = await module.mount(host.current, { still });
          // La page a pu changer pendant le chargement du moteur.
          if (gone) return undo();
          clean = undo;
        }
        setState({ is: "live", View: module.default });
      })
      .catch((error: unknown) => {
        if (!gone) setState({ is: "failed", why: error instanceof Error ? error.message : String(error) });
      });
    return () => {
      gone = true;
      clean?.();
      setState({ is: "waiting" });
    };
  }, [near, recipe.path, still]);

  const View = state.is === "live" ? state.View : undefined;
  return (
    <div ref={box} data-recipe={recipe.id} data-state={state.is} className={`branded relative flex bg-paper p-6 sm:p-10 ${className}`}>
      {/* Le moteur écrit ici, React à côté : aucun des deux n'efface l'autre. */}
      <div ref={host} className={View ? "hidden" : "flex w-full min-w-0 flex-col justify-center"} />
      {View && (
        <div className="flex w-full min-w-0 flex-col justify-center">
          <View />
        </div>
      )}
      {state.is === "waiting" && <p role="status" className="waiting absolute inset-0 grid place-items-center text-sm text-ink-3">Chargement du moteur</p>}
      {state.is === "failed" && (
        <div role="alert" className="m-auto max-w-prose text-sm">
          <p className="font-medium">Cette recette n’a pas démarré.</p>
          <p className="mt-1 text-ink-2">{state.why}</p>
        </div>
      )}
    </div>
  );
}

/** Le film rendu par la recette. Muet, il joue dès qu'il se voit ; ses commandes l'arrêtent. */
export function Film({ recipe }: { recipe: Recipe }) {
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion(video);
  useScreening(video, !reduced);
  return (
    <video
      ref={video}
      controls
      muted
      loop
      playsInline
      preload="none"
      poster={renderOf(`${recipe.film}.webp`)}
      width="960"
      height="540"
      aria-label={`${recipe.title}. ${recipe.note}`}
      className="aspect-video h-auto w-full bg-paper"
    >
      <source src={renderOf(`${recipe.film}.mp4`)} type="video/mp4" />
    </video>
  );
}
