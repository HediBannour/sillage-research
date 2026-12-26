import { useLayoutEffect, useRef, useState } from "react";
import { catalog, type Section } from "~/lib/catalog";
import { engines } from "~/lib/engines";
import { renderOf } from "~/lib/lang";
import { pieces, stars, type Piece } from "~/lib/pieces";
import { fills, PlateScene } from "~/ui/gallery";
import { Sign } from "~/ui/sidebar";
import { vignettes } from "~/vignettes";

/** Au repos, une vignette se tient sur son pas le plus parlant. Celles-ci ne se comprennent qu'en mouvement. */
const MOVING = new Set(["wave-transition", "liquid-gooey", "voice-glow", "digit-roll", "magnetic-dropzone"]);
/** Où couper l'affiche d'une page pour garder son titre entier, de 0 en haut à 100 en bas. Les autres sont à 40. */
const CUT: Record<string, number> = { "architecture-monograph": 0, "climate-observatory": 0, "data-documentary": 0, "modular-synth": 0, "music-label": 0, "quant-fund": 0, "shader-playground": 0, "motion-studio": 48, "spatial-marketplace": 65, "product-teardown": 80 };

/**
 * L'image de partage d'une page, dessinée avec la vraie pièce : /preview/card/border-beam.
 * 800 × 420, photographiée une fois et demie plus grande par scripts/make-share.mjs. Les noms sont ceux de lib/head.ts.
 */
export function ShareCard({ name }: { name: string }) {
  if (name === "wall") return <Wall />;
  if (name === "cover") return <Cover />;
  const piece = pieces.find((p) => p.name === name);
  if (piece) return <Frame title={piece.title} line={piece.line}>{fills(piece) ? <div className="branded flex size-full justify-center"><PlateScene piece={piece} play={MOVING.has(name)} room={800} /></div> : <Fitted piece={piece} />}</Frame>;
  const site = catalog.saas.find((s) => `saas-${s.name}` === name);
  if (site) return <Frame title={site.title}><img src={renderOf(`saas-${site.name}.webp`)} alt="" className="size-full object-cover object-top" /></Frame>;
  const page = catalog.pages.find((p) => `page-${p.name}` === name);
  if (page) return <Frame title={page.title}><img src={renderOf(`page-${page.name}.webp`)} alt="" className="size-full object-cover" style={{ objectPosition: `50% ${CUT[page.name] ?? 40}%` }} /></Frame>;
  const kit = catalog.kits.find((k) => `kit-${k.name}` === name);
  if (kit) return <Frame title={kit.title} line={kit.line}><img src={renderOf(`kit-${kit.name}.webp`)} alt="" className="size-full object-cover object-top" /></Frame>;
  const engine = engines.find((e) => `engine-${e.name}` === name);
  if (engine) return <Frame title={engine.title} line={engine.line}><img src={renderOf(`${engine.poster}.webp`)} alt="" className="size-full object-contain" /></Frame>;
  const domain = Object.entries(catalog.domains).find(([id]) => `skills-${id}` === name);
  if (domain) return <Shelf title={domain[1]} names={catalog.skills.filter((s) => s.domain === domain[0]).map((s) => s.title)} />;
  if (name === "pages") return <Frame title={catalog.categories.pages.label}><div className="grid grid-cols-6">{catalog.pages.map((p) => <img key={p.name} src={renderOf(`page-${p.name}-400.webp`)} alt="" className="aspect-8/5 w-full object-cover" />)}</div></Frame>;
  if (name === "saas") return <Frame title={catalog.categories.saas.label}><div className="grid grid-cols-10">{catalog.saas.map((s) => <img key={s.name} src={renderOf(`saas-${s.name}-480.webp`)} alt="" className="aspect-8/5 w-full object-cover object-top" />)}</div></Frame>;
  const section = Object.keys(catalog.categories).find((id) => id === name) as Section | undefined;
  const shown = section && FACES[section];
  if (shown) return <Frame title={catalog.categories[section].label}><div className={`grid size-full gap-3 p-3 *:first:col-span-2 ${shown.length > 2 ? "grid-cols-4 grid-rows-2 *:first:row-span-2" : "grid-cols-3"}`}><Cells names={shown} room={190} /></div></Frame>;
  if (section) return <Shelf title={catalog.categories[section].label} names={titlesOf(section)} />;
  return <Home />;
}

const titlesOf = (section: Section) => {
  if (section === "saas" || section === "pages" || section === "kits" || section === "engines" || section === "skills" || section === "demos") return catalog[section].map((one) => one.title);
  return pieces.filter((p) => p.family === section).map((p) => p.title);
};

const Named = () => <span className="flex shrink-0 items-center gap-2 font-medium tracking-tight"><Sign />Sillage Research</span>;

/** La pièce en grand, puis son nom et ce qu'elle fait. Ce qui dépasse s'efface au lieu d'être tranché. */
function Frame({ title, line, children }: { title: string; line?: string; children: React.ReactNode }) {
  return (
    <div data-card="" className="relative flex h-[420px] w-[800px] flex-col overflow-hidden bg-paper font-sans text-ink">
      <div className="min-h-0 flex-1 overflow-hidden mask-[linear-gradient(#000_calc(100%-2rem),transparent)]">{children}</div>
      <div className="flex items-end justify-between gap-8 px-8 pt-3 pb-6">
        <div className="min-w-0">
          <p className="title text-2xl leading-tight">{title}</p>
          {line && <p className="mt-1 text-ink-2">{line}</p>}
        </div>
        <Named />
      </div>
    </div>
  );
}

const ROOM = { width: 736, height: 264 };
/** Échelles extrêmes : en dessous, le texte ne se lit plus ; au-dessus, un bouton remplit l'image. */
const LEAST = 0.76;
const MOST = 1.6;
/** Agrandit la pièce jusqu'à remplir le cadre. Trop haute même réduite, elle part du haut et s'efface en bas. */
function Fitted({ piece }: { piece: Piece }) {
  const [grow, setGrow] = useState(1);
  const scale = vignettes[piece.name]?.zoom ?? piece.mini?.zoom ?? 1;
  const own = useRef(grow);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const scene = box.current;
    if (!scene) return;
    const observer = new ResizeObserver(() => {
      const { width, height } = scene.getBoundingClientRect();
      if (height < 8) return;
      const next = Math.min(MOST / scale, Math.max(LEAST / scale, own.current * Math.min(ROOM.width / width, ROOM.height / height)));
      if (Math.abs(next - own.current) < 0.02) return;
      own.current = next;
      setGrow(next);
    });
    observer.observe(scene);
    return () => observer.disconnect();
  }, [scale]);
  return (
    <div className="branded flex size-full flex-col items-center pt-7">
      <div ref={box} className="my-auto flex justify-center">
        <PlateScene piece={piece} play={MOVING.has(piece.name)} room={800} grow={grow} />
      </div>
    </div>
  );
}

/** Une famille : son nom en grand, et ce qu'elle contient, jusqu'au bord. */
function Shelf({ title, names }: { title: string; names: readonly string[] }) {
  const size = names.length > 24 ? "text-lg" : names.length > 6 ? "text-xl" : "text-2xl";
  return (
    <div data-card="" className="relative flex h-[420px] w-[800px] flex-col overflow-hidden bg-paper p-10 font-sans text-ink">
      <p className="title text-[4rem] leading-none">{title}</p>
      <p className={`mt-6 min-h-0 flex-1 overflow-hidden leading-relaxed text-ink-2 mask-[linear-gradient(#000_60%,transparent)] ${size}`}>{names.join(", ")}</p>
      <div className="flex justify-end pt-4"><Named /></div>
    </div>
  );
}

/** Les deux images du dépôt, prises par scripts/make-images.mjs : neuf pièces côte à côte, puis cinq effets sans texte au-dessus de son nom, pour toutes les langues. */
const WALL = ["liquid-chrome-sphere", "approval-card", "voice-sonar", "digit-roll", "relief-globe", "agent-tree", "command-palette", "sparkline-metric", "kinetic-dot-matrix"];
const LIGHTS = ["liquid-chrome-sphere", "relief-globe", "magnetic-field-lines", "liquid-gooey", "optical-glass-prism"];
/** Les familles qui se montrent mieux qu'elles ne se lisent : une pièce en grand, les autres autour. */
const FACES: Partial<Record<Section, readonly string[]>> = {
  effects: LIGHTS,
  sections: ["reel-wall", "depth-hero"],
  cta: ["split-cta", "unfold-cta"],
};
const Cells = ({ names, room }: { names: readonly string[]; room: number }) =>
  names.flatMap((name) => pieces.find((p) => p.name === name) ?? []).map((piece) => (
    <div key={piece.name} className={`branded relative flex min-w-0 overflow-hidden rounded-panel border border-rule bg-surface ${fills(piece) ? "justify-center" : "items-center justify-center p-4"}`}>
      <PlateScene piece={piece} play room={room} />
    </div>
  ));
const Wall = () => <div data-card="" className="grid h-[940px] w-[1264px] grid-cols-3 grid-rows-3 gap-4 bg-paper p-4 font-sans text-ink"><Cells names={WALL} room={400} /></div>;
const Cover = () => (
  <div data-card="" className="flex h-[640px] w-[1280px] flex-col overflow-hidden bg-paper font-sans text-ink">
    <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-4 p-4 *:first:col-span-2 *:first:row-span-2"><Cells names={LIGHTS} room={300} /></div>
    <p className="title flex items-center gap-4 px-8 pt-1 pb-8 text-[3.25rem] leading-none"><Sign className="size-11" />Sillage Research</p>
  </div>
);

function Home() {
  const [star] = stars;
  return (
    <div data-card="" className="relative flex h-[420px] w-[800px] overflow-hidden bg-paper font-sans text-ink">
      {star && <div className="branded absolute inset-y-0 -end-16 flex w-[460px]"><PlateScene piece={star} play room={460} /></div>}
      <div className="relative flex w-[480px] flex-col justify-between p-10">
        <div>
          <p className="title text-[4rem] leading-none">Tout est ouvert. Tout se copie.</p>
          <p className="mt-5 text-xl text-ink-2">{catalog.counts.saas} sites SaaS, des composants React, des pages WebGL et des skills pour agents. Gratuit, MIT, avec MCP.</p>
        </div>
        <Named />
      </div>
    </div>
  );
}
