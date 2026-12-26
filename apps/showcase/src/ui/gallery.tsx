import { Suspense, use, useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useSearch } from "wouter";
import { FluidSegmentedControl } from "@/interactions/fluid-segmented-control";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { catalog, loadDemo, type Family } from "~/lib/catalog";
import { fetchCopy } from "~/lib/copy";
import { initialValues, type AnyValues, type Demo } from "~/lib/demo";
import { FAMILIES, mixed, pieces, type Piece } from "~/lib/pieces";
import { togglePick, usePicks } from "~/lib/selection";
import { Button } from "~/ui/button";
import { CopyButton } from "~/ui/code";
import { ItemLink } from "~/ui/link";
import { PickIcon } from "~/ui/pick-icon";
import { Safe } from "~/ui/waiting";
import { vignettes } from "~/vignettes";
import { Acted } from "~/vignettes/hand";

type Filter = "all" | Family;
const OPTIONS = [{ value: "all" as Filter, label: "Tout" }, ...FAMILIES.map((f) => ({ value: f.id as Filter, label: f.short }))];

/** Change l'adresse sans quitter la page : le retour en arrière retrouve la galerie comme on l'a laissée. */
function write(change: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(location.search);
  change(params);
  const query = params.toString();
  flushSync(() => history.replaceState(history.state, "", query ? `?${query}` : location.pathname));
}
/** Un filtre : les cartes qui restent glissent à leur nouvelle place. */
export function refine(change: (params: URLSearchParams) => void) {
  const apply = () => write(change);
  if (typeof document.startViewTransition !== "function") return apply();
  const { dataset } = document.documentElement;
  dataset.glide = "";
  void document.startViewTransition(apply).finished.finally(() => delete dataset.glide);
}

/** Une rangée de filtres dont un seul tient à la fois. Le choix va dans l'adresse, sous `param` : il se partage et survit au retour. */
export function Chips({ label, param, names, chosen, className = "flex-wrap" }: { label: string; param: string; names: Record<string, string>; chosen: string | undefined; className?: string }) {
  return (
    <div role="group" aria-label={label} className={`-ms-2.5 flex gap-x-1 gap-y-1 ${className}`}>
      {Object.entries(names).map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === chosen}
          onClick={() => refine((p) => (id === chosen ? p.delete(param) : p.set(param, id)))}
          className="press min-h-8 rounded-control px-2.5 text-sm text-ink-2 hover:text-ink aria-pressed:bg-ink aria-pressed:text-paper pointer-coarse:min-h-11"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

const Grid = ({ list }: { list: Piece[] }) => (
  <ul className="grid grid-flow-dense gap-3 md:grid-cols-2 xl:grid-cols-3">
    {list.map((piece) => (
      <Plate key={piece.name} piece={piece} className={piece.span === 2 ? "md:col-span-2" : ""} />
    ))}
  </ul>
);

/** Les premières rangées, sans trou : une carte double et une simple dans chacune. En demander un nombre pair, pour que les simples aillent aussi par deux sur deux colonnes. */
function firstRows(list: Piece[], rows: number): Piece[] {
  const [wide, single] = [2, 1].map((span) => list.filter((p) => (p.span ?? 1) === span).slice(0, rows));
  const kept = new Set([...(wide ?? []), ...(single ?? [])]);
  return list.filter((p) => kept.has(p));
}

/** Le catalogue : chaque carte montre la vraie pièce en train de vivre. Le filtre est dans l'adresse. `rows` : combien de rangées montrer d'abord. */
export function Gallery({ family, rows = Infinity }: { family?: Family; rows?: number }) {
  const params = new URLSearchParams(useSearch());
  const asked = params.get("family");
  const shown: Filter = family ?? FAMILIES.find((f) => f.id === asked)?.id ?? "all";
  const inside = shown === "all" ? mixed : pieces.filter((p) => p.family === shown);
  // Une famille se range par groupes, le catalogue entier par étiquettes.
  const names = shown === "all" ? catalog.tags : catalog.groups[shown];
  const wears = (p: Piece, t: string) => (shown === "all" ? p.tags.includes(t) : p.group === t);
  const tags = Object.fromEntries(Object.entries(names).filter(([t]) => inside.some((p) => wears(p, t)) && !inside.every((p) => wears(p, t))));
  const tag = Object.keys(tags).find((t) => t === params.get("tag"));
  const list = inside.filter((p) => !tag || wears(p, tag));
  // Une famille ou une étiquette choisie se montre en entier : la limite ne sert qu'au premier coup d'œil.
  const visible = params.has("all") || shown !== "all" || tag ? list : firstRows(list, rows);
  const Title = family ? "h2" : "h3";
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        {!family && (
          <FluidSegmentedControl
            label="Catégorie"
            options={OPTIONS}
            value={shown}
            onChange={(next) =>
              refine((p) => {
                p.delete("tag");
                if (next === "all") p.delete("family");
                else p.set("family", next);
              })
            }
          />
        )}
        <Chips label={shown === "all" ? "Étiquettes" : "Groupes"} param="tag" names={tags} chosen={tag} />
        <p aria-live="polite" className="label ms-auto max-md:hidden">{list.length} {list.length > 1 ? "pièces" : "pièce"}</p>
      </div>
      {shown === "all" ? (
        <Grid list={visible} />
      ) : (
        Object.entries(tags).filter(([t]) => !tag || t === tag).map(([t, name]) => {
          const own = list.filter((p) => p.group === t);
          return (
            <section key={t} aria-label={name} className="not-first-of-type:mt-14">
              <Title className="mb-4 flex items-baseline gap-2.5 text-lg font-medium">
                {name} <span className="label tabular-nums">{own.length}</span>
              </Title>
              <Grid list={own} />
            </section>
          );
        })
      )}
      {visible.length < list.length && (
        <div className="mt-8 flex justify-center">
          <Button onClick={() => write((p) => p.set("all", "1"))}>Afficher les {list.length - visible.length} autres</Button>
        </div>
      )}
    </div>
  );
}

export const SMALL = "label text-label! font-normal! min-h-8! px-2! text-ink-2 hover:text-ink pointer-coarse:min-h-11!";

/** Sans vignette dessinée pour elle, la pièce montre sa démo, réduite. Si la démo dit comment on s'en sert, la main le fait. */
function Mini({ demo, values, play, live, met }: { demo: Promise<Demo>; values?: AnyValues; play: boolean; live: boolean; met: boolean }) {
  const { render, controls, act, draws } = use(demo);
  if (draws && live && !met) return null;
  const scene = render({ ...initialValues(controls), ...values }, true, live && act !== undefined, play);
  return act && live ? <Acted play={play} act={act}>{scene}</Acted> : <>{scene}</>;
}

/** Une démo commentée peut avoir sa propre vignette : son geste n'est pas toujours celui du composant. */
const vignetteOf = (piece: Piece) => vignettes[piece.ux?.name ?? piece.name] ?? vignettes[piece.name];

/** La pièce en marche, à l'échelle du cadre qui la reçoit. `room` : la largeur de ce cadre. `live` : quelqu'un la regarde, et accepte le mouvement. */
export function PlateScene({ piece, play, live = false, room, grow = 1 }: { piece: Piece; play: boolean; live?: boolean; room: number; grow?: number }) {
  const vignette = vignetteOf(piece);
  const { width, zoom: scale = 1, fill = false } = vignette ?? piece.mini ?? {};
  const zoom = Math.min(scale * grow, width ? (room - 32) / width : grow);
  const demo = vignette ? null : loadDemo(piece.kind, piece.name);
  /** Quelqu'un l'a déjà regardée : ce qui se déroule en arrivant a pu commencer. */
  const [met, setMet] = useState(play);
  if (play && !met) setMet(true);
  const scene = vignette ? (vignette.draws && live && !met ? null : <vignette.Scene play={play} live={live} />) : demo && <Mini demo={demo} values={piece.ux?.values} play={play} live={live} met={met} />;
  return (
    <Safe>
      {/* Une pièce plus haute que la carte part du haut. Vivante, elle garde sa taille, et la carte défile avec la main ; figée, elle s'arrête au bord. */}
      <div className={fill ? "flex size-full justify-center" : `my-auto flex min-w-0 justify-center ${live ? "" : "max-h-full"}`} style={{ zoom: fill ? scale : zoom, width: !vignette && !fill ? width : undefined }}>
        <Suspense>{scene}</Suspense>
      </div>
    </Safe>
  );
}
export const fills = (piece: Piece) => (vignetteOf(piece) ?? piece.mini ?? {}).fill === true;

export function Plate({ piece, className = "" }: { piece: Piece; className?: string }) {
  const box = useRef<HTMLLIElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [room, setRoom] = useState(Infinity);
  const reduced = useReducedMotion(box);
  useEffect(() => {
    if (!box.current) return;
    // Montée un peu avant d'arriver à l'écran, animée seulement quand on la voit, retirée une fois loin : cent aperçus vivants pèseraient sur un téléphone.
    const early = new IntersectionObserver(([e]) => setNear(e?.isIntersecting ?? false), { rootMargin: "700px 0px" });
    const now = new IntersectionObserver(([e]) => setSeen(e?.isIntersecting ?? false), { threshold: 0.3 });
    const size = new ResizeObserver(([e]) => e && setRoom(Math.round(e.contentRect.width)));
    early.observe(box.current);
    now.observe(box.current);
    size.observe(box.current);
    return () => {
      size.disconnect();
      early.disconnect();
      now.disconnect();
    };
  }, []);
  const picked = usePicks().some((p) => p.name === piece.name);
  return (
    <li
      ref={box}
      className={`plate relative flex min-w-0 flex-col overflow-hidden rounded-panel border border-rule bg-surface transition-colors duration-(--sr-dur-quick) hover:border-rule-strong has-[a:focus-visible]:border-ink ${className}`}
      style={{ "--plate": `plate-${piece.name}` } as CSSProperties}
    >
      {/* Un cadre qui défile, sans barre : une pièce qui fait avancer ce qui l'entoure s'arrête ici. Et sans ancrage : ce qui bouge dedans ne sert pas de repère à la page, qui se décalerait avec. */}
      <div data-plate={piece.href} inert aria-hidden="true" className={`branded relative flex h-72 min-w-0 overflow-x-hidden overflow-y-auto [overflow-anchor:none] [scrollbar-width:none] sm:h-80 [&::-webkit-scrollbar]:hidden ${fills(piece) ? "justify-center" : "items-start justify-center p-4 sm:p-6"}`}>
        {near && <PlateScene piece={piece} play={seen && !reduced} live={!reduced} room={room} />}
      </div>
      <div className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 pt-0.5 pb-4">
        <h3 className="text-sm font-medium">
          <ItemLink href={piece.href} className="outline-none after:absolute after:inset-0">{piece.title}</ItemLink>
        </h3>
        <p className="col-span-2 row-start-2 text-sm text-balance text-ink-2">{piece.line}</p>
        {/* Au-dessus du lien : copier ne quitte pas le catalogue. */}
        <div className="relative z-10 -me-2 flex">
          <CopyButton look="quiet" label="Code" name={`Copier le code de ${piece.title}`} text={() => fetchCopy(piece, "code")} className={SMALL} />
          <CopyButton look="quiet" label="Prompt" name={`Copier le prompt de ${piece.title}`} text={() => fetchCopy(piece, "prompt")} className={SMALL} />
          <button type="button" aria-pressed={picked} aria-label={`Sélection\u00a0: ${piece.title}`} title={picked ? "Retirer de la sélection" : "Ajouter à la sélection"} onClick={() => togglePick(piece.name, piece.ux?.values)} className="press grid min-h-8 w-8 place-items-center rounded-control text-ink-2 hover:bg-lift hover:text-ink aria-pressed:text-ink pointer-coarse:w-11">
            <PickIcon on={picked} />
          </button>
        </div>
      </div>
    </li>
  );
}
