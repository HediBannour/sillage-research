import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { catalog } from "~/lib/catalog";
import { renderOf } from "~/lib/lang";
import sheets from "~/lib/wall.json";
import { sparing } from "~/ui/clip";
import { ItemLink } from "~/ui/link";
import { Poster } from "~/ui/reel";

const sheet = sheets.pages;
/** Les pages du film, dans l'ordre de ses cases. Une page ajoutée depuis garde son affiche. */
const names: readonly string[] = sheet.names;
const FILM = "wall.webm";

/**
 * Le mur en marche. Un seul film, rangé comme une planche, que toutes les cases se partagent :
 * le navigateur ne décode qu'une image, quel que soit le nombre de pages. scripts/make-films.mjs le monte et dit où est chacune.
 */
function useWall(on: boolean) {
  const film = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const [video, box] = [film.current, list.current];
    if (!video || !box || !on || sparing()) return;
    const { across, width, height } = sheet;
    const cells = [...box.querySelectorAll("canvas")].flatMap((canvas) => {
      const at = names.indexOf(canvas.dataset.of ?? "");
      const pen = at < 0 ? null : canvas.getContext("2d", { alpha: false });
      return pen ? [{ pen, x: (at % across) * width, y: Math.floor(at / across) * height }] : [];
    });
    // Le film passe d'abord par une toile commune : Safari convertirait sinon l'image une fois par case.
    const whole = document.createElement("canvas");
    const copy = whole.getContext("2d", { alpha: false });
    let turn = 0;
    const paint = () => {
      if (copy && video.videoWidth) {
        if (whole.width !== video.videoWidth) [whole.width, whole.height] = [video.videoWidth, video.videoHeight];
        copy.drawImage(video, 0, 0);
        for (const { pen, x, y } of cells) pen.drawImage(whole, x, y, width, height, 0, 0, width, height);
        setLive(true);
      }
      next();
    };
    // Une image du film, un dessin : pas soixante fois par seconde pour rien.
    const byFilm = "requestVideoFrameCallback" in video;
    const next = () => {
      turn = byFilm ? video.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
    };
    const stop = () => {
      if (byFilm) video.cancelVideoFrameCallback(turn);
      else cancelAnimationFrame(turn);
      video.pause();
    };
    const seen = new IntersectionObserver(([e]) => {
      stop();
      if (!e?.isIntersecting) return;
      video.src ||= renderOf(FILM);
      video.play().then(next, () => {});
    }, { rootMargin: "80px 0px" });
    seen.observe(box);
    return () => {
      seen.disconnect();
      stop();
      setLive(false);
    };
  }, [on]);
  return { film, list, live };
}

/** Toutes les pages futuristes d'un seul regard : c'est leur différence qui se montre. Celle que l'on désigne dit son nom dessous. */
export function Wall() {
  const [pointed, setPointed] = useState(catalog.pages[0]);
  const reduced = useReducedMotion();
  const { film, list, live } = useWall(!reduced);
  return (
    <section aria-labelledby="pages-title" className="pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
        <div>
          <h2 id="pages-title" className="title text-2xl">{catalog.counts.pages} pages futuristes</h2>
          <p className="mt-4 max-w-prose text-ink-2">Une niche, une lumière et une typographie par page. Chacune se parcourt en plein écran et se copie en un fichier.</p>
        </div>
        <Link href="/pages" className="press inline-flex min-h-10 items-center font-medium underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Toutes les pages</Link>
      </div>
      <ul ref={list} className="relative mt-8 grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
        {catalog.pages.map((page) => (
          <li key={page.name} onPointerEnter={() => setPointed(page)} onFocus={() => setPointed(page)}>
            <ItemLink href={`/pages/${page.name}`} className="relative block overflow-hidden rounded-inner outline-offset-2 outline-ink hover:outline-2 focus-visible:outline-2">
              <Poster name={page.name} alt={page.title} sizes="(min-width: 64rem) 12rem, (min-width: 40rem) 24vw, 32vw" className="aspect-[16/10] w-full object-cover" />
              <canvas data-of={page.name} width={sheet.width} height={sheet.height} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-(--sr-dur-slow) ${live && names.includes(page.name) ? "" : "opacity-0"}`} />
            </ItemLink>
          </li>
        ))}
        {/* Derrière la première case : Safari ne décode pas un film retiré de la page. */}
        <video ref={film} data-film={FILM} muted loop playsInline disablePictureInPicture preload="none" aria-hidden="true" className="pointer-events-none absolute top-1 left-1 -z-1 size-4" />
      </ul>
      {pointed && (
        <p aria-hidden="true" className="mt-4 min-h-12 text-sm text-ink-2 pointer-coarse:hidden">
          <span className="font-medium text-ink">{pointed.title}</span>
          <span className="ms-3">{pointed.line}.</span>
        </p>
      )}
    </section>
  );
}
