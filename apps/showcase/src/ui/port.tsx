import { useEffect, useRef, type ReactNode } from "react";
import type { Act } from "~/vignettes/hand";

/**
 * Une page en réduction : ce qui se joue au défilement a besoin d'un cadre qui défile.
 * Dans une carte, la main le fait avancer. `at` : où l'arrêter quand personne ne bouge, de 0 à 1.
 */
export function Port({ label, mini = false, live = false, at = 0, children }: { label: string; mini?: boolean; live?: boolean; at?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !mini || live || !at) return;
    const place = () => el.scrollTo({ top: at * (el.scrollHeight - el.clientHeight), behavior: "instant" });
    const observer = new ResizeObserver(place);
    observer.observe(el);
    for (const one of el.children) observer.observe(one);
    return () => observer.disconnect();
  }, [mini, live, at]);
  return mini ? (
    <div className="size-full [container-type:size]">
      <div ref={box} role="region" className="h-full overflow-x-hidden overflow-y-auto [--story-view:100cqh] [scrollbar-width:none]">{children}</div>
    </div>
  ) : (
    <div ref={box} tabIndex={0} role="region" aria-label={label} className="h-[38rem] w-full overflow-x-hidden overflow-y-auto overscroll-contain -outline-offset-2 [--story-view:38rem]">{children}</div>
  );
}

/** La main fait défiler le cadre d'un arrêt à l'autre, puis revient au début. */
export const scrolling = (stops: readonly (readonly [share: number, ms: number, rest: number])[]): Act => async (hand) => {
  await hand.over("[role=region]", [0.7, 0.6]);
  await hand.wait(400);
  for (const [share, ms, rest] of stops) {
    await hand.scroll("[role=region]", share, ms);
    await hand.wait(rest);
  }
  await hand.scroll("[role=region]", 0, 1300);
  await hand.wait(300);
};
