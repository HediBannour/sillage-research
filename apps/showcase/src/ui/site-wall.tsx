import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { catalog, type SiteName } from "~/lib/catalog";
import { renderOf } from "~/lib/lang";
import sheets from "~/lib/wall.json";
import { Clip } from "~/ui/clip";
import { ItemLink } from "~/ui/link";
import { Poster } from "~/ui/reel";

const { across, width, height, names } = sheets.saas;
const down = Math.ceil(names.length / across);
/** Les sites du film, dans l'ordre de ses cases. */
const placed = names.map((name) => catalog.saas.find((site) => site.name === name));
/** Une case aux coins ronds, répétée : elle découpe d'un coup l'image et le film. */
const CELL = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect x="2" y="2" width="156" height="96" rx="5"/></svg>`)}")`;
/** Le temps de s'arrêter sur un site, en millisecondes : traverser le mur n'en fait sortir aucun. */
const STAY = 140;
const share = (at: number, most: number) => `${(at / Math.max(1, most - 1)) * 100}%`;

/** Les cent sites d'un seul regard : une image, un film, et des liens posés dessus. Celui où l'on s'arrête sort du mur et joue le sien. */
export function SiteWall() {
  const [pointed, setPointed] = useState(catalog.saas[0]);
  const [out, setOut] = useState<string>();
  const stay = useRef(0);
  useEffect(() => () => window.clearTimeout(stay.current), []);
  const point = (site?: SiteName) => {
    window.clearTimeout(stay.current);
    setOut(undefined);
    if (!site) return;
    setPointed(site);
    stay.current = window.setTimeout(() => setOut(site.name), STAY);
  };
  return (
    <section aria-labelledby="sites-title" className="pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
        <div>
          <h2 id="sites-title" className="title text-2xl">{catalog.counts.saas} sites SaaS</h2>
          <p className="mt-4 max-w-prose text-ink-2">Dix métiers, dix sites chacun, et aucun ne ressemble à son voisin. Chacun s’essaie, s’analyse et se copie en un fichier.</p>
        </div>
        <Link href="/saas" className="press inline-flex min-h-10 items-center font-medium underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Tous les sites</Link>
      </div>
      {/* Un raccourci pour la souris et le doigt : « Tous les sites » mène aux mêmes, écrits en toutes lettres. */}
      <div aria-hidden="true" tabIndex={-1} className="mt-8 outline-none max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:[scrollbar-width:none]">
        <div onPointerLeave={() => point()} style={{ aspectRatio: `${across * width} / ${down * height}` }} className="relative max-sm:w-[52rem]">
          <div style={{ maskImage: CELL, maskSize: `${100 / across}% ${100 / down}%` }} className="absolute inset-0">
            <img src={renderOf("wall-saas.webp")} alt="" width={across * width} height={down * height} loading="lazy" decoding="async" onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="absolute inset-0 size-full" />
            <Clip file="wall-saas.webm" />
          </div>
          <ul style={{ gridTemplate: `repeat(${down}, 1fr) / repeat(${across}, 1fr)` }} className="absolute inset-0 grid">
            {placed.map((site, i) => site && (
              <li
                key={site.name}
                onPointerEnter={() => point(site)}
                style={{ gridColumn: (i % across) + 1, gridRow: Math.floor(i / across) + 1, transformOrigin: `${share(i % across, across)} ${share(Math.floor(i / across), down)}` }}
                className={`relative transition-[scale] duration-(--sr-dur-base) ease-move motion-reduce:transition-none ${out === site.name ? "z-10 sm:scale-[2.4]" : ""}`}
              >
                <ItemLink href={`/saas/${site.name}`} tabIndex={-1} className={`absolute inset-0 overflow-hidden rounded-inner ${out === site.name ? "shadow-float" : ""}`}>
                  <span className="sr-only">{site.title}</span>
                  {out === site.name && (
                    <>
                      <Poster of="saas" name={site.name} sizes="20rem" eager className="absolute inset-0 size-full object-cover object-top" />
                      <Clip file={`saas-${site.name}.webm`} />
                    </>
                  )}
                </ItemLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {pointed && (
        <p aria-hidden="true" className="mt-4 min-h-6 text-sm text-ink-2 pointer-coarse:hidden">
          <span className="font-medium text-ink">{pointed.title}</span>
          <span className="ms-3">{catalog.groups.saas[pointed.group]}</span>
        </p>
      )}
    </section>
  );
}
