import { flushSync } from "react-dom";
import type { AroundNavHandler } from "wouter";
import { loadBench } from "~/lib/bench";
import { catalog, loadDemo, loadDetail, loadDoc } from "~/lib/catalog";
import { bare } from "~/lib/lang";
import { DEMOS } from "~/lib/stage";
import { still } from "~/lib/view";
import { pageOf } from "~/pages";

/** Ce qu'une page attend avant de se dessiner, en plus de son propre code. */
function dataOf(section: string, name: string | undefined): (Promise<unknown> | null)[] {
  const both = (piece: string | undefined) => (piece ? [loadDetail("components", piece), loadDemo("components", piece)] : []);
  if (section === "principles") return [loadDoc("motion"), loadDoc("anti-slop")];
  if (section === "open-ui") return [loadDoc("open-ui")];
  if (section === "") return both(catalog.demos.find((d) => d.name === DEMOS[0])?.component).slice(1);
  if (!name) return [];
  if (section === "guides") return name === "blender" || name === "installer" ? [loadDoc(name)] : [];
  if (section === "demos") return both(catalog.demos.find((d) => d.name === name)?.component);
  if (section === "skills") return [loadDetail("skills", name), loadBench(name)];
  if (section === "saas") return [import("~/lib/saas").then(({ loadSite }) => loadSite(name))];
  if (section === "pages" || section === "kits" || section === "engines") return [loadDetail(section, name)];
  if (section === "transitions") return [loadDetail("transitions", name), loadDemo("transitions", name)];
  return both(name);
}
/** Commence à charger la page visée et tout ce qu'elle montre d'abord. */
export function prepare(href: string): Promise<unknown> {
  const [, section = "", name] = bare(href.split(/[?#]/)[0] ?? "").split("/");
  return Promise.all([pageOf(section, name), ...dataOf(section, name)]);
}

const PLATE = "piece";
/** La vignette d'une pièce, si elle est à l'écran. */
function plateOf(href: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`[data-plate="${CSS.escape(bare(href))}"]`)].find((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  });
}

let latest = 0;
/** Au-delà, la partie demandée n'existe pas dans cette page. */
const PATIENCE = 10_000;
/**
 * Descend à une partie de la page dès qu'elle est là : sur un appareil ou une connexion lente, la page se dessine bien après son adresse.
 * Si la personne fait défiler ou part ailleurs entre-temps, on la laisse où elle est.
 */
function reach(id: string, turn: number) {
  const ears = new AbortController();
  const { signal } = ears;
  for (const gesture of ["wheel", "touchmove", "keydown"]) addEventListener(gesture, () => ears.abort(), { signal, passive: true });
  const end = performance.now() + PATIENCE;
  const look = () => {
    if (signal.aborted) return;
    const target = turn === latest ? document.getElementById(id) : null;
    target?.scrollIntoView({ behavior: still() ? "instant" : "smooth" });
    if (target || turn !== latest || performance.now() > end) ears.abort();
    else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
/**
 * La vignette cliquée grandit jusqu'à devenir la scène de la fiche, et y retourne en sortant.
 * Ailleurs, un fondu court. La fiche a 250 ms pour arriver\u00a0: au-delà, la page change sans l'attendre.
 */
export const aroundNav: AroundNavHandler = (navigate, to, options) => {
  const turn = ++latest;
  const from = location.pathname;
  const go = () => {
    flushSync(() => navigate(to, options));
    const [page, part] = to.split("#");
    if (!part || page !== from) window.scrollTo(0, 0);
    if (part) reach(part, turn);
    // Au clavier et au lecteur d'écran, la lecture reprend au début de la nouvelle page.
    document.getElementById("content")?.focus({ preventScroll: true });
  };
  // Une ancre de la page ouverte : on y va, sans changer de page.
  if (to.includes("#") && to.split("#")[0] === from) return go();
  const change = () => {
    if (turn !== latest) return;
    if (typeof document.startViewTransition !== "function" || document.hidden) return go();
    const named = [still() ? undefined : plateOf(to)];
    // Deux éléments du même nom annulent tout le mouvement\u00a0: la scène quittée rend le sien.
    if (named[0]) {
      document.querySelector<HTMLElement>(".piece-stage")?.style.setProperty("view-transition-name", "none");
      named[0].style.viewTransitionName = PLATE;
    }
    const move = document.startViewTransition(() => {
      go();
      if (still() || document.querySelector(".piece-stage")) return;
      const home = plateOf(from);
      if (home) home.style.viewTransitionName = PLATE;
      named.push(home);
    });
    void move.finished.finally(() => named.forEach((el) => el?.style.removeProperty("view-transition-name")));
  };
  // Après une mise en ligne, les fichiers de la version ouverte n'existent plus. Chaque adresse est une vraie page : on y va en la chargeant.
  void Promise.race([prepare(to), new Promise((done) => setTimeout(done, 250))]).then(change, () => location.assign(to));
};

/** Le raccourci de recherche, écrit comme sur le clavier de la personne. */
export const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";
