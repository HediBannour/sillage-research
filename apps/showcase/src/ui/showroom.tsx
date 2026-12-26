import { Suspense, use, useEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { catalog, loadDemo, loadDetail, type PageEntry, type PieceDetail } from "~/lib/catalog";
import { codeOf, fetchPage, promptOf } from "~/lib/copy";
import type { Demo } from "~/lib/demo";
import { BASE } from "~/lib/lang";
import { stars, type Piece } from "~/lib/pieces";
import { PAGES } from "~/lib/stage";
import { Clip, sparing } from "~/ui/clip";
import { CopyButton } from "~/ui/code";
import { ItemLink } from "~/ui/link";
import { Poster, Reel } from "~/ui/reel";
import { useDesk } from "~/ui/studio";
import { Safe, Waiting } from "~/ui/waiting";

const whole = PAGES.flatMap((name) => catalog.pages.find((p) => p.name === name) ?? []);
const BOX = "relative aspect-[16/10] max-h-[72svh] w-full overflow-hidden rounded-panel border border-rule lg:row-span-2";
const AWAY = "press inline-flex min-h-10 items-center text-sm font-medium underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

/** La grande scène de l'accueil : une page entière ou un effet, en marche. À côté, de quoi les copier et en changer. */
export function Showroom() {
  const [name, setName] = useState(whole[0]?.name ?? "");
  const page = whole.find((p) => p.name === name);
  const piece = stars.find((p) => p.name === name);
  return (
    <section aria-label="Pièce en démonstration" className="grid grid-cols-[minmax(0,1fr)] gap-x-7 gap-y-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:grid-rows-[1fr_auto]">
      {page && <PageScene key={name} page={page} />}
      {piece && (
        <Suspense fallback={<Plinth piece={piece}><Waiting className="size-full" /></Plinth>}>
          <EffectScene key={name} piece={piece} />
        </Suspense>
      )}
      <Picker value={name} onChange={setName} />
    </section>
  );
}

/** Ce qui se lit à côté de la scène : son nom, ce qu'elle fait, puis ses commandes. */
const Panel = ({ title, href, line, children }: { title: string; href: string; line: string; children?: ReactNode }) => (
  <div className="min-w-0 max-lg:order-3">
    <p className="text-lg leading-snug font-medium"><ItemLink href={href} className="decoration-rule-strong underline-offset-4 hover:underline">{title}</ItemLink></p>
    <p className="mt-1.5 text-sm text-ink-2">{line}.</p>
    {children}
  </div>
);

/**
 * La vraie page prend la place de son affiche quand une souris peut la conduire, une fois l'accueil dessiné et au repos.
 * Au doigt, c'est son film qui joue : la toucher ouvre la page, à la taille du téléphone.
 */
function useLive(boxRef: RefObject<HTMLElement | null>): "still" | "film" | "live" {
  const reduced = useReducedMotion(boxRef);
  const [way, setWay] = useState<"still" | "film" | "live">("still");
  useEffect(() => {
    if (sparing()) return;
    const start = () => setWay(matchMedia("(hover: hover) and (pointer: fine) and (min-width: 48rem)").matches ? "live" : "film");
    let idle = 0;
    const wait = () => {
      if ("requestIdleCallback" in window) idle = requestIdleCallback(start, { timeout: 2500 });
      else start();
    };
    if (document.readyState === "complete") wait();
    else addEventListener("load", wait, { once: true });
    return () => {
      removeEventListener("load", wait);
      if (idle) cancelIdleCallback(idle);
    };
  }, []);
  return reduced ? "still" : way;
}

/** Une page entière en quarante secondes, un temps au pied, puis le retour. */
const DRIFT = { down: 40_000, up: 2_800, rest: 1_800 };

/** Tant que personne ne conduit, la page se parcourt seule, et seulement si elle se voit. Une main qui la prend l'arrête là où elle en est ; elle repart de là. */
function useDrift(boxRef: RefObject<HTMLElement | null>, goal: RefObject<number>, held: RefObject<boolean>, on: boolean) {
  useEffect(() => {
    const box = boxRef.current;
    if (!on || !box) return;
    let frame = 0;
    let last = 0;
    let way = 1;
    let rest = DRIFT.rest;
    const step = (now: number) => {
      const delta = Math.min(64, now - (last || now));
      last = now;
      if (held.current) rest = DRIFT.rest;
      else if (rest > 0) rest -= delta;
      else {
        goal.current = Math.max(0, Math.min(1, goal.current + (way * delta) / (way > 0 ? DRIFT.down : DRIFT.up)));
        if (goal.current === (way > 0 ? 1 : 0)) [way, rest] = [-way, DRIFT.rest];
      }
      frame = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (e?.isIntersecting) frame = requestAnimationFrame(step);
    }, { threshold: 0.3 });
    seen.observe(box);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, [boxRef, goal, held, on]);
}

function PageScene({ page }: { page: PageEntry }) {
  const { name, title, line, back } = page;
  const box = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLInputElement>(null);
  const goal = useRef(0);
  /** Qui conduit : la souris, sur la page, ou le curseur, à la main ou au clavier. Personne, et la page avance seule. */
  const byRail = useRef(false);
  const held = useRef(false);
  const way = useLive(box);
  const live = way === "live";
  useDrift(box, goal, held, live);
  const full = `${BASE}/preview/pages/${name}`;
  const paint = (percent: number) => {
    if (!rail.current) return;
    if (!byRail.current) rail.current.value = String(Math.round(percent));
    rail.current.style.setProperty("--at", `${rail.current.value}%`);
  };
  const aim = (e: PointerEvent<HTMLElement>) => {
    const frame = box.current?.getBoundingClientRect();
    if (!frame || e.pointerType !== "mouse") return;
    byRail.current = false;
    held.current = true;
    goal.current = Math.max(0, Math.min(1, (e.clientX - frame.left) / frame.width));
  };
  return (
    <>
      <div ref={box} onPointerMove={aim} onPointerLeave={() => (held.current = byRail.current)} style={{ background: back }} className={BOX}>
        <Poster name={name} eager sizes="(min-width: 64rem) 60rem, 100vw" className="absolute inset-0 size-full object-cover object-top" />
        {way === "film" && <Clip file={`page-${name}.webm`} />}
        {live && <Reel src={full} goal={goal} onMove={(at) => paint(at * 100)} />}
        {/* Le même lien est écrit à côté : celui-ci n'est qu'un raccourci, pour la souris et le doigt. */}
        <a href={full} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />
      </div>
      <Panel title={title} href={`/pages/${name}`} line={line}>
        {/* Sa place est gardée d'avance : rien ne bouge quand la vraie page arrive. */}
        <label className={`mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 text-sm text-ink-2 max-md:hidden pointer-coarse:hidden motion-reduce:hidden ${live ? "" : "invisible"}`}>
          <span>Défiler</span>
          <input
            ref={rail}
            type="range"
            defaultValue={0}
            onInput={(e) => {
              byRail.current = held.current = true;
              goal.current = Number(e.currentTarget.value) / 100;
              paint(0);
            }}
            className="range w-full"
          />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <CopyButton look="primary" label="Copy Code" text={() => fetchPage(name, "code")} />
          <CopyButton label="Copy Prompt" text={() => fetchPage(name, "prompt")} />
        </div>
        <a href={full} className={`${AWAY} mt-1.5`}>Plein écran</a>
      </Panel>
    </>
  );
}

/** Le cadre d'un effet et son texte, avant même que l'effet soit chargé. */
const Plinth = ({ piece, children, more }: { piece: Piece; children: ReactNode; more?: ReactNode }) => (
  <>
    <div className={`${BOX} branded flex bg-paper text-ink`}>{children}</div>
    <Panel title={piece.title} href={piece.href} line={piece.line}>{more}</Panel>
  </>
);

function EffectScene({ piece }: { piece: Piece }) {
  const detail = loadDetail<PieceDetail>("components", piece.name);
  const demo = loadDemo("components", piece.name);
  return detail && demo ? <Tuned piece={piece} detail={detail} demo={demo} /> : null;
}

function Tuned({ piece, detail, demo }: { piece: Piece; detail: Promise<PieceDetail>; demo: Promise<Demo> }) {
  const desk = useDesk(use(detail), use(demo), { addressed: false });
  const { item, values, setValues, mode } = desk;
  const { presets, fill, render } = desk.demo;
  return (
    <Plinth
      piece={piece}
      more={
        <>
          {presets && (
            <div role="group" aria-label="Réglages prêts" className="-ms-2.5 mt-3 flex flex-wrap">
              {presets.map(({ label, set }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={Object.entries(set).every(([key, value]) => values[key] === value)}
                  onClick={() => setValues({ ...values, ...set })}
                  className="press min-h-8 rounded-control px-2.5 text-sm text-ink-2 hover:text-ink aria-pressed:bg-lift aria-pressed:text-ink"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyButton look="primary" label="Copy Code" text={() => codeOf(item, desk.demo, values, mode)} />
            <CopyButton label="Copy Prompt" text={() => promptOf(item, desk.demo, values, mode)} />
          </div>
          <ItemLink href={piece.href} className={`${AWAY} mt-1.5`}>Ouvrir le Studio</ItemLink>
        </>
      }
    >
      <Safe resetKey={JSON.stringify(values)}>
        <div className={`appear flex size-full ${fill ? "" : "items-center justify-center p-6"}`}>{render(values)}</div>
      </Safe>
    </Plinth>
  );
}

/** Les scènes, en images. De vrais boutons radio : les flèches du clavier passent de l'une à l'autre. Sur un petit écran, elles suivent la scène de près : on choisit sans la perdre de vue. */
function Picker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const groups = [
    { label: "Pages entières", list: whole.map(({ name, title }) => ({ name, title, face: <Poster name={name} sizes="8rem" alt={title} className="size-full object-cover" /> })) },
    { label: "Effets", list: stars.map(({ name, title }) => ({ name, title, face: <img src={`/renders/effect-${name}.webp`} alt={title} width="400" height="250" loading="lazy" decoding="async" className="size-full object-cover" /> })) },
  ];
  return (
    <fieldset className="min-w-0 max-lg:order-2 lg:col-start-2">
      <legend className="sr-only">Pièce montrée</legend>
      <div className="flex gap-4 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-1.5 sm:grid">
        {groups.map(({ label, list }) => (
          <div key={label}>
            <p className="mb-2 text-sm text-ink-3">{label}</p>
            <div className="flex gap-2 sm:grid sm:grid-cols-6 lg:grid-cols-3">
              {list.map(({ name, title, face }) => (
                <label
                  key={name}
                  title={title}
                  onPointerEnter={() => void (loadDetail("components", name), loadDemo("components", name))}
                  className="relative block aspect-[16/10] cursor-pointer overflow-hidden rounded-inner bg-card outline-offset-2 outline-ink has-checked:outline-2 has-focus-visible:outline-3 hover:outline-1 max-sm:w-22 max-sm:flex-none"
                >
                  <input type="radio" name="scene" value={name} checked={name === value} onChange={() => onChange(name)} className="sr-only" />
                  {face}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
